-- Pagamentos da mentoria (só a dona): parcelas de cada mentorado, com vencimento, valor e quando foi pago.
-- Cole este arquivo inteiro no Supabase: SQL Editor > New query > Run. (Rode depois do 021.)

create table public.mentorado_pagamentos (
  id uuid primary key default gen_random_uuid(),
  mentorado_id uuid not null references public.mentorados (id) on delete cascade,
  descricao text not null check (char_length(btrim(descricao)) between 1 and 120),   -- ex.: Parcela 1 de 3
  vencimento date not null,
  valor numeric(12, 2) not null check (valor >= 0),
  status text not null default 'a_vencer' check (status in ('a_vencer', 'pago')),    -- atrasado = a_vencer com data passada (a tela calcula)
  pago_em date,
  valor_recebido numeric(12, 2) check (valor_recebido is null or valor_recebido >= 0), -- vazio = o valor combinado
  forma_pagamento text check (forma_pagamento in ('pix', 'boleto', 'cartao', 'transferencia', 'dinheiro', 'outro')),
  observacao text check (observacao is null or char_length(observacao) <= 500),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on public.mentorado_pagamentos (mentorado_id, vencimento);
create trigger atualizar_timestamp before update on public.mentorado_pagamentos
  for each row execute function public.atualizar_timestamp();

alter table public.mentorado_pagamentos enable row level security;
-- só a dona: a equipe nunca vê valores
create policy mentorado_pagamentos_dona on public.mentorado_pagamentos for all to authenticated
  using (public.eh_dona()) with check (public.eh_dona());
