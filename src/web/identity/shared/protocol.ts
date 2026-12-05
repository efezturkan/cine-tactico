/**
 * Web Oyuncu Kimliği & İlerleme Sözleşmesi (istemci <-> sunucu).
 * Faz 1 kapsamı: 4 katmanlı kimlik, ilerleme koruması, ASCII @handle, iptal & silme.
 */

export type AccountTier = "guest" | "verified";
export type ProfileVisibility = "public" | "private";
export type IdentityProvider = "guest" | "email" | "google" | "apple";

export interface IdentityPlayer {
  id: string;
  publicCode: string;
  handle: string;
  handleCanonical: string;
  handleIsCustom: boolean;
  handleChangedAt: string | null;
  accountTier: AccountTier;
  linkedProviders?: IdentityProvider[];
  avatarId: string;
  favoriteDirector: string | null;
  profileVisibility: ProfileVisibility;
  careerMatches: number;
  careerWins: number;
  legacyMatchesClaimed: number;
  legacyWinsClaimed: number;
  legacyImportedAt: string | null;
  dailyStreak: number;
  lastStreakDateUtc: string | null;
  createdAt: string;
}

export function effectiveWins(p: Pick<IdentityPlayer, "careerWins" | "legacyWinsClaimed">): number {
  return (p.careerWins || 0) + (p.legacyWinsClaimed || 0);
}

export function effectiveMatches(p: Pick<IdentityPlayer, "careerMatches" | "legacyMatchesClaimed">): number {
  return (p.careerMatches || 0) + (p.legacyMatchesClaimed || 0);
}

export type MeResponse =
  | {
      authenticated: false;
      googleAuthEnabled?: boolean;
      emailOtpEnabled?: boolean;
      appleAuthEnabled?: boolean;
    }
  | {
      authenticated: true;
      player: IdentityPlayer;
      googleAuthEnabled?: boolean;
      emailOtpEnabled?: boolean;
      appleAuthEnabled?: boolean;
    };

export interface SessionResponse {
  authenticated: true;
  created: boolean;
  player: IdentityPlayer;
}

export interface HandleCheckResponse {
  available: boolean;
  canonical?: string;
  code?: string;
}

export interface HandleSetResponse {
  ok: boolean;
  player?: IdentityPlayer;
  code?: string;
  retryAfterMs?: number;
}

export interface ProgressSyncResponse {
  ok: boolean;
  alreadyImported: boolean;
  player: IdentityPlayer;
}

export interface RevokeOrDeleteResponse {
  ok: boolean;
}

export interface EmailStartResponse {
  ok: boolean;
  cooldownSec: number;
}

export interface ClaimSwitchCandidate {
  handle: string;
  publicCode: string;
  careerMatches: number;
  careerWins: number;
}

export type ClaimAuthResponse =
  | {
      status: "linked" | "signed_in";
      created?: boolean;
      player: IdentityPlayer;
      sessionToken?: string;
    }
  | {
      status: "confirm_switch";
      switchToken: string;
      existingPlayer: ClaimSwitchCandidate;
    };
