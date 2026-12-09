// Crosscut lockup family (Symbol is the existing master; this module adds
// Horizontal, Stacked and Wordmark). Pure vector, no fonts: the CROSSCUT
// letters are drawn on a 100-unit cap-height grid with the signature 45° cut,
// so every renderer draws the same shape. Called by build-brand-assets.mjs;
// markPaths comes from there so the symbol has exactly one source.

// Letters: [width, polygons]. Cap height 100, stroke 16, chamfer 45°. First polygon is the outline, the rest are holes (evenodd).
const LETTERS = {
  C: [68, [[[20, 0], [68, 0], [68, 16], [26, 16], [16, 26], [16, 74], [26, 84], [68, 84], [68, 100], [20, 100], [0, 80], [0, 20]]]],
  R: [68, [
    [[0, 0], [48, 0], [68, 20], [68, 40], [54, 54], [68, 100], [50, 100], [39, 64], [16, 64], [16, 100], [0, 100]],
    [[16, 16], [42, 16], [52, 26], [52, 34], [42, 48], [16, 48]],
  ]],
  O: [68, [
    [[20, 0], [48, 0], [68, 20], [68, 80], [48, 100], [20, 100], [0, 80], [0, 20]],
    [[24, 16], [44, 16], [52, 24], [52, 76], [44, 84], [24, 84], [16, 76], [16, 24]],
  ]],
  S: [68, [[[20, 0], [68, 0], [68, 16], [26, 16], [16, 26], [16, 34], [26, 42], [48, 42], [68, 62], [68, 80], [48, 100], [0, 100], [0, 84], [42, 84], [52, 74], [52, 66], [42, 58], [20, 58], [0, 38], [0, 20]]]],
  U: [68, [[[0, 0], [16, 0], [16, 74], [26, 84], [42, 84], [52, 74], [52, 0], [68, 0], [68, 80], [48, 100], [20, 100], [0, 80]]]],
  T: [68, [[[0, 0], [68, 0], [68, 16], [42, 16], [42, 100], [26, 100], [26, 16], [0, 16]]]],
};
const WORD = "CROSSCUT";
const MARK_MIN = 184; // mark artwork spans 184..840 on the 1024 canvas
const MARK_SIZE = 656;

export function buildLockups(T, markPaths, fmt) {
  const C = T.color;
  const { wordmarkScale: s, letterGap, markGap } = T.geometry.lockup;
  const P = T.geometry.clearspaceUnit;
  const capH = 100 * s;
  const letterW = LETTERS.C[0] * s;
  const wordW = WORD.length * letterW + (WORD.length - 1) * letterGap * s;

  // All letters as one evenodd path, translated to (ox, oy) in output units.
  const wordPath = (ox, oy) => {
    let d = "";
    [...WORD].forEach((ch, i) => {
      const x0 = ox + i * (letterW + letterGap * s);
      for (const poly of LETTERS[ch][1]) d += "M" + poly.map(([x, y]) => `${fmt(x0 + x * s)} ${fmt(oy + y * s)}`).join("L") + "Z";
    });
    return d;
  };

  const m = markPaths("full");
  const monoD = m.amber + m.white;
  const tone = {
    dark: { a: C.amber, w: C.ceramicWhite, t: C.ceramicWhite },
    light: { a: C.amber, w: C.graphite, t: C.graphite },
    mono: { a: C.monochrome, w: C.monochrome, t: C.monochrome },
  };
  const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
  const svg = (w, h, title, body) => `${XML}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${title}</title>${body}</svg>\n`;
  // The symbol group is translated so the mark's artwork box starts at (x, y).
  const markG = (k, x, y) =>
    k === "mono"
      ? `<g transform="translate(${fmt(x - MARK_MIN)} ${fmt(y - MARK_MIN)})"><path fill="${tone.mono.a}" fill-rule="evenodd" d="${monoD}"/></g>`
      : `<g transform="translate(${fmt(x - MARK_MIN)} ${fmt(y - MARK_MIN)})"><path fill="${tone[k].a}" fill-rule="evenodd" d="${m.amber}"/><path fill="${tone[k].w}" fill-rule="evenodd" d="${m.white}"/></g>`;
  const wordG = (k, x, y) => `<g transform="translate(0 0)"><path fill="${tone[k].t}" fill-rule="evenodd" d="${wordPath(x, y)}"/></g>`;

  const out = {};
  const hW = P + MARK_SIZE + markGap + wordW + P;
  const hH = P + MARK_SIZE + P;
  const sW = Math.max(MARK_SIZE, wordW) + 2 * P;
  const sH = P + MARK_SIZE + markGap + capH + P;
  const wW = wordW + 2 * P;
  const wH = capH + 2 * P;
  for (const k of ["dark", "light", "mono"]) {
    out[`lockup-horizontal-${k}.svg`] = svg(hW, hH, `Crosscut horizontal lockup (${k})`, markG(k, P, P) + wordG(k, P + MARK_SIZE + markGap, P + (MARK_SIZE - capH) / 2));
    out[`lockup-stacked-${k}.svg`] = svg(sW, sH, `Crosscut stacked lockup (${k})`, markG(k, (sW - MARK_SIZE) / 2, P) + wordG(k, (sW - wordW) / 2, P + MARK_SIZE + markGap));
    out[`wordmark-${k}.svg`] = svg(wW, wH, `Crosscut wordmark (${k})`, wordG(k, P, P));
  }
  return out;
}
