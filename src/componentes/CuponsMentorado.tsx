import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Aviso, btnPrimario, btnSecundario, Campo, Esqueleto, formatarData, inputCls } from './ui'
import { dataDeHoje } from '../lib/datas'
import { supabase } from '../lib/supabase'
import type { CupomMentorado } from '../lib/tipos'

type Form = { id?: string; titulo: string; codigo: string; desconto: string; link: string; descricao: string; validade: string }

// Cupons de desconto da dona: aparecem no link de todos os mentorados.
export default function CuponsMentorado() {
  const [cupons, setCupons] = useState<CupomMentorado[] | null>(null)
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [form, setForm] = useState<Form | null>(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('mentorado_cupons').select('*').order('ordem').order('criado_em')
    if (error) setErro('Não foi possível carregar os cupons. Falta rodar o arquivo 023_mentorados_cupons.sql no Supabase (SQL Editor > New query > Run).')
    else setCupons(data as CupomMentorado[])
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    setErro('')
    let link: string | null = form.link.trim()
    if (link && !/^https?:\/\//i.test(link)) link = `https://${link}`
    const dados = {
      titulo: form.titulo.trim(),
      codigo: form.codigo.trim(),
      desconto: form.desconto.trim() || null,
      link: link || null,
      descricao: form.descricao.trim() || null,
      validade: form.validade || null,
    }
    const { error } = form.id
      ? await supabase.from('mentorado_cupons').update(dados).eq('id', form.id)
      : await supabase.from('mentorado_cupons').insert({ ...dados, ordem: (cupons?.length ?? 0) + 1 })
    if (error) return setErro('Não foi possível salvar. Confira o endereço do link.')
    setForm(null)
    await carregar()
  }

  async function alternar(c: CupomMentorado) {
    const { error } = await supabase.from('mentorado_cupons').update({ ativo: !c.ativo }).eq('id', c.id)
    if (error) return setErro('Não foi possível atualizar.')
    await carregar()
  }

  async function apagar(c: CupomMentorado) {
    if (!window.confirm(`Apagar o cupom "${c.titulo}"?`)) return
    const { error } = await supabase.from('mentorado_cupons').delete().eq('id', c.id)
    if (error) return setErro('Não foi possível apagar.')
    await carregar()
  }

  async function copiar(codigo: string) {
    try {
      await navigator.clipboard.writeText(codigo)
      setOk(`Cupom ${codigo} copiado!`)
    } catch {
      setErro('Não deu para copiar sozinho. Selecione o código e copie.')
    }
  }

  const hoje = dataDeHoje()

  return (
    <div className="space-y-5">
      <p className="text-sm text-texto-suave">Seus cupons de desconto. Os que estiverem ligados e dentro da validade aparecem no link de todos os mentorados, com botão de copiar.</p>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {ok && <Aviso tipo="ok">{ok}</Aviso>}
      {form ? (
        <form onSubmit={salvar} className="space-y-4 rounded-md border border-linha bg-superficie p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Onde vale (ferramenta, curso, parceiro)">
              <input required maxLength={120} className={inputCls} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ex.: Canva Pro" />
            </Campo>
            <Campo rotulo="Código do cupom">
              <input required maxLength={80} className={inputCls} value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} placeholder="Ex.: SONTAG20" />
            </Campo>
            <Campo rotulo="Quanto de desconto (opcional)">
              <input maxLength={80} className={inputCls} value={form.desconto} onChange={(e) => setForm({ ...form, desconto: e.target.value })} placeholder="Ex.: 20% de desconto" />
            </Campo>
            <Campo rotulo="Vale até (opcional)">
              <input type="date" className={inputCls} value={form.validade} onChange={(e) => setForm({ ...form, validade: e.target.value })} />
            </Campo>
          </div>
          <Campo rotulo="Link para usar o cupom (opcional)">
            <input className={inputCls} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://" inputMode="url" />
          </Campo>
          <Campo rotulo="Explicação curta (opcional)">
            <input maxLength={500} className={inputCls} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
          </Campo>
          <div className="flex gap-3">
            <button type="submit" className={btnPrimario}>Salvar cupom</button>
            <button type="button" className={btnSecundario} onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <button className={btnPrimario} onClick={() => setForm({ titulo: '', codigo: '', desconto: '', link: '', descricao: '', validade: '' })}>Adicionar cupom</button>
      )}
      {cupons === null && !erro && <Esqueleto className="h-24" />}
      {cupons && cupons.length === 0 && <p className="text-texto-suave">Nenhum cupom ainda.</p>}
      <ul className="space-y-2">
        {(cupons ?? []).map((c) => {
          const vencido = c.validade !== null && c.validade < hoje
          return (
            <li key={c.id} className={`flex flex-wrap items-center gap-3 rounded-md border border-linha bg-superficie p-4 ${!c.ativo || vencido ? 'opacity-70' : ''}`}>
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {c.titulo} <span className="ml-1 rounded-sm bg-mostarda px-2 py-0.5 font-mono text-sm">{c.codigo}</span>
                </p>
                <p className="text-sm text-texto-suave">
                  {[c.desconto, c.validade ? `${vencido ? 'Venceu' : 'Vale até'} ${formatarData(c.validade)}` : 'Sem prazo', !c.ativo ? 'Desligado (mentorado não vê)' : vencido ? 'Fora do prazo (mentorado não vê)' : 'Aparece para os mentorados'].filter(Boolean).join(' · ')}
                </p>
                {c.descricao && <p className="text-sm text-texto-suave">{c.descricao}</p>}
              </div>
              <button className={btnSecundario} onClick={() => void copiar(c.codigo)}>Copiar</button>
              <button className={btnSecundario} onClick={() => void alternar(c)}>{c.ativo ? 'Desligar' : 'Ligar'}</button>
              <button className={btnSecundario} onClick={() => setForm({ id: c.id, titulo: c.titulo, codigo: c.codigo, desconto: c.desconto ?? '', link: c.link ?? '', descricao: c.descricao ?? '', validade: c.validade ?? '' })}>Editar</button>
              <button className={btnSecundario} onClick={() => void apagar(c)}>Apagar</button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
