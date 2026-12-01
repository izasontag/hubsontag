import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import ChecklistMentorado from '../componentes/ChecklistMentorado'
import LinksMentorado from '../componentes/LinksMentorado'
import PagamentosMentorado from '../componentes/PagamentosMentorado'
import { Aviso, btnPrimario, btnSecundario, Campo, Cartao, Esqueleto, inputCls, Titulo } from '../componentes/ui'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Mentorado } from '../lib/tipos'
import { STATUS_MENTORADO } from './Mentorados'

const novoToken = () => crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '')
type Aba = 'perfil' | 'pagamentos' | 'checklist' | 'materiais' | 'portal'

export default function MentoradoPagina() {
  const { id } = useParams()
  const { perfil } = useAuth()
  const [params, setParams] = useSearchParams()
  const [m, setM] = useState<Mentorado | null>(null)
  const [form, setForm] = useState<Mentorado | null>(null)
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const pedida = params.get('aba')
  const aba: Aba = pedida === 'pagamentos' || pedida === 'checklist' || pedida === 'materiais' || pedida === 'portal' ? pedida : 'perfil'

  useEffect(() => {
    if (!id) return
    supabase
      .from('mentorados')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) setErro('Mentorado não encontrado.')
        else {
          setM(data as Mentorado)
          setForm(data as Mentorado)
        }
      })
  }, [id])

  if (perfil && perfil.papel !== 'dona') return <Aviso tipo="erro">Esta área é só para a dona.</Aviso>

  async function atualizar(campos: Partial<Mentorado>, msg: string) {
    if (!m) return
    setErro('')
    setOk('')
    const { data, error } = await supabase.from('mentorados').update(campos).eq('id', m.id).select('*').single()
    if (error || !data) return setErro('Não foi possível salvar.')
    setM(data as Mentorado)
    setForm(data as Mentorado)
    setOk(msg)
  }

  const link = m ? `${window.location.origin}/mentorado/${m.token_portal}` : ''
  async function copiar() {
    try {
      await navigator.clipboard.writeText(link)
      setOk('Link copiado! Pode enviar ao mentorado.')
    } catch {
      setErro('Não deu para copiar sozinho. Selecione o link e copie.')
    }
  }

  const botao = (chave: Aba, rotulo: string) => (
    <button
      onClick={() => setParams(chave === 'perfil' ? {} : { aba: chave })}
      aria-current={aba === chave ? 'page' : undefined}
      className={`relative min-h-11 shrink-0 cursor-pointer px-1 text-sm tracking-wide transition-colors duration-200 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:bg-marrom after:transition-transform after:duration-300 ${
        aba === chave ? 'text-marrom after:scale-x-100' : 'text-texto-suave after:scale-x-0 hover:text-texto hover:after:scale-x-50'
      }`}
    >
      {rotulo}
    </button>
  )

  return (
    <div className="space-y-8">
      <Link to="/app/mentorados" className="inline-flex min-h-11 items-center text-sm text-texto-suave underline decoration-linha underline-offset-4 transition-colors hover:text-marrom">
        &larr; Voltar para mentorados
      </Link>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {ok && <Aviso tipo="ok">{ok}</Aviso>}
      {!m && !erro && <Esqueleto className="h-24" />}
      {m && form && (
        <>
          <header className="anim-entrar space-y-1">
            <p className="eyebrow">Mentorado · {STATUS_MENTORADO[m.status]}</p>
            <h1 className="titulo-pagina">{m.nome}</h1>
            {m.instagram && <p className="text-texto-suave">{m.instagram}</p>}
          </header>
          <nav className="flex gap-6 overflow-x-auto border-b border-linha" aria-label="Seções do mentorado">
            {botao('perfil', 'Perfil e estratégia')}
            {botao('pagamentos', 'Pagamentos')}
            {botao('checklist', 'Checklist')}
            {botao('materiais', 'Materiais e links')}
            {botao('portal', 'Link do mentorado')}
          </nav>

          {aba === 'perfil' && (
            <Cartao>
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  const arroba = (form.instagram ?? '').trim().replace(/^@+/, '')
                  void atualizar(
                    {
                      nome: form.nome.trim(),
                      instagram: arroba ? `@${arroba}` : null,
                      status: form.status,
                      foco_principal: form.foco_principal?.trim() || null,
                      analise_perfil: form.analise_perfil?.trim() || null,
                      estrategia: form.estrategia?.trim() || null,
                      recado: form.recado?.trim() || null,
                    },
                    'Salvo!',
                  )
                }}
              >
                <Titulo>Perfil e estratégia</Titulo>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Campo rotulo="Nome">
                    <input required maxLength={120} className={inputCls} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
                  </Campo>
                  <Campo rotulo="Instagram (@)">
                    <input maxLength={60} className={inputCls} value={form.instagram ?? ''} onChange={(e) => setForm({ ...form, instagram: e.target.value })} placeholder="@perfil" />
                  </Campo>
                  <Campo rotulo="Situação">
                    <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Mentorado['status'] })}>
                      {(Object.keys(STATUS_MENTORADO) as Mentorado['status'][]).map((s) => (
                        <option key={s} value={s}>{STATUS_MENTORADO[s]}</option>
                      ))}
                    </select>
                  </Campo>
                </div>
                <Campo rotulo="Foco principal do mentorado (em uma ou duas frases)">
                  <textarea maxLength={1000} className={`${inputCls} min-h-20`} value={form.foco_principal ?? ''} onChange={(e) => setForm({ ...form, foco_principal: e.target.value })} />
                </Campo>
                <Campo rotulo="Análise de perfil (dá para usar # títulos, - listas, **negrito**)">
                  <textarea maxLength={20000} className={`${inputCls} min-h-48`} value={form.analise_perfil ?? ''} onChange={(e) => setForm({ ...form, analise_perfil: e.target.value })} />
                </Campo>
                <Campo rotulo="Estratégia para os próximos meses">
                  <textarea maxLength={20000} className={`${inputCls} min-h-48`} value={form.estrategia ?? ''} onChange={(e) => setForm({ ...form, estrategia: e.target.value })} />
                </Campo>
                <Campo rotulo="Recado no topo do link do mentorado (opcional)">
                  <textarea maxLength={1000} className={`${inputCls} min-h-20`} value={form.recado ?? ''} onChange={(e) => setForm({ ...form, recado: e.target.value })} />
                </Campo>
                <p className="text-xs text-texto-suave">O que você escreve aqui aparece no link do mentorado assim que você salva.</p>
                <button type="submit" className={btnPrimario}>Salvar</button>
              </form>
            </Cartao>
          )}

          {aba === 'pagamentos' && (
            <section className="space-y-3">
              <h2 className="titulo-secao">Pagamentos da <em>mentoria</em></h2>
              <p className="text-sm text-texto-suave">Só você vê esta aba. O mentorado nunca vê valores pelo link dele.</p>
              <PagamentosMentorado mentoradoId={m.id} />
            </section>
          )}

          {aba === 'checklist' && (
            <section className="space-y-3">
              <h2 className="titulo-secao">Checklist do <em>mentorado</em></h2>
              <p className="text-sm text-texto-suave">O que ele precisa fazer. Quando ele marca como feito pelo link dele, aparece aqui com a data e a hora.</p>
              <ChecklistMentorado mentoradoId={m.id} />
            </section>
          )}

          {aba === 'materiais' && (
            <section className="space-y-3">
              <h2 className="titulo-secao">Materiais deste <em>mentorado</em></h2>
              <p className="text-sm text-texto-suave">Links só dele. Os materiais para todos ficam na tela Mentorados, no fim da página.</p>
              <LinksMentorado mentoradoId={m.id} />
            </section>
          )}

          {aba === 'portal' && (
            <Cartao>
              <div className="space-y-4">
                <Titulo>Link do mentorado</Titulo>
                <p className="text-sm text-texto-suave">Quem tem este link vê só a página dele: foco, análise, estratégia e os materiais. Não precisa de login.</p>
                <input readOnly className={inputCls} value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Link do mentorado" />
                <div className="flex flex-wrap gap-3">
                  <button className={btnPrimario} onClick={() => void copiar()}>Copiar link</button>
                  <a className={btnSecundario} href={link} target="_blank" rel="noreferrer noopener">Ver como o mentorado vê</a>
                  <button className={btnSecundario} onClick={() => void atualizar({ portal_ativo: !m.portal_ativo }, m.portal_ativo ? 'Link desativado.' : 'Link ativado.')}>
                    {m.portal_ativo ? 'Desativar link' : 'Ativar link'}
                  </button>
                  <button
                    className={btnSecundario}
                    onClick={() => {
                      if (window.confirm('Trocar o link? O link antigo deixa de funcionar.')) void atualizar({ token_portal: novoToken() }, 'Link trocado. Envie o novo link ao mentorado.')
                    }}
                  >
                    Trocar link
                  </button>
                </div>
                {!m.portal_ativo && <Aviso tipo="erro">Link desativado: o mentorado não consegue abrir.</Aviso>}
                {m.status === 'concluido' && <Aviso tipo="erro">Mentoria concluída: o link não abre. Mude a situação para Ativo para liberar.</Aviso>}
              </div>
            </Cartao>
          )}
        </>
      )}
    </div>
  )
}
