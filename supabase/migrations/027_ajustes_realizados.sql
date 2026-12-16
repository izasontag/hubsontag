-- A dona marca quais ajustes pedidos pelo cliente no calendário já foram feitos.
-- Formato: {"ref": "<decidido_em da resposta do cliente>", "ids": ["<id do post>", ...]}
-- (o "ref" garante que uma nova resposta do cliente começa sem nada marcado)
alter table public.calendarios_mensais add column if not exists ajustes_feitos jsonb;
