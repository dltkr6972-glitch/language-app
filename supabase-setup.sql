-- user_sessions 테이블
create table if not exists user_sessions (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  lang text not null,
  level integer not null,
  situation text not null,
  completed_at bigint not null,
  phrases jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

alter table user_sessions enable row level security;

create policy "users can read own sessions"
  on user_sessions for select
  using (auth.uid() = user_id);

create policy "users can insert own sessions"
  on user_sessions for insert
  with check (auth.uid() = user_id);

create policy "users can update own sessions"
  on user_sessions for update
  using (auth.uid() = user_id);

-- user_vocab 테이블
create table if not exists user_vocab (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  ko text not null,
  target text not null,
  lang text not null,
  added_at bigint not null,
  review_count integer not null default 1,
  created_at timestamptz default now(),
  unique (user_id, ko, target, lang)
);

alter table user_vocab enable row level security;

create policy "users can read own vocab"
  on user_vocab for select
  using (auth.uid() = user_id);

create policy "users can insert own vocab"
  on user_vocab for insert
  with check (auth.uid() = user_id);

create policy "users can update own vocab"
  on user_vocab for update
  using (auth.uid() = user_id);

create policy "users can delete own vocab"
  on user_vocab for delete
  using (auth.uid() = user_id);
