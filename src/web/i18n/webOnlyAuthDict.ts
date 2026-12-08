/**
 * Yalnızca Web (`NEXT_PUBLIC_APP_TARGET === "web"`) derlemesine giren Google kimlik metinleri.
 * iOS paketinde Apple 4.8 gereği tree-shake edilir.
 */
export const WEB_GOOGLE_DICT = {
  tr: {
    googleFail: "Google girişi tamamlanamadı.",
    googleCancelFallback: "Google bağlantısı tamamlanamadı. Misafir hesabınla devam edebilirsin.",
    linkGoogle: "Google ile Bağla",
    continueGoogle: "Google ile Devam Et",
  },
  en: {
    googleFail: "Could not complete Google sign-in.",
    googleCancelFallback: "Google sign-in could not be completed. Guest play continues.",
    linkGoogle: "Link Google",
    continueGoogle: "Continue with Google",
  },
} as const;
