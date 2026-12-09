"use client";

import { profileStreak } from "@/features/profile/streak";
import React from "react";
import { UserProfile } from "@/types/profile";
import { GameBoard, CellAnswer, ContentPoolType, GameMode, PlayerSymbol } from "@/core";
import { BotOpponentProfile } from "@/data/boards";

import {
  MatchFoundModal,
  MatchmakingQueueModal,
} from "@/features/multiplayer";

import { ProfileModal } from "@/features/profile";

import { DailyShareModal } from "./DailyShareModal";
import { OpponentPickerSheet } from "./OpponentPickerSheet";
import { HowToPlayModal } from "./HowToPlayModal";
import { SettingsModal } from "./SettingsModal";
import { SalonLightSheet } from "./SalonLightSheet";
import { BotRecordBook } from "@/utils/botRecord";


export interface GlobalModalsProps {
  showMatchmakingQueue: boolean;
  showMatchFound: boolean;
  showDailyShare: boolean;
  dailyCells: (CellAnswer | null)[];
  dailyWinner: PlayerSymbol | "DRAW" | null;
  dailyReviewable?: boolean;
  /** Web arşivi: oynanan günün numarası (yoksa bugün). */
  dailyEdition?: number;
  showProfile: boolean;
  profileInitialTab?: "CAREER" | "DNA";
  showHelp: boolean;
  showOpponentPicker: boolean;

  profile: UserProfile;
  queueMode: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL";
  queueDifficulty: "EASY" | "NORMAL" | "HARD";
  botRecords: BotRecordBook;
  contentPool: ContentPoolType;
  pendingOpponent: BotOpponentProfile;
  board: GameBoard;
  cells: (CellAnswer | null)[];
  totalArcadeScore: number;
  mode: GameMode;
  winner: PlayerSymbol | "DRAW" | null;
  muted: boolean;

  onPickOpponent: (bot: BotOpponentProfile) => void;
  onCloseOpponentPicker: () => void;
  onCloseMatchmakingQueue: () => void;
  onQueueMatchFound: () => void;
  onQueuePlayWithAiImmediately: () => void;
  onMatchFoundCountdownComplete: () => void;
  onCloseDailyShare: () => void;
  onReviewDailyKadraj?: () => void;
  onOpenArchive?: () => void;
  onCloseProfile: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onToggleMute: () => void;
  onCloseHelp: () => void;
  onOpenHelp?: () => void;
  showWebSettings?: boolean;
  onCloseWebSettings?: () => void;
  showWebSalonLight?: boolean;
  onOpenWebSalonLight?: () => void;
  onOpenAccountData?: () => void;
  onCloseWebSalonLight?: () => void;
}

export function GlobalModals(props: GlobalModalsProps) {
  return (
    <>
      <MatchmakingQueueModal
        isOpen={props.showMatchmakingQueue}
        userProfile={props.profile}
        selectedMode={props.queueMode}
        contentPool={props.contentPool}
        difficulty={props.queueDifficulty}
        onCancel={props.onCloseMatchmakingQueue}
        onMatchFound={props.onQueueMatchFound}
        onPlayWithAiImmediately={props.onQueuePlayWithAiImmediately}
      />

      <OpponentPickerSheet
        isOpen={props.showOpponentPicker}
        records={props.botRecords}
        onPick={props.onPickOpponent}
        onClose={props.onCloseOpponentPicker}
      />

      <MatchFoundModal
        isOpen={props.showMatchFound}
        userProfile={props.profile}
        opponentName={props.pendingOpponent.name}
        opponentAvatarId={props.pendingOpponent.avatarId}
        opponentLevel={props.pendingOpponent.level}
        opponent={props.pendingOpponent}
        record={props.botRecords[props.pendingOpponent.name]}
        boardTitle={props.board.title}
        onCountdownComplete={props.onMatchFoundCountdownComplete}
      />

      <DailyShareModal
        isOpen={props.showDailyShare}
        onClose={props.onCloseDailyShare}
        cells={props.dailyCells}
        winner={props.dailyWinner}
        streak={profileStreak(props.profile)}
        edition={props.dailyEdition}
        onOpenArchive={props.onOpenArchive}
        onReviewKadraj={props.dailyReviewable ? props.onReviewDailyKadraj : undefined}
      />

      <ProfileModal
        isOpen={props.showProfile}
        onClose={props.onCloseProfile}
        profile={props.profile}
        onUpdateProfile={props.onUpdateProfile}
        isMuted={props.muted}
        onToggleMute={props.onToggleMute}
        initialTab={props.profileInitialTab}
      />

      {/* Tur 10C: 4. İsteğe bağlı erişim tekil Nasıl Oynanır Modalı */}
      <HowToPlayModal
        isOpen={props.showHelp}
        onClose={props.onCloseHelp}
      />

      {(process.env.NEXT_PUBLIC_APP_TARGET === "web") && props.onCloseWebSettings && (
        <SettingsModal
          isOpen={Boolean(props.showWebSettings)}
          onClose={props.onCloseWebSettings}
          muted={props.muted}
          onToggleMute={props.onToggleMute}
          onOpenSalonLight={() => {
            props.onCloseWebSettings?.();
            props.onOpenWebSalonLight?.();
          }}
          onOpenHowToPlay={() => {
            props.onCloseWebSettings?.();
            props.onOpenHelp?.();
          }}
          onOpenAccountData={props.onOpenAccountData ? () => {
            props.onCloseWebSettings?.();
            props.onOpenAccountData?.();
          } : undefined}
        />
      )}

      {(process.env.NEXT_PUBLIC_APP_TARGET === "web") && props.onCloseWebSalonLight && (
        <SalonLightSheet
          isOpen={Boolean(props.showWebSalonLight)}
          onClose={props.onCloseWebSalonLight}
        />
      )}
    </>
  );
}
