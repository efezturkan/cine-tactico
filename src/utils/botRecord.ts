"use client";

/** Oyuncunun her botla olan galibiyet / mağlubiyet / beraberlik kaydı (yalnızca cihazda). */
export interface BotRecord {
  w: number;
  l: number;
  d: number;
}

const STORAGE_KEY = "crosscut_bot_records";

export type BotRecordBook = Record<string, BotRecord>;

const FORBIDDEN_RECORD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** v1.0 → v1.0.1 bot yeniden adlandırma eşlemesi: mevcut oyuncuların W/L/D rekorları korunur. */
const LEGACY_BOT_NAME_MAP: Record<string, string> = {
  PatlamisMisirci: "PatlamışMısırcı",
  PopcornCanavari: "MısırCanavarı",
  NolanZihni: "ZamanBükücü",
  AltinMakaraAvcisi: "AltınMakaraAvcısı",
  DuneSeyyahi: "ÇölSeyyahı",
  FincherDedektif: "NoirDedektif",
  TarantinoKult: "KasetKültü",
  BesYildizEfsanesi: "BeşYıldızEfsanesi",
  ScorseseAilesi: "KlaketUstası",
  KubrickBakisli: "KadrajBakışlı",
};

/** Depodan gelen ham metni güvenle çözer: bozuk, eksik ya da tuhaf veri boş kayda döner. */
export function parseBotRecords(raw: string | null): BotRecordBook {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), 99999) : 0);
    const book: BotRecordBook = {};
    for (const [rawName, rec] of Object.entries(parsed as Record<string, Partial<BotRecord> | null>)) {
      if (FORBIDDEN_RECORD_KEYS.has(rawName) || rawName.length === 0 || rawName.length > 80) continue;
      if (!rec || typeof rec !== "object" || Array.isArray(rec)) continue;
      const name = Object.prototype.hasOwnProperty.call(LEGACY_BOT_NAME_MAP, rawName)
        ? LEGACY_BOT_NAME_MAP[rawName]
        : rawName;
      const prev = Object.prototype.hasOwnProperty.call(book, name) ? book[name] : { w: 0, l: 0, d: 0 };
      book[name] = {
        w: Math.min(prev.w + n(rec.w), 99999),
        l: Math.min(prev.l + n(rec.l), 99999),
        d: Math.min(prev.d + n(rec.d), 99999),
      };
    }
    return book;
  } catch {
    return {};
  }
}

export function readBotRecords(): BotRecordBook {
  if (typeof window === "undefined") return {};
  try {
    return parseBotRecords(localStorage.getItem(STORAGE_KEY));
  } catch {
    return {};
  }
}

export function applyBotResult(book: BotRecordBook, botName: string, outcome: "W" | "L" | "D"): BotRecordBook {
  if (FORBIDDEN_RECORD_KEYS.has(botName)) return book;
  const cur = Object.prototype.hasOwnProperty.call(book, botName) ? book[botName] : { w: 0, l: 0, d: 0 };
  const next: BotRecord = {
    w: cur.w + (outcome === "W" ? 1 : 0),
    l: cur.l + (outcome === "L" ? 1 : 0),
    d: cur.d + (outcome === "D" ? 1 : 0),
  };
  return { ...book, [botName]: next };
}

export function recordBotResult(botName: string, outcome: "W" | "L" | "D"): BotRecordBook {
  const next = applyBotResult(readBotRecords(), botName, outcome);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Depolama yoksa kayıt yalnızca bu oturumda tutulamaz
  }
  return next;
}
