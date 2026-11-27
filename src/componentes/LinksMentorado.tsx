import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Aviso, btnPrimario, btnSecundario, Campo, Esqueleto, inputCls } from './ui'
import { supabase } from '../lib/supabase'
import { CATEGORIA_LINK_ROTULO } from '../lib/tipos'
import type { CategoriaLink, MentoradoLink } from '../lib/tipos'

const CATEGORIAS = Object.keys(CATEGORIA_LINK_ROTULO) as CategoriaLink[]

// Lista e cadastro de links. mentoradoId = null mostra os materiais "para todos os mentorados".
export default function LinksMentorado({ mentoradoId }: { mentoradoId: string | null }) {
  const [links, setLinks] = useState<MentoradoLink[] | null>(null)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState<{ id?: string; categoria: CategoriaLink; titulo: string; url: string; descricao: string } | null>(null)

  const carregar = useCallback(async () => {
    const q = supabase.from('mentorado_links').select('*').order('ordem').order('criado_em')
    const { data, error } = await (mentoradoId ? q.eq('mentorado_id', mentoradoId) : q.is('mentorado_id', null))
    if (error) setErro('Não foi possível carregar os links. Confira se a migração 021_mentorados.sql foi rodada no Supabase.')
    else setLinks(data as MentoradoLink[])
  }, [mentoradoId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    setErro('')
    let url = form.url.trim()
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`
    const dados = { categoria: form.categoria, titulo: form.titulo.trim(), url, descricao: form.descricao.trim() || null, mentorado_id: mentoradoId }
    const { error } = form.id
      ? await supabase.from('mentorado_links').update(dados).eq('id', form.id)
      : await supabase.from('mentorado_links').insert({ ...dados, ordem: (links?.length ?? 0) + 1 })
    if (error) return setErro('Não foi possível salvar. Confira se o endereço do link está certo.')
    setForm(null)
    await carregar()
  }

  async function apagar(l: MentoradoLink) {
    if (!window.confirm(`Apagar o link "${l.titulo}"?`)) return
    const { error } = await supabase.from('mentorado_links').delete().eq('id', l.id)
    if (error) return setErro('Não foi possível apagar.')
    await carregar()
  }

  return (
    <div className="space-y-6">
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {form ? (
        <form onSubmit={salvar} className="space-y-4 rounded-md border border-linha bg-superficie p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Tipo de material">
              <select className={inputCls} value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value as CategoriaLink })}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>{CATEGORIA_LINK_ROTULO[c]}</option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="Nome do material">
              <input required maxLength={120} className={inputCls} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ex.: Proposta de social media" />
            </Campo>
          </div>
          <Campo rotulo="Link (Google Drive, Notion, Canva, GitHub...)">
            <input required className={inputCls} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://" inputMode="url" />
          </Campo>
          <Campo rotulo="Explicação curta (opcional)">
            <input maxLength={500} className={inputCls} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
          </Campo>
          <div className="flex gap-3">
            <button type="submit" className={btnPrimario}>Salvar link</button>
            <button type="button" className={btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <button className={btnPrimario} onClick={() => setForm({ categoria: 'modelo_proposta', titulo: '', url: '', descricao: '' })}>Adicionar link</button>
      )}
      {links === null && !erro && <Esqueleto className="h-24" />}
      {links && links.length === 0 && <p className="text-texto-suave">Nenhum link ainda.</p>}
      {CATEGORIAS.map((c) => {
        const doTipo = (links ?? []).filter((l) => l.categoria === c)
        if (doTipo.length === 0) return null
        return (
          <section key={c} className="space-y-2">
            <h3 className="eyebrow">{CATEGORIA_LINK_ROTULO[c]}</h3>
            <ul className="space-y-2">
              {doTipo.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-3 rounded-md border border-linha bg-superficie p-4">
                  <div className="min-w-0 flex-1">
                    <a href={l.url} target="_blank" rel="noreferrer noopener" className="font-medium text-marrom underline decoration-linha underline-offset-4">{l.titulo}</a>
                    {l.descricao && <p className="text-sm text-texto-suave">{l.descricao}</p>}
                    <p className="truncate text-xs text-texto-suave">{l.url}</p>
                  </div>
                  <button className={btnSecundario} onClick={() => setForm({ id: l.id, categoria: l.categoria, titulo: l.titulo, url: l.url, descricao: l.descricao ?? '' })}>Editar</button>
                  <button className={btnSecundario} onClick={() => void apagar(l)}>Apagar</button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
