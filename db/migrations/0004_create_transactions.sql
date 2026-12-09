create table if not exists transactions (
  trans_id uuid primary key default gen_random_uuid(),
  user_id uuid,
  cat_id uuid,
  name text,
  date timestamp,
  amount numeric default 0,
  notes text,
  type text not null
);
