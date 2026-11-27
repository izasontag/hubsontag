-- Cupons de desconto da dona para os mentorados (aparecem no link de todos os mentorados).
-- Cole este arquivo inteiro no Supabase: SQL Editor > New query > Run. (Rode depois do 022.)

create table public.mentorado_cupons (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 120),      -- ex.: Canva, curso, ferramenta
  codigo text not null check (char_length(btrim(codigo)) between 1 and 80),       -- o cupom em si
  desconto text check (desconto is null or char_length(desconto) <= 80),          -- ex.: 20% de desconto
  link text check (link is null or (link ~* '^https?://' and char_length(link) <= 2000)),
  descricao text check (descricao is null or char_length(descricao) <= 500),
  validade date,                                                                    -- vazio = sem prazo
  ativo boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create trigger atualizar_timestamp before update on public.mentorado_cupons
  for each row execute function public.atualizar_timestamp();

alter table public.mentorado_cupons enable row level security;
create policy mentorado_cupons_dona on public.mentorado_cupons for all to authenticated
  using (public.eh_dona()) with check (public.eh_dona());

-- o portal passa a devolver os cupons ativos e dentro da validade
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
              where l.mentorado_id = m.id or l.mentorado_id is null),
    'checklist', (select coalesce(jsonb_agg(jsonb_build_object(
                'id', c.id, 'titulo', c.titulo, 'descricao', c.descricao, 'prazo', c.prazo,
                'feito', c.feito, 'feito_em', c.feito_em)
                order by c.ordem, c.criado_em), '[]'::jsonb)
              from public.mentorado_checklist c where c.mentorado_id = m.id),
    'cupons', (select coalesce(jsonb_agg(jsonb_build_object(
                'id', k.id, 'titulo', k.titulo, 'codigo', k.codigo, 'desconto', k.desconto,
                'link', k.link, 'descricao', k.descricao, 'validade', k.validade)
                order by k.ordem, k.criado_em), '[]'::jsonb)
              from public.mentorado_cupons k
              where k.ativo and (k.validade is null or k.validade >= current_date)))
  from public.mentorados m
  where m.id = public.mentorado_do_token(p_token)
$$;
