// Logo: uma casinha de traço fino com "sm" dentro (o ateliê, o lugar da agência).
export function LogoMonograma({ className = '', titulo = 'Sontag' }: { className?: string; titulo?: string; ponto?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={titulo} fill="none">
      <path d="M14 56 60 17l46 39v47H14z" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <text x="60" y="88" textAnchor="middle" fontFamily="Outfit, 'Helvetica Neue', Helvetica, sans-serif" fontWeight="600" fontSize="40" letterSpacing="-1" fill="currentColor" stroke="none">
        sm
      </text>
    </svg>
  )
}

// Logo completa: só a casinha com "sm" (sem escrever o nome por extenso).
export function LogoCompleta({ className = '', claro = false }: { className?: string; claro?: boolean }) {
  return (
    <span className={`inline-flex items-end ${claro ? 'text-superficie' : 'text-marrom-escuro'} ${className}`} aria-hidden>
      <LogoMonograma className="h-14 w-auto shrink-0" />
    </span>
  )
}
