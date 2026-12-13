-- O calendário editorial do portal passa a mostrar o objetivo e as tags coloridas de cada post.
-- Exige a migração 025 (coluna objetivo).

create or replace function public.portal_calendario_mes(p_token text, p_mes date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  cid uuid := public.cliente_do_token(p_token);
  m date := date_trunc('month', p_mes)::date;
  c public.calendarios_mensais;
  historico boolean := false;
begin
  if cid is null then return null; end if;
  select * into c from public.calendarios_mensais where cliente_id = cid and mes = m and status <> 'rascunho';
  if not found then
    -- mês passado que nunca foi enviado: mostra só os posts que o cliente já pode ver
    if m < date_trunc('month', current_date)::date and exists (
      select 1 from public.posts p where p.cliente_id = cid
        and p.data_publicacao >= m and p.data_publicacao < (m + interval '1 month')::date
        and p.status in ('em_aprovacao', 'ajuste_pedido', 'aprovado', 'agendado', 'publicado'))
    then historico := true;
    else return null;
    end if;
  end if;
  return jsonb_build_object(
    'mes', m,
    'status', case when historico then 'historico' else c.status end,
    'enviado_em', case when historico then null else c.enviado_em end,
    'decidido_em', case when historico then null else c.decidido_em end,
    'mensagem', case when historico then null else c.mensagem end,
    'ajustes', case when historico then '[]'::jsonb else c.ajustes end,
    'posts', (select coalesce(jsonb_agg(jsonb_build_object(
                'id', p.id, 'data_publicacao', p.data_publicacao, 'horario', p.horario,
                'formato', p.formato, 'pilar', p.pilar, 'formato_cbs', p.formato_cbs,
                'tema', p.tema, 'objetivo', p.objetivo, 'gancho', p.gancho, 'legenda', p.legenda,
                'tags', (select coalesce(jsonb_agg(jsonb_build_object('nome', t.nome, 'cor', t.cor) order by t.nome), '[]'::jsonb)
                         from public.post_tags pt join public.tags t on t.id = pt.tag_id where pt.post_id = p.id))
                order by p.data_publicacao, p.horario nulls first), '[]'::jsonb)
              from public.posts p
              where p.cliente_id = cid
                and p.data_publicacao >= m and p.data_publicacao < (m + interval '1 month')::date
                and (not historico or p.status in ('em_aprovacao', 'ajuste_pedido', 'aprovado', 'agendado', 'publicado'))));
end;
$$;
