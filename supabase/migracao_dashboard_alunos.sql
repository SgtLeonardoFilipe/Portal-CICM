-- CICM: cadastro de alunos restrito aos instrutores, sem acesso direto via chave anon.
-- Executar no SQL Editor do projeto CICM; não modifica pedidos/recados existentes.
create extension if not exists pgcrypto;
create table if not exists public.cicm_portal_alunos (
  id uuid primary key default gen_random_uuid(),
  chave text not null unique check (char_length(chave) between 3 and 250),
  nome text not null check (char_length(btrim(nome)) between 1 and 120),
  equipe text not null check (char_length(btrim(equipe)) between 1 and 100),
  posto_graduacao text check (posto_graduacao is null or char_length(posto_graduacao) <= 100),
  ativo boolean not null default true,
  atualizado_em timestamptz not null default now()
);
create index if not exists cicm_portal_alunos_equipe_idx on public.cicm_portal_alunos(equipe);
alter table public.cicm_portal_alunos enable row level security;
revoke all on public.cicm_portal_alunos from anon, authenticated;
-- Sem políticas para anon/authenticated. Somente Edge Function com service_role.
