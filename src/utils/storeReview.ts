const REVIEW_META_KEY = "crosscut_review_meta";
const DAY_MS = 86_400_000;
const MIN_GAP_DAYS = 30;
const MAX_PER_365_DAYS = 3;

export interface StoreReviewMeta {
  promptTimestamps: number[];
}

export interface StoreReviewContext {
  event: "BOT_WIN" | "DAILY_COMPLETE" | "LOSS" | "COLD_START";
  totalWins: number;
  dailyFrames: number;
  nowMs?: number;
}

export function sanitizeStoreReviewMeta(raw: unknown): StoreReviewMeta {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { promptTimestamps: [] };
  }
  const ts = (raw as { promptTimestamps?: unknown }).promptTimestamps;
  if (!Array.isArray(ts)) return { promptTimestamps: [] };
  return {
    promptTimestamps: ts
      .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0)
      .slice(-10),
  };
}

/**
 * Apple StoreKit SKStoreReviewController / AppStore.requestReview kurallari:
 * - Ilk acilista, maglubiyette veya yarida birakmada ASLA acilmaz.
 * - Yalnızca 3+ bot galibiyetinde veya >=1 kareli Gunun Kadraji tamamlanmasinda tetiklenir.
 * - Yilda 3 gosterim / en az 30 gun ara korumasi uygular.
 */
export function shouldTriggerStoreReview(meta: StoreReviewMeta, ctx: StoreReviewContext): boolean {
  if (ctx.event === "LOSS" || ctx.event === "COLD_START") return false;
  const eligible =
    (ctx.event === "BOT_WIN" && ctx.totalWins >= 3) ||
    (ctx.event === "DAILY_COMPLETE" && ctx.dailyFrames >= 1);
  if (!eligible) return false;

  const now = ctx.nowMs ?? Date.now();
  const recentYear = meta.promptTimestamps.filter((t) => now - t < 365 * DAY_MS);
  if (recentYear.length >= MAX_PER_365_DAYS) return false;

  const last = recentYear[recentYear.length - 1];
  if (last !== undefined && now - last < MIN_GAP_DAYS * DAY_MS) return false;

  return true;
}

let pendingTimer: ReturnType<typeof setTimeout> | null = null;

export function cancelPendingStoreReview(): void {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
}

export function requestSmartStoreReview(ctx: StoreReviewContext): void {
  if (process.env.NEXT_PUBLIC_APP_TARGET === "web") return;
  if (typeof window === "undefined") return;

  try {
    const cap = (window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: { CrosscutNative?: { requestReview?: () => Promise<unknown> } };
      };
    }).Capacitor;
    if (!cap?.isNativePlatform?.() || !cap.Plugins?.CrosscutNative?.requestReview) return;

    const now = ctx.nowMs ?? Date.now();
    const saved = sanitizeStoreReviewMeta(JSON.parse(localStorage.getItem(REVIEW_META_KEY) || "{}"));
    if (!shouldTriggerStoreReview(saved, { ...ctx, nowMs: now })) return;

    cancelPendingStoreReview();
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      const latest = sanitizeStoreReviewMeta(JSON.parse(localStorage.getItem(REVIEW_META_KEY) || "{}"));
      const fireNow = Date.now();
      if (!shouldTriggerStoreReview(latest, { ...ctx, nowMs: fireNow })) return;
      const updated: StoreReviewMeta = {
        promptTimestamps: [...latest.promptTimestamps.filter((t) => fireNow - t < 365 * DAY_MS), fireNow],
      };
      try {
        localStorage.setItem(REVIEW_META_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage failures
      }
      void cap.Plugins?.CrosscutNative?.requestReview?.().catch(() => {});
    }, 1500);
  } catch {
    // non-fatal native guard
  }
}
