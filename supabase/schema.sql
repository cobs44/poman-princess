-- 포만공주 DB 설정
-- Supabase 대시보드 > SQL Editor > New query 에 이 파일 전체를 붙여넣고 Run 하세요.
-- 여러 번 실행해도 괜찮게 만들었어요 (이미 있는 건 건너뛰거나 새로 덮어써요).
--
-- 권한 원칙
--   · 브라우저는 공개(anon) 키만 갖고 있어서, 누가 무엇을 읽고 쓸 수 있는지는 모두 여기 규칙(RLS)이 정해요.
--   · 몸무게와 끼니별 기록은 본인만 읽어요. 친구에게는 하루 평균 포만감만, 그것도 '나만보기'가 아닐 때만 보여요.
--   · 친구 관계는 신청 → 수락이 돼야 맺어져요.

-- ============ 1. 테이블 ============

-- 프로필: 가입하면 자동으로 한 줄 생겨요 (아래 트리거)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique check (username ~ '^[a-z0-9_]{4,16}$'),
  name        text check (char_length(name) between 1 and 12),
  gender      text not null default 'f' check (gender in ('f', 'm')),
  hair        text not null default '#8A5A4A' check (hair ~ '^#[0-9A-Fa-f]{6}$'),
  theme       text not null default 'gingham' check (theme in ('gingham', 'night', 'stripe', 'lace', 'meadow')),
  vis         text not null default 'friends' check (vis in ('public', 'friends', 'private')),
  best        int  not null default 80 check (best between 20 and 100),
  cur_kg      numeric(5, 1) check (cur_kg between 25 and 250),
  goal_kg     numeric(5, 1) check (goal_kg between 25 and 250),
  created_at  timestamptz not null default now()
);

-- 끼니 기록 형식 검사: [{ "meal": "점심", "v": 55 }, ...] 최대 12개
create or replace function public.valid_entries(j jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(j) = 'array'
     and jsonb_array_length(j) <= 12
     and not exists (
       select 1 from jsonb_array_elements(j) as e(x)
       where case
         when jsonb_typeof(x) <> 'object' then true
         when coalesce(jsonb_typeof(x -> 'v'), '') <> 'number' then true
         when (x ->> 'v')::numeric < 0 or (x ->> 'v')::numeric > 100 then true
         when coalesce(x ->> 'meal', '') not in ('아침', '점심', '저녁', '간식') then true
         else false
       end
     )
$$;

-- 하루 기록: 사용자 × 날짜당 한 줄
create table if not exists public.logs (
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day         date not null,
  entries     jsonb not null default '[]'::jsonb check (public.valid_entries(entries)),
  updated_at  timestamptz not null default now(),
  primary key (user_id, day)
);

-- 친구 관계: requester가 신청, addressee가 수락하면 accepted
create table if not exists public.friendships (
  requester   uuid not null references public.profiles (id) on delete cascade,
  addressee   uuid not null references public.profiles (id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at  timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
create index if not exists friendships_addressee_idx on public.friendships (addressee);

-- 다이어리: author가 target의 페이지에 남긴 응원
create table if not exists public.diary (
  id          bigint generated always as identity primary key,
  author      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target      uuid not null references public.profiles (id) on delete cascade,
  acro        boolean not null default false,
  heads       text[] not null default '{}' check (cardinality(heads) <= 12),
  lines       text[] not null check (cardinality(lines) between 1 and 12 and char_length(array_to_string(lines, '')) <= 300),
  created_at  timestamptz not null default now()
);
create index if not exists diary_target_idx on public.diary (target);

-- ============ 2. 가입하면 프로필 자동 생성 ============
-- 아이디는 로그인 주소(아이디@도메인)의 앞부분에서 가져와요. 그래서 아이디 중복은 로그인 주소 중복과 같이 막혀요.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username) values (new.id, lower(split_part(new.email, '@', 1)));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ 3. 함수 (앱이 rpc로 불러요) ============

-- 나와 그 사람이 수락된 친구인지 (다른 사람끼리의 관계는 물어볼 수 없어요)
drop policy if exists "diary: write to friend" on public.diary; -- 옛 함수(are_friends)를 쓰던 규칙을 먼저 지워요
drop function if exists public.are_friends(uuid, uuid);
create or replace function public.is_my_friend(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = (select auth.uid()) and f.addressee = other)
        or (f.requester = other and f.addressee = (select auth.uid())))
  )
$$;

-- 가입 화면의 아이디 중복 확인 (로그인 전에도 부를 수 있어요)
create or replace function public.username_available(u text) returns boolean
language sql stable security definer set search_path = '' as $$
  select lower(u) ~ '^[a-z0-9_]{4,16}$'
     and not exists (select 1 from public.profiles p where p.username = lower(u))
$$;

-- 내 공주단 카드: 수락된 친구만. 몸무게는 절대 보내지 않고, 나만보기 친구는 이름·기록을 가려요
create or replace function public.my_club()
returns table (id uuid, username text, name text, gender text, hair text, theme text, vis text, best int, days jsonb)
language sql stable security definer set search_path = '' as $$
  select p.id,
         case when p.vis = 'private' then null else p.username end,
         case when p.vis = 'private' then null else p.name end,
         p.gender, p.hair, p.theme, p.vis, p.best,
         case when p.vis = 'private' then null else (
           select coalesce(jsonb_object_agg(l.day::text, (
                    select round(avg((e.x ->> 'v')::numeric)) from jsonb_array_elements(l.entries) as e(x)
                  )), '{}'::jsonb)
           from public.logs l
           where l.user_id = p.id and l.day >= current_date - 60 and jsonb_array_length(l.entries) > 0
         ) end
  from public.friendships f
  join public.profiles p
    on p.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where f.status = 'accepted'
    and auth.uid() in (f.requester, f.addressee)
    and p.name is not null
$$;

-- 나에게 온 친구 신청
create or replace function public.pending_requests()
returns table (id uuid, username text, name text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.name
  from public.friendships f join public.profiles p on p.id = f.requester
  where f.addressee = auth.uid() and f.status = 'pending'
  order by f.created_at
$$;

-- 친구 신청: 결과 sent / accepted(상대도 나에게 신청해 둔 경우) / already / not_found / self / limit
create or replace function public.request_friend(u text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me   uuid := auth.uid();
  them uuid;
begin
  if me is null then raise exception 'login required'; end if;
  select p.id into them from public.profiles p where p.username = lower(trim(u)) and p.name is not null;
  if them is null then return 'not_found'; end if;
  if them = me then return 'self'; end if;
  if exists (select 1 from public.friendships f where f.requester = me and f.addressee = them)
     or exists (select 1 from public.friendships f where f.requester = them and f.addressee = me and f.status = 'accepted') then
    return 'already';
  end if;
  if exists (select 1 from public.friendships f where f.requester = them and f.addressee = me and f.status = 'pending') then
    update public.friendships set status = 'accepted' where requester = them and addressee = me;
    return 'accepted';
  end if;
  if (select count(*) from public.friendships f where f.requester = me and f.status = 'pending') >= 30 then
    return 'limit';
  end if;
  insert into public.friendships (requester, addressee) values (me, them);
  return 'sent';
end $$;

-- 받은 신청 수락/거절
create or replace function public.respond_friend(from_id uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if accept then
    update public.friendships set status = 'accepted'
     where requester = from_id and addressee = auth.uid() and status = 'pending';
  else
    delete from public.friendships
     where requester = from_id and addressee = auth.uid() and status = 'pending';
  end if;
end $$;

-- 함수 실행 권한: 아이디 확인만 로그인 전에 허용
revoke execute on function public.is_my_friend(uuid), public.my_club(), public.pending_requests(),
  public.request_friend(text), public.respond_friend(uuid, boolean) from public, anon;
grant execute on function public.is_my_friend(uuid), public.my_club(), public.pending_requests(),
  public.request_friend(text), public.respond_friend(uuid, boolean) to authenticated;
-- 트리거 전용 함수는 아무도 직접 부를 수 없게
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;

-- ============ 4. 행 단위 권한 (RLS) ============

alter table public.profiles    enable row level security;
alter table public.logs        enable row level security;
alter table public.friendships enable row level security;
alter table public.diary       enable row level security;

-- 프로필: 본인 것만 읽고 고쳐요. 아이디·가입일은 못 바꿔요
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, gender, hair, theme, vis, best, cur_kg, goal_kg) on public.profiles to authenticated;

-- 기록: 본인 것만
drop policy if exists "logs: own" on public.logs;
create policy "logs: own" on public.logs for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.logs from anon;
grant select, insert, update, delete on public.logs to authenticated;

-- 친구 관계: 당사자만 보고, 끊을 수 있어요. 맺는 건 request_friend / respond_friend 함수로만
drop policy if exists "friendships: read own" on public.friendships;
create policy "friendships: read own" on public.friendships for select to authenticated using ((select auth.uid()) in (requester, addressee));
drop policy if exists "friendships: delete own" on public.friendships;
create policy "friendships: delete own" on public.friendships for delete to authenticated using ((select auth.uid()) in (requester, addressee));
revoke all on public.friendships from anon;
revoke insert, update on public.friendships from authenticated;
grant select, delete on public.friendships to authenticated;

-- 다이어리: 쓴 사람과 받은 사람만 읽어요. 수락된 친구에게만 쓸 수 있어요
drop policy if exists "diary: read own" on public.diary;
create policy "diary: read own" on public.diary for select to authenticated using ((select auth.uid()) in (author, target));
drop policy if exists "diary: write to friend" on public.diary;
create policy "diary: write to friend" on public.diary for insert to authenticated
  with check (author = (select auth.uid()) and public.is_my_friend(target));
drop policy if exists "diary: delete own" on public.diary;
create policy "diary: delete own" on public.diary for delete to authenticated using ((select auth.uid()) in (author, target));
revoke all on public.diary from anon;
revoke update on public.diary from authenticated;
grant select, insert, delete on public.diary to authenticated;

-- ============ 5. 공주 갤러리 · 공주의 방 · 탈퇴 (v0.5) ============
-- 모르는 공주끼리는 하트만 주고받아요. 자유 글(방명록)은 수락된 친구 다이어리에서만.

create table if not exists public.hearts (
  giver       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target      uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (giver, target),
  check (giver <> target)
);
create index if not exists hearts_target_idx on public.hearts (target);

create table if not exists public.room_visits (
  visitor     uuid not null references public.profiles (id) on delete cascade,
  target      uuid not null references public.profiles (id) on delete cascade,
  day         date not null default current_date,
  primary key (visitor, target, day)
);
create index if not exists room_visits_target_idx on public.room_visits (target, day);

-- 두 테이블은 함수로만 다뤄요 (직접 읽기·쓰기 없음)
alter table public.hearts      enable row level security;
alter table public.room_visits enable row level security;
revoke all on public.hearts, public.room_visits from anon, authenticated;

-- 최근 60일 하루 평균 (내부용)
create or replace function public.day_avgs(uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(l.day::text, (
           select round(avg((e.x ->> 'v')::numeric)) from jsonb_array_elements(l.entries) as e(x)
         )), '{}'::jsonb)
  from public.logs l
  where l.user_id = uid and l.day >= current_date - 60 and jsonb_array_length(l.entries) > 0
$$;

-- 내가 그 방을 볼 수 있나: 나 자신 · 전체공개 · 수락된 친구(나만보기 제외)
create or replace function public.can_see_room(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.profiles p
    where p.id = t and p.name is not null
      and (p.id = (select auth.uid()) or p.vis = 'public' or (p.vis = 'friends' and public.is_my_friend(p.id)))
  )
$$;

-- 갤러리: 로그인한 공주에게 전체공개 카드만 (몸무게는 보내지 않아요)
create or replace function public.public_gallery(sort text default 'new')
returns table (id uuid, username text, name text, gender text, hair text, theme text, vis text, best int, days jsonb, hearts int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.name, p.gender, p.hair, p.theme, p.vis, p.best, public.day_avgs(p.id),
         (select count(*)::int from public.hearts h where h.target = p.id)
  from public.profiles p
  where p.vis = 'public' and p.name is not null and (select auth.uid()) is not null
  order by case when sort = 'hot' then (select count(*) from public.hearts h where h.target = p.id) end desc nulls last,
           p.created_at desc
  limit 60
$$;

-- 방 들어가기: 남의 방이면 오늘 방문 1회 기록, 방문자 수와 하트 수를 돌려줘요
create or replace function public.visit_room(t uuid)
returns table (today int, total int, hearts int, hearted boolean)
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not public.can_see_room(t) then return; end if;
  if t <> me then
    insert into public.room_visits (visitor, target) values (me, t) on conflict do nothing;
  end if;
  return query select
    (select count(*)::int from public.room_visits v where v.target = t and v.day = current_date),
    (select count(*)::int from public.room_visits v where v.target = t),
    (select count(*)::int from public.hearts h where h.target = t),
    exists (select 1 from public.hearts h where h.target = t and h.giver = me);
end $$;

-- 반짝(하트) 보내기 / 취소
create or replace function public.toggle_heart(t uuid)
returns table (hearts int, hearted boolean)
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if t = me or not public.can_see_room(t) then raise exception 'not allowed'; end if;
  if exists (select 1 from public.hearts h where h.giver = me and h.target = t) then
    delete from public.hearts h where h.giver = me and h.target = t;
  else
    insert into public.hearts (giver, target) values (me, t);
  end if;
  return query select (select count(*)::int from public.hearts h where h.target = t),
                      exists (select 1 from public.hearts h where h.giver = me and h.target = t);
end $$;

-- 친구 끊기 (신청 취소도 같이)
create or replace function public.unfriend(other uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.friendships f
  where (f.requester = (select auth.uid()) and f.addressee = other)
     or (f.requester = other and f.addressee = (select auth.uid()))
$$;

-- 회원 탈퇴: 계정을 지우면 프로필·기록·친구·다이어리·하트·방문이 모두 함께 지워져요
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- my_club도 같은 하루 평균 함수를 쓰게
create or replace function public.my_club()
returns table (id uuid, username text, name text, gender text, hair text, theme text, vis text, best int, days jsonb)
language sql stable security definer set search_path = '' as $$
  select p.id,
         case when p.vis = 'private' then null else p.username end,
         case when p.vis = 'private' then null else p.name end,
         p.gender, p.hair, p.theme, p.vis, p.best,
         case when p.vis = 'private' then null else public.day_avgs(p.id) end
  from public.friendships f
  join public.profiles p
    on p.id = case when f.requester = (select auth.uid()) then f.addressee else f.requester end
  where f.status = 'accepted'
    and (select auth.uid()) in (f.requester, f.addressee)
    and p.name is not null
$$;

revoke execute on function public.day_avgs(uuid), public.can_see_room(uuid) from public, anon, authenticated;
revoke execute on function public.public_gallery(text), public.visit_room(uuid), public.toggle_heart(uuid),
  public.unfriend(uuid), public.delete_my_account() from public, anon;
grant execute on function public.public_gallery(text), public.visit_room(uuid), public.toggle_heart(uuid),
  public.unfriend(uuid), public.delete_my_account() to authenticated;

-- ============ 6. 신고 · 숨김 (v0.6) ============
-- 서로 다른 공주 3명이 신고하면 갤러리에서 자동으로 숨겨요. 신고한 사람의 갤러리에선 바로 안 보여요.
-- 닉네임을 바꾸면 신고가 초기화돼요 (대부분의 문제가 닉네임이라서). 친구 사이 화면은 그대로예요.
alter table public.profiles add column if not exists hidden boolean not null default false;

create table if not exists public.reports (
  reporter    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target      uuid not null references public.profiles (id) on delete cascade,
  reason      text not null check (reason in ('name', 'harass', 'spam', 'etc')),
  created_at  timestamptz not null default now(),
  primary key (reporter, target),
  check (reporter <> target)
);
create index if not exists reports_target_idx on public.reports (target);
-- active: 자동 숨김 집계에 들어가는 신고. 닉네임이 바뀌면 false가 되지만, 신고한 사람의 '내 갤러리에서 숨기기'는 그대로 유지돼요
alter table public.reports add column if not exists active boolean not null default true;
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;

create or replace function public.report_card(t uuid, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or t = me then raise exception 'not allowed'; end if;
  if not public.can_see_room(t) then raise exception 'not allowed'; end if;
  insert into public.reports (reporter, target, reason) values (me, t, reason) on conflict do nothing;
  if (select count(*) from public.reports r where r.target = t and r.active) >= 3 then
    update public.profiles set hidden = true where id = t;
  end if;
end $$;

-- 닉네임이 바뀌면 신고·숨김 초기화
create or replace function public.reset_reports_on_rename() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.name is distinct from old.name then
    update public.reports set active = false where target = new.id;
    new.hidden := false;
  end if;
  return new;
end $$;
drop trigger if exists on_profile_rename on public.profiles;
create trigger on_profile_rename before update of name on public.profiles
  for each row execute function public.reset_reports_on_rename();

-- 갤러리·방 열람에 숨김과 '내가 신고한 카드' 반영
create or replace function public.can_see_room(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.profiles p
    where p.id = t and p.name is not null
      and (p.id = (select auth.uid())
        or (p.vis = 'friends' and public.is_my_friend(p.id))
        or (p.vis = 'public' and (public.is_my_friend(p.id) or (
              not p.hidden
              and not exists (select 1 from public.reports r where r.reporter = (select auth.uid()) and r.target = p.id)))))
  )
$$;

create or replace function public.public_gallery(sort text default 'new')
returns table (id uuid, username text, name text, gender text, hair text, theme text, vis text, best int, days jsonb, hearts int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.name, p.gender, p.hair, p.theme, p.vis, p.best, public.day_avgs(p.id),
         (select count(*)::int from public.hearts h where h.target = p.id)
  from public.profiles p
  where p.vis = 'public' and p.name is not null and (select auth.uid()) is not null
    and (not p.hidden or p.id = (select auth.uid()))
    and not exists (select 1 from public.reports r where r.reporter = (select auth.uid()) and r.target = p.id)
  order by case when sort = 'hot' then (select count(*) from public.hearts h where h.target = p.id) end desc nulls last,
           p.created_at desc
  limit 60
$$;

revoke execute on function public.reset_reports_on_rename() from public, anon, authenticated;
revoke execute on function public.report_card(uuid, text) from public, anon;
grant execute on function public.report_card(uuid, text) to authenticated;
-- hidden은 본인이 직접 못 바꿔요 (update 권한 목록에 없음)
