"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Edit3, LogOut, Trash2, AlertCircle } from "lucide-react";
import { HANDLE_COOLDOWN_MS, validateHandle } from "../shared/handle";
import type { IdentityPlayer } from "../shared/protocol";
import {
  checkHandle,
  deleteIdentityAccount,
  revokeIdentitySession,
  setHandle,
} from "./identityClient";

interface WebIdentityCardProps {
  isEn: boolean;
  player: IdentityPlayer | null;
  onPlayerUpdated: (p: IdentityPlayer) => void;
  onEnsureSession: () => Promise<IdentityPlayer | null>;
  onAccountWiped: () => Promise<void>;
}

export function WebIdentityCard({
  isEn,
  player,
  onPlayerUpdated,
  onEnsureSession,
  onAccountWiped,
}: WebIdentityCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(player?.handle ?? "");
  const [status, setStatus] = useState<{ kind: "idle" | "ok" | "bad"; msg?: string }>({ kind: "idle" });
  const [copiedCode, setCopiedCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (player) setDraft(player.handle);
  }, [player]);

  const cooldownLeftMs =
    player?.handleIsCustom && player.handleChangedAt
      ? Math.max(0, HANDLE_COOLDOWN_MS - (Date.now() - Date.parse(player.handleChangedAt)))
      : 0;
  const cooldownDays = Math.ceil(cooldownLeftMs / 86_400_000);

  useEffect(() => {
    if (!editing || !player) return;
    const clean = draft.trim().replace(/^@+/, "");
    if (!clean || clean === player.handle) {
      setStatus({ kind: "idle" });
      return;
    }
    const local = validateHandle(clean);
    if (!local.ok) {
      setStatus({
        kind: "bad",
        msg:
          local.code === "chars"
            ? isEn ? "ASCII only: A-Z, 0-9, _ ." : "Yalnızca ASCII: A-Z, 0-9, _ ."
            : local.code === "length"
            ? isEn ? "3–18 chars" : "3–18 karakter"
            : isEn ? "Not allowed" : "Uygun değil",
      });
      return;
    }
    const t = setTimeout(() => {
      checkHandle(local.handle)
        .then((r) =>
          setStatus(
            r.available
              ? { kind: "ok", msg: isEn ? "Available" : "Uygun" }
              : { kind: "bad", msg: isEn ? "Already taken" : "Bu isim alınmış" }
          )
        )
        .catch(() => {});
    }, 220);
    return () => clearTimeout(t);
  }, [draft, editing, player, isEn]);

  if (!player) {
    return (
      <div className="mb-3 rounded-xl bg-[#14171D] border border-white/10 p-3.5 text-left" data-testid="web-identity-unclaimed">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-serif font-bold text-[#F1EEE7]">
              {isEn ? "Browser Player Identity" : "Tarayıcı Oyuncu Kimliği"}
            </p>
            <p className="text-[11px] text-[#8A8F9A] mt-0.5">
              {isEn
                ? "Claim your persistent @handle and player code to save online progress."
                : "Kalıcı @handle ve oyuncu kodunu oluştur; verin sıfırlanmadan saklansın."}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            data-testid="web-identity-claim-btn"
            onClick={async () => {
              setBusy(true);
              try {
                const p = await onEnsureSession();
                if (p) onPlayerUpdated(p);
              } finally {
                setBusy(false);
              }
            }}
            className="h-9 px-3 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold shrink-0"
          >
            {isEn ? "Activate" : "Kimlik Al"}
          </button>
        </div>
      </div>
    );
  }

  const saveHandle = async () => {
    if (busy || status.kind === "bad") return;
    setBusy(true);
    try {
      const res = await setHandle(draft);
      if (res.ok && res.player) {
        onPlayerUpdated(res.player);
        setEditing(false);
      } else {
        setStatus({
          kind: "bad",
          msg:
            res.code === "cooldown"
              ? isEn ? `Wait ${cooldownDays || 1}d` : `${cooldownDays || 1} gün bekle`
              : res.code === "taken"
              ? isEn ? "Taken" : "Alınmış"
              : isEn ? "Invalid" : "Geçersiz",
        });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-3 rounded-xl bg-[#14171D] border border-white/10 p-3.5 text-left space-y-2.5" data-testid="web-identity-card">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-[#F1EEE7] truncate" data-testid="web-identity-handle">
              @{player.handle}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border border-white/10 bg-white/[0.04] text-[#A5A8B0]">
              {player.accountTier === "verified" ? (isEn ? "Verified" : "Doğrulanmış") : (isEn ? "Guest" : "Misafir")}
            </span>
          </div>
          <p className="text-[11px] text-[#8A8F9A] mt-0.5">
            {isEn
              ? "Active in this browser. Clearing browser data resets guest access."
              : "Bu tarayıcıda aktif; tarayıcı verisi silinirse misafir erişimi sıfırlanır."}
          </p>
        </div>

        <button
          type="button"
          data-testid="web-identity-copy-code"
          onClick={() => {
            navigator.clipboard?.writeText(player.publicCode).catch(() => {});
            setCopiedCode(true);
            setTimeout(() => setCopiedCode(false), 1800);
          }}
          className="h-8 px-2.5 rounded-lg border border-white/10 bg-[#0B0D12] text-[11px] font-mono text-[#D9A441] inline-flex items-center gap-1.5 shrink-0"
          title={isEn ? "Copy player code" : "Oyuncu kodunu kopyala"}
        >
          <span>{player.publicCode}</span>
          {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
        </button>
      </div>

      {editing ? (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-1.5">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={18}
              data-testid="web-identity-edit-input"
              className="flex-1 min-w-0 h-9 rounded-lg border border-[#D9A441] bg-[#0B0D12] px-2.5 font-mono text-xs text-[#F1EEE7] focus:outline-none"
            />
            <button
              type="button"
              disabled={busy || status.kind === "bad"}
              data-testid="web-identity-edit-save"
              onClick={saveHandle}
              className="h-9 px-3 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold disabled:opacity-45"
            >
              {isEn ? "Save" : "Kaydet"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setDraft(player.handle);
              }}
              className="h-9 px-2.5 rounded-lg border border-white/10 text-xs text-[#8A8F9A]"
            >
              {isEn ? "Cancel" : "İptal"}
            </button>
          </div>
          {status.msg && (
            <p className={`text-[11px] inline-flex items-center gap-1 ${status.kind === "ok" ? "text-emerald-400" : "text-rose-400"}`}>
              {status.kind === "bad" && <AlertCircle className="w-3 h-3" />}
              <span>{status.msg}</span>
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/5">
          <button
            type="button"
            disabled={cooldownLeftMs > 0}
            data-testid="web-identity-edit-btn"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1 text-xs text-[#D9A441] hover:underline disabled:opacity-45 disabled:no-underline"
          >
            <Edit3 className="w-3 h-3" />
            <span>
              {cooldownLeftMs > 0
                ? isEn ? `Handle locked (${cooldownDays}d)` : `@handle kilitli (${cooldownDays} gün)`
                : isEn ? "Change @handle" : "@handle değiştir"}
            </span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={busy}
              data-testid="web-identity-revoke-btn"
              onClick={async () => {
                setBusy(true);
                try {
                  await revokeIdentitySession();
                  window.location.reload();
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex items-center gap-1 text-[11px] text-[#8A8F9A] hover:text-[#F1EEE7]"
            >
              <LogOut className="w-3 h-3" />
              <span>{isEn ? "End session" : "Oturumu Kapat"}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              data-testid="web-identity-delete-btn"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1 text-[11px] text-rose-400/90 hover:text-rose-300"
            >
              <Trash2 className="w-3 h-3" />
              <span>{isEn ? "Delete account" : "Hesabı Sil"}</span>
            </button>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2.5 space-y-2" data-testid="web-identity-delete-confirm">
          <p className="text-[11px] text-[#E8E6E1]">
            {isEn
              ? "This permanently deletes your identity, releases your @handle, and clears local browser data."
              : "Kimliğin kalıcı olarak silinir, @handle adın serbest kalır ve yerel tarayıcı verin temizlenir."}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="flex-1 h-8 rounded border border-white/10 text-xs text-[#A5A8B0]"
            >
              {isEn ? "Cancel" : "Vazgeç"}
            </button>
            <button
              type="button"
              disabled={busy}
              data-testid="web-identity-delete-confirm-btn"
              onClick={async () => {
                setBusy(true);
                try {
                  await deleteIdentityAccount();
                  await onAccountWiped();
                  window.location.reload();
                } finally {
                  setBusy(false);
                }
              }}
              className="flex-1 h-8 rounded bg-rose-600 text-white text-xs font-bold"
            >
              {isEn ? "Delete permanently" : "Kalıcı Sil"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
