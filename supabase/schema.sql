-- Ejecuta esto una vez en Supabase → SQL Editor.
create table if not exists public.reacciones (
  id bigint generated always as identity primary key,
  item text not null,
  cantidad smallint not null default 1 check (cantidad between 1 and 10),
  creado_en timestamptz not null default now()
);

-- Seguridad: sin políticas, nadie puede leer ni escribir con la llave pública.
-- Solo el servidor de Next.js (con la llave secreta) tiene acceso.
alter table public.reacciones enable row level security;

-- Para vaciar la tabla después de un ensayo:
-- truncate public.reacciones restart identity;
