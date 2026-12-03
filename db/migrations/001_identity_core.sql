-- Crosscut Web Identity Core (Faz 1)
-- Standart PostgreSQL 16 şeması (Neon veya herhangi bir PostgreSQL 16 ile uyumlu).

CREATE TABLE IF NOT EXISTS players (
  id                         uuid PRIMARY KEY,
  public_code                text UNIQUE NOT NULL,
  handle                     text NOT NULL,
  handle_canonical           text UNIQUE NOT NULL,
  handle_is_custom           boolean NOT NULL DEFAULT false,
  handle_changed_at          timestamptz,
  token_version              int NOT NULL DEFAULT 1 CHECK (token_version >= 1),
  account_tier               text NOT NULL DEFAULT 'guest'
                             CHECK (account_tier IN ('guest', 'verified')),
  avatar_id                  text NOT NULL DEFAULT 'avatar_director',
  favorite_director          text,
  profile_visibility         text NOT NULL DEFAULT 'public'
                             CHECK (profile_visibility IN ('public', 'private')),
  career_matches             int NOT NULL DEFAULT 0 CHECK (career_matches >= 0),
  career_wins                int NOT NULL DEFAULT 0 CHECK (career_wins >= 0),
  legacy_matches_claimed     int NOT NULL DEFAULT 0 CHECK (legacy_matches_claimed >= 0 AND legacy_matches_claimed <= 100),
  legacy_wins_claimed        int NOT NULL DEFAULT 0 CHECK (legacy_wins_claimed >= 0 AND legacy_wins_claimed <= 30),
  legacy_imported_at         timestamptz,
  daily_streak               int NOT NULL DEFAULT 0 CHECK (daily_streak >= 0),
  last_streak_date_utc       text,
  deleted_at                 timestamptz,
  created_at                 timestamptz NOT NULL DEFAULT now(),
  updated_at                 timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_career_wins_le_matches CHECK (career_wins <= career_matches),
  CONSTRAINT chk_legacy_wins_le_matches CHECK (legacy_wins_claimed <= legacy_matches_claimed)
);

CREATE TABLE IF NOT EXISTS player_identities (
  id                uuid PRIMARY KEY,
  player_id         uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  provider          text NOT NULL CHECK (provider IN ('guest', 'email', 'google', 'apple')),
  provider_subject  text NOT NULL,
  verified_at       timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_subject)
);

CREATE TABLE IF NOT EXISTS session_creation_nonces (
  nonce_hash  text PRIMARY KEY,
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  ip_hash     text NOT NULL,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS handle_audit_log (
  id             bigserial PRIMARY KEY,
  player_id      uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  old_handle     text,
  new_handle     text NOT NULL,
  old_canonical  text,
  new_canonical  text NOT NULL,
  reason         text NOT NULL CHECK (reason IN ('auto_assigned', 'user_change', 'account_deleted')),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS room_progress_awards (
  match_id     text PRIMARY KEY,
  utc_day      text NOT NULL,
  queue_type   text NOT NULL CHECK (queue_type IN ('quick', 'room_private', 'room_public')),
  winner_id    uuid REFERENCES players(id) ON DELETE SET NULL,
  loser_id     uuid REFERENCES players(id) ON DELETE SET NULL,
  pair_key     text NOT NULL,
  valid_moves  int NOT NULL CHECK (valid_moves >= 0),
  duration_ms  int NOT NULL CHECK (duration_ms >= 0),
  awarded      boolean NOT NULL,
  reason       text NOT NULL CHECK (reason IN ('awarded', 'below_threshold', 'pair_cap', 'daily_cap', 'quick_match', 'player_deleted')),
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Faz 3 sözleşmesi (Faz 1'de aktif uç yok; şema bağımlılığı korunur)
CREATE TABLE IF NOT EXISTS email_auth_challenges (
  id                uuid PRIMARY KEY,
  email             text NOT NULL,
  token_hash        text UNIQUE NOT NULL,
  intent            text NOT NULL CHECK (intent IN ('link', 'login')),
  target_player_id  uuid REFERENCES players(id) ON DELETE CASCADE,
  attempts          int NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 5),
  expires_at        timestamptz NOT NULL,
  consumed_at       timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_player_identities_player ON player_identities (player_id);
CREATE INDEX IF NOT EXISTS idx_handle_audit_player ON handle_audit_log (player_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_session_nonces_expires ON session_creation_nonces (expires_at);
CREATE INDEX IF NOT EXISTS idx_room_awards_pair_day ON room_progress_awards (utc_day, pair_key) WHERE awarded = true;
CREATE INDEX IF NOT EXISTS idx_room_awards_winner_day ON room_progress_awards (utc_day, winner_id) WHERE awarded = true;
CREATE INDEX IF NOT EXISTS idx_email_challenges_expires ON email_auth_challenges (expires_at);
