"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  UserProfile,
  AVATAR_OPTIONS,
  calculateRank,
} from "@/types/profile";
import {
  Edit3,
  Check,
  Copy,
  X,
  Camera,
  ChevronRight,
  ShieldCheck,
  RotateCcw,
  CalendarDays,
  BarChart3,
} from "lucide-react";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { wipeAllLocalData } from "@/utils/durableStore";
import { AvatarIcon } from "@/components/ui/AvatarIcon";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/i18n";

const FAVORITE_DIRECTORS = [
  "Christopher Nolan",
  "Quentin Tarantino",
  "Martin Scorsese",
  "David Fincher",
  "Denis Villeneuve",
  "Stanley Kubrick",
  "Hayao Miyazaki",
  "Wes Anderson",
  "Nuri Bilge Ceylan",
  "Bong Joon-ho",
];

interface ProfileModalProps {
  isOpen?: boolean;
  isPage?: boolean;
  onClose?: () => void;
  profile: UserProfile;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onOpenArchive?: () => void;
  onOpenDailyArchive?: () => void;
  onOpenWebStats?: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  initialTab?: "CAREER" | "DNA";
  webIdentitySlot?: React.ReactNode;
  effectiveWinsOverride?: number;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen = true,
  isPage = false,
  onClose,
  profile,
  onUpdateProfile,
  onOpenArchive,
  onOpenDailyArchive,
  onOpenWebStats,
  webIdentitySlot,
  effectiveWinsOverride,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(profile.username);
  const [selectedAvatar, setSelectedAvatar] = useState(profile.avatarId);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showDirectorPicker, setShowDirectorPicker] = useState(false);

  const [showResetLocalModal, setShowResetLocalModal] = useState<boolean>(false);
  const [isResettingLocal, setIsResettingLocal] = useState<boolean>(false);
  const [showDataMgmt, setShowDataMgmt] = useState<boolean>(false);
  const [resetWord, setResetWord] = useState<string>("");
  const [copiedTag, setCopiedTag] = useState<boolean>(false);

  const { dict, locale, tBot } = useTranslation();
  const isEn = locale === "en";

  const displayName = profile.guestName || profile.username;
  const playerTag = profile.playerTag;

  useEffect(() => {
    if (isOpen || isPage) {
      setTempName(displayName);
      setSelectedAvatar(profile.avatarId);
    }
  }, [isOpen, isPage, displayName, profile.avatarId]);

  if (!isOpen && !isPage) return null;

  const currentRank = calculateRank(effectiveWinsOverride ?? profile.wins);
  // 7D.4: Yeni kullanıcıda 0 / 0 / "—" (oran %0 değil)
  const winRateDisplay =
    profile.totalMatches > 0
      ? (isEn ? `${Math.round((profile.wins / profile.totalMatches) * 100)}%` : `%${Math.round((profile.wins / profile.totalMatches) * 100)}`)
      : "—";

  const recent = (profile.lastFiveMatches ?? []).slice(-5);
  const favoriteDirector = profile.favoriteDirector || (isEn ? "Choose" : "Seç");

  const handleSaveName = async () => {
    const cleaned = tempName.trim().slice(0, 24);
    if (!cleaned || cleaned === displayName) {
      setTempName(displayName);
      setIsEditingName(false);
      return;
    }

    audio.playSelect();
    onUpdateProfile({ guestName: cleaned, username: cleaned });
    setIsEditingName(false);
  };

  const handleCancelEditName = () => {
    audio.playSelect();
    setTempName(displayName);
    setIsEditingName(false);
  };

  const handleSelectAvatar = (id: string) => {
    audio.playSelect();
    setSelectedAvatar(id);
    onUpdateProfile({ avatarId: id });
    setShowAvatarPicker(false);
  };

  const handleResetLocalData = async () => {
    try {
      setIsResettingLocal(true);
      await wipeAllLocalData();
      haptic.light();
      window.location.reload();
    } catch {
      setIsResettingLocal(false);
    }
  };

  const handleSelectDirector = (dir: string) => {
    audio.playSelect();
    onUpdateProfile({
      favoriteDirector: dir,
      tasteDna: {
        ...profile.tasteDna,
        topDirector: dir,
      },
    });
    setShowDirectorPicker(false);
  };

  const content = (
    <div className={`w-full max-w-[430px] ${isPage ? "lg:max-w-[920px]" : ""} mx-auto flex flex-col select-none text-fg p-4 sm:p-5`}>
      {/* 7D.1 Başlık: Serif 'Sinefil Kartı', mikro etiket yok, X yok */}
      <div className="text-center pb-4 mb-4 lg:mb-6 border-b border-white/5">
        <h1 className="text-3xl font-serif font-bold text-fg tracking-wide">
          {dict.profile.title}
        </h1>
      </div>

      <div className={isPage ? "lg:grid lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-6 lg:items-start" : ""}>
      <div className={isPage ? "lg:rounded-2xl lg:bg-board/60 lg:border lg:border-white/10 lg:p-6" : ""}>
      {/* Kimlik Bloğu: Avatar, İsim, Seviye, Favori Yönetmen */}
      <div className="flex flex-col items-center text-center">
        {/* Avatar + Kamera Rozeti */}
        <div className="relative mb-3">
          <button
            type="button"
            onClick={() => setShowAvatarPicker(true)}
            aria-label={dict.profile.avatarPicker}
            className="w-20 h-20 rounded-2xl bg-cell border border-white/15 flex items-center justify-center shadow-md relative active:scale-95 transition-transform"
          >
            <AvatarIcon id={selectedAvatar} className="w-full h-full rounded-2xl" />
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-board text-xo-x border border-white/20 flex items-center justify-center shadow">
              <Camera className="w-3 h-3" />
            </div>
          </button>
        </div>

        {/* İsim Satırı & Kalem İkonu + Silinemez Kalıcı Etiket */}
        <div className="flex flex-col items-center gap-1 mb-1.5">
          {isEditingName ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                data-testid="profile-name-input"
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSaveName();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    handleCancelEditName();
                  }
                }}
                maxLength={24}
                className="px-2.5 min-h-[44px] bg-canvas border border-xo-x rounded-lg text-base sm:text-sm font-bold text-fg text-center focus:outline-none w-[160px]"
                autoFocus
              />
              <button
                key="profile-name-save"
                type="button"
                data-testid="profile-name-save-btn"
                aria-label={dict.common.save ?? (isEn ? "Save" : "Kaydet")}
                onClick={handleSaveName}
                className="min-w-[44px] min-h-[44px] p-2 rounded-lg bg-xo-x text-canvas font-black disabled:opacity-50 inline-flex items-center justify-center shrink-0"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                key="profile-name-cancel"
                type="button"
                data-testid="profile-name-cancel-btn"
                aria-label={dict.common.cancel ?? (isEn ? "Cancel" : "İptal")}
                onClick={handleCancelEditName}
                className="min-w-[44px] min-h-[44px] p-2 rounded-lg bg-cell border border-white/15 text-muted hover:text-fg inline-flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <h2 data-testid="profile-display-name" className="text-lg font-serif font-bold text-fg">
                {displayName}
              </h2>
              <button
                key="profile-name-edit"
                type="button"
                data-testid="profile-name-edit-btn"
                onClick={() => {
                  setTempName(displayName);
                  setIsEditingName(true);
                }}
                className="bg-transparent text-muted hover:text-xo-x transition-colors w-11 h-11 -my-2 flex items-center justify-center"
                title={dict.profile.editName}
                aria-label={dict.profile.editName}
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {playerTag && (
            <div className="inline-flex items-center gap-1">
              <span
                data-testid="profile-player-tag"
                title={isEn ? "Permanent player tag" : "Silinemez kalıcı oyuncu etiketi"}
                className="text-[11px] font-mono font-semibold text-muted tracking-wider bg-board border border-white/10 rounded-md px-2 py-0.5"
              >
                #{playerTag}
              </span>
              <button
                type="button"
                data-testid="profile-copy-tag-btn"
                aria-label={isEn ? "Copy player tag" : "Oyuncu kodunu kopyala"}
                onClick={() => {
                  audio.playSelect();
                  haptic.light();
                  navigator.clipboard?.writeText(`#${playerTag}`).catch(() => {});
                  setCopiedTag(true);
                  setTimeout(() => setCopiedTag(false), 1600);
                }}
                className="min-w-[44px] min-h-[44px] -my-2 -mx-1.5 inline-flex items-center justify-center text-muted hover:text-xo-x transition-colors"
              >
                {copiedTag ? (
                  <Check className="w-3.5 h-3.5 text-valid" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* 7D.3 Seviye Satırı: "Seviye 1 · Bilet Kontrolörü" */}
        <div className="text-xs font-sans text-muted mb-1">
          <span>{isEn ? "Level" : "Seviye"} {currentRank.level} · {tBot(currentRank.title)}</span>
        </div>

        {/* 7D.3 Favori Yönetmen: Dokunulabilir (küçük ok, alt çizgi yok) */}
        <div className="relative mb-4">
          <button
            type="button"
            onClick={() => setShowDirectorPicker(true)}
            className="flex items-center gap-1 text-xs text-muted hover:text-fg transition-colors min-h-[44px] -my-3"
          >
            <span>{isEn ? "Favorite director:" : "Favori yönetmen:"}</span>
            <span className="font-semibold text-fg ml-0.5">{favoriteDirector}</span>
            <ChevronRight className="w-3 h-3 text-xo-x" />
          </button>
        </div>
      </div>

      {/* 7D.4 Sinefil Sicili: Galibiyet / Mağlubiyet / Oran */}
      {webIdentitySlot}
      <div className="w-full p-3.5 rounded-xl bg-board border border-white/10 text-center mb-3 lg:mb-0">
        <span className="text-[11px] font-sans font-bold uppercase tracking-wider text-xo-x block mb-2 pb-1.5 border-b border-white/5">
          {isEn ? "Cinephile record" : "Sinefil sicili"}
        </span>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <span className="text-[11px] font-sans font-bold text-muted uppercase block">
              {dict.profile.wins}
            </span>
            <span className="text-lg font-mono font-bold text-xo-x mt-0.5 block">
              {profile.wins}
            </span>
          </div>
          <div className="border-x border-white/5">
            <span className="text-[11px] font-sans font-bold text-muted uppercase block">
              {dict.profile.losses}
            </span>
            <span className="text-lg font-mono font-bold text-muted mt-0.5 block">
              {profile.losses}
            </span>
          </div>
          <div>
            <span className="text-[11px] font-sans font-bold text-muted uppercase block">
              {dict.profile.winRate}
            </span>
            <span className="text-lg font-mono font-bold text-fg mt-0.5 block">
              {winRateDisplay}
            </span>
          </div>
        </div>
      </div>
      </div>

      <div className="flex flex-col">
      {/* 7D.5 Son 5 Düello (Dokununca Arşiv açılır) */}
      <button
        type="button"
        onClick={() => {
          if (onOpenArchive) {
            audio.playSelect();
            onOpenArchive();
          }
        }}
        className="w-full p-3.5 rounded-xl bg-board border border-white/10 hover:border-white/20 transition mb-3 flex items-center justify-between text-left"
      >
        <div>
          <span className="text-xs font-serif font-bold text-fg block">
            {isEn ? "Last 5 duels" : "Son 5 düello"}
          </span>
          <span className="text-[11px] text-muted">
            {recent.length === 0 ? (isEn ? "No duels yet." : "Henüz düello yok.") : (isEn ? "Review archive" : "Arşivi incele")}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {recent.length === 0 ? (
            <span className="text-xs text-muted font-mono">—</span>
          ) : (
            recent.map((res, idx) => {
              const isWin = res === "W";
              const isLoss = res === "L";
              return (
                <div
                  key={idx}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold border ${
                    isWin
                      ? "bg-xo-x/10 text-xo-x border-xo-x/40"
                      : isLoss
                      ? "bg-white/5 text-muted border-white/10"
                      : "bg-cell text-muted border-white/5"
                  }`}
                >
                  {isWin ? "✓" : isLoss ? "✕" : "·"}
                </div>
              );
            })
          )}
        </div>
      </button>

      {(onOpenDailyArchive || onOpenWebStats) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
          {onOpenDailyArchive && (
            <button
              type="button"
              data-testid="profile-daily-archive-btn"
              onClick={() => {
                audio.playSelect();
                onOpenDailyArchive();
              }}
              className="w-full p-3.5 rounded-xl bg-board border border-white/10 hover:border-xo-x/40 transition flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CalendarDays className="w-4 h-4 text-xo-x shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs font-serif font-bold text-fg block truncate">
                    {isEn ? "Daily Reel Archive" : "Günün Kadrajı Arşivi"}
                  </span>
                  <span className="text-[11px] text-muted block truncate">
                    {isEn ? "Play missed days" : "Kaçırdığın günleri oyna"}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted shrink-0" />
            </button>
          )}
          {onOpenWebStats && (
            <button
              type="button"
              data-testid="profile-web-stats-btn"
              onClick={() => {
                audio.playSelect();
                onOpenWebStats();
              }}
              className="w-full p-3.5 rounded-xl bg-board border border-white/10 hover:border-xo-x/40 transition flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BarChart3 className="w-4 h-4 text-xo-x shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs font-serif font-bold text-fg block truncate">
                    {isEn ? "Detailed Stats" : "Detaylı İstatistikler"}
                  </span>
                  <span className="text-[11px] text-muted block truncate">
                    {isEn ? "Streaks & Cult Score" : "Seri ve Cult Skoru"}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* Veri ve Gizlilik Yönetimi (Apple 5.1.1(v) Uyumlu) */}
      <div className="p-3.5 rounded-xl bg-board border border-white/5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-muted" />
            <span className="text-xs font-sans font-bold uppercase tracking-wider text-muted">
              {dict.profile.dataPrivacy}
            </span>
          </div>
          <Link
            href="/privacy"
            onClick={() => audio.playSelect()}
            className="inline-flex items-center min-h-[44px] -my-3 pl-3 text-xs font-sans font-semibold text-xo-x hover:underline"
          >
            {dict.profile.readPolicy}
          </Link>
        </div>

        <div className="grid gap-2 pt-1 grid-cols-1">
          <button
            type="button"
            aria-expanded={showDataMgmt}
            onClick={() => {
              audio.playSelect();
              setShowDataMgmt(!showDataMgmt);
            }}
            className="flex items-center justify-between min-h-[44px] -my-1 text-[12px] text-muted text-left"
          >
            <span>{isEn ? "Account and Data" : "Hesap ve Veri Yönetimi"}</span>
            <ChevronRight className={`w-4 h-4 transition-transform ${showDataMgmt ? "rotate-90" : ""}`} />
          </button>
          {showDataMgmt && (
            <button
              type="button"
              onClick={() => {
                audio.playSelect();
                setShowResetLocalModal(true);
              }}
              className="min-h-[44px] text-[11px] text-muted text-left underline underline-offset-2"
            >
              {isEn ? "Clear data on this device…" : "Bu cihazdaki verileri temizle…"}
            </button>
          )}

        </div>
      </div>
      </div>
      </div>


      {/* 7D.2 Avatar Seçici Alt Sheet */}
      {showAvatarPicker && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAvatarPicker(false);
          }}
          className="fixed inset-0 z-50 flex flex-col justify-end lg:justify-center lg:items-center lg:p-6 bg-black/75 select-none"
        >
          <div className="w-full max-w-lg mx-auto bg-board border-t border-x lg:border border-white/10 rounded-t-[24px] lg:rounded-2xl p-4 sm:p-5 flex flex-col max-h-[85dvh] lg:max-h-[80vh] shadow-2xl animate-in slide-in-from-bottom-5 duration-200">
            <div className="lg:hidden w-10 h-1 rounded-full bg-white/20 mx-auto mb-3 shrink-0" />
            <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
              <h2 className="font-serif text-base font-bold text-fg">
                {dict.profile.avatarPicker}
              </h2>
              <Button
                variant="icon"
                onClick={() => setShowAvatarPicker(false)}
                title={dict.common.close}
                aria-label={dict.common.close}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* 12 Sinema Karakter Portresi (Netflix Profil Seçici Düzeni) */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 py-4 overflow-y-auto overscroll-contain custom-scrollbar">
              {AVATAR_OPTIONS.map((a) => {
                const isSelected = selectedAvatar === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectAvatar(a.id)}
                    className="flex flex-col items-center justify-center gap-1.5 touch-manipulation transition-transform duration-150 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-xo-x rounded-2xl group"
                  >
                    <div
                      className={`rounded-2xl overflow-hidden transition-[opacity,box-shadow] duration-150 motion-reduce:transition-none ${
                        isSelected
                          ? "ring-2 ring-xo-x"
                          : "opacity-80 hover:opacity-100 ring-1 ring-white/10"
                      }`}
                    >
                      <AvatarIcon
                        id={a.id}
                        className="w-[74px] h-[74px] sm:w-[80px] sm:h-[80px] rounded-2xl"
                      />
                    </div>
                    <span
                      className={`text-xs font-sans truncate max-w-full ${
                        isSelected ? "font-bold text-fg" : "font-medium text-muted"
                      }`}
                    >
                      {isEn ? a.labelEn : a.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Yönetmen Seçici Alt Sheet */}
      {showDirectorPicker && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDirectorPicker(false);
          }}
          className="fixed inset-0 z-50 flex flex-col justify-end lg:justify-center lg:items-center lg:p-6 bg-black/75 select-none"
        >
          <div className="w-full max-w-lg mx-auto bg-board border-t border-x lg:border border-white/10 rounded-t-[24px] lg:rounded-2xl p-4 sm:p-5 flex flex-col max-h-[80dvh] lg:max-h-[75vh] shadow-2xl animate-in slide-in-from-bottom-5 duration-200">
            <div className="lg:hidden w-10 h-1 rounded-full bg-white/20 mx-auto mb-3 shrink-0" />
            <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
              <h2 className="font-serif text-base font-bold text-fg">
                {isEn ? "Favorite Director" : "Favori Yönetmen"}
              </h2>
              <Button
                variant="icon"
                onClick={() => setShowDirectorPicker(false)}
                title={dict.common.close}
                aria-label={dict.common.close}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 py-3 pr-1 custom-scrollbar">
              {FAVORITE_DIRECTORS.map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => handleSelectDirector(dir)}
                  className={`w-full text-left p-3 rounded-xl text-xs font-sans font-medium transition-colors border ${
                    favoriteDirector === dir
                      ? "bg-cell border-xo-x text-xo-x font-bold"
                      : "bg-canvas border-white/5 text-fg hover:bg-white/5 hover:border-white/10"
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Yerel Veri Sıfırlama Onay Modalı */}
      {showResetLocalModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isResettingLocal) setShowResetLocalModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 select-none"
        >
          <div className="w-full max-w-sm bg-board border border-white/10 rounded-2xl p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-muted">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-base font-bold text-fg">
                  {isEn ? "Reset Local Data" : "Yerel Verileri Sıfırla"}
                </h3>
              </div>
            </div>

            <p className="text-xs text-muted leading-relaxed">
              {isEn
                ? "You will lose on this device: daily streak, your title archive, Deep Cut stamps, bot match records, stats and salon preferences."
                : "Bu cihazda şunları kaybedersin: günlük seri, film arşivin, Deep Cut damgaları, bot maç kayıtları, istatistikler ve salon tercihleri."}
            </p>
            <p className="text-[11px] text-muted leading-relaxed">
              {isEn ? "Just want to pause? Mute sound or close the app instead." : "Sadece ara vermek istiyorsan sesi kapatman veya uygulamayı kapatman yeter."}
            </p>
            <label className="block">
              <span className="text-[11px] text-muted">{isEn ? "Type DELETE to confirm" : "Onaylamak için SİL yaz"}</span>
              <input
                value={resetWord}
                onChange={(e) => setResetWord(e.target.value)}
                autoCapitalize="characters"
                autoComplete="off"
                className="mt-1 w-full rounded-lg bg-canvas border border-white/10 px-3 py-2 text-sm text-fg outline-none focus:border-white/30"
              />
            </label>
            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="secondary"
                fullWidth
                disabled={isResettingLocal}
                onClick={() => setShowResetLocalModal(false)}
              >
                {dict.common.cancel}
              </Button>
              <Button
                variant="primary"
                fullWidth
                disabled={isResettingLocal || !["SİL", "SIL", "DELETE"].includes(resetWord.trim().toLocaleUpperCase("tr-TR"))}
                onClick={handleResetLocalData}
              >
                {isResettingLocal ? (isEn ? "Resetting..." : "Sıfırlanıyor...") : (isEn ? "Reset" : "Sıfırla")}
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );

  if (isPage) {
    return (
      <div className={`w-full max-w-[430px] lg:max-w-[920px] ${(process.env.NEXT_PUBLIC_APP_TARGET === "web") ? "min-h-0 shrink-0" : "min-h-app"} bg-canvas flex flex-col pt-4 pb-28 lg:pb-10`}>
        {content}
      </div>
    );
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 animate-in fade-in duration-200 select-none">
      <div className="w-full max-w-sm rounded-2xl bg-canvas border border-white/10 shadow-2xl overflow-hidden relative">
        {onClose && (
          <Button
            variant="icon"
            onClick={onClose}
            className="absolute top-3 right-3 z-10"
            title={dict.common.close}
                aria-label={dict.common.close}
          >
            <X className="w-4 h-4" />
          </Button>
        )}
        {content}
      </div>
    </div>
  );
};

export default ProfileModal;
