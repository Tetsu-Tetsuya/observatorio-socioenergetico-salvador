/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react'
import { BarChart3 } from 'lucide-react'
import { fmt } from '../lib/analysis'
import type { Indicator, Observation, Source } from '../types/data'

export const COLORS = { a: '#214039', b: '#5fa98a', ref: '#b9c4be', accent: '#3e4b8d', warn: '#a35a0a' }

export function Pill({ children, tone = 'violet' }: { children: ReactNode; tone?: string }) {
  return <span className={`pill ${tone}`}>{children}</span>
}

export function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return <div className="section-head"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{text && <p>{text}</p>}</div></div>
}

export function ChartCard({ title, caption, source, children, note }: { title: string; caption: string; source: string; children: ReactNode; note?: ReactNode }) {
  return (
    <section className="card chart">
      <div className="chart-title"><div><h3>{title}</h3><p>{caption}</p></div></div>
      {children}
      {note && <p className="chart-note">{note}</p>}
      <small className="source">Fonte: {source}</small>
    </section>
  )
}

export function sourceLabel(sources: Source[], obs: (Observation | undefined)[]) {
  const seen = new Map<string, Set<number>>()
  for (const o of obs) if (o) { const s = seen.get(o.sourceId) ?? new Set(); s.add(o.year); seen.set(o.sourceId, s) }
  if (!seen.size) return 'sem observações'
  return [...seen].map(([id, years]) => {
    const s = sources.find(x => x.id === id)
    const ys = [...years].sort()
    return `${s ? `${s.institution} — ${s.title}` : id} (${ys.length > 2 ? `${ys[0]}–${ys.at(-1)}` : ys.join(', ')})`
  }).join(' · ')
}

export function Metric({ indicator, obs, refObs, refName, source }: { indicator: Indicator; obs?: Observation; refObs?: Observation; refName?: string; source?: Source }) {
  const unavailable = !obs || obs.value === null
  return (
    <article className="metric">
      <span className="icon"><BarChart3 size={18} /></span>
      <p>{indicator.name}</p>
      <strong>{unavailable ? (obs?.status === 'sigiloso' ? 'Sigiloso' : 'Indisponível') : fmt(obs.value, indicator.unit)}</strong>
      <small>
        {source?.institution ?? obs?.sourceId ?? '—'} · {obs?.year ?? '—'}
        {refObs && refObs.value !== null && <> · {refName}: {fmt(refObs.value, indicator.unit)}</>}
      </small>
      <div><Pill tone="light">{indicator.classification}</Pill><Pill tone="neutral">{indicator.scale}</Pill></div>
    </article>
  )
}
