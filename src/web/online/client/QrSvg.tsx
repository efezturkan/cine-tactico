"use client";
import React, { useMemo } from "react";

/**
 * Sıfır harici bağımlılıklı ISO/IEC 18004 QR Kod üretici (Sürüm 4-L: 33×33, 78 bayta kadar Byte modu).
 * Oda davet bağlantıları tarayıcı içinde yerel SVG olarak üretilir; dış ağ isteği yapmaz.
 */
const SIZE = 33;
const DATA_CW = 80;
const ECC_CW = 20;

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(deg: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < deg; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

const GEN_20 = rsGenerator(ECC_CW);

function rsEncode(data: Uint8Array): Uint8Array {
  const buf = new Uint8Array(DATA_CW + ECC_CW);
  buf.set(data, 0);
  for (let i = 0; i < DATA_CW; i++) {
    const coef = buf[i];
    if (coef !== 0) {
      for (let j = 0; j < GEN_20.length; j++) {
        buf[i + j] ^= gfMul(GEN_20[j], coef);
      }
    }
  }
  return buf.slice(DATA_CW);
}

function encodeCodewords(text: string): Uint8Array {
  const raw = new TextEncoder().encode(text).slice(0, 78);
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte modu
  pushBits(raw.length, 8);
  for (let i = 0; i < raw.length; i++) pushBits(raw[i], 8);
  const maxBits = DATA_CW * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const out = new Uint8Array(DATA_CW);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let k = 0; k < 8; k++) b = (b << 1) | bits[i * 8 + k];
    out[i] = b;
  }
  let padIdx = bits.length / 8;
  for (let toggle = 0; padIdx < DATA_CW; padIdx++, toggle ^= 1) {
    out[padIdx] = toggle === 0 ? 0xec : 0x11;
  }
  const ecc = rsEncode(out);
  const full = new Uint8Array(DATA_CW + ECC_CW);
  full.set(out, 0);
  full.set(ecc, DATA_CW);
  return full;
}

function bchFormat(mask: number): number {
  const data = (0b01 << 3) | mask; // ECC L (01) + mask
  let d = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((d >> i) & 1) d ^= poly << (i - 10);
  }
  return ((data << 10) | d) ^ 0x5412;
}

const MASK_FNS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

export function encodeQrMatrix(text: string): boolean[][] {
  const grid: (boolean | null)[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const reserved: boolean[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));

  const setMod = (r: number, c: number, dark: boolean) => {
    grid[r][c] = dark;
    reserved[r][c] = true;
  };

  const placeFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) continue;
        const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inBox &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setMod(r, c, dark);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, SIZE - 7);
  placeFinder(SIZE - 7, 0);

  // Hizalama deseni (Sürüm 4: merkez 26,26)
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      setMod(26 + dr, 26 + dc, dark);
    }
  }

  // Zamanlama desenleri
  for (let i = 8; i < SIZE - 8; i++) {
    if (!reserved[6][i]) setMod(6, i, i % 2 === 0);
    if (!reserved[i][6]) setMod(i, 6, i % 2 === 0);
  }
  setMod(4 * 4 + 9, 8, true); // karanlık modül (25, 8)

  // Format bilgi alanlarını rezerve et
  for (let i = 0; i <= 8; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) reserved[8][SIZE - 1 - i] = true;
  for (let i = 0; i < 7; i++) reserved[SIZE - 1 - i][8] = true;

  const codewords = encodeCodewords(text);
  let bitIdx = 0;
  let dir = -1;
  for (let col = SIZE - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < SIZE; step++) {
      const r = dir === -1 ? SIZE - 1 - step : step;
      for (const dc of [0, -1]) {
        const c = col + dc;
        if (!reserved[r][c]) {
          const byte = codewords[bitIdx >> 3] ?? 0;
          const bit = (byte >> (7 - (bitIdx & 7))) & 1;
          grid[r][c] = bit === 1;
          bitIdx++;
        }
      }
    }
    dir = -dir;
  }

  // En düşük görsel karmaşa maskesini seç
  let bestMask = 0;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const fn = MASK_FNS[m];
    let darkCount = 0;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const val = reserved[r][c] ? Boolean(grid[r][c]) : Boolean(grid[r][c]) !== fn(r, c);
        if (val) darkCount++;
      }
    }
    const ratioPenalty = Math.abs((darkCount * 100) / (SIZE * SIZE) - 50);
    if (ratioPenalty < bestScore) {
      bestScore = ratioPenalty;
      bestMask = m;
    }
  }

  const out: boolean[][] = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (__, c) =>
      reserved[r][c] ? Boolean(grid[r][c]) : Boolean(grid[r][c]) !== MASK_FNS[bestMask](r, c)
    )
  );

  // Format bilgisini yaz
  const fmt = bchFormat(bestMask);
  for (let i = 0; i <= 5; i++) out[8][i] = ((fmt >> (14 - i)) & 1) === 1;
  out[8][7] = ((fmt >> 8) & 1) === 1;
  out[8][8] = ((fmt >> 7) & 1) === 1;
  out[7][8] = ((fmt >> 6) & 1) === 1;
  for (let i = 0; i <= 5; i++) out[5 - i][8] = ((fmt >> i) & 1) === 1;
  for (let i = 0; i <= 6; i++) out[SIZE - 1 - i][8] = ((fmt >> (14 - i)) & 1) === 1;
  for (let i = 0; i <= 7; i++) out[8][SIZE - 8 + i] = ((fmt >> (7 - i)) & 1) === 1;

  return out;
}

export function QrSvg({ value, size = 128, label }: { value: string; size?: number; label?: string }) {
  const path = useMemo(() => {
    const matrix = encodeQrMatrix(value);
    const cmds: string[] = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (matrix[r][c]) cmds.push(`M${c},${r}h1v1h-1z`);
      }
    }
    return cmds.join("");
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-2 -2 ${SIZE + 4} ${SIZE + 4}`}
      role="img"
      aria-label={label ?? "QR"}
      shapeRendering="crispEdges"
      className="rounded-xl bg-fg p-1.5 shadow-inner"
    >
      <rect x={-2} y={-2} width={SIZE + 4} height={SIZE + 4} fill="rgb(var(--c-fg))" />
      <path d={path} fill="rgb(var(--c-canvas))" />
    </svg>
  );
}
