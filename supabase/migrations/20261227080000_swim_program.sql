-- 수영부 지도진 전용 일지. 기존 수상, 경기기록, 상담 및 일정 테이블은 변경하지 않습니다.
begin;
create table if not exists public.swim_program_entries (
  id uuid primary key default gen_random_uuid(),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 250000
    and payload ?& array['date','kind','athlete','schedule','values','marks']
    and payload->>'kind' in ('step','training','meet','study','safety','career','recruit')
    and jsonb_typeof(payload->'values') = 'object' and jsonb_typeof(payload->'marks') = 'object'
  ),
  revision integer not null default 1 check (revision > 0),
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.users(id) on delete set null
);
alter table public.swim_program_entries enable row level security;
revoke all on public.swim_program_entries from public, anon, authenticated;
grant select, insert (id, payload), update (payload, revision, is_deleted)
  on public.swim_program_entries to authenticated;

drop policy if exists program_read on public.swim_program_entries;
create policy program_read on public.swim_program_entries for select to authenticated
  using ((select public.is_admin_or_coach()));
drop policy if exists program_add on public.swim_program_entries;
create policy program_add on public.swim_program_entries for insert to authenticated
  with check ((select public.is_admin_or_coach()) and created_by = (select auth.uid()));
drop policy if exists program_edit on public.swim_program_entries;
create policy program_edit on public.swim_program_entries for update to authenticated
  using ((select public.is_admin_or_coach()) and not is_deleted)
  with check ((select public.is_admin_or_coach()));
notify pgrst, 'reload schema';
commit;
