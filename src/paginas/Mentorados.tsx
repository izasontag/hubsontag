import { useEffect, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import LinksMentorado from '../componentes/LinksMentorado'
import { Aviso, btnPrimario, btnSecundario, CabecalhoPagina, Campo, Cartao, Esqueleto, inputCls, Titulo } from '../componentes/ui'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Mentorado } from '../lib/tipos'

export const STATUS_MENTORADO: Record<Mentorado['status'], string> = { ativo: 'Ativo', pausado: 'Pausado', concluido: 'Concluído' }

export default function Mentorados() {
  const { perfil } = useAuth()
  const navegar = useNavigate()
  const dona = perfil?.papel === 'dona'
  const [lista, setLista] = useState<(Mentorado & { mentorado_checklist?: { feito: boolean }[] })[] | null>(null)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState<{ nome: string; instagram: string } | null>(null)

  useEffect(() => {
    supabase
      .from('mentorados')
      .select('*, mentorado_checklist(feito)')
      .order('nome')
      .then(({ data, error }) => {
        if (error) setErro('Não foi possível carregar. Falta rodar o arquivo 021_mentorados.sql no Supabase (SQL Editor > New query > Run).')
        else setLista(data as (Mentorado & { mentorado_checklist?: { feito: boolean }[] })[])
      })
  }, [])

  async function criar(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    setErro('')
    const arroba = form.instagram.trim().replace(/^@+/, '')
    const { data, error } = await supabase
      .from('mentorados')
      .insert({ nome: form.nome.trim(), instagram: arroba ? `@${arroba}` : null })
      .select('id')
      .single()
    if (error || !data) return setErro('Não foi possível criar o mentorado.')
    navegar(`/app/mentorados/${data.id as string}`)
  }

  if (!dona) return <Aviso tipo="erro">Esta área é só para a dona.</Aviso>

  return (
    <div className="space-y-8">
      <CabecalhoPagina
        rotulo="Só você vê esta área"
        titulo="Mentorados"
        acoes={<button className={btnPrimario} onClick={() => setForm({ nome: '', instagram: '' })}>Novo mentorado</button>}
      />
      {form && (
        <Cartao>
          <form onSubmit={criar} className="space-y-4">
            <Titulo>Novo mentorado</Titulo>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Nome">
                <input required maxLength={120} className={inputCls} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
              </Campo>
              <Campo rotulo="Instagram (@)">
                <input className={inputCls} maxLength={60} value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} placeholder="@perfil" />
              </Campo>
            </div>
            <div className="flex gap-3">
              <button type="submit" className={btnPrimario}>Criar mentorado</button>
              <button type="button" className={btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
            </div>
          </form>
        </Cartao>
      )}
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {lista === null && !erro && <Esqueleto className="h-28" />}
      {lista && lista.length === 0 && <p className="text-texto-suave">Nenhum mentorado ainda. Clique em "Novo mentorado".</p>}
      <ul className="grid gap-5 md:grid-cols-2">
        {(lista ?? []).map((m, i) => (
          <li key={m.id} className="anim-entrar" style={{ '--i': i } as CSSProperties}>
            <Link to={`/app/mentorados/${m.id}`} className="block h-full rounded-md border border-linha bg-superficie p-5 shadow-suave transition duration-300 hover:-translate-y-1 hover:border-marrom hover:shadow-elevada">
              <span className="block font-titulo text-2xl font-semibold leading-tight">{m.nome}</span>
              {m.instagram && <span className="block text-sm text-texto-suave">{m.instagram}</span>}
              {m.foco_principal && <span className="mt-2 line-clamp-2 block text-sm">{m.foco_principal}</span>}
              {(m.mentorado_checklist?.length ?? 0) > 0 && (
                <span className="mt-2 block text-xs text-texto-suave">
                  Checklist: {m.mentorado_checklist!.filter((c) => c.feito).length} de {m.mentorado_checklist!.length} feitos
                </span>
              )}
              <span className="mt-3 inline-block rounded-sm border border-linha px-1.5 py-0.5 text-xs text-texto-suave">{STATUS_MENTORADO[m.status]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="space-y-3">
        <h2 className="titulo-secao">Materiais para <em>todos</em> os mentorados</h2>
        <p className="text-sm text-texto-suave">Modelos de proposta, de contrato e skills do Claude que aparecem no portal de todos os mentorados.</p>
        <LinksMentorado mentoradoId={null} />
      </section>
    </div>
  )
}
