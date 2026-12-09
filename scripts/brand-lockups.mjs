// Crosscut lockup family (Symbol is the existing master; this module adds
// Horizontal, Stacked and Wordmark). Build-time only: the CROSSCUT letters are
// set in Jost (SIL OFL 1.1, devDependency @fontsource/jost) with real kerning
// and wide tracking via opentype.js, then written out as plain outlined
// <path> data. No font, <text> or external reference ships in any output.
// markPaths comes from build-brand-assets.mjs so the symbol has one source.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORD = "CROSSCUT";
const MARK_MIN = 184; // mark artwork spans 184..840 on the 1024 canvas
const MARK_SIZE = 656;

function loadFont(weight) {
  const b = fs.readFileSync(path.join(ROOT, `node_modules/@fontsource/jost/files/jost-latin-${weight}-normal.woff`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}

export function buildLockups(T, markPaths, fmt) {
  const C = T.color;
  const L = T.geometry.lockup;
  const P = T.geometry.clearspaceUnit;
  const font = loadFont(L.font.weight);
  const capUnits = font.tables.os2.sCapHeight / font.unitsPerEm; // cap height as a fraction of the font size
  const opts = { kerning: true, letterSpacing: L.tracking };
  const at = (size, x = 0, y = 0) => font.getPath(WORD, x, y, size, opts);
  const unit = at(1000).getBoundingBox(); // ink box at 1000 px: width scales linearly with size

  // Outlined word for a given font size, ink-left at ox and baseline at by.
  const word = (size, ox, by) => {
    const bb = at(size).getBoundingBox();
    return { d: at(size, ox - bb.x1, by).toPathData(2), w: bb.x2 - bb.x1, over: -bb.y1 - size * capUnits, under: bb.y2 };
  };
  const sizeForCap = (cap) => cap / capUnits;
  const sizeForWidth = (w) => (w * 1000) / (unit.x2 - unit.x1);

  const m = markPaths("full");
  const monoD = m.amber + m.white;
  const tone = {
    dark: { a: C.amber, w: C.ceramicWhite, t: C.ceramicWhite },
    light: { a: C.amber, w: C.graphite, t: C.graphite },
    mono: { a: C.monochrome, w: C.monochrome, t: C.monochrome },
    ink: { a: C.obsidianBottom, w: C.obsidianBottom, t: C.obsidianBottom },
  };
  const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
  const svg = (w, h, title, body) => `${XML}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${title}</title>${body}</svg>\n`;
  // The symbol group is translated so the mark's artwork box starts at (x, y).
  const markG = (k, x, y) =>
    k === "mono" || k === "ink"
      ? `<g transform="translate(${fmt(x - MARK_MIN)} ${fmt(y - MARK_MIN)})"><path fill="${tone[k].a}" fill-rule="evenodd" d="${monoD}"/></g>`
      : `<g transform="translate(${fmt(x - MARK_MIN)} ${fmt(y - MARK_MIN)})"><path fill="${tone[k].a}" fill-rule="evenodd" d="${m.amber}"/><path fill="${tone[k].w}" fill-rule="evenodd" d="${m.white}"/></g>`;
  const wordG = (k, d) => `<g transform="translate(0 0)"><path fill="${tone[k].t}" fill-rule="nonzero" d="${d}"/></g>`;

  const out = {};
  const ceil = Math.ceil;
  // Horizontal: wordmark cap height is a fixed share of the symbol, centred on the symbol's optical middle.
  const hSize = sizeForCap(MARK_SIZE * L.horizontalCapRatio);
  const hCap = hSize * capUnits;
  const hProbe = word(hSize, 0, 0);
  const hW = ceil(P + MARK_SIZE + L.markGap + hProbe.w + P);
  const hH = P + MARK_SIZE + P;
  // Stacked: wordmark width is a fixed multiple of the symbol width, centred under it.
  const sSize = sizeForWidth(MARK_SIZE * L.stackedWidthRatio);
  const sProbe = word(sSize, 0, 0);
  const sCap = sSize * capUnits;
  const sW = ceil(Math.max(MARK_SIZE, sProbe.w) + 2 * P);
  const sH = ceil(P + MARK_SIZE + L.markGap + sCap + sProbe.under + P);
  // Wordmark alone: same size as the horizontal lockup; padded by the ink box, not the cap box.
  const wProbe = word(hSize, 0, 0);
  const wW = ceil(wProbe.w + 2 * P);
  const wH = ceil(hCap + wProbe.over + wProbe.under + 2 * P);
  for (const k of ["dark", "light", "mono", "ink"]) {
    const h = word(hSize, P + MARK_SIZE + L.markGap, P + (MARK_SIZE + hCap) / 2);
    out[`lockup-horizontal-${k}.svg`] = svg(hW, hH, `Crosscut horizontal lockup (${k})`, markG(k, P, P) + wordG(k, h.d));
    const st = word(sSize, (sW - sProbe.w) / 2, P + MARK_SIZE + L.markGap + sCap);
    out[`lockup-stacked-${k}.svg`] = svg(sW, sH, `Crosscut stacked lockup (${k})`, markG(k, (sW - MARK_SIZE) / 2, P) + wordG(k, st.d));
    const w = word(hSize, (wW - wProbe.w) / 2, P + wProbe.over + hCap);
    out[`wordmark-${k}.svg`] = svg(wW, wH, `Crosscut wordmark (${k})`, wordG(k, w.d));
  }
  return out;
}
