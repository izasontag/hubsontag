import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { useParams } from 'react-router-dom'
import { LogoCompleta } from '../../componentes/Logo'
import Texto from '../../componentes/Texto'
import { Esqueleto } from '../../componentes/ui'
import { supabase } from '../../lib/supabase'
import { CATEGORIA_LINK_ROTULO } from '../../lib/tipos'
import type { CategoriaLink, PortalMentoradoDados } from '../../lib/tipos'

const CATEGORIAS = Object.keys(CATEGORIA_LINK_ROTULO) as CategoriaLink[]

export default function PortalMentorado() {
  const { token } = useParams()
  const [dados, setDados] = useState<PortalMentoradoDados | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!token) return
    supabase.rpc('portal_mentorado_dados', { p_token: token }).then(({ data, error }) => {
      setDados(error || !data ? null : (data as PortalMentoradoDados))
      setCarregando(false)
    })
  }, [token])

  if (carregando) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-6">
        <Esqueleto className="h-40" />
        <Esqueleto className="h-32" />
      </div>
    )
  }
  if (!dados) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="max-w-sm space-y-3">
          <LogoCompleta className="justify-center" />
          <p className="text-texto-suave">Este link não está ativo. Peça um novo link à agência.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen pb-16">
      <header className="listras festao-baixo relative px-4 pb-14 pt-8 sm:px-8" style={{ '--festao': 'var(--color-azul-pastel)' } as CSSProperties}>
        <div className="mx-auto max-w-2xl">
          <div className="bilhete nota-papel anim-entrar space-y-3 px-6 py-7">
            <LogoCompleta />
            <p className="eyebrow">Mentoria</p>
            <h1 className="titulo-pagina">{dados.nome}</h1>
            {dados.instagram && <p className="text-sm text-texto-suave">{dados.instagram}</p>}
          </div>
        </div>
      </header>
      <div className="mx-auto mt-8 max-w-2xl space-y-10 px-4 sm:px-8">
        {dados.recado && <p className="whitespace-pre-wrap rounded-md border border-linha bg-superficie p-4 text-sm">{dados.recado}</p>}
        {dados.foco_principal && (
          <section className="space-y-2">
            <h2 className="titulo-secao">Seu foco <em>principal</em></h2>
            <p className="whitespace-pre-wrap rounded-md border border-linha bg-mostarda/40 p-4">{dados.foco_principal}</p>
          </section>
        )}
        {dados.analise_perfil && (
          <section className="space-y-2">
            <h2 className="titulo-secao">Análise do seu <em>perfil</em></h2>
            <Texto texto={dados.analise_perfil} />
          </section>
        )}
        {dados.estrategia && (
          <section className="space-y-2">
            <h2 className="titulo-secao">Estratégia para os próximos <em>meses</em></h2>
            <Texto texto={dados.estrategia} />
          </section>
        )}
        {CATEGORIAS.map((c) => {
          const lista = dados.links.filter((l) => l.categoria === c)
          if (lista.length === 0) return null
          return (
            <section key={c} className="space-y-3">
              <h2 className="titulo-secao">{CATEGORIA_LINK_ROTULO[c]}</h2>
              <ul className="space-y-2">
                {lista.map((l) => (
                  <li key={l.id}>
                    <a href={l.url} target="_blank" rel="noreferrer noopener" className="block min-h-11 rounded-md border border-linha bg-superficie p-4 shadow-suave transition duration-200 hover:-translate-y-0.5 hover:border-marrom">
                      <span className="font-medium text-marrom">{l.titulo} &rarr;</span>
                      {l.descricao && <span className="mt-1 block text-sm text-texto-suave">{l.descricao}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </main>
  )
}
