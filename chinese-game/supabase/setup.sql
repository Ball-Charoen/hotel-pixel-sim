-- เกมภาษาจีน (chinese-game/): ความก้าวหน้าของผู้เล่นที่ล็อกอินด้วย Google หนึ่งคนหนึ่งแถว
-- ใช้กับโปรเจกต์ Supabase ของเกมจีนเอง (แยกจากเกมโรงแรม) แต่ละคนอ่านและแก้ได้เฉพาะแถวของตัวเอง รันซ้ำได้ไม่พัง
create table if not exists public.chinese_progress (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 400000),
  updated_at timestamptz not null default now()
);
alter table public.chinese_progress enable row level security;
revoke all on public.chinese_progress from anon, authenticated;
grant select, insert, update, delete on public.chinese_progress to authenticated;

-- ผู้ใช้นิรนาม (is_anonymous) ใช้ตารางนี้ไม่ได้
drop policy if exists "chinese_progress: own row" on public.chinese_progress;
create policy "chinese_progress: own row" on public.chinese_progress
  for all to authenticated
  using (user_id = (select auth.uid()) and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false')
  with check (user_id = (select auth.uid()) and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');

create or replace function public.touch_chinese_progress() returns trigger
  language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
revoke all on function public.touch_chinese_progress() from public, anon, authenticated;
drop trigger if exists chinese_progress_touch on public.chinese_progress;
create trigger chinese_progress_touch before update on public.chinese_progress
  for each row execute function public.touch_chinese_progress();
