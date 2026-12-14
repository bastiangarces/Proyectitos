'use client'

import { useRef } from 'react'

/**
 * El momento propio de la tienda: al apuntar una carta con el mouse, la foto
 * se inclina y un brillo con el degradado de la marca sigue al puntero.
 * Solo con puntero fino y sin "reducir movimiento" (lo decide el CSS).
 */
export function Foil({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef(0)

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--px', `${(x * 100).toFixed(1)}%`)
      el.style.setProperty('--py', `${(y * 100).toFixed(1)}%`)
      el.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(2)}deg`)
      el.dataset.active = 'true'
    })
  }

  function onLeave() {
    const el = ref.current
    if (!el) return
    cancelAnimationFrame(frame.current)
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    delete el.dataset.active
  }

  return (
    <div ref={ref} className={`foil ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
      <span className="foil-sheen" aria-hidden="true" />
    </div>
  )
}
