-- Crosscut web kimliği: Neon (Postgres 16+) şeması. Yeniden çalıştırılabilir (IF NOT EXISTS).
-- Uygulama: `npm run db:apply` (DATABASE_URL_UNPOOLED veya DATABASE_URL).
-- Kaynak: src/web/identity/server/db.ts içindeki sorgular. Kişisel veri: IP yalnızca tuzlu özet (ip_hash) olarak tutulur.

CREATE TABLE IF NOT EXISTS players (
  id                      uuid PRIMARY KEY,
  public_code             text NOT NULL UNIQUE,
  handle                  text NOT NULL,
  handle_canonical        text NOT NULL UNIQUE,
  handle_is_custom        boolean NOT NULL DEFAULT false,
  handle_changed_at       timestamptz,
  account_tier            text NOT NULL DEFAULT 'guest',
  avatar_id               text NOT NULL DEFAULT 'avatar_director',
  favorite_director       text,
  profile_visibility      text NOT NULL DEFAULT 'public' CHECK (profile_visibility IN ('public', 'private')),
  career_matches          integer NOT NULL DEFAULT 0 CHECK (career_matches >= 0),
  career_wins             integer NOT NULL DEFAULT 0 CHECK (career_wins >= 0),
  legacy_matches_claimed  integer NOT NULL DEFAULT 0,
  legacy_wins_claimed     integer NOT NULL DEFAULT 0,
  legacy_imported_at      timestamptz,
  daily_streak            integer NOT NULL DEFAULT 0,
  last_streak_date_utc    text,
  token_version           integer NOT NULL DEFAULT 1,
  deleted_at              timestamptz,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS player_identities (
  id                       uuid PRIMARY KEY,
  player_id                uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  provider                 text NOT NULL,
  provider_subject         text NOT NULL,
  encrypted_refresh_token  text,
  created_at               timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_subject)
);
ALTER TABLE player_identities ADD COLUMN IF NOT EXISTS encrypted_refresh_token text;
CREATE INDEX IF NOT EXISTS player_identities_player_idx ON player_identities (player_id);

CREATE TABLE IF NOT EXISTS handle_audit_log (
  id             bigserial PRIMARY KEY,
  player_id      uuid NOT NULL,
  old_handle     text,
  new_handle     text,
  old_canonical  text,
  new_canonical  text,
  reason         text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS handle_audit_log_player_idx ON handle_audit_log (player_id);

CREATE TABLE IF NOT EXISTS session_creation_nonces (
  nonce_hash  text PRIMARY KEY,
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  ip_hash     text NOT NULL,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS session_creation_nonces_exp_idx ON session_creation_nonces (expires_at);
CREATE INDEX IF NOT EXISTS session_creation_nonces_player_idx ON session_creation_nonces (player_id);

CREATE TABLE IF NOT EXISTS room_progress_awards (
  match_id     text PRIMARY KEY,
  utc_day      text NOT NULL,
  queue_type   text NOT NULL,
  winner_id    uuid,
  loser_id     uuid,
  pair_key     text NOT NULL,
  valid_moves  integer NOT NULL DEFAULT 0,
  duration_ms  bigint NOT NULL DEFAULT 0,
  awarded      boolean NOT NULL,
  reason       text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS room_progress_awards_pair_idx ON room_progress_awards (utc_day, pair_key) WHERE awarded;
CREATE INDEX IF NOT EXISTS room_progress_awards_winner_idx ON room_progress_awards (utc_day, winner_id) WHERE awarded;

-- E-posta ile hesap bağlama için ayrılmış tablo (şimdilik yalnızca silme akışı başvurur; satır yazılmaz).
CREATE TABLE IF NOT EXISTS email_auth_challenges (
  id                 uuid PRIMARY KEY,
  target_player_id   uuid,
  created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS email_auth_challenges_player_idx ON email_auth_challenges (target_player_id);

-- Moderasyon şikayetleri (Apple 1.2): kalıcı kayıt (Redis FIFO kuyruğunda kaybolmaz), 30 gün saklama.
CREATE TABLE IF NOT EXISTS moderation_reports (
  id             uuid PRIMARY KEY,
  match_id       text NOT NULL,
  mode           text NOT NULL,
  reporter_hash  text NOT NULL,
  reported_hash  text NOT NULL,
  reported_name  text NOT NULL,
  reason         text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  expires_at     timestamptz NOT NULL,
  UNIQUE (match_id, reporter_hash)
);
CREATE INDEX IF NOT EXISTS moderation_reports_created_idx ON moderation_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS moderation_reports_exp_idx ON moderation_reports (expires_at);

-- Crosscut "Sahne" ilerleme sistemi (docs/strategy/05 §16): gizli puan, XP, Makara, görevler. Tek kaynak sunucudur.
-- `mmr` ve `xp` sütunları `state` ile aynı yazımda güncellenir (yalnız sorgu/denetim kolaylığı); gerçek kaynak `state`.
CREATE TABLE IF NOT EXISTS player_progress (
  player_id   uuid PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  mmr         integer NOT NULL DEFAULT 1200,
  xp          bigint  NOT NULL DEFAULT 0,
  state       jsonb   NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Maç başına oyuncu başına tek kayıt: aynı maç iki kez ödül/puan yazamaz (idempotentlik) ve çift başına günlük sınır sayımı.
CREATE TABLE IF NOT EXISTS progression_events (
  match_id    text NOT NULL,
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  utc_day     text NOT NULL,
  pair_key    text NOT NULL,
  ranked      boolean NOT NULL,
  rewarded    boolean NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, player_id)
);
CREATE INDEX IF NOT EXISTS progression_events_pair_idx ON progression_events (utc_day, pair_key);

-- Puan değişim denetim izi (itiraz ve hata ayıklama). 90 gün saklanır, hesap silinince silinir.
CREATE TABLE IF NOT EXISTS rating_events (
  match_id    text NOT NULL,
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  before_mmr  integer NOT NULL,
  after_mmr   integer NOT NULL,
  reason      text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, player_id)
);
