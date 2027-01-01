import { useEffect, useRef } from 'react'
import { H, W, icon, scene, thumb, type SceneOpts } from './art'
import type { Slot } from './logic'

/** Animierte Szene. Steht still bei «Bewegung reduzieren» und wenn die Seite nicht sichtbar ist. */
export function Scene({ label, ...opts }: SceneOpts & { label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const cur = useRef(opts)
  cur.current = opts
  const key = JSON.stringify(opts)
  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    const t0 = performance.now()
    const draw = () => scene(g, cur.current, (performance.now() - t0) / 1000 + 1)
    draw()
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => { if (!document.hidden) draw() }, 120)
    return () => clearInterval(t)
  }, [key])
  return <canvas ref={ref} width={W} height={H} role="img" aria-label={label} className="tr-scene" />
}

export function Thumb({ slot, id, color }: { slot: Slot; id: string; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const g = ref.current?.getContext('2d'); if (g) thumb(g, slot, id, color) }, [slot, id, color])
  return <canvas ref={ref} width={48} height={48} aria-hidden="true" className="tr-thumb" />
}

export function Icon({ name, size = 24 }: { name: 'coin' | 'gold' | 'home' | 'list' | 'train' | 'shop' | 'book'; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const g = ref.current?.getContext('2d'); if (g) icon(g, name) }, [name])
  return <canvas ref={ref} width={16} height={16} aria-hidden="true" className="tr-px" style={{ width: size, height: size }} />
}
export const Coins = ({ n, plus }: { n: number; plus?: boolean }) => <span className="tr-coins"><Icon name="coin" size={20} />{plus ? '+' : ''}{n}<span className="sr-only"> Teilchen</span></span>
export const Gold = ({ n, plus }: { n: number; plus?: boolean }) => <span className="tr-coins tr-gold"><Icon name="gold" size={20} />{plus ? '+' : ''}{n}<span className="sr-only"> Goldteile</span></span>
