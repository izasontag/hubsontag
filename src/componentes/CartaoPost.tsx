import { FORMATO_ROTULO } from '../lib/tipos'
import type { PostCompleto, Tag } from '../lib/tipos'
import { horaCurta } from '../lib/datas'
import { formatarData } from './ui'
import { ChipTag, SeloDesempenho, SeloStatus } from './Selos'

interface Props {
  post: PostCompleto
  tags: Tag[]
  mostrarCliente?: boolean
  mostrarData?: boolean
  vertical?: boolean
  arrastavel?: boolean
  onAbrir: (post: PostCompleto) => void
}

export default function CartaoPost({ post, tags, mostrarCliente, mostrarData, vertical, arrastavel, onAbrir }: Props) {
  const tagsDoPost = tags.filter((t) => post.post_tags.some((pt) => pt.tag_id === t.id))
  const cor = post.cliente?.cor_destaque
  return (
    <button
      type="button"
      onClick={() => onAbrir(post)}
      draggable={arrastavel}
      onDragStart={arrastavel ? (e) => { e.dataTransfer.setData('text/plain', post.id); e.dataTransfer.effectAllowed = 'move' } : undefined}
      title={arrastavel ? 'Arraste para outro dia para reagendar' : undefined}
      className={`flex w-full cursor-pointer gap-2 rounded-md border border-linha bg-superficie p-2.5 text-left shadow-suave transition-transform duration-200 hover:-translate-y-0.5 hover:border-marrom ${vertical ? 'flex-col' : ''}`}
      style={mostrarCliente && cor ? { borderLeft: `4px solid ${cor}` } : undefined}
    >
      <span className="w-full min-w-0 flex-1 space-y-1.5">
        {tagsDoPost.length > 0 && (
          <span className="flex flex-wrap gap-1">
            {tagsDoPost.map((t) => (
              <ChipTag key={t.id} tag={t} />
            ))}
          </span>
        )}
        {mostrarCliente && post.cliente && (
          <span className="block truncate text-xs font-medium text-texto-suave">{post.cliente.nome}</span>
        )}
        <span className={`block text-sm font-medium leading-snug text-texto ${vertical ? 'line-clamp-3' : ''}`}>{post.tema || 'Sem título'}</span>
        {post.objetivo && !vertical && <span className="line-clamp-2 block text-xs text-texto-suave">{post.objetivo}</span>}
        <span className="block text-xs text-texto-suave">
          {mostrarData ? `${formatarData(post.data_publicacao).slice(0, 5)} · ` : ''}
          {FORMATO_ROTULO[post.formato]}
          {post.horario ? ` · ${horaCurta(post.horario)}` : ''}
        </span>
        <span className="flex flex-wrap gap-1">
          <SeloStatus status={post.status} />
          {post.desempenho && <SeloDesempenho desempenho={post.desempenho} />}
        </span>
      </span>
    </button>
  )
}
