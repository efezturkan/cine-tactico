// Shared Chromium renderer for brand rasters (platform matrix, OG cards, social kit).
// Guards: (1) every text node must be drawn with Apple's system font (SF Pro), never a silent
// fallback, checked with CDP CSS.getPlatformFontsForNode; (2) text blocks may not overflow,
// content may not enter forbidden rectangles or leave a required safe rectangle.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const req = createRequire(import.meta.url);
export const png = req("./brand-png.cjs");
const { chromium } = createRequire(path.join(ROOT, "e2e", "package.json"))("playwright");

// "System Font"/".SF NS" is how Chromium reports SF Pro on macOS; anything else is a fallback.
export const SYSTEM_FONT = /^(\.SF NS|SF Pro|SF Compact|SF Mono|System Font)/;
export const FONT_STACK = `-apple-system,'SF Pro Display','SF Pro Text'`;
export const report = { renders: 0, textNodes: 0, fonts: new Set() };

export const launch = () => chromium.launch();

async function guardFonts(page) {
  const count = await page.evaluate(() => {
    let i = 0;
    for (const el of document.body.querySelectorAll("*")) {
      if (Array.from(el.childNodes).some((c) => c.nodeType === 3 && c.textContent.trim())) el.setAttribute("data-fg", String(i++));
    }
    return i;
  });
  if (!count) return;
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const doc = await cdp.send("DOM.getDocument", { depth: -1 });
    const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: doc.root.nodeId, selector: "[data-fg]" });
    for (const nodeId of nodeIds) {
      const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
      for (const f of fonts) {
        report.fonts.add(f.familyName);
        if (!SYSTEM_FONT.test(f.familyName)) throw new Error(`font fallback: "${f.familyName}" is not SF Pro (text node ${nodeId})`);
      }
    }
    report.textNodes += count;
  } finally {
    await cdp.detach();
  }
}

// data-c = content, data-d = decoration, data-fit="N" = text block with at most N lines.
async function guardLayout(page, W, H, { avoid = [], inside = null, overlap = false, minShrink = 0.72 }, name) {
  const bad = await page.evaluate(({ W, H, avoid, inside, overlap, minShrink }) => {
    const out = [];
    const hit = (r, a) => r.right > a.x0 && r.left < a.x1 && r.bottom > a.y0 && r.top < a.y1;
    for (const el of document.querySelectorAll("[data-c],[data-d]")) {
      const r = el.getBoundingClientRect();
      const isC = el.hasAttribute("data-c");
      if (isC && (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5)) out.push("outside canvas");
      for (const a of avoid) if (hit(r, a)) out.push(`enters forbidden area ${JSON.stringify(a)}`);
      if (isC && inside && (r.left < inside.x0 - 0.5 || r.top < inside.y0 - 0.5 || r.right > inside.x1 + 0.5 || r.bottom > inside.y1 + 0.5)) out.push("leaves safe area");
    }
    for (const el of document.querySelectorAll("[data-fit]")) {
      const cs = getComputedStyle(el);
      const lh = parseFloat(cs.lineHeight);
      const lines = Math.round((el.getBoundingClientRect().height - parseFloat(cs.paddingTop)) / lh);
      if (el.scrollWidth > el.clientWidth + 1) out.push(`text overflows its box: ${el.textContent.slice(0, 30)}`);
      if (lines > Number(el.getAttribute("data-fit"))) out.push(`${lines} lines > ${el.getAttribute("data-fit")}: ${el.textContent.slice(0, 30)}`);
      if (lh < parseFloat(cs.fontSize) * 1.12 - 0.01) out.push(`line-height below 1.12: ${el.textContent.slice(0, 30)}`);
    }
    // TR accents (İ Ş Ğ Ü Ö Ç): line box and top safe margin must stay intact so ink is never clipped.
    for (const el of document.querySelectorAll(".t[data-c]")) {
      if (!/[İŞĞÜÖÇ]/.test(el.textContent)) continue;
      const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
      if (parseFloat(cs.lineHeight) / fs < 1.16 - 0.001) out.push(`TR accent: line-height below 1.16: ${el.textContent.slice(0, 24)}`);
      if (parseFloat(cs.paddingTop) / fs < 0.16 - 0.001) out.push(`TR accent: top safe margin below 0.16em: ${el.textContent.slice(0, 24)}`);
      if (parseFloat(cs.paddingBottom) / fs < 0.04 - 0.001) out.push(`TR accent: bottom safe margin below 0.04em: ${el.textContent.slice(0, 24)}`);
    }
    for (const el of document.querySelectorAll("[data-shrink]")) {
      if (Number(el.dataset.scale) < minShrink) out.push(`copy too long (shrunk to ${el.dataset.scale}): ${el.textContent.slice(0, 30)}`);
    }
    if (overlap) {
      const els = Array.from(document.querySelectorAll("[data-c]")), rs = els.map((e) => e.getBoundingClientRect());
      const inn = (a, b) => a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5;
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
        const a = rs[i], b = rs[j];
        if (a.right > b.left + 1 && a.left < b.right - 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1 && !inn(a, b) && !inn(b, a)) out.push(`overlap: ${els[i].textContent.slice(0, 16) || els[i].tagName} / ${els[j].textContent.slice(0, 16) || els[j].tagName}`);
      }
    }
    return out;
  }, { W, H, avoid, inside, overlap, minShrink });
  if (bad.length) throw new Error(`${name}: ${bad.join("; ")}`);
}

/** Render HTML to PNG bytes (opaque RGB unless alpha). */
export async function renderPage(browser, html, W, H, { alpha = false, avoid, inside, overlap = false, minShrink = 0.72, name = "page" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  try {
    const page = await ctx.newPage();
    await page.setContent(html);
    await page.evaluate(() => Promise.all(Array.from(document.images).map((i) => i.decode().catch(() => {}))));
    await guardFonts(page);
    await guardLayout(page, W, H, { avoid, inside, overlap, minShrink }, name);
    const shot = await page.screenshot({ type: "png", omitBackground: alpha });
    report.renders++;
    return alpha ? png.toRgba(shot) : png.toOpaque(shot);
  } finally {
    await ctx.close();
  }
}

/** Social-kit hook: assert SF Pro on an already loaded page. */
export const assertSystemFont = guardFonts;

/** PNG bytes -> WebP bytes (alpha kept) using Chromium's encoder. */
export async function toWebp(browser, pngBytes, quality) {
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    await page.setContent("<body></body>");
    const b64 = await page.evaluate(async ({ b64, q }) => {
      const img = new Image();
      img.src = "data:image/png;base64," + b64;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext("2d").drawImage(img, 0, 0);
      return c.toDataURL("image/webp", q).split(",")[1];
    }, { b64: pngBytes.toString("base64"), q: quality });
    return Buffer.from(b64, "base64");
  } finally {
    await ctx.close();
  }
}
