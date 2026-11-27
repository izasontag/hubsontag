-- Checklist do mentorado: a dona cria as tarefas, o mentorado marca "feito" pelo link e a dona vê na hora.
-- Cole este arquivo inteiro no Supabase: SQL Editor > New query > Run. (Rode depois do 021_mentorados.sql.)

create table public.mentorado_checklist (
  id uuid primary key default gen_random_uuid(),
  mentorado_id uuid not null references public.mentorados (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  descricao text check (descricao is null or char_length(descricao) <= 1000),
  prazo date,
  feito boolean not null default false,
  feito_em timestamptz,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on public.mentorado_checklist (mentorado_id, ordem);
create trigger atualizar_timestamp before update on public.mentorado_checklist
  for each row execute function public.atualizar_timestamp();

alter table public.mentorado_checklist enable row level security;
create policy mentorado_checklist_dona on public.mentorado_checklist for all to authenticated
  using (public.eh_dona()) with check (public.eh_dona());

-- o portal passa a devolver o checklist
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
              from public.mentorado_checklist c where c.mentorado_id = m.id))
  from public.mentorados m
  where m.id = public.mentorado_do_token(p_token)
$$;

-- o mentorado marca ou desmarca um item (só do próprio checklist, só o "feito")
create or replace function public.portal_mentorado_marcar(p_token text, p_item uuid, p_feito boolean)
returns void language plpgsql security definer set search_path = public as $$
declare mid uuid := public.mentorado_do_token(p_token);
begin
  if mid is null then raise exception 'link_invalido'; end if;
  update public.mentorado_checklist
  set feito = coalesce(p_feito, false), feito_em = case when coalesce(p_feito, false) then now() else null end
  where id = p_item and mentorado_id = mid;
  if not found then raise exception 'item_invalido'; end if;
end;
$$;
revoke all on function public.portal_mentorado_marcar(text, uuid, boolean) from public;
grant execute on function public.portal_mentorado_marcar(text, uuid, boolean) to anon, authenticated;
