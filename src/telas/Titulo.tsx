import { useEffect, useRef, type ReactNode } from 'react'

/** Título que recebe o foco ao chegar, para o leitor de tela anunciar a tela nova. */
export function Titulo({ children }: { children: ReactNode }) {
  const h = useRef<HTMLHeadingElement>(null)
  useEffect(() => { h.current?.focus({ preventScroll: true }) }, [])
  return <h2 ref={h} tabIndex={-1}>{children}</h2>
}

export const Voltar = ({ ao }: { ao: () => void }) => (
  <button className="tras" onClick={ao}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12L15 20" /></svg>Voltar
  </button>
)
