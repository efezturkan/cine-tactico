"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Mail, Check, Copy, LogOut, Trash2, AlertTriangle, ArrowRight } from "lucide-react";
import { validateHandle } from "../shared/handle";
import type { ClaimSwitchCandidate, IdentityPlayer } from "../shared/protocol";
import { isNativeApp } from "./secureStorage";
import {
  checkHandle,
  confirmAccountSwitch,
  deleteIdentityAccount,
  ensureSession,
  revokeIdentitySession,
  setHandle,
  signInWithAppleNative,
  startEmailOtp,
  verifyEmailOtp,
} from "./identityClient";

interface AccountClaimCardProps {
  isEn: boolean;
  player: IdentityPlayer | null;
  localMatches: number;
  emailOtpEnabled?: boolean;
  onPlayerLinked: (p: IdentityPlayer, mode: "linked" | "signed_in" | "switched") => void;
  onSignedOut: () => void;
  onAccountDeleted: () => Promise<void>;
}

function mapOtpError(err: unknown, isEn: boolean): string {
  const code = err instanceof Error ? err.message : "";
  switch (code) {
    case "bad-email":
      return isEn ? "Enter a valid email address." : "Geçerli bir e-posta adresi gir.";
    case "cooldown":
      return isEn ? "Wait 60 seconds before requesting another code." : "Yeni kod istemeden önce 60 saniye bekle.";
    case "rate":
      return isEn ? "Too many attempts. Try again shortly." : "Çok fazla deneme. Kısa süre sonra tekrar dene.";
    case "expired":
      return isEn ? "Code expired. Request a new code." : "Kodun süresi doldu. Yeni kod iste.";
    case "locked":
      return isEn ? "Too many wrong codes. Request a new code." : "5 hatalı deneme oldu. Yeni kod iste.";
    case "bad-code":
      return isEn ? "Incorrect 6-digit code." : "6 haneli kod hatalı.";
    case "EMAIL_NOT_CONFIGURED":
    case "EMAIL_UNAVAILABLE":
      return isEn ? "Email delivery is temporarily unavailable." : "E-posta servisi geçici olarak kullanılamıyor.";
    default:
      return isEn ? "Connection error. Offline play still works." : "Bağlantı kurulamadı. Çevrimdışı oyun devam eder.";
  }
}

export function AccountClaimCard({
  isEn,
  player,
  localMatches,
  emailOtpEnabled = false,
  onPlayerLinked,
  onSignedOut,
  onAccountDeleted,
}: AccountClaimCardProps) {
  const native = isNativeApp();
  const isVerified = player?.accountTier === "verified";

  const [step, setStep] = useState<"idle" | "email" | "code">("idle");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Senaryo 3: Mevcut hesap bulundu + cihazda misafir ilerlemesi var
  const [switchPrompt, setSwitchPrompt] = useState<{
    provider: "email" | "apple";
    switchToken: string;
    existing: ClaimSwitchCandidate;
  } | null>(null);

  // Doğrulanmış hesap görünümü durumları
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleDraft, setHandleDraft] = useState(player?.handle ?? "");
  const [handleMsg, setHandleMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (player?.handle) setHandleDraft(player.handle);
  }, [player?.handle]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    if (!editingHandle || !player) return;
    const clean = handleDraft.trim().replace(/^@+/, "");
    if (!clean || clean === player.handle) {
      setHandleMsg(null);
      return;
    }
    const v = validateHandle(clean);
    if (!v.ok) {
      setHandleMsg({
        ok: false,
        text: isEn ? "3–18 ASCII chars (A-Z, 0-9, _ .)" : "3–18 ASCII karakter (A-Z, 0-9, _ .)",
      });
      return;
    }
    const t = setTimeout(() => {
      checkHandle(v.handle)
        .then((r) =>
          setHandleMsg({
            ok: r.available,
            text: r.available ? (isEn ? "Available" : "Uygun") : isEn ? "Already taken" : "Bu isim alınmış",
          })
        )
        .catch(() => {});
    }, 220);
    return () => clearTimeout(t);
  }, [handleDraft, editingHandle, player, isEn]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await startEmailOtp(email.trim(), isEn ? "en" : "tr");
      setCooldown(res.cooldownSec || 60);
      setStep("code");
    } catch (err) {
      setErrMsg(mapOtpError(err, isEn));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await verifyEmailOtp(email.trim(), code.trim(), localMatches);
      if (res.status === "confirm_switch") {
        setSwitchPrompt({ provider: "email", switchToken: res.switchToken, existing: res.existingPlayer });
        return;
      }
      setStep("idle");
      setCode("");
      onPlayerLinked(res.player, res.status === "linked" ? "linked" : "signed_in");
    } catch (err) {
      setErrMsg(mapOtpError(err, isEn));
    } finally {
      setBusy(false);
    }
  };

  const handleAppleSignIn = async () => {
    if (busy) return;
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await signInWithAppleNative(localMatches);
      if (res.status === "confirm_switch") {
        setSwitchPrompt({ provider: "apple", switchToken: res.switchToken, existing: res.existingPlayer });
        return;
      }
      setStep("idle");
      onPlayerLinked(res.player, res.status === "linked" ? "linked" : "signed_in");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (!/cancel|1001/i.test(msg)) {
        setErrMsg(
          isEn
            ? "Sign in with Apple unavailable right now. Use Email Code instead."
            : "Apple ile giriş şu an kullanılamıyor. E-posta Kodu ile devam edebilirsin."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  // Senaryo 3 Onay Kartı
  if (switchPrompt) {
    return (
      <div
        data-testid="claim-switch-confirm-card"
        className="mb-3 rounded-xl bg-[#14171D] border border-[#D9A441]/55 p-3.5 text-left space-y-2.5"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-[#D9A441] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-serif font-bold text-[#F1EEE7]">
              {isEn
                ? `Existing account found (@${switchPrompt.existing.handle})`
                : `Mevcut hesabın bulundu (@${switchPrompt.existing.handle})`}
            </p>
            <p className="text-[11px] text-[#A5A8B0] mt-1 leading-snug">
              {isEn
                ? `Loading your cloud account (${switchPrompt.existing.careerMatches} matches) will replace ${localMatches} local guest matches on this device.`
                : `Bu cihazdaki ${localMatches} misafir maçı yerine kayıtlı hesabın (${switchPrompt.existing.careerMatches} maç) yüklenecek.`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            data-testid="claim-switch-confirm-btn"
            onClick={async () => {
              setBusy(true);
              try {
                const res = await confirmAccountSwitch(switchPrompt.provider, switchPrompt.switchToken);
                if (res.status !== "confirm_switch") {
                  setSwitchPrompt(null);
                  setStep("idle");
                  onPlayerLinked(res.player, "switched");
                }
              } catch (err) {
                setErrMsg(mapOtpError(err, isEn));
              } finally {
                setBusy(false);
              }
            }}
            className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold"
          >
            {isEn ? `Switch to @${switchPrompt.existing.handle}` : `Hesabıma Geç (@${switchPrompt.existing.handle})`}
          </button>
          <button
            type="button"
            disabled={busy}
            data-testid="claim-switch-cancel-btn"
            onClick={() => {
              setSwitchPrompt(null);
              setStep("idle");
            }}
            className="min-h-[40px] px-3 rounded-lg bg-white/5 border border-white/15 text-xs text-[#E8E6E1]"
          >
            {isEn ? "Cancel" : "Vazgeç"}
          </button>
        </div>
        {errMsg && <p className="text-[11px] text-[#E5484D] mt-2">{errMsg}</p>}
      </div>
    );
  }

  // Sahiplenilmiş Hesap (veya E-posta OTP kapalıyken aktif Neon misafir kimliği) Görünümü
  if ((isVerified || !emailOtpEnabled) && player) {
    return (
      <div
        data-testid="claimed-identity-card"
        className="mb-3 rounded-xl bg-[#14171D] border border-[#D9A441]/35 p-3.5 text-left space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck className="w-4 h-4 text-[#8EBB70] shrink-0" />
            <span className="text-xs font-serif font-bold text-[#F1EEE7] truncate">@{player.handle}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(player.publicCode).catch(() => {});
              setCopiedCode(true);
              setTimeout(() => setCopiedCode(false), 1500);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0B0D12] border border-white/10 text-[10px] font-mono text-[#D9A441] shrink-0"
          >
            <span>#{player.publicCode}</span>
            {copiedCode ? <Check className="w-3 h-3 text-[#8EBB70]" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>

        {editingHandle ? (
          <div className="space-y-1.5">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={handleDraft}
                onChange={(e) => setHandleDraft(e.target.value)}
                maxLength={18}
                className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-[#0B0D12] border border-[#D9A441]/50 text-base sm:text-xs font-mono text-[#F1EEE7] focus:outline-none"
              />
              <button
                type="button"
                disabled={busy || handleMsg?.ok === false}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const r = await setHandle(handleDraft);
                    if (r.ok && r.player) {
                      onPlayerLinked(r.player, "signed_in");
                      setEditingHandle(false);
                    } else {
                      setHandleMsg({ ok: false, text: isEn ? "Could not update" : "Güncellenemedi" });
                    }
                  } catch (err) {
                    setHandleMsg({ ok: false, text: mapOtpError(err, isEn) });
                  } finally {
                    setBusy(false);
                  }
                }}
                className="h-9 px-3 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold"
              >
                {isEn ? "Save" : "Kaydet"}
              </button>
              <button
                type="button"
                onClick={() => setEditingHandle(false)}
                className="h-9 px-2.5 rounded-lg bg-white/5 text-xs text-[#8A8F9A]"
              >
                {isEn ? "Cancel" : "İptal"}
              </button>
            </div>
            {handleMsg && (
              <p className={`text-[11px] ${handleMsg.ok ? "text-[#8EBB70]" : "text-[#E5484D]"}`}>
                {handleMsg.text}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/5 text-[11px]">
            <button
              type="button"
              onClick={() => setEditingHandle(true)}
              className="text-[#D9A441] hover:underline font-medium"
            >
              {isEn ? "Change @handle" : "@handle değiştir"}
            </button>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={busy}
                data-testid="claim-signout-btn"
                onClick={async () => {
                  setBusy(true);
                  try {
                    await revokeIdentitySession().catch(() => {});
                    onSignedOut();
                  } finally {
                    setBusy(false);
                  }
                }}
                className="inline-flex items-center gap-1 text-[#8A8F9A] hover:text-[#E8E6E1]"
              >
                <LogOut className="w-3 h-3" />
                <span>{isEn ? "Sign out" : "Çıkış Yap"}</span>
              </button>
              {!confirmDelete ? (
                <button
                  type="button"
                  data-testid="claim-delete-start-btn"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1 text-[#E5484D]/85 hover:text-[#E5484D]"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{isEn ? "Delete account" : "Hesabı Sil"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  data-testid="claim-delete-confirm-btn"
                  onClick={async () => {
                    setBusy(true);
                    setErrMsg(null);
                    try {
                      await deleteIdentityAccount();
                      await onAccountDeleted();
                    } catch (err) {
                      setErrMsg(mapOtpError(err, isEn));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="px-2 py-0.5 rounded bg-[#E5484D] text-white font-bold"
                >
                  {isEn ? "Confirm permanent delete" : "Kalıcı Silmeyi Onayla"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Misafir -> Yumuşak Hesap Sahiplenme Kartı (Sıfır duvar, 10 sn akış)
  return (
    <div
      data-testid="account-claim-card"
      className="mb-3 rounded-xl bg-[#14171D] border border-white/10 p-3.5 text-left space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-serif font-bold text-[#F1EEE7]">
            {isEn ? "Keep your progress" : "İlerlemeni kaybetme"}
          </p>
          <p className="text-[11px] text-[#8A8F9A] mt-0.5 leading-snug">
            {isEn
              ? "Claim your account in 10s to sync across Web & iPhone."
              : "Hesabını 10 saniyede bağla; Web ve iPhone'da aynı kimlikle devam et."}
          </p>
        </div>
        {step === "idle" && !native && (
          <button
            type="button"
            disabled={busy}
            data-testid="claim-open-email-btn"
            onClick={async () => {
              if (emailOtpEnabled) {
                setStep("email");
                return;
              }
              setBusy(true);
              setErrMsg(null);
              try {
                const res = await ensureSession();
                onPlayerLinked(res.player, "linked");
              } catch (err) {
                setErrMsg(mapOtpError(err, isEn));
              } finally {
                setBusy(false);
              }
            }}
            className="min-h-[44px] px-3.5 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold inline-flex items-center gap-1 shrink-0"
          >
            <span>{busy ? "..." : isEn ? "Claim" : "Sahiplen"}</span>
            {!busy && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {step === "idle" && native && (
        <div className="flex flex-col gap-2 pt-0.5">
          <button
            type="button"
            disabled={busy}
            data-testid="claim-apple-btn"
            onClick={handleAppleSignIn}
            className="w-full min-h-[42px] px-3 rounded-lg bg-[#F1EEE7] text-[#0B0D12] text-xs font-bold inline-flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 170 170" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
              <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.14-8.04-9.36-17.27-12.66-27.68C18.42 106.7 16.77 95.88 16.77 85.39c0-12.14 3.04-22.43 9.13-30.86 6.08-8.43 13.92-12.83 23.51-13.19 4.71 0 10.22 1.43 16.54 4.3 6.31 2.86 10.38 4.33 12.2 4.39 1.49 0 5.95-1.69 13.37-5.06 7.42-3.36 13.68-4.76 18.78-4.2 13.87 1.12 24.3 6.62 31.29 16.49-12.41 7.52-18.49 18.08-18.26 31.66.23 10.56 4.07 19.34 11.53 26.35 5.14 4.88 11.02 8.05 17.64 9.52-1.42 4.13-2.92 7.99-4.5 11.59zm-31.96-116.5c0 8.21-3.01 15.89-9.03 23.03-7.25 8.48-16.01 13.37-25.51 12.6-.13-.95-.2-1.96-.2-3.02 0-7.88 3.44-16.32 9.55-23.22 3.05-3.49 6.93-6.4 11.63-8.71 4.7-2.31 9.14-3.59 13.32-3.83.16 1.07.24 2.13.24 3.15z" />
            </svg>
            <span>{isEn ? "Continue with Apple" : "Apple ile Devam Et"}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            data-testid="claim-open-email-btn"
            onClick={() => setStep("email")}
            className="w-full min-h-[38px] px-3 rounded-lg bg-white/5 border border-white/10 text-xs font-semibold text-[#E8E6E1] inline-flex items-center justify-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5 text-[#D9A441]" />
            <span>{isEn ? "Continue with 6-digit Email Code" : "6 Haneli E-posta Kodu ile Devam Et"}</span>
          </button>
        </div>
      )}

      {step === "email" && (
        <form onSubmit={handleSendOtp} className="space-y-2">
          <div className="flex gap-1.5">
            <input
              type="email"
              required
              data-testid="claim-email-input"
              placeholder={isEn ? "you@example.com" : "ornek@eposta.com"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#0B0D12] border border-white/15 focus:border-[#D9A441] text-base sm:text-xs text-[#F1EEE7] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              data-testid="claim-send-otp-btn"
              className="h-10 px-3 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold shrink-0"
            >
              {busy ? "..." : isEn ? "Send Code" : "Kod Gönder"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setStep("idle");
              setErrMsg(null);
            }}
            className="text-[11px] text-[#8A8F9A] hover:text-[#E8E6E1]"
          >
            {isEn ? "Cancel" : "Vazgeç"}
          </button>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={handleVerifyOtp} className="space-y-2">
          <p className="text-[11px] text-[#A5A8B0]">
            {isEn ? `6-digit code sent to ${email}` : `${email} adresine 6 haneli kod gönderildi.`}
          </p>
          <div className="flex gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              data-testid="claim-otp-input"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#0B0D12] border border-[#D9A441]/50 text-base sm:text-sm font-mono tracking-[0.25em] text-[#F7D98C] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              data-testid="claim-verify-otp-btn"
              className="h-10 px-3 rounded-lg bg-[#D9A441] disabled:opacity-50 text-[#0B0D12] text-xs font-bold shrink-0"
            >
              {busy ? "..." : isEn ? "Verify" : "Doğrula"}
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#8A8F9A]">
            <button
              type="button"
              disabled={cooldown > 0 || busy}
              onClick={handleSendOtp}
              className="hover:text-[#D9A441] disabled:opacity-50"
            >
              {cooldown > 0
                ? isEn ? `Resend in ${cooldown}s` : `Tekrar gönder (${cooldown} sn)`
                : isEn ? "Resend code" : "Tekrar kod gönder"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setCode("");
                setErrMsg(null);
              }}
              className="hover:text-[#E8E6E1]"
            >
              {isEn ? "Change email" : "E-posta değiştir"}
            </button>
          </div>
        </form>
      )}

      {errMsg && <p className="text-[11px] text-[#E5484D]">{errMsg}</p>}
    </div>
  );
}
