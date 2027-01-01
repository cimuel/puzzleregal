-- Puzzleregal – Migration 0011: Trainingsbereich (Figur, Trainings mit Reflexion, To-do-Liste, Duo)
-- Im Supabase SQL-Editor einmal ausführen (nach 0010), danach supabase/audit.sql.
-- Sichtbarkeit: Trainingsdaten sieht nur die Person selbst und ihr bestätigtes Duo, nicht die ganze Community.

-- ============================================================
-- 1. Tabellen
-- ============================================================
create table public.training_players (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  partner_id uuid references public.profiles (id) on delete set null,      -- Duo gilt erst, wenn beide einander gewählt haben
  state      jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object' and pg_column_size(state) < 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (partner_id is null or partner_id <> profile_id)
);
create index training_players_partner_idx on public.training_players (partner_id);

create table public.training_sessions (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  origin_id  uuid references public.training_sessions (id) on delete set null,  -- bei Paarübungen: Training der anderen Person
  status     text not null default 'planned' check (status in ('planned', 'running', 'reflect', 'done')),
  exercise   text not null check (char_length(exercise) between 1 and 40),
  data       jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 60000),
  cheered_at timestamptz,
  done_at    timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, origin_id)
);
create index training_sessions_profile_idx on public.training_sessions (profile_id, created_at desc);

create table public.training_todos (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  is_duo     boolean not null default false,
  text       text not null check (char_length(btrim(text)) between 1 and 200),
  done_at    timestamptz,
  done_by    uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index training_todos_profile_idx on public.training_todos (profile_id);

create trigger training_players_updated  before update on public.training_players  for each row execute function public.set_updated_at();
create trigger training_sessions_updated before update on public.training_sessions for each row execute function public.set_updated_at();

-- ============================================================
-- 2. Duo: nur gültig, wenn beide freigegeben sind und einander gewählt haben
-- ============================================================
create function public.training_is_duo(p_other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.training_players me
    join public.training_players you on you.profile_id = me.partner_id and you.partner_id = me.profile_id
    join public.profiles p on p.id = you.profile_id and p.status = 'approved'
    where me.profile_id = auth.uid() and you.profile_id = p_other);
$$;

-- Paarübung beendet: legt der anderen Person dasselbe Training zur eigenen Reflexion hin
create function public.training_share_session(p_session uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_s       public.training_sessions%rowtype;
  v_partner uuid;
  v_id      uuid;
begin
  if not public.is_approved() then raise exception 'Nicht berechtigt' using errcode = '42501'; end if;
  select * into v_s from public.training_sessions where id = p_session and profile_id = auth.uid();
  if not found then raise exception 'Nicht berechtigt' using errcode = '42501'; end if;
  if v_s.origin_id is not null then raise exception 'Dieses Training wurde bereits geteilt.'; end if;
  if v_s.status not in ('reflect', 'done') then raise exception 'Das Training ist noch nicht beendet.'; end if;
  select partner_id into v_partner from public.training_players where profile_id = auth.uid();
  if v_partner is null or not public.training_is_duo(v_partner) then return null; end if;
  insert into public.training_sessions (profile_id, origin_id, status, exercise, data)
  values (v_partner, v_s.id, 'reflect', v_s.exercise, v_s.data - 'refl' - 'reward')
  on conflict (profile_id, origin_id) do nothing
  returning id into v_id;
  return v_id;
end $$;

-- Anfeuern: nur das Duo, einmal pro abgeschlossenem Training
create function public.training_cheer(p_session uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid;
begin
  if not public.is_approved() then raise exception 'Nicht berechtigt' using errcode = '42501'; end if;
  select profile_id into v_owner from public.training_sessions where id = p_session and status = 'done';
  if v_owner is null or not public.training_is_duo(v_owner) then raise exception 'Nicht berechtigt' using errcode = '42501'; end if;
  update public.training_sessions set cheered_at = coalesce(cheered_at, now()) where id = p_session;
end $$;

-- ============================================================
-- 3. Rechte: alles entziehen, dann gezielt vergeben
-- ============================================================
revoke all on public.training_players, public.training_sessions, public.training_todos from public, anon, authenticated;
grant select on public.training_players, public.training_sessions, public.training_todos to authenticated;
grant insert (profile_id, partner_id, state), update (partner_id, state) on public.training_players to authenticated;
grant insert (id, profile_id, status, exercise, data, done_at), update (status, data, done_at), delete on public.training_sessions to authenticated;
grant insert (id, profile_id, is_duo, text), update (text, done_at, done_by), delete on public.training_todos to authenticated;

revoke execute on function public.training_is_duo(uuid), public.training_share_session(uuid), public.training_cheer(uuid) from public, anon;
grant execute on function public.training_is_duo(uuid), public.training_share_session(uuid), public.training_cheer(uuid) to authenticated;

-- ============================================================
-- 4. Zeilenregeln
-- ============================================================
alter table public.training_players  enable row level security;
alter table public.training_sessions enable row level security;
alter table public.training_todos    enable row level security;

-- Figur: eigene, und wer mich als Duo gewählt hat (sonst könnte ich die Anfrage nicht sehen)
create policy training_players_select on public.training_players for select to authenticated
  using (public.is_approved() and (profile_id = auth.uid() or partner_id = auth.uid()));
create policy training_players_insert on public.training_players for insert to authenticated
  with check (public.is_approved() and profile_id = auth.uid());
create policy training_players_update on public.training_players for update to authenticated
  using (public.is_approved() and profile_id = auth.uid()) with check (public.is_approved() and profile_id = auth.uid());

create policy training_sessions_select on public.training_sessions for select to authenticated
  using (public.is_approved() and (profile_id = auth.uid() or public.training_is_duo(profile_id)));
create policy training_sessions_insert on public.training_sessions for insert to authenticated
  with check (public.is_approved() and profile_id = auth.uid());
create policy training_sessions_update on public.training_sessions for update to authenticated
  using (public.is_approved() and profile_id = auth.uid()) with check (public.is_approved() and profile_id = auth.uid());
create policy training_sessions_delete on public.training_sessions for delete to authenticated
  using (public.is_approved() and profile_id = auth.uid());

-- To-dos: eigene, dazu gemeinsame des Duos (beide dürfen abhaken, ändern und löschen)
create policy training_todos_select on public.training_todos for select to authenticated
  using (public.is_approved() and (profile_id = auth.uid() or (is_duo and public.training_is_duo(profile_id))));
create policy training_todos_insert on public.training_todos for insert to authenticated
  with check (public.is_approved() and profile_id = auth.uid());
create policy training_todos_update on public.training_todos for update to authenticated
  using (public.is_approved() and (profile_id = auth.uid() or (is_duo and public.training_is_duo(profile_id))))
  with check (public.is_approved() and (done_by is null or done_by = auth.uid() or public.training_is_duo(done_by))
              and (profile_id = auth.uid() or (is_duo and public.training_is_duo(profile_id))));
create policy training_todos_delete on public.training_todos for delete to authenticated
  using (public.is_approved() and (profile_id = auth.uid() or (is_duo and public.training_is_duo(profile_id))));
