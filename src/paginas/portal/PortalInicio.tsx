import { Link } from 'react-router-dom'
import { Revelar } from '../../componentes/animacao'
import { SeloStatus } from '../../componentes/Selos'
import { Cartao, formatarData, Titulo } from '../../componentes/ui'
import { dataDeHoje } from '../../lib/datas'
import InstalarApp from '../../componentes/InstalarApp'
import { usePortal } from '../../lib/portal'

const somarDias = (data: string, dias: number) => {
  const [a, m, d] = data.split('-').map(Number)
  const novo = new Date(a, m - 1, d + dias)
  return `${novo.getFullYear()}-${String(novo.getMonth() + 1).padStart(2, '0')}-${String(novo.getDate()).padStart(2, '0')}`
}

const PASSOS = [
  { n: '1', t: 'Veja o planejamento', d: 'No calendário editorial você enxerga os temas de cada dia do mês.' },
  { n: '2', t: 'Aprove ou peça ajuste', d: 'Tudo certo? Aprove. Quer mudar algo? Marque o item e escreva o que precisa.' },
  { n: '3', t: 'Acompanhe', d: 'A gente avisa e atualiza aqui. Você vê tudo o que vai ao ar.' },
]

export default function PortalInicio() {
  const { token, dados, posts } = usePortal()
  const hoje = dataDeHoje()
  const aguardando = posts.filter((p) => p.status === 'em_aprovacao')
  const semana = posts.filter((p) => p.data_publicacao >= hoje && p.data_publicacao <= somarDias(hoje, 7))
  const calAguardando = dados?.calendario_aguardando ?? 0
  const rotAguardando = dados?.roteiros_aguardando ?? 0
  const pendencias = [
    ...(calAguardando > 0 ? [{ para: 'calendario-editorial', t: `${calAguardando} ${calAguardando === 1 ? 'calendário espera' : 'calendários esperam'} a sua aprovação` }] : []),
    ...(rotAguardando > 0 ? [{ para: 'roteiros', t: `${rotAguardando} ${rotAguardando === 1 ? 'roteiro espera' : 'roteiros esperam'} a sua resposta` }] : []),
    ...(aguardando.length > 0 ? [{ para: 'aprovacoes', t: `${aguardando.length} ${aguardando.length === 1 ? 'post espera' : 'posts esperam'} a sua aprovação` }] : []),
  ]

  const paginas = [
    { para: 'calendario-editorial', t: 'Calendário editorial', d: 'O planejamento de temas, mês a mês, em formato de calendário' },
    ...(dados?.tem_estrategia ? [{ para: 'estrategia', t: 'Estratégia do mês', d: 'Objetivo, pilares, metas e datas importantes' }] : []),
    ...(dados?.tem_roteiros ? [{ para: 'roteiros', t: 'Roteiros', d: 'Leia os roteiros e aprove ou peça ajuste' }] : []),
    { para: 'aprovacoes', t: 'Aprovações', d: 'Veja os posts prontos, aprove ou peça ajuste' },
    { para: 'feed', t: 'Prévia do feed', d: 'Como o seu Instagram vai ficar' },
    { para: 'plano', t: 'Plano de ação', d: 'O que cada um precisa fazer e quando' },
    ...(dados?.tem_kickoff ? [{ para: 'kickoff', t: 'Kick-off', d: 'Como o seu perfil estava no início' }] : []),
    { para: 'manual', t: 'Manual da marca', d: 'Identidade, tom de voz e regras' },
  ]

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="eyebrow">Bem-vinda ao seu espaço</p>
        <h2 className="titulo-secao">
          Tudo o que você precisa, <em>em um só lugar</em>
        </h2>
        <p className="max-w-2xl text-texto-suave">Aqui você acompanha o seu conteúdo sem precisar perguntar. Comece pelo que está esperando por você.</p>
      </div>

      <InstalarApp />

      <Revelar>
        {pendencias.length > 0 ? (
          <section className="space-y-3 rounded-[18px] border border-marrom bg-marrom-claro p-5 shadow-suave" aria-label="O que espera por você">
            <p className="eyebrow">Precisa de você</p>
            <ul className="space-y-2">
              {pendencias.map((x) => (
                <li key={x.para}>
                  <Link to={`/portal/${token}/${x.para}`} className="group flex min-h-11 items-center justify-between gap-3 rounded-full bg-superficie px-5 py-2 shadow-suave transition-transform duration-300 hover:-translate-y-0.5">
                    <span className="font-medium">{x.t}</span>
                    <span aria-hidden className="text-azul transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="rounded-[18px] border border-musgo bg-musgo-claro p-5 text-musgo shadow-suave" aria-label="Tudo em dia">
            <p className="font-medium">Tudo em dia por aqui. Não há nada esperando por você agora.</p>
          </section>
        )}
      </Revelar>

      {dados?.recado && (
        <Revelar ordem={1}>
          <Cartao className="border-l-4 border-l-marrom bg-marrom-claro">
            <p className="eyebrow mb-1">Recado da Izadora</p>
            <p className="whitespace-pre-wrap">{dados.recado}</p>
          </Cartao>
        </Revelar>
      )}

      <Revelar ordem={1}>
        <section className="space-y-3" aria-label="Como funciona">
          <p className="eyebrow">Como funciona</p>
          <ol className="grid gap-3 sm:grid-cols-3">
            {PASSOS.map((p) => (
              <li key={p.n} className="space-y-2 rounded-[18px] border border-linha bg-superficie p-4 shadow-suave">
                <span aria-hidden className="numeros-grandes block text-4xl leading-none text-azul">{p.n}</span>
                <span className="block font-titulo text-xl font-semibold leading-snug">{p.t}</span>
                <span className="block text-sm text-texto-suave">{p.d}</span>
              </li>
            ))}
          </ol>
        </section>
      </Revelar>

      {(dados?.objetivo || dados?.suporte) && (
        <Revelar ordem={2}>
          <Cartao className="space-y-4">
            {dados.objetivo && (
              <div>
                <p className="eyebrow mb-1">O nosso objetivo</p>
                <p className="whitespace-pre-wrap font-titulo text-2xl leading-snug">{dados.objetivo}</p>
              </div>
            )}
            {dados.suporte && (
              <div>
                <p className="eyebrow mb-1">Suporte e atendimento</p>
                <p className="whitespace-pre-wrap">{dados.suporte}</p>
              </div>
            )}
          </Cartao>
        </Revelar>
      )}

      <Revelar ordem={2}>
        <section className="space-y-3" aria-label="Páginas do seu espaço">
          <p className="eyebrow">Explore</p>
          <nav className="grid gap-3 sm:grid-cols-2">
            {paginas.map((x) => (
              <Link key={x.para} to={`/portal/${token}/${x.para}`} className="group rounded-[18px] border border-linha bg-superficie p-4 shadow-suave transition-transform duration-300 hover:-translate-y-1">
                <span className="block font-titulo text-xl font-semibold">{x.t}</span>
                <span className="block text-sm text-texto-suave">{x.d}</span>
                <span aria-hidden className="mt-2 inline-block text-azul transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
              </Link>
            ))}
          </nav>
        </section>
      </Revelar>

      <Revelar ordem={3}>
        <Cartao className="space-y-3">
          <Titulo>Próximos posts da semana</Titulo>
          {semana.length === 0 ? (
            <p className="text-texto-suave">Nenhum post previsto para os próximos 7 dias.</p>
          ) : (
            <ul className="divide-y divide-linha">
              {semana.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    <span className="text-sm text-texto-suave">{formatarData(p.data_publicacao).slice(0, 5)} · </span>
                    {p.tema || 'Post'}
                  </span>
                  <SeloStatus status={p.status} />
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </Revelar>
    </div>
  )
}
