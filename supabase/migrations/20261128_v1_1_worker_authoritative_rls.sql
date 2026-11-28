-- ==============================================================================
-- CINE-XOX (CROSSCUT) v1.1 TASLAK MIGRATION:
-- CLOUDFLARE WORKER (TS) + SERVICE_ROLE OTORİTELİ RLS & TRIGGER SERTLEŞTİRMESİ
--
-- DİKKAT: Bu dosya v1.1 online açılışı öncesi İNCELEME TASLAĞIDIR.
-- v1.0 (çevrimdışı) sürümünde uygulanmaz.
--
-- Mimari Karar:
--   - Oyun kuralları, 1.000+ film kataloğu, Türkçe normalizasyon, Ters Kadraj
--     ve Altın Makara doğrulaması tek kaynak (Single Source of Truth) olarak
--     Cloudflare Worker (TypeScript) üzerinde çalışır.
--   - Cloudflare Worker doğrulanmış hamle, oda oluşturma/katılım, maç sonucu ve
--     profil istatistik güncellemelerini Supabase'e `service_role` ile yazar.
--   - İstemci (anon / authenticated) doğrudan game_rooms, room_moves,
--     match_sessions veya profiles.rating/wins/reels_balance yazamaz.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. HANDLE_NEW_USER: 9.000 İSİM HAVUZU ÇAKIŞMA HATASINI (DoS) GİDER + SERTLEŞTİR
-- ------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_raw_name text;
  v_clean_name text;
  v_fallback_name text;
begin
  -- UUID tabanlı çakışmasız varsayılan ad (4 milyar+ olasılık)
  v_fallback_name := 'Sinefil #' || upper(substr(replace(new.id::text, '-', ''), 1, 8));

  v_raw_name := coalesce(new.raw_user_meta_data->>'username', '');
  -- Kontrol karakterlerini temizle ve 20 karakterle sınırla
  v_clean_name := left(trim(regexp_replace(v_raw_name, E'[\\x00-\\x1F\\x7F]', '', 'g')), 20);

  if length(v_clean_name) < 3 then
    v_clean_name := v_fallback_name;
  end if;

  begin
    insert into public.profiles (
      id,
      user_id,
      username,
      avatar_id,
      rank_title,
      rating,
      wins,
      losses,
      draws,
      streak,
      highest_combo,
      reels_balance,
      letterboxd_username,
      updated_at
    ) values (
      new.id,
      new.id::text,
      v_clean_name,
      coalesce(nullif(left(trim(new.raw_user_meta_data->>'avatar_id'), 60), ''), 'avatar_director'),
      'Bilet Kontrolörü',
      1000,
      0,
      0,
      0,
      0,
      0,
      350,
      nullif(left(trim(new.raw_user_meta_data->>'letterboxd_username'), 40), ''),
      timezone('utc'::text, now())
    )
    on conflict (id) do nothing;
  exception
    when unique_violation then
      -- İstenen username başka bir kullanıcıdaysa oturum açmayı kırmadan UUID adına düş
      insert into public.profiles (
        id, user_id, username, avatar_id, rank_title,
        rating, wins, losses, draws, streak, highest_combo, reels_balance, updated_at
      ) values (
        new.id, new.id::text, v_fallback_name, 'avatar_director', 'Bilet Kontrolörü',
        1000, 0, 0, 0, 0, 0, 350, timezone('utc'::text, now())
      )
      on conflict (id) do nothing;
  end;

  return new;
end;
$$;

-- ------------------------------------------------------------------------------
-- 2. CHANGE_USERNAME: SEARCH_PATH VE YETKİ SERTLEŞTİRMESİ
-- ------------------------------------------------------------------------------
create or replace function public.change_username(new_username text)
returns json
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_id uuid;
  clean_username text;
  is_taken boolean;
begin
  caller_id := auth.uid();
  if caller_id is null then
    return pg_catalog.json_build_object('success', false, 'error', 'Yetkisiz erişim. Oturum bulunamadı.');
  end if;

  clean_username := trim(regexp_replace(coalesce(new_username, ''), E'[\\x00-\\x1F\\x7F]', '', 'g'));
  if length(clean_username) < 3 or length(clean_username) > 20 then
    return pg_catalog.json_build_object('success', false, 'error', 'Kullanıcı adı 3 ile 20 karakter arasında olmalıdır.');
  end if;

  select exists(
    select 1 from public.profiles
    where lower(trim(username)) = lower(clean_username)
      and id != caller_id
  ) into is_taken;

  if is_taken then
    return pg_catalog.json_build_object('success', false, 'error', 'Bu kullanıcı adı zaten alınmış.');
  end if;

  update public.profiles
  set username = clean_username,
      updated_at = timezone('utc'::text, now())
  where id = caller_id;

  return pg_catalog.json_build_object('success', true, 'username', clean_username);
end;
$$;

revoke execute on function public.change_username(text) from public, anon;
grant execute on function public.change_username(text) to authenticated;

-- ------------------------------------------------------------------------------
-- 3. ESKİ DOĞRULAMASIZ submit_move RPC'Yİ İSTEMCİYE KAPAT (p_is_stealing DAHİL)
--    Artık yalnızca Cloudflare Worker (service_role) hamle işler.
-- ------------------------------------------------------------------------------
revoke execute on function public.submit_move(text, integer, text, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.submit_move(text, integer, text, jsonb, boolean) to service_role;

-- ------------------------------------------------------------------------------
-- 4. PROFILES: İSTEMCİDEN DOĞRUDAN RATING / WIN / REELS MANİPÜLASYONUNU ENGELLE
--    Yalnızca service_role (Cloudflare Worker) istatistik ve bakiye güncelleyebilir.
-- ------------------------------------------------------------------------------
create or replace function public.guard_profile_server_columns()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  -- service_role veya postgres dahili çağrıları tüm alanları güncelleyebilir
  if current_user in ('postgres', 'service_role', 'supabase_admin')
     or coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  -- İstemciden gelen doğrudan UPDATE'lerde sunucu-otoriteli alanlar değiştirilemez
  if new.rating is distinct from old.rating
     or new.wins is distinct from old.wins
     or new.losses is distinct from old.losses
     or new.draws is distinct from old.draws
     or new.streak is distinct from old.streak
     or new.highest_combo is distinct from old.highest_combo
     or new.reels_balance is distinct from old.reels_balance
     or new.rank_title is distinct from old.rank_title
     or new.user_id is distinct from old.user_id then
    raise exception 'Sunucu-otoriteli profil alanları istemciden güncellenemez.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_profile_server_columns on public.profiles;
create trigger trg_guard_profile_server_columns
  before update on public.profiles
  for each row execute function public.guard_profile_server_columns();

-- ------------------------------------------------------------------------------
-- 5. STRICT WORKER-AUTHORITATIVE RLS POLİTİKALARI
--    - (select auth.uid()) initPlan önbelleklemesi ile 5-10x daha hızlı RLS
--    - İstemcilerin game_rooms, room_moves ve match_sessions tablolarına doğrudan
--      INSERT / UPDATE / DELETE yetkisi tamamen kapatılır (yalnızca service_role).
--    - game_rooms SELECT yalnızca odanın katılımcılarına açılır (özel oda listeleme biter).
-- ------------------------------------------------------------------------------

-- PROFILES
drop policy if exists "profiles_select_public" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;

create policy "profiles_select_public"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

-- Profil satırı yalnızca handle_new_user trigger'ı ile oluşur; istemci doğrudan INSERT edemez.
-- İstemci yalnızca kendi kozmetik alanlarını (avatar_id, username) güncelleyebilir (trigger korumalı).
create policy "profiles_update_own_cosmetic"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- GAME_ROOMS (Doğrudan INSERT/UPDATE/DELETE kapalı -> Cloudflare Worker service_role)
drop policy if exists "game_rooms_select_all" on public.game_rooms;
drop policy if exists "game_rooms_insert_host" on public.game_rooms;
drop policy if exists "game_rooms_update_participants" on public.game_rooms;

create policy "game_rooms_select_participants"
  on public.game_rooms
  for select
  to authenticated
  using (
    (select auth.uid()) = host_id
    or (select auth.uid()) = guest_id
  );

-- ROOM_MOVES (Doğrudan INSERT kapalı -> Cloudflare Worker service_role)
drop policy if exists "room_moves_select_participants" on public.room_moves;
drop policy if exists "room_moves_insert_turn_player" on public.room_moves;

create policy "room_moves_select_participants"
  on public.room_moves
  for select
  to authenticated
  using (
    exists (
      select 1 from public.game_rooms gr
      where gr.room_code = room_moves.room_code
        and (gr.host_id = (select auth.uid()) or gr.guest_id = (select auth.uid()))
    )
  );

-- MATCH_SESSIONS (Doğrudan INSERT kapalı -> Cloudflare Worker service_role)
drop policy if exists "match_sessions_select_all" on public.match_sessions;
drop policy if exists "match_sessions_insert_participant" on public.match_sessions;

create policy "match_sessions_select_participants"
  on public.match_sessions
  for select
  to authenticated
  using (
    (select auth.uid()) = player_x_id
    or (select auth.uid()) = player_o_id
  );

-- ------------------------------------------------------------------------------
-- 6. EKSİK YABANCI ANAHTAR (FK) İNDEKSLERİ (delete_user_account CASCADE HIZI)
-- ------------------------------------------------------------------------------
create index if not exists idx_game_rooms_host_id on public.game_rooms (host_id);
create index if not exists idx_game_rooms_guest_id on public.game_rooms (guest_id);
create index if not exists idx_room_moves_player_id on public.room_moves (player_id);
create index if not exists idx_match_sessions_winner_id on public.match_sessions (winner_id);
