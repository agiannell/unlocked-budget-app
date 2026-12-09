create table if not exists categories (
  cat_id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  user_id uuid not null,
  name text,
  amount numeric default 0
);
