-- ==============================================================================
-- ROLLBACK: 20261128_v1_1_worker_authoritative_rls.sql
-- ==============================================================================

drop index if exists public.idx_match_sessions_winner_id;
drop index if exists public.idx_room_moves_player_id;
drop index if exists public.idx_game_rooms_guest_id;
drop index if exists public.idx_game_rooms_host_id;

drop trigger if exists trg_guard_profile_server_columns on public.profiles;
drop function if exists public.guard_profile_server_columns();

drop policy if exists "profiles_update_own_cosmetic" on public.profiles;
drop policy if exists "game_rooms_select_participants" on public.game_rooms;
drop policy if exists "match_sessions_select_participants" on public.match_sessions;
