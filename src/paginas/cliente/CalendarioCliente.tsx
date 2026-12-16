import { useState } from 'react'
import CalendarioMensal, { NavegacaoMes } from '../../componentes/CalendarioMensal'
import PostEditor from '../../componentes/PostEditor'
import { Aviso, btnPrimario, formatarData, inputCls } from '../../componentes/ui'
import { useAuth } from '../../lib/auth'
import { mesDeHoje } from '../../lib/datas'
import { supabase } from '../../lib/supabase'
import { STATUS_POST, STATUS_POST_ROTULO } from '../../lib/tipos'
import type { Cliente, PostCompleto } from '../../lib/tipos'
import { useCalendario } from '../../lib/useCalendario'
import AprovacaoCalendario from './AprovacaoCalendario'
import GerenciarTags from './GerenciarTags'

interface Editor {
  post: PostCompleto | null
  data?: string
}

export default function CalendarioCliente({ cliente }: { cliente: Cliente }) {
  const { perfil } = useAuth()
  const [mes, setMes] = useState(mesDeHoje())
  const [filtroTag, setFiltroTag] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('')
  const [editor, setEditor] = useState<Editor | null>(null)
  const [aviso, setAviso] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null)
  const { posts, tags, carregando, erro, recarregar } = useCalendario(mes, cliente.id)

  const dona = perfil?.papel === 'dona'
  const tagsDoCliente = tags.filter((t) => t.cliente_id === null || t.cliente_id === cliente.id)
  const filtrados = posts.filter(
    (p) =>
      (!filtroTag || p.post_tags.some((t) => t.tag_id === filtroTag)) &&
      (!filtroStatus || p.status === filtroStatus),
  )
  // reagendar: arraste o post para outro dia (computador) ou escolha a data (celular)
  async function mover(id: string, data: string) {
    const alvo = posts.find((p) => p.id === id)
    if (!alvo || alvo.data_publicacao === data) return
    setAviso(null)
    const { error } = await supabase.from('posts').update({ data_publicacao: data }).eq('id', id)
    if (error) return setAviso({ tipo: 'erro', texto: 'Não foi possível mudar a data do post.' })
    setAviso({ tipo: 'ok', texto: `"${alvo.tema || 'Post'}" agora está em ${formatarData(data)}.` })
    recarregar()
  }
  const resumo = [{ id: cliente.id, nome: cliente.nome, cor_destaque: cliente.cor_destaque }]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <NavegacaoMes mes={mes} onMes={setMes} />
        <button className={btnPrimario} onClick={() => setEditor({ post: null })}>
          Novo post
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-texto-suave">
          Filtrar por status
          <select className={`${inputCls} mt-1`} value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
            <option value="">Todos</option>
            {STATUS_POST.map((s) => (
              <option key={s} value={s}>
                {STATUS_POST_ROTULO[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-texto-suave">
          Filtrar por tag
          <select className={`${inputCls} mt-1`} value={filtroTag} onChange={(e) => setFiltroTag(e.target.value)}>
            <option value="">Todas</option>
            {tagsDoCliente.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <AprovacaoCalendario cliente={cliente} mes={mes} posts={posts} />
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      <p className="text-sm text-texto-suave">Dica: arraste um post para outro dia para mudar a data. No celular, abra o post ou use "Mudar o dia".</p>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {carregando && <p className="text-sm text-texto-suave">Carregando...</p>}
      <CalendarioMensal
        mes={mes}
        posts={filtrados}
        tags={tags}
        onMover={mover}
        onNovo={(data) => setEditor({ post: null, data })}
        onAbrir={(post) => setEditor({ post })}
      />
      <GerenciarTags clienteId={cliente.id} tags={tags} dona={dona} onMudou={recarregar} />
      {editor && (
        <PostEditor
          key={editor.post?.id ?? `novo-${editor.data ?? ''}`}
          post={editor.post}
          dataInicial={editor.data}
          clienteIdInicial={cliente.id}
          clientes={resumo}
          tags={tags}
          podeApagar={dona}
          onFechar={() => setEditor(null)}
          onSalvo={recarregar}
        />
      )}
    </div>
  )
}
