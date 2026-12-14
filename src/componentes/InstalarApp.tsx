import { useEffect, useState } from 'react'

interface EventoInstalar extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const jaInstalado = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

// Botão "Instalar app": no Android e no computador abre a janela de instalação; no iPhone mostra o passo a passo.
export default function InstalarApp({ className = '' }: { className?: string }) {
  const [evento, setEvento] = useState<EventoInstalar | null>(null)
  const [instalado, setInstalado] = useState(jaInstalado)
  const [ajuda, setAjuda] = useState(false)

  useEffect(() => {
    const aoPoder = (e: Event) => {
      e.preventDefault()
      setEvento(e as EventoInstalar)
    }
    const aoInstalar = () => setInstalado(true)
    window.addEventListener('beforeinstallprompt', aoPoder)
    window.addEventListener('appinstalled', aoInstalar)
    return () => {
      window.removeEventListener('beforeinstallprompt', aoPoder)
      window.removeEventListener('appinstalled', aoInstalar)
    }
  }, [])

  if (instalado) return null
  const iphone = ehIphone()
  if (!evento && !iphone) return null

  async function instalar() {
    if (evento) {
      await evento.prompt()
      await evento.userChoice
      setEvento(null)
    } else setAjuda((v) => !v)
  }

  return (
    <div className={`nao-imprimir ${className}`}>
      <button type="button" onClick={() => void instalar()} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-azul bg-superficie px-5 text-sm font-medium text-azul-escuro shadow-suave transition-transform duration-200 hover:-translate-y-0.5">
        Instalar como app
      </button>
      {ajuda && (
        <p className="mt-2 max-w-xs rounded-md border border-linha bg-superficie p-3 text-sm text-texto-suave">
          No iPhone: toque no botão de compartilhar (o quadrado com a seta para cima), na barra do Safari, e depois em <strong>Adicionar à Tela de Início</strong>.
        </p>
      )}
    </div>
  )
}
