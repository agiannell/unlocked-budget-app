create table if not exists groups (
  group_id uuid primary key default gen_random_uuid(),
  user_id uuid,
  name text
);
