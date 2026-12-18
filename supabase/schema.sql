-- Execute no Supabase: SQL Editor > New query > Run

create table if not exists public.projetos (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

create table if not exists public.config (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.config (id, data)
values ('geral', '{"encargos":1,"horasMes":160,"taxa":12,"horizonte":36}')
on conflict (id) do nothing;

alter table public.projetos enable row level security;
alter table public.config enable row level security;

-- Qualquer usuário logado (convidado por você) lê e edita tudo.
drop policy if exists "projetos_auth_all" on public.projetos;
create policy "projetos_auth_all" on public.projetos
  for all to authenticated using (true) with check (true);

drop policy if exists "config_auth_all" on public.config;
create policy "config_auth_all" on public.config
  for all to authenticated using (true) with check (true);

-- Atualização em tempo real entre usuários
alter publication supabase_realtime add table public.projetos;
alter publication supabase_realtime add table public.config;
