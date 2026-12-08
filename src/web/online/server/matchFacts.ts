/**
 * Biten maçın başarım olguları. Yalnız sunucu durumundan (kazanan, bitiş nedeni, sunucu sayaçları, rövanş tablosu)
 * türetilir; istemci hiçbir şey bildirmez. Sayaç yoksa (eski maç) ilgili olgu "yok" sayılır, uydurulmaz.
 */
import type { DerivedMatchFacts } from "../../../core/progression";
import { h2hFor, type MatchState } from "./engine";

type Side = "X" | "O";

/** Gerçekten oynanarak karar verilen bitişler. Terk, zaman aşımı ve çıkmaz bu olguları vermez. */
const PLAYED_OUT = new Set(["line", "golden_reel", "foto"]);

export function deriveMatchFacts(m: MatchState, side: Side): DerivedMatchFacts {
  if (m.winner !== side || !m.endedBy) return {};
  const played = PLAYED_OUT.has(m.endedBy);
  const st = m.stats;
  const facts: DerivedMatchFacts = {};
  if (m.endedBy === "line" && st && st.miss[side] === 0) facts.flawless = true;
  if (m.endedBy === "foto" && m.decidedByFotoFinish) facts.foto = true;
  if (played && st && st.deficit[side] >= 2) facts.comeback = true;
  if (m.endedBy === "golden_reel") facts.goldenCells = 1;
  if (st?.lastSecondBy === side) facts.lastSecond = true;
  if (m.h2h) {
    const t = h2hFor(m, side);
    // Aynı rövanş serisinde fark 2'nin altına inip yeniden 2'ye çıkarsa ikinci kez verilmez (`awardedBy` seride tek seferlik kilitler)
    if (t.me >= 2 && t.me - t.opp === 2 && !m.h2h.awardedBy?.[m.auth[side]]) {
      facts.rematchSeriesWonBy2 = true;
    }
  }
  return facts;
}

export function deriveBothFacts(m: MatchState): { X: DerivedMatchFacts; O: DerivedMatchFacts } {
  return { X: deriveMatchFacts(m, "X"), O: deriveMatchFacts(m, "O") };
}
