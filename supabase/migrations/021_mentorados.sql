-- Área de Mentorados (só a dona): ficha de cada mentorado, links de materiais e portal por link secreto.
-- Cole este arquivo inteiro no Supabase: SQL Editor > New query > Run.

create table public.mentorados (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(btrim(nome)) between 1 and 120),
  instagram text check (instagram is null or char_length(instagram) <= 60),            -- o @ do mentorado
  foco_principal text check (foco_principal is null or char_length(foco_principal) <= 1000),
  analise_perfil text check (analise_perfil is null or char_length(analise_perfil) <= 20000),
  estrategia text check (estrategia is null or char_length(estrategia) <= 20000),        -- estratégia para os próximos meses
  recado text check (recado is null or char_length(recado) <= 1000),                     -- recado no topo do portal
  status text not null default 'ativo' check (status in ('ativo', 'pausado', 'concluido')),
  token_portal text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  portal_ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create trigger atualizar_timestamp before update on public.mentorados
  for each row execute function public.atualizar_timestamp();

-- mentorado_id vazio = material para TODOS os mentorados (biblioteca geral)
create table public.mentorado_links (
  id uuid primary key default gen_random_uuid(),
  mentorado_id uuid references public.mentorados (id) on delete cascade,
  categoria text not null default 'outro' check (categoria in ('modelo_proposta', 'modelo_contrato', 'skill_claude', 'outro')),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 120),
  url text not null check (url ~* '^https?://' and char_length(url) <= 2000),
  descricao text check (descricao is null or char_length(descricao) <= 500),
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on public.mentorado_links (mentorado_id, ordem);
create trigger atualizar_timestamp before update on public.mentorado_links
  for each row execute function public.atualizar_timestamp();

alter table public.mentorados enable row level security;
alter table public.mentorado_links enable row level security;
create policy mentorados_dona on public.mentorados for all to authenticated
  using (public.eh_dona()) with check (public.eh_dona());
create policy mentorado_links_dona on public.mentorado_links for all to authenticated
  using (public.eh_dona()) with check (public.eh_dona());

-- Portal do mentorado (link secreto, sem login): só funções, nunca as tabelas.
create or replace function public.mentorado_do_token(p_token text)
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.mentorados
  where token_portal = p_token and portal_ativo and length(p_token) >= 32 and status <> 'concluido'
  limit 1
$$;
revoke all on function public.mentorado_do_token(text) from public, anon, authenticated;

create or replace function public.portal_mentorado_dados(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'nome', m.nome, 'instagram', m.instagram, 'foco_principal', m.foco_principal,
    'analise_perfil', m.analise_perfil, 'estrategia', m.estrategia, 'recado', m.recado,
    'links', (select coalesce(jsonb_agg(jsonb_build_object(
                'id', l.id, 'categoria', l.categoria, 'titulo', l.titulo, 'url', l.url,
                'descricao', l.descricao, 'geral', l.mentorado_id is null)
                order by l.ordem, l.criado_em), '[]'::jsonb)
              from public.mentorado_links l
              where l.mentorado_id = m.id or l.mentorado_id is null))
  from public.mentorados m
  where m.id = public.mentorado_do_token(p_token)
$$;
revoke all on function public.portal_mentorado_dados(text) from public;
grant execute on function public.portal_mentorado_dados(text) to anon, authenticated;
