create table if not exists users (
  user_id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null,
  password text not null,
  profile_pic text
);
