-- Gama Singles: esquema para Supabase.
-- Pégalo en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.

create table if not exists public.cards (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  price_clp   integer not null check (price_clp > 0),
  image_url   text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists cards_created_at_idx on public.cards (created_at desc);

create table if not exists public.login_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  at timestamptz not null default now()
);

create index if not exists login_attempts_ip_at_idx on public.login_attempts (ip, at);

-- RLS activado y sin políticas: nadie entra con la clave pública (anon).
-- El sitio usa la service role key, solo desde el servidor.
alter table public.cards enable row level security;
alter table public.login_attempts enable row level security;

-- Bucket público para las fotos (lectura pública, escritura solo con service role).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cards', 'cards', true, 8388608, array['image/webp'])
on conflict (id) do nothing;
