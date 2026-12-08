import type { RenderedDailyCard } from "./dailyCardCanvas";
import { MODE_EN, MODE_TR, MONTHS_EN, MONTHS_TR, type YearSummary } from "./year";

/** Sinefil Yılı kartı (PNG, 1080x1350). Düz siyah, tek vurgu, 12 aylık çubuklar. Film ve rakip adı yok; çevrimdışı çalışır. */
export async function renderYearCard(s: YearSummary, opts: { shareUrl: string; locale: "tr" | "en" }): Promise<RenderedDailyCard> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  const SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif";
  const en = opts.locale === "en";
  const margin = 96;
  const maxW = width - margin * 2;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "left";
  ctx.fillStyle = "#98989D";
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText("Crosscut", margin, 130, maxW);
  ctx.fillStyle = "#F5F5F7";
  ctx.font = `700 76px ${SANS}`;
  ctx.fillText(en ? `Cinephile Year ${s.year}` : `Sinefil Yılı ${s.year}`, margin, 230, maxW);

  ctx.fillStyle = "#FF9F0A";
  ctx.font = `700 190px ${SANS}`;
  ctx.fillText(String(s.matches), margin, 450, maxW);
  ctx.fillStyle = "#98989D";
  ctx.font = `600 34px ${SANS}`;
  ctx.fillText(en ? "matches" : "maç", margin, 500, maxW);

  const rows: [string, string][] = [
    [en ? "Wins" : "Galibiyet", `${s.wins}  ·  ${s.winRate}%`],
    [en ? "Best streak" : "En uzun seri", String(s.bestStreak)],
    [en ? "Favorite mode" : "En çok oynanan mod", (en ? MODE_EN : MODE_TR)[s.favoriteMode]],
    [en ? "Busiest month" : "En yoğun ay", (en ? MONTHS_EN : MONTHS_TR)[s.busiestMonth]],
  ];
  if (s.avgSeconds !== null) rows.push([en ? "Answer speed" : "Cevap hızı", `${s.avgSeconds.toFixed(1)} ${en ? "s" : "sn"}`]);
  let y = 590;
  for (const [k, v] of rows) {
    ctx.fillStyle = "#98989D";
    ctx.font = `600 32px ${SANS}`;
    ctx.textAlign = "left";
    ctx.fillText(k, margin, y, maxW / 2);
    ctx.fillStyle = "#F5F5F7";
    ctx.font = `700 38px ${SANS}`;
    ctx.textAlign = "right";
    ctx.fillText(v, width - margin, y, maxW / 2);
    y += 64;
  }

  // 12 aylık çubuklar
  const chartTop = 960;
  const chartH = 200;
  const gap = 14;
  const bw = (maxW - gap * 11) / 12;
  const peak = Math.max(1, ...s.perMonth);
  s.perMonth.forEach((n, i) => {
    const h = Math.max(6, Math.round((n / peak) * chartH));
    ctx.fillStyle = i === s.busiestMonth ? "#FF9F0A" : "#2C2C2E";
    ctx.beginPath();
    ctx.roundRect(margin + i * (bw + gap), chartTop + chartH - h, bw, h, 8);
    ctx.fill();
  });
  ctx.textAlign = "left";
  ctx.fillStyle = "#98989D";
  ctx.font = `600 26px ${SANS}`;
  ctx.fillText(opts.shareUrl.replace(/^https?:\/\//, ""), margin, 1260, maxW);

  const dataUrl = canvas.toDataURL("image/png");
  const base64 = dataUrl.split(",")[1] || "";
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG blob failed"))), "image/png");
  });
  return { blob, base64, dataUrl, filename: `crosscut-year-${s.year}.png`, width, height };
}
