import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// "Instalar como aplicativo": a área interna usa o manifesto fixo (public/manifest.webmanifest, abre em /app).
// Já os links secretos (portal do cliente, do evento e do mentorado) geram um manifesto na hora que abre
// exatamente no link de quem instalou, senão o app dele abriria na tela de login da agência.
const NOME = 'Sontag'
const SECRETAS = ['/portal/', '/evento/', '/mentorado/']

export function useManifesto() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    if (!link) return
    const fixo = link.dataset.fixo ?? link.getAttribute('href') ?? ''
    link.dataset.fixo = fixo
    if (!SECRETAS.some((p) => pathname.startsWith(p))) {
      link.setAttribute('href', fixo)
      return
    }
    const origem = window.location.origin
    const manifesto = {
      name: NOME,
      short_name: NOME,
      lang: 'pt-BR',
      start_url: `${origem}${pathname}${search}`,
      scope: `${origem}/`,
      display: 'standalone',
      background_color: '#F4EFE6',
      theme_color: '#F4EFE6',
      icons: [
        { src: `${origem}/icone-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `${origem}/icone-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: `${origem}/icone-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifesto)], { type: 'application/manifest+json' }))
    link.setAttribute('href', url)
    return () => URL.revokeObjectURL(url)
  }, [pathname, search])
}
