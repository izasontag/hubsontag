// Cores das tags, no estilo do Notion: fundo suave e bolinha na cor forte.
export const CORES_TAG = [
  { nome: 'Cinza', cor: '#9B9A97' },
  { nome: 'Marrom', cor: '#A9714B' },
  { nome: 'Laranja', cor: '#D9730D' },
  { nome: 'Amarelo', cor: '#CB912F' },
  { nome: 'Verde', cor: '#448361' },
  { nome: 'Azul', cor: '#337EA9' },
  { nome: 'Roxo', cor: '#9065B0' },
  { nome: 'Rosa', cor: '#C14C8A' },
  { nome: 'Vermelho', cor: '#D44C47' },
]

export function estiloTag(cor: string) {
  const ok = /^#[0-9a-fA-F]{6}$/.test(cor)
  return ok ? { background: `${cor}26`, borderColor: `${cor}66` } : undefined
}

interface Props {
  valor: string
  onChange: (cor: string) => void
}

export default function PaletaTags({ valor, onChange }: Props) {
  return (
    <div role="radiogroup" aria-label="Cor da tag" className="flex flex-wrap gap-2">
      {CORES_TAG.map((c) => (
        <button
          key={c.cor}
          type="button"
          role="radio"
          aria-checked={valor.toLowerCase() === c.cor.toLowerCase()}
          aria-label={c.nome}
          title={c.nome}
          onClick={() => onChange(c.cor)}
          className={`h-11 w-11 cursor-pointer rounded-full border-2 ${
            valor.toLowerCase() === c.cor.toLowerCase() ? 'border-texto' : 'border-transparent'
          }`}
        >
          <span className="block h-7 w-7 rounded-full mx-auto" style={{ background: c.cor }} />
        </button>
      ))}
    </div>
  )
}
