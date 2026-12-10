// Dokunsal geri bildirim: iOS/Android'de Capacitor Haptics (Taptic Engine), tarayıcıda Vibration API.
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

type Step = () => Promise<void>;

function hapticAllowed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem("crosscut_haptic") !== "0";
  } catch {
    // Depolama kapalıysa (özel gezinme) varsayılan: açık.
    return true;
  }
}

export function setHapticEnabled(enabled: boolean): void {
  try {
    localStorage.setItem("crosscut_haptic", enabled ? "1" : "0");
  } catch {
    // Depolama kapalıysa tercih bu oturumla sınırlı kalır; oyun etkilenmez.
  }
}

const impact = (style: ImpactStyle): Step => () => Haptics.impact({ style });
const notify = (type: NotificationType): Step => () => Haptics.notification({ type });

let reported = false;
function reportOnce(error: unknown): void {
  // Titreşim oyunun parçası değildir, ama sessizce yutulmaz: bir kez uyarı yazılır.
  if (reported) return;
  reported = true;
  console.warn("[haptics] native çağrı başarısız oldu; titreşim bu oturumda sessiz kalabilir", error);
}

/**
 * Yerel platformda sırayla Capacitor adımlarını, web'de tek bir titreşim desenini çalıştırır.
 * Web'de `navigator.vibrate` özelliği platform kontrolüyle seçilir; çağrı istisna fırlatmaz.
 */
async function play(steps: Step[], webPattern: number | number[]): Promise<void> {
  if (!hapticAllowed()) return;
  if (Capacitor.isNativePlatform()) {
    try {
      for (let i = 0; i < steps.length; i++) {
        if (i > 0) await new Promise((r) => setTimeout(r, 60));
        await steps[i]();
      }
    } catch (error) {
      reportOnce(error);
    }
    return;
  }
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    // Tarayıcı, kullanıcı sayfaya dokunmadan titreşimi engeller ve konsola hata yazar: önce bir dokunuş beklenir.
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (ua && !ua.hasBeenActive) return;
    navigator.vibrate(webPattern);
  }
}

export const haptic = {
  light: () => play([impact(ImpactStyle.Light)], 10),
  medium: () => play([impact(ImpactStyle.Medium)], 35),
  success: () => play([notify(NotificationType.Success)], [20, 40, 30]),
  error: () => play([notify(NotificationType.Error)], [60, 30, 60]),
  victory: () =>
    play(
      [impact(ImpactStyle.Light), impact(ImpactStyle.Light), notify(NotificationType.Success), impact(ImpactStyle.Heavy)],
      [20, 45, 20, 45, 90]
    ),
  /** Seviye atlama: onay vuruşu, ardından tek orta darbe (sesle aynı karede başlar). */
  levelUp: () => play([notify(NotificationType.Success), impact(ImpactStyle.Medium)], [20, 40, 30, 70, 40]),
  /** Mağazada satın alma: damga gibi tek orta darbe. */
  purchase: () => play([impact(ImpactStyle.Medium)], 30),
  photoFinish: () => play([impact(ImpactStyle.Light), impact(ImpactStyle.Medium)], [25, 65, 35]),
  cellSelect: () => haptic.light(),
  wrong: () => play([impact(ImpactStyle.Light), impact(ImpactStyle.Light)], [20, 30, 20]),
  kesin: () => haptic.medium(),
  /** Düello kaybı (brand-tokens duelLose): orta, sakin tek darbe. */
  loss: () => play([impact(ImpactStyle.Medium)], 45),
  tick: () => play([impact(ImpactStyle.Light)], 5),
  /** Kaydırıcı adımı (iOS seçim titreşimi). Web'de bilerek no-op: tarayıcı titreşimi bu incelikte değildir. */
  selection: async (): Promise<void> => {
    if (!hapticAllowed() || !Capacitor.isNativePlatform()) return;
    try {
      await Haptics.selectionStart();
      await Haptics.selectionChanged();
      await Haptics.selectionEnd();
    } catch (error) {
      reportOnce(error);
    }
  },
};
