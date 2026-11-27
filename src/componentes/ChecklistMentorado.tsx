import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Aviso, btnPrimario, btnSecundario, Campo, Esqueleto, formatarData, inputCls } from './ui'
import { dataDeHoje } from '../lib/datas'
import { supabase } from '../lib/supabase'
import type { ItemChecklistMentorado } from '../lib/tipos'

function quando(iso: string) {
  const d = new Date(iso)
  return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

// Checklist do mentorado: a dona cria os itens; quando o mentorado marca pelo link, aparece aqui.
export default function ChecklistMentorado({ mentoradoId }: { mentoradoId: string }) {
  const [itens, setItens] = useState<ItemChecklistMentorado[] | null>(null)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState<{ id?: string; titulo: string; descricao: string; prazo: string } | null>(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('mentorado_checklist').select('*').eq('mentorado_id', mentoradoId).order('ordem').order('criado_em')
    if (error) setErro('Não foi possível carregar o checklist. Falta rodar o arquivo 022_mentorados_checklist.sql no Supabase (SQL Editor > New query > Run).')
    else setItens(data as ItemChecklistMentorado[])
  }, [mentoradoId])

  useEffect(() => {
    void carregar()
    // o mentorado pode marcar enquanto a dona está com a tela aberta
    const volta = () => document.visibilityState === 'visible' && void carregar()
    document.addEventListener('visibilitychange', volta)
    return () => document.removeEventListener('visibilitychange', volta)
  }, [carregar])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    setErro('')
    const dados = { titulo: form.titulo.trim(), descricao: form.descricao.trim() || null, prazo: form.prazo || null }
    const { error } = form.id
      ? await supabase.from('mentorado_checklist').update(dados).eq('id', form.id)
      : await supabase.from('mentorado_checklist').insert({ ...dados, mentorado_id: mentoradoId, ordem: (itens?.length ?? 0) + 1 })
    if (error) return setErro('Não foi possível salvar o item.')
    setForm(null)
    await carregar()
  }

  async function alternar(i: ItemChecklistMentorado) {
    const feito = !i.feito
    const { error } = await supabase.from('mentorado_checklist').update({ feito, feito_em: feito ? new Date().toISOString() : null }).eq('id', i.id)
    if (error) return setErro('Não foi possível atualizar.')
    await carregar()
  }

  async function apagar(i: ItemChecklistMentorado) {
    if (!window.confirm(`Apagar "${i.titulo}"?`)) return
    const { error } = await supabase.from('mentorado_checklist').delete().eq('id', i.id)
    if (error) return setErro('Não foi possível apagar.')
    await carregar()
  }

  const total = itens?.length ?? 0
  const feitos = (itens ?? []).filter((i) => i.feito).length
  const hoje = dataDeHoje()

  return (
    <div className="space-y-5">
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {total > 0 && (
        <div className="space-y-1">
          <p className="text-sm text-texto-suave">{feitos} de {total} feitos</p>
          <div className="h-2 rounded-full bg-areia" role="progressbar" aria-valuenow={feitos} aria-valuemin={0} aria-valuemax={total} aria-label="Itens do checklist feitos">
            <div className="h-2 rounded-full bg-musgo transition-all duration-500" style={{ width: `${(feitos / total) * 100}%` }} />
          </div>
        </div>
      )}
      {form ? (
        <form onSubmit={salvar} className="space-y-4 rounded-md border border-linha bg-superficie p-5">
          <Campo rotulo="O que o mentorado precisa fazer">
            <input required maxLength={200} className={inputCls} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ex.: Gravar 3 reels da semana" />
          </Campo>
          <Campo rotulo="Explicação (opcional)">
            <textarea maxLength={1000} className={`${inputCls} min-h-20`} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
          </Campo>
          <Campo rotulo="Prazo (opcional)">
            <input type="date" className={inputCls} value={form.prazo} onChange={(e) => setForm({ ...form, prazo: e.target.value })} />
          </Campo>
          <div className="flex gap-3">
            <button type="submit" className={btnPrimario}>Salvar item</button>
            <button type="button" className={btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <button className={btnPrimario} onClick={() => setForm({ titulo: '', descricao: '', prazo: '' })}>Adicionar item</button>
      )}
      {itens === null && !erro && <Esqueleto className="h-24" />}
      {itens && itens.length === 0 && <p className="text-texto-suave">Nenhum item ainda. Adicione o que o mentorado precisa fazer.</p>}
      <ul className="space-y-2">
        {(itens ?? []).map((i) => {
          const atrasado = !i.feito && i.prazo !== null && i.prazo < hoje
          return (
            <li key={i.id} className="flex flex-wrap items-start gap-3 rounded-md border border-linha bg-superficie p-4">
              <input type="checkbox" className="mt-1 h-5 w-5 cursor-pointer" checked={i.feito} onChange={() => void alternar(i)} aria-label={`Marcar "${i.titulo}" como feito`} />
              <div className="min-w-0 flex-1">
                <p className={i.feito ? 'text-texto-suave line-through' : 'font-medium'}>{i.titulo}</p>
                {i.descricao && <p className="text-sm text-texto-suave">{i.descricao}</p>}
                <p className="text-xs text-texto-suave">
                  {i.feito && i.feito_em ? `✓ Feito em ${quando(i.feito_em)}` : i.prazo ? `${atrasado ? 'Atrasado · ' : ''}Prazo ${formatarData(i.prazo)}` : 'Sem prazo'}
                </p>
              </div>
              <button className={btnSecundario} onClick={() => setForm({ id: i.id, titulo: i.titulo, descricao: i.descricao ?? '', prazo: i.prazo ?? '' })}>Editar</button>
              <button className={btnSecundario} onClick={() => void apagar(i)}>Apagar</button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
