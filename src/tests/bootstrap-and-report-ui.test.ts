import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReportOpponent } from "../web/online/client/ReportOpponent";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

console.log("BOOTSTRAP YAPILANDIRMASI VE ŞİKÂYET ARAYÜZÜ");

const boot = JSON.parse(readFileSync("public/v1/bootstrap.json", "utf8")) as Record<string, any>;
const semver = /^\d+\.\d+\.\d+$/;
assert(typeof boot.api_base_url === "string" && boot.api_base_url.startsWith("https://"), "api_base_url HTTPS");
assert(boot.share_base_url.startsWith("https://") && boot.daily_share_base_url.startsWith("https://"), "paylaşım tabanları HTTPS");
assert(Object.values(boot.legal as Record<string, string>).every((u) => u.startsWith("https://")), "yasal bağlantılar HTTPS");
assert(semver.test(boot.min_supported_version.ios) && semver.test(boot.min_supported_version.android), "asgari sürümler SemVer");
assert(boot.maintenance === false, "bakım modu kapalı");
assert(!JSON.stringify(boot).includes("http://"), "düz http bağlantı yok");

const v = JSON.parse(readFileSync("vercel.json", "utf8")) as any;
assert(v.rewrites.some((r: any) => r.source === "/v1/bootstrap" && r.destination === "/v1/bootstrap.json"), "/v1/bootstrap yeniden yazımı var");
const botRule = v.redirects.find((r: any) => String(r.source).includes("robots"));
assert(Boolean(botRule) && new RegExp(botRule.source.replace(/^\//, "^/")).test("/.well-known/apple-app-site-association") === false, "bot yönlendirmesi .well-known dosyalarını dışarıda bırakır");

const html = renderToStaticMarkup(React.createElement(ReportOpponent, { matchId: "0123456789abcdef", isEn: false }));
assert(html.includes('data-testid="report-open"') && html.includes("şikâyet et ve engelle"), "şikâyet düğmesi Türkçe görünür");
const htmlEn = renderToStaticMarkup(React.createElement(ReportOpponent, { matchId: "0123456789abcdef", isEn: true }));
assert(htmlEn.includes("Report and block opponent"), "şikâyet düğmesi İngilizce görünür");

console.log(`\nBOOTSTRAP+REPORT RESULT: ${passed}/${passed + failed} PASSED`);
if (failed) process.exit(1);
