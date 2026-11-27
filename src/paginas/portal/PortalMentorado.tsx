import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { useParams } from 'react-router-dom'
import { LogoCompleta } from '../../componentes/Logo'
import Texto from '../../componentes/Texto'
import { Esqueleto, formatarData } from '../../componentes/ui'
import { supabase } from '../../lib/supabase'
import { CATEGORIA_LINK_ROTULO } from '../../lib/tipos'
import type { CategoriaLink, PortalMentoradoDados } from '../../lib/tipos'

const CATEGORIAS = Object.keys(CATEGORIA_LINK_ROTULO) as CategoriaLink[]

export default function PortalMentorado() {
  const { token } = useParams()
  const [dados, setDados] = useState<PortalMentoradoDados | null>(null)
  const [carregando, setCarregando] = useState(true)

  const [erroMarcar, setErroMarcar] = useState('')
  const [copiado, setCopiado] = useState('')

  async function copiar(codigo: string) {
    try {
      await navigator.clipboard.writeText(codigo)
      setCopiado(codigo)
    } catch {
      setCopiado('')
    }
  }

  const carregar = useCallback(async () => {
    if (!token) return
    const { data, error } = await supabase.rpc('portal_mentorado_dados', { p_token: token })
    setDados(error || !data ? null : (data as PortalMentoradoDados))
    setCarregando(false)
  }, [token])

  useEffect(() => {
    void carregar()
  }, [carregar])

  async function marcar(id: string, feito: boolean) {
    setErroMarcar('')
    // marca na hora na tela; se falhar, desfaz
    setDados((d) => (d ? { ...d, checklist: (d.checklist ?? []).map((c) => (c.id === id ? { ...c, feito } : c)) } : d))
    const { error } = await supabase.rpc('portal_mentorado_marcar', { p_token: token, p_item: id, p_feito: feito })
    if (error) setErroMarcar('Não foi possível salvar agora. Tente de novo em instantes.')
    await carregar()
  }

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
        {(dados.checklist ?? []).length > 0 && (
          <section className="space-y-3">
            <h2 className="titulo-secao">O que você precisa <em>fazer</em></h2>
            <p className="text-sm text-texto-suave">
              {(dados.checklist ?? []).filter((c) => c.feito).length} de {(dados.checklist ?? []).length} feitos. Toque no quadradinho quando terminar cada um.
            </p>
            {erroMarcar && <p role="alert" className="rounded-sm border border-marrom bg-superficie px-3 py-2 text-sm text-marrom">{erroMarcar}</p>}
            <ul className="space-y-2">
              {(dados.checklist ?? []).map((c) => (
                <li key={c.id}>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-linha bg-superficie p-4 shadow-suave">
                    <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 cursor-pointer" checked={c.feito} onChange={(e) => void marcar(c.id, e.target.checked)} />
                    <span className="min-w-0 flex-1">
                      <span className={c.feito ? 'text-texto-suave line-through' : 'font-medium'}>{c.titulo}</span>
                      {c.descricao && <span className="block text-sm text-texto-suave">{c.descricao}</span>}
                      {c.prazo && !c.feito && <span className="block text-xs text-texto-suave">Prazo {formatarData(c.prazo)}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}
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
        {(dados.cupons ?? []).length > 0 && (
          <section className="space-y-3">
            <h2 className="titulo-secao">Cupons de <em>desconto</em></h2>
            <ul className="space-y-2">
              {(dados.cupons ?? []).map((k) => (
                <li key={k.id} className="space-y-2 rounded-md border border-linha bg-superficie p-4 shadow-suave">
                  <p className="font-medium">{k.titulo}{k.desconto ? ` · ${k.desconto}` : ''}</p>
                  {k.descricao && <p className="text-sm text-texto-suave">{k.descricao}</p>}
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-sm bg-mostarda px-3 py-1.5 font-mono text-base select-all">{k.codigo}</span>
                    <button type="button" className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-linha bg-superficie px-5 text-sm hover:border-marrom" onClick={() => void copiar(k.codigo)}>
                      {copiado === k.codigo ? 'Copiado!' : 'Copiar cupom'}
                    </button>
                    {k.link && <a href={k.link} target="_blank" rel="noreferrer noopener" className="text-sm text-marrom underline underline-offset-4">Usar agora &rarr;</a>}
                  </div>
                  {k.validade && <p className="text-xs text-texto-suave">Vale até {formatarData(k.validade)}</p>}
                </li>
              ))}
            </ul>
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
