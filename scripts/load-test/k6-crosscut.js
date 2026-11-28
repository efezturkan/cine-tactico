/**
 * Cine-XOX (Crosscut) — Open-Source Grafana k6 Load & Security Header Audit
 * 100% Free & Local (zero cloud cost, zero bills).
 *
 * Usage:
 *   1. Static bundle smoke & stress (default, $0 local):
 *      npx serve out -l 3005
 *      k6 run -e TARGET_URL=http://127.0.0.1:3005 scripts/load-test/k6-crosscut.js
 *
 *   2. Production / Cloudflare Pages preview check (gentle cap):
 *      k6 run -e TARGET_URL=https://crosscutgame.vercel.app -e MAX_VUS=5 scripts/load-test/k6-crosscut.js
 */
import http from "k6/http";
import { check, sleep } from "k6";

const TARGET_URL = (__ENV.TARGET_URL || "http://127.0.0.1:3005").replace(/\/$/, "");
const MAX_VUS = Math.min(20, Math.max(1, Number(__ENV.MAX_VUS || 10)));
const CHECK_HEADERS = __ENV.CHECK_HEADERS === "1";

export const options = {
  scenarios: {
    static_smoke_and_stress: {
      executor: "ramping-vus",
      startVUs: 1,
      stages: [
        { duration: "10s", target: Math.max(2, Math.floor(MAX_VUS / 2)) },
        { duration: "20s", target: MAX_VUS },
        { duration: "10s", target: 0 },
      ],
      gracefulRampDown: "5s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"], // < %1 hata
    http_req_duration: ["p(95)<500"], // p95 < 500ms
    checks: ["rate>0.99"],
  },
};

export default function () {
  const routes = ["/", "/privacy", "/support"];
  for (const route of routes) {
    const res = http.get(`${TARGET_URL}${route}`, {
      tags: { route },
      timeout: "10s",
    });

    const checks = {
      [`${route} status 200`]: (r) => r.status === 200,
      [`${route} non-empty HTML`]: (r) => typeof r.body === "string" && r.body.length > 200,
    };

    if (CHECK_HEADERS) {
      checks[`${route} X-Content-Type-Options`] = (r) =>
        (r.headers["X-Content-Type-Options"] || "").toLowerCase() === "nosniff";
      checks[`${route} X-Frame-Options`] = (r) =>
        (r.headers["X-Frame-Options"] || "").toUpperCase() === "DENY";
      checks[`${route} CSP present`] = (r) =>
        Boolean(r.headers["Content-Security-Policy"]);
    }

    check(res, checks);
    sleep(0.3);
  }
}
