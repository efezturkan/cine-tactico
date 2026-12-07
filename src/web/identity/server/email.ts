/**
 * $0 Maliyetli Tek Kullanımlık E-posta (OTP) Göndericisi.
 * Resend (3.000/ay ücretsiz; test için onboarding@resend.dev veya doğrulanmış özel domain)
 * ya da Brevo (300/gün ücretsiz) REST API'lerini sıfır harici bağımlılıkla `fetch` üzerinden kullanır.
 */

export interface SendOtpEmailArgs {
  to: string;
  code: string;
  locale: "tr" | "en";
  idempotencyKey?: string;
}

export type SendOtpEmailResult =
  | { sent: true; provider: "brevo" | "resend" | "test"; id?: string }
  | { sent: false; reason: "not_configured" | "provider_error" };

export type EmailSender = (args: SendOtpEmailArgs) => Promise<SendOtpEmailResult>;

// Katı ASCII biçimi: kontrol karakteri, boşluk, virgül, <>"'\\ ve çoklu @ reddedilir (başlık/komut enjeksiyonu).
const EMAIL_RE = /^[a-z0-9._%+\-]{1,64}@(?:[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length < 5 || trimmed.length > 254 || !EMAIL_RE.test(trimmed)) return null;
  return trimmed;
}

function buildEmailContent(args: SendOtpEmailArgs) {
  const isEn = args.locale === "en";
  const subject = isEn ? `${args.code} is your Crosscut code` : `${args.code} — Crosscut doğrulama kodun`;
  const text = isEn
    ? `Your Crosscut verification code is ${args.code}. It expires in 10 minutes.`
    : `Crosscut doğrulama kodun: ${args.code}. Kod 10 dakika boyunca geçerlidir.`;
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#0B0D12;color:#E8E6E1;font-family:-apple-system,BlinkMacSystemFont,sans-serif;">
  <div style="max-width:420px;margin:0 auto;padding:24px;border-radius:16px;background:#14171D;border:1px solid rgba(217,164,65,0.3);">
    <div style="font-size:11px;letter-spacing:0.2em;color:#D9A441;font-weight:700;text-transform:uppercase;">CROSS · CUT</div>
    <h2 style="margin:10px 0 6px;font-size:20px;color:#F1EEE7;">${isEn ? "Claim & sync your account" : "Hesabını sahiplen ve eşitle"}</h2>
    <p style="margin:0 0 18px;font-size:13px;color:#A5A8B0;">${isEn ? "Enter this 6-digit code in the app (valid for 10 minutes):" : "Bu 6 haneli kodu uygulamaya gir (10 dakika geçerlidir):"}</p>
    <div style="padding:14px;border-radius:10px;background:#0B0D12;border:1px solid rgba(217,164,65,0.4);text-align:center;font-family:ui-monospace,Menlo,monospace;font-size:28px;font-weight:800;letter-spacing:0.25em;color:#F7D98C;">${args.code}</div>
    <p style="margin:16px 0 0;font-size:11px;color:#8A8F9A;">${isEn ? "If you didn't request this, you can safely ignore this email." : "Bu isteği sen göndermediysen e-postayı görmezden gelebilirsin."}</p>
  </div></body></html>`;
  return { subject, text, html };
}

export function createOtpEmailSender(
  env: Record<string, string | undefined>,
  fetchFn: typeof fetch = fetch,
  sleepFn: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))
): EmailSender {
  const resendKey = env.RESEND_API_KEY?.trim();
  const brevoKey = env.BREVO_API_KEY?.trim();
  const fromRaw = env.EMAIL_FROM?.trim() || (resendKey ? "Crosscut <onboarding@resend.dev>" : "Crosscut <noreply@crosscutgame.app>");
  const match = fromRaw.match(/^(.*?)<([^>]+)>$/);
  const fromName = match ? match[1].trim() || "Crosscut" : "Crosscut";
  const fromEmail = match ? match[2].trim() : fromRaw;

  return async (args) => {
    const content = buildEmailContent(args);

    if (resendKey) {
      const headers: Record<string, string> = {
        authorization: `Bearer ${resendKey}`,
        "content-type": "application/json",
      };
      if (args.idempotencyKey) {
        headers["Idempotency-Key"] = args.idempotencyKey;
      }
      const bodyStr = JSON.stringify({
        from: fromRaw,
        to: [args.to],
        subject: content.subject,
        text: content.text,
        html: content.html,
      });

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetchFn("https://api.resend.com/emails", {
            method: "POST",
            headers,
            body: bodyStr,
            signal: AbortSignal.timeout(5000),
          });
          if (res.ok) {
            let id: string | undefined;
            try {
              const j = (await res.json()) as { id?: unknown };
              if (typeof j?.id === "string") id = j.id;
            } catch {
              /* opsiyonel yanıt id */
            }
            return { sent: true, provider: "resend", ...(id ? { id } : {}) };
          }
          const retryable = res.status >= 500 || res.status === 429;
          if (!retryable || attempt === 1) {
            return { sent: false, reason: "provider_error" };
          }
          const ra = Number(res.headers.get("retry-after"));
          const waitMs = Number.isFinite(ra) && ra > 0 ? Math.min(1500, Math.round(ra * 1000)) : 300;
          await sleepFn(waitMs);
        } catch {
          if (attempt === 1) return { sent: false, reason: "provider_error" };
          await sleepFn(300);
        }
      }
      return { sent: false, reason: "provider_error" };
    }

    if (brevoKey) {
      try {
        const res = await fetchFn("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "api-key": brevoKey,
            "content-type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify({
            sender: { name: fromName, email: fromEmail },
            to: [{ email: args.to }],
            subject: content.subject,
            textContent: content.text,
            htmlContent: content.html,
          }),
          signal: AbortSignal.timeout(5000),
        });
        return res.ok ? { sent: true, provider: "brevo" } : { sent: false, reason: "provider_error" };
      } catch {
        return { sent: false, reason: "provider_error" };
      }
    }

    return { sent: false, reason: "not_configured" };
  };
}
