'use client'

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import x from './heroSnow.module.css'

type V = CSSProperties & Record<`--${string}`, string | number>

function mulberry(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n: number) => n.toFixed(1)

const ABOVE = 40
const HEIGHT = 120

function renderSnowcap(w: number, R: number, id: string) {
  const A = ABOVE
  const r = mulberry(31)
  const ph = [r() * 6, r() * 6, r() * 6, r() * 6]
  const edge = (px: number) => {
    if (R <= 0) return A
    if (px < R) return A + R - Math.sqrt(Math.max(0, R * R - (R - px) ** 2))
    if (px > w - R) return A + R - Math.sqrt(Math.max(0, R * R - (px - (w - R)) ** 2))
    return A
  }
  const pillows: [number, number, number][] = []
  for (let px = -10; px < w + 40; px += 34 + r() * 46) pillows.push([px, 26 + r() * 34, 7 + r() * 9])
  const thick = (px: number) => {
    let bump = 0
    for (const [cx, hw, h] of pillows) bump = Math.max(bump, h * Math.sqrt(Math.max(0, 1 - ((px - cx) / hw) ** 2)))
    const corner = Math.min(1, 0.55 + Math.min(px, w - px) / 70)
    return (14 + bump + 1.2 * Math.sin(px / 7 + ph[0]) + 2 * Math.sin(px / 41 + ph[1] + ph[2])) * corner
  }
  const lobes: [number, number][] = []
  for (let px = 40; px < w - 40; px += 50 + r() * 90) lobes.push([px, 4 + r() * 9])
  const lip = (px: number) => {
    let v = 3 + 1.6 * Math.sin(px / 9 + ph[3])
    for (const [lx, lh] of lobes) v += lh * Math.exp(-(((px - lx) / 10) ** 2))
    return v
  }
  const xs: number[] = []
  for (let px = -2; px <= w + 2; px += 3) xs.push(px)
  let top = ''
  let bottom = ''
  xs.forEach((px, i) => { top += `${i ? 'L' : 'M'}${f(px)} ${f(edge(px) - thick(px))}` })
  for (let i = xs.length - 1; i >= 0; i--) bottom += `L${f(xs[i])} ${f(edge(xs[i]) + lip(xs[i]))}`
  const shadow = xs.map((px, i) => `${i ? 'L' : 'M'}${f(px)} ${f(edge(px) - 1)}`).join('') + bottom + 'Z'
  const icicles: ReactNode[] = []
  for (let px = 44; px < w - 44; px += 14 + r() * 38) {
    const len = 6 + Math.pow(r(), 2.2) * 46
    const wd = 3 + r() * 5 + len * 0.06
    const y0 = edge(px) + lip(px) - 2
    icicles.push(
      <g key={px}>
        <path d={`M${f(px - wd / 2)} ${f(y0)}Q${f(px - wd / 5)} ${f(y0 + len * 0.6)} ${f(px)} ${f(y0 + len)}Q${f(px + wd / 5)} ${f(y0 + len * 0.6)} ${f(px + wd / 2)} ${f(y0)}Z`} fill={`url(#${id}ice)`} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={0.6} />
        {len > 30 && r() < 0.6 && <circle cx={f(px)} cy={f(y0 + len + 2)} r={1.8} fill="#e3f1ff" className={x.drip} style={{ animationDelay: `${-r() * 7}s` }} />}
      </g>,
    )
  }
  const glints: ReactNode[] = []
  for (let i = 0; i < 26; i++) {
    const px = 40 + r() * (w - 80)
    const py = edge(px) - thick(px) * (0.3 + r() * 0.5)
    glints.push(<circle key={i} cx={f(px)} cy={f(py)} r={1.1} fill="#ffffff" className={x.glint} style={{ animationDelay: `${-r() * 4}s` }} />)
  }
  return (
    <>
      {icicles}
      <g className={x.snowShadow}>
        <path d={top + bottom + 'Z'} fill={`url(#${id}snow)`} />
        <path d={shadow} fill="#a9c2de" opacity={0.35} />
      </g>
      {glints}
    </>
  )
}

export function HeroSnowCap() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, r: 0 })
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  useEffect(() => {
    const el = ref.current
    const card = el?.parentElement
    if (!el || !card) return
    const measure = () => setSize({ w: Math.round(el.clientWidth), r: parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0 })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className={x.cap} style={{ top: -ABOVE, height: HEIGHT }} aria-hidden="true">
      {size.w > 0 && (
        <svg width={size.w} height={HEIGHT} viewBox={`0 0 ${size.w} ${HEIGHT}`}>
          <defs>
            <linearGradient id={`${id}snow`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.7" stopColor="#f1f6fb" />
              <stop offset="1" stopColor="#cddbea" />
            </linearGradient>
            <linearGradient id={`${id}ice`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="0.6" stopColor="#d6e8fa" stopOpacity="0.6" />
              <stop offset="1" stopColor="#d6e8fa" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          {renderSnowcap(size.w, size.r, id)}
        </svg>
      )}
    </div>
  )
}

export function HeroSnowfall() {
  const r = mulberry(3)
  return (
    <div className={x.fall} aria-hidden="true">
      {Array.from({ length: 100 }, (_, i) => {
        const layer = r()
        const size = 2 + layer * 5
        return (
          <span
            key={i}
            className={x.flake}
            style={{
              left: `${r() * 100}%`,
              width: size,
              height: size,
              opacity: 0.45 + layer * 0.5,
              filter: layer < 0.3 ? 'blur(0.6px)' : undefined,
              '--drift': `${(r() - 0.5) * 120}px`,
              animationDuration: `${16 - layer * 8 + r() * 4}s`,
              animationDelay: `${-r() * 20}s`,
            } as V}
          />
        )
      })}
    </div>
  )
}

const HAT_NUDGE: Record<string, { dx: number; dy: number; tilt?: number; scale?: number }> = {
  '9817': { dx: 5, dy: -2, tilt: -12, scale: 1.2 },
}

export function SantaHat({ tilt, personId }: { tilt: number; personId?: string | number }) {
  const n = HAT_NUDGE[String(personId)]
  return (
    <svg className={x.hat} style={{ transform: `translate(${n?.dx ?? 0}px, ${n?.dy ?? 0}px) rotate(${n?.tilt ?? tilt}deg) scale(${n?.scale ?? 1})` }} viewBox="0 0 40 28" aria-hidden="true" focusable="false">
      <path d="M3 21 C5 13 11 7 19 6.5 C24 6.2 28 8 30 10.5 L34 17 L27.5 13 C26 12.3 24.5 12.8 24 14 C26 16 27.6 18.4 28.5 21 Z" fill="#d8262f" />
      <path d="M8 13 C11 9 15 8 19 8" fill="none" stroke="#ff7b7f" strokeOpacity={0.6} strokeWidth={1.4} strokeLinecap="round" />
      <rect x="1" y="18.5" width="30" height="6" rx="3" fill="#ffffff" />
      <rect x="1" y="22" width="30" height="2.5" rx="1.25" fill="#d9e2ec" />
      <circle cx="34.4" cy="17.6" r="2.5" fill="#ffffff" />
    </svg>
  )
}
