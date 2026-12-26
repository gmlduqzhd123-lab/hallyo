-- 2026.12.22 판 수상 명세. 기존 records와 독립적이며 앱에서는 읽기만 허용합니다.
create table if not exists public.swim_awards (
  code text primary key check (code ~ '^[0-9]{4}-[0-9]{3}$'),
  year smallint not null check (year = left(code, 4)::integer),
  meet text not null,
  scope text not null check (scope in ('전국', '지역')),
  stage text not null check (stage in ('본선', '선발전', '일반')),
  division text not null,
  event text not null,
  prize text not null check (prize in ('1위', '2위', '3위', '최우수선수')),
  members text[] not null,
  race_date date check (extract(year from race_date) = year),
  final_cs integer check (final_cs > 0),
  source_page smallint not null check (source_page between 5 and 21),
  check ((event = '특별상') = (prize = '최우수선수')),
  check (cardinality(members) = case when event like '%계영 %' then 4 else 1 end),
  check (array_position(members, null) is null)
);

alter table public.swim_awards enable row level security;
revoke all on public.swim_awards from public, anon, authenticated;
grant select on public.swim_awards to authenticated;
drop policy if exists "Staff read swim awards" on public.swim_awards;
create policy "Staff read swim awards" on public.swim_awards
  for select to authenticated using ((select public.is_admin_or_coach()));
