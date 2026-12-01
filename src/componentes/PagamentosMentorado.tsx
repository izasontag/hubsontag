import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import NumInput from './NumInput'
import { Aviso, btnPrimario, btnSecundario, Campo, Esqueleto, formatarData, inputCls } from './ui'
import { dataDeHoje } from '../lib/datas'
import { numero, reais, soma } from '../lib/dinheiro'
import { supabase } from '../lib/supabase'
import { FORMA_ROTULO, FORMAS_PAGAMENTO } from '../lib/tipos'
import type { FormaPagamento, PagamentoMentorado } from '../lib/tipos'

const recebido = (p: PagamentoMentorado) => (p.status === 'pago' ? (p.valor_recebido ?? p.valor) : 0)

// "AAAA-MM-DD" daqui a n meses, ajustando o dia em meses curtos (31 vira 28, 29 ou 30).
function somarMesesNaData(data: string, n: number) {
  const [a, m, d] = data.split('-').map(Number)
  const alvo = new Date(a, m - 1 + n, 1)
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate()
  const dia = Math.min(d, ultimo)
  return `${alvo.getFullYear()}-${String(alvo.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

type FormPag = { id?: string; descricao: string; vencimento: string; valor: number; observacao: string }

// Pagamentos da mentoria de um mentorado (só a dona vê): parcelas, o que já entrou e o que falta.
export default function PagamentosMentorado({ mentoradoId }: { mentoradoId: string }) {
  const [lista, setLista] = useState<PagamentoMentorado[] | null>(null)
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [form, setForm] = useState<FormPag | null>(null)
  const [gerar, setGerar] = useState<{ total: number; parcelas: string; primeiro: string } | null>(null)
  const [pagando, setPagando] = useState<{ id: string; data: string; valor: number; forma: FormaPagamento | '' } | null>(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('mentorado_pagamentos').select('*').eq('mentorado_id', mentoradoId).order('vencimento')
    if (error) setErro('Não foi possível carregar os pagamentos. Falta rodar o arquivo 024_mentorados_pagamentos.sql no Supabase (SQL Editor > New query > Run).')
    else setLista((data as PagamentoMentorado[]).map((p) => ({ ...p, valor: Number(p.valor), valor_recebido: p.valor_recebido === null ? null : Number(p.valor_recebido) })))
  }, [mentoradoId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const hoje = dataDeHoje()
  const itens = lista ?? []
  const combinado = soma(itens, (p) => p.valor)
  const entrou = soma(itens, recebido)
  const atrasados = itens.filter((p) => p.status === 'a_vencer' && p.vencimento < hoje)
  const valorAtrasado = soma(atrasados, (p) => p.valor)
  const aReceber = soma(itens.filter((p) => p.status === 'a_vencer'), (p) => p.valor)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    setErro('')
    const dados = { descricao: form.descricao.trim(), vencimento: form.vencimento, valor: form.valor, observacao: form.observacao.trim() || null }
    const { error } = form.id
      ? await supabase.from('mentorado_pagamentos').update(dados).eq('id', form.id)
      : await supabase.from('mentorado_pagamentos').insert({ ...dados, mentorado_id: mentoradoId })
    if (error) return setErro('Não foi possível salvar o pagamento.')
    setForm(null)
    await carregar()
  }

  async function gerarParcelas(e: FormEvent) {
    e.preventDefault()
    if (!gerar) return
    const n = Math.round(numero(gerar.parcelas))
    if (n < 1 || n > 36 || gerar.total <= 0) return setErro('Informe o valor total e de 1 a 36 parcelas.')
    setErro('')
    const centavos = Math.round(gerar.total * 100)
    const base = Math.floor(centavos / n)
    const linhas = Array.from({ length: n }, (_, i) => ({
      mentorado_id: mentoradoId,
      descricao: n === 1 ? 'Pagamento único' : `Parcela ${i + 1} de ${n}`,
      vencimento: somarMesesNaData(gerar.primeiro, i),
      // a diferença de centavos vai na última parcela
      valor: (i === n - 1 ? centavos - base * (n - 1) : base) / 100,
    }))
    const { error } = await supabase.from('mentorado_pagamentos').insert(linhas)
    if (error) return setErro('Não foi possível criar as parcelas.')
    setGerar(null)
    setOk(`${n} ${n === 1 ? 'pagamento criado' : 'parcelas criadas'}.`)
    await carregar()
  }

  async function confirmarPago(e: FormEvent) {
    e.preventDefault()
    if (!pagando) return
    const { error } = await supabase
      .from('mentorado_pagamentos')
      .update({ status: 'pago', pago_em: pagando.data, valor_recebido: pagando.valor, forma_pagamento: pagando.forma || null })
      .eq('id', pagando.id)
    if (error) return setErro('Não foi possível marcar como pago.')
    setPagando(null)
    await carregar()
  }

  async function desfazer(p: PagamentoMentorado) {
    const { error } = await supabase.from('mentorado_pagamentos').update({ status: 'a_vencer', pago_em: null, valor_recebido: null, forma_pagamento: null }).eq('id', p.id)
    if (error) return setErro('Não foi possível desfazer.')
    await carregar()
  }

  async function apagar(p: PagamentoMentorado) {
    if (!window.confirm(`Apagar "${p.descricao}"?`)) return
    const { error } = await supabase.from('mentorado_pagamentos').delete().eq('id', p.id)
    if (error) return setErro('Não foi possível apagar.')
    await carregar()
  }

  const numeros: [string, string][] = [
    ['Combinado', reais(combinado)],
    ['Já recebido', reais(entrou)],
    ['A receber', reais(aReceber)],
    ['Atrasado', reais(valorAtrasado)],
  ]

  return (
    <div className="space-y-5">
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {ok && <Aviso tipo="ok">{ok}</Aviso>}
      {itens.length > 0 && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {numeros.map(([t, v]) => (
            <div key={t} className={`rounded-md border border-linha bg-superficie p-4 ${t === 'Atrasado' && valorAtrasado > 0 ? 'border-marrom' : ''}`}>
              <dt className="eyebrow">{t}</dt>
              <dd className="numeros-grandes mt-1 text-xl">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {gerar ? (
        <form onSubmit={gerarParcelas} className="space-y-4 rounded-md border border-linha bg-superficie p-5">
          <p className="font-medium">Criar parcelas</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo rotulo="Valor total da mentoria (R$)">
              <NumInput rotulo="Valor total" valor={gerar.total} onChange={(n) => setGerar({ ...gerar, total: n })} />
            </Campo>
            <Campo rotulo="Quantas parcelas">
              <input className={inputCls} inputMode="numeric" value={gerar.parcelas} onChange={(e) => setGerar({ ...gerar, parcelas: e.target.value.replace(/\D/g, '') })} />
            </Campo>
            <Campo rotulo="Vencimento da primeira">
              <input type="date" required className={inputCls} value={gerar.primeiro} onChange={(e) => setGerar({ ...gerar, primeiro: e.target.value })} />
            </Campo>
          </div>
          <p className="text-xs text-texto-suave">As outras parcelas vencem no mesmo dia dos meses seguintes. Depois você pode editar cada uma.</p>
          <div className="flex gap-3">
            <button type="submit" className={btnPrimario}>Criar parcelas</button>
            <button type="button" className={btnSecundario} onClick={() => setGerar(null)}>Cancelar</button>
          </div>
        </form>
      ) : form ? (
        <form onSubmit={salvar} className="space-y-4 rounded-md border border-linha bg-superficie p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo rotulo="Descrição">
              <input required maxLength={120} className={inputCls} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} placeholder="Ex.: Entrada" />
            </Campo>
            <Campo rotulo="Vencimento">
              <input type="date" required className={inputCls} value={form.vencimento} onChange={(e) => setForm({ ...form, vencimento: e.target.value })} />
            </Campo>
            <Campo rotulo="Valor (R$)">
              <NumInput key={form.id ?? 'novo'} rotulo="Valor do pagamento" valor={form.valor} onChange={(n) => setForm({ ...form, valor: n })} />
            </Campo>
          </div>
          <Campo rotulo="Observação (opcional)">
            <input maxLength={500} className={inputCls} value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} />
          </Campo>
          <div className="flex gap-3">
            <button type="submit" className={btnPrimario}>Salvar pagamento</button>
            <button type="button" className={btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button className={btnPrimario} onClick={() => setGerar({ total: 0, parcelas: '1', primeiro: hoje })}>Criar parcelas</button>
          <button className={btnSecundario} onClick={() => setForm({ descricao: '', vencimento: hoje, valor: 0, observacao: '' })}>Adicionar um pagamento</button>
        </div>
      )}

      {lista === null && !erro && <Esqueleto className="h-24" />}
      {lista && lista.length === 0 && <p className="text-texto-suave">Nenhum pagamento ainda. Use "Criar parcelas" para lançar a mentoria inteira de uma vez.</p>}
      <ul className="space-y-2">
        {itens.map((p) => {
          const atrasado = p.status === 'a_vencer' && p.vencimento < hoje
          return (
            <li key={p.id} className={`space-y-3 rounded-md border bg-superficie p-4 ${atrasado ? 'border-marrom' : 'border-linha'}`}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {p.descricao} · {reais(p.valor)}
                  </p>
                  <p className="text-sm text-texto-suave">
                    {p.status === 'pago'
                      ? `✓ Pago em ${formatarData(p.pago_em)}${p.valor_recebido !== null && p.valor_recebido !== p.valor ? ` (recebeu ${reais(p.valor_recebido)})` : ''}${p.forma_pagamento ? ` · ${FORMA_ROTULO[p.forma_pagamento]}` : ''}`
                      : `${atrasado ? 'Atrasado · ' : 'A receber · '}vence ${formatarData(p.vencimento)}`}
                  </p>
                  {p.observacao && <p className="text-sm text-texto-suave">{p.observacao}</p>}
                </div>
                {p.status === 'a_vencer' ? (
                  <button className={btnPrimario} onClick={() => setPagando({ id: p.id, data: hoje, valor: p.valor, forma: '' })}>Marcar como pago</button>
                ) : (
                  <button className={btnSecundario} onClick={() => void desfazer(p)}>Desfazer</button>
                )}
                <button className={btnSecundario} onClick={() => setForm({ id: p.id, descricao: p.descricao, vencimento: p.vencimento, valor: p.valor, observacao: p.observacao ?? '' })}>Editar</button>
                <button className={btnSecundario} onClick={() => void apagar(p)}>Apagar</button>
              </div>
              {pagando?.id === p.id && (
                <form onSubmit={confirmarPago} className="space-y-3 rounded-sm bg-fundo p-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Campo rotulo="Quanto recebeu (R$)">
                      <NumInput rotulo="Valor recebido" valor={pagando.valor} onChange={(n) => setPagando({ ...pagando, valor: n })} />
                    </Campo>
                    <Campo rotulo="Data do pagamento">
                      <input type="date" required className={inputCls} value={pagando.data} onChange={(e) => setPagando({ ...pagando, data: e.target.value })} />
                    </Campo>
                    <Campo rotulo="Forma">
                      <select className={inputCls} value={pagando.forma} onChange={(e) => setPagando({ ...pagando, forma: e.target.value as FormaPagamento | '' })}>
                        <option value="">Não informar</option>
                        {FORMAS_PAGAMENTO.map((f) => (
                          <option key={f} value={f}>{FORMA_ROTULO[f]}</option>
                        ))}
                      </select>
                    </Campo>
                  </div>
                  <div className="flex gap-3">
                    <button type="submit" className={btnPrimario}>Confirmar</button>
                    <button type="button" className={btnSecundario} onClick={() => setPagando(null)}>Cancelar</button>
                  </div>
                </form>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
