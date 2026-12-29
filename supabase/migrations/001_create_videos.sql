
create table if not exists public.videos (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  original_name text not null,
  storage_path text not null,
  duration double precision not null,
  width integer not null,
  height integer not null,
  format text not null,
  size_bytes bigint not null,
  created_at timestamptz not null default now()
);

alter table public.videos enable row level security;

create policy "Users can view their own videos"
on public.videos
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert their own videos"
on public.videos
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can delete their own videos"
on public.videos
for delete
to authenticated
using (auth.uid() = user_id);
