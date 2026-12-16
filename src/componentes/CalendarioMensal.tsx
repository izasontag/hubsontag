import { useState } from 'react'
import { DIAS_SEMANA_CURTO, diaSemanaLongo, diasDoMes, dataDeHoje, nomeDoMes, somarMeses } from '../lib/datas'
import { Link } from 'react-router-dom'
import type { Evento, PostCompleto, Tag } from '../lib/tipos'
import CartaoPost from './CartaoPost'
import { btnSecundario } from './ui'

interface Props {
  mes: string
  posts: PostCompleto[]
  tags: Tag[]
  mostrarCliente?: boolean
  eventos?: Evento[]
  onMover?: (postId: string, data: string) => void
  onNovo: (data: string) => void
  onAbrir: (post: PostCompleto) => void
}

export function NavegacaoMes({ mes, onMes }: { mes: string; onMes: (m: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <button className={btnSecundario} onClick={() => onMes(somarMeses(mes, -1))} aria-label="Mês anterior">
        &larr;
      </button>
      <h2 className="min-w-44 text-center font-titulo text-2xl font-semibold text-marrom">{nomeDoMes(mes)}</h2>
      <button className={btnSecundario} onClick={() => onMes(somarMeses(mes, 1))} aria-label="Próximo mês">
        &rarr;
      </button>
    </div>
  )
}

function ChipEvento({ e }: { e: Evento }) {
  return (
    <Link
      to={`/app/eventos/${e.id}`}
      className="block min-h-11 rounded-md border border-dashed border-oliva bg-areia px-2 py-1.5 text-xs leading-snug text-marrom-escuro transition-transform duration-200 hover:-translate-y-0.5 lg:min-h-0"
    >
      <span className="eyebrow !text-[0.6rem]">{e.categoria ?? 'Evento'}{e.horario ? ` · ${e.horario.slice(0, 5)}` : ''}</span>
      <span className="block font-medium">{e.nome}</span>
    </Link>
  )
}

export default function CalendarioMensal({ mes, posts, tags, mostrarCliente, eventos = [], onMover, onNovo, onAbrir }: Props) {
  const [sobre, setSobre] = useState<string | null>(null)
  const dias = diasDoMes(mes)
  const hoje = dataDeHoje()
  const porDia = (data: string) => posts.filter((p) => p.data_publicacao === data)
  const eventosDoDia = (data: string) => eventos.filter((e) => e.data_evento === data)
  const cartao = (p: PostCompleto, vertical = false) => (
    <CartaoPost
      key={p.id}
      vertical={vertical}
      post={p}
      tags={tags}
      mostrarCliente={mostrarCliente}
      arrastavel={Boolean(onMover) && vertical}
      onAbrir={onAbrir}
    />
  )

  return (
    <>
      {/* Computador: grade do mês */}
      <div className="hidden lg:block">
        <div className="grid grid-cols-7 gap-px border border-linha bg-linha">
          {DIAS_SEMANA_CURTO.map((d) => (
            <div key={d} className="bg-fundo px-2 py-1 text-xs uppercase tracking-wide text-texto-suave">
              {d}
            </div>
          ))}
          {Array.from({ length: dias[0].diaSemana }, (_, i) => (
            <div key={`v${i}`} className="bg-fundo" />
          ))}
          {dias.map((d) => (
            <div
              key={d.data}
              onDragOver={onMover ? (e) => { e.preventDefault(); setSobre(d.data) } : undefined}
              onDragLeave={onMover ? () => setSobre((a) => (a === d.data ? null : a)) : undefined}
              onDrop={onMover ? (e) => { e.preventDefault(); setSobre(null); const id = e.dataTransfer.getData('text/plain'); if (id) onMover(id, d.data) } : undefined}
              data-dia={d.data}
              className={`min-h-28 space-y-1 p-1.5 transition-colors ${sobre === d.data ? 'bg-areia ring-2 ring-inset ring-azul' : d.data === hoje ? 'bg-fundo ring-2 ring-inset ring-musgo' : 'bg-superficie'}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-sm ${d.data === hoje ? 'font-semibold text-musgo' : 'text-texto-suave'}`}>
                  {d.dia}
                </span>
                <button
                  type="button"
                  onClick={() => onNovo(d.data)}
                  aria-label={`Novo post em ${d.dia}`}
                  className="h-7 w-7 cursor-pointer rounded-sm text-texto-suave hover:bg-fundo hover:text-marrom"
                >
                  +
                </button>
              </div>
              {eventosDoDia(d.data).map((e) => <ChipEvento key={e.id} e={e} />)}
              {porDia(d.data).map((p) => cartao(p, true))}
            </div>
          ))}
        </div>
      </div>

      {/* Celular: lista por dia */}
      <div className="space-y-4 lg:hidden">
        {posts.length === 0 && eventos.length === 0 && <p className="text-texto-suave">Nenhum post neste mês.</p>}
        {dias
          .filter((d) => porDia(d.data).length > 0 || eventosDoDia(d.data).length > 0)
          .map((d) => (
            <section key={d.data} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium capitalize text-texto-suave">
                  {diaSemanaLongo(d.data)}, {d.dia}
                </h3>
                <button type="button" onClick={() => onNovo(d.data)} className="min-h-11 cursor-pointer px-2 text-sm text-musgo underline">
                  Novo neste dia
                </button>
              </div>
              {eventosDoDia(d.data).map((e) => <ChipEvento key={e.id} e={e} />)}
              {porDia(d.data).map((p) => (
                <div key={p.id} className="space-y-1">
                  {cartao(p)}
                  {onMover && (
                    <label className="flex min-h-11 items-center gap-2 pl-1 text-xs text-texto-suave">
                      Mudar o dia
                      <input type="date" aria-label={`Mudar o dia de ${p.tema || 'post'}`} className="min-h-11 rounded-sm border border-linha bg-superficie px-2 text-sm text-texto" value={p.data_publicacao} onChange={(e) => e.target.value && onMover(p.id, e.target.value)} />
                    </label>
                  )}
                </div>
              ))}
            </section>
          ))}
      </div>
    </>
  )
}
