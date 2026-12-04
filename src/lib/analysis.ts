import type { Indicator, Observation, ObservatoryData, Territory } from '../types/data'

export const fmt = (n: number | null | undefined, unit = '', digits?: number) => {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  const d = digits ?? (unit === '0–1' ? 3 : unit.startsWith('R$') ? 0 : unit === '%' || Math.abs(n) < 10 ? 1 : 0)
  const s = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: unit === '%' ? d : 0 }).format(n)
  if (unit === '%') return `${s}%`
  if (unit.startsWith('R$')) return `R$ ${s}`
  if (unit === '0–1') return s
  return unit ? `${s} ${unit}` : s
}

/** Índice rápido: territorio|indicador -> observações ordenadas por ano (desc) */
export function indexObservations(obs: Observation[]) {
  const m = new Map<string, Observation[]>()
  for (const o of obs) {
    const k = `${o.territoryId}|${o.indicatorId}`
    const list = m.get(k) ?? []
    list.push(o)
    m.set(k, list)
  }
  for (const list of m.values()) list.sort((a, b) => b.year - a.year)
  return m
}
export type ObsIndex = ReturnType<typeof indexObservations>

export const latest = (idx: ObsIndex, territoryId: string, indicatorId: string, year?: number) => {
  const list = idx.get(`${territoryId}|${indicatorId}`)
  if (!list) return undefined
  return year ? list.find(o => o.year === year) : list[0]
}

export const focusTerritories = (d: ObservatoryData) => d.territories.filter(t => t.focus)
export const municipality = (d: ObservatoryData) => d.territories.find(t => t.type === 'Município')
export const state = (d: ObservatoryData) => d.territories.find(t => t.type === 'Estado')
export const bairros = (d: ObservatoryData) => d.territories.filter(t => t.type === 'Bairro')
export const localIndicators = (d: ObservatoryData) => d.indicators.filter(i => i.scale === 'Bairro').sort((a, b) => a.order - b.order)

export interface ComparisonRow {
  indicator: Indicator
  a?: Observation; b?: Observation; ref?: Observation
  comparable: boolean; reason?: string
  absDiff?: number; pctDiff?: number
}

/** Só compara quando ambos existem, no mesmo ano, mesma fonte e escala de bairro. */
export function compare(idx: ObsIndex, ind: Indicator, aId: string, bId: string, refId?: string): ComparisonRow {
  const a = latest(idx, aId, ind.id), b = latest(idx, bId, ind.id), ref = refId ? latest(idx, refId, ind.id) : undefined
  if (ind.scale !== 'Bairro') return { indicator: ind, a, b, ref, comparable: false, reason: 'Indicador estadual' }
  if (!a || !b || a.value === null || b.value === null) return { indicator: ind, a, b, ref, comparable: false, reason: 'Dado indisponível/sigiloso' }
  if (a.year !== b.year || a.sourceId !== b.sourceId) return { indicator: ind, a, b, ref, comparable: false, reason: 'Ano ou fonte diferentes' }
  const absDiff = a.value - b.value
  // Para porcentagens, a diferença relevante é em pontos percentuais; a variação relativa só vale para contagens/valores.
  const pctDiff = ind.unit === '%' || b.value === 0 ? undefined : (absDiff / b.value) * 100
  return { indicator: ind, a, b, ref, comparable: true, absDiff, pctDiff }
}

/** Posição de um território entre os bairros de Salvador (1 = maior valor) e percentil. */
export function rankAmong(idx: ObsIndex, d: ObservatoryData, territoryId: string, indicatorId: string) {
  const vals = bairros(d).map(t => ({ t, v: latest(idx, t.id, indicatorId)?.value })).filter((x): x is { t: Territory; v: number } => typeof x.v === 'number')
  vals.sort((x, y) => y.v - x.v)
  const pos = vals.findIndex(x => x.t.id === territoryId)
  if (pos < 0) return undefined
  return { position: pos + 1, total: vals.length, percentile: Math.round((1 - pos / Math.max(vals.length - 1, 1)) * 100) }
}

export function quantileBreaks(values: number[], k = 5) {
  const s = [...values].sort((a, b) => a - b)
  if (!s.length) return []
  return Array.from({ length: k - 1 }, (_, i) => s[Math.floor(((i + 1) * s.length) / k)])
}

// ---------------------------------------------------------------------------
// IEVS exploratório — Índice Exploratório de Vulnerabilidade Socioenergética
// NÃO é índice oficial nem medida validada de pobreza energética.
// ---------------------------------------------------------------------------
export interface IevsComponent { indicatorId: string; dimension: 'renda' | 'habitacao' | 'urbana'; higherIsWorse: boolean }
export type IevsWeights = Record<IevsComponent['dimension'], number>
export const IEVS_LABELS: Record<IevsComponent['dimension'], string> = { renda: 'Renda e escolaridade', habitacao: 'Habitação', urbana: 'Condições urbanas' }

/**
 * Normaliza cada componente por min-max entre os bairros de Salvador (0 = menos vulnerável, 1 = mais),
 * faz a média simples dentro de cada dimensão e a média ponderada entre dimensões.
 * Bairros sem algum componente ficam fora do índice (não se imputa valor).
 */
export function computeIevs(idx: ObsIndex, d: ObservatoryData, components: IevsComponent[], weights: IevsWeights) {
  const comps = components.filter(c => d.indicators.some(i => i.id === c.indicatorId))
  const ts = bairros(d)
  const ranges = new Map<string, [number, number]>()
  for (const c of comps) {
    const v = ts.map(t => latest(idx, t.id, c.indicatorId)?.value).filter((x): x is number => typeof x === 'number')
    if (v.length) ranges.set(c.indicatorId, [Math.min(...v), Math.max(...v)])
  }
  const dims = (Object.keys(weights) as IevsComponent['dimension'][]).filter(k => comps.some(c => c.dimension === k))
  const wSum = dims.reduce((s, k) => s + weights[k], 0) || 1
  const result: { territory: Territory; score: number; parts: Partial<Record<IevsComponent['dimension'], number>> }[] = []
  for (const t of ts) {
    const parts: Partial<Record<IevsComponent['dimension'], number>> = {}
    let ok = true
    for (const k of dims) {
      const vals: number[] = []
      for (const c of comps.filter(c => c.dimension === k)) {
        const v = latest(idx, t.id, c.indicatorId)?.value
        const r = ranges.get(c.indicatorId)
        if (typeof v !== 'number' || !r) { ok = false; break }
        const n = r[1] === r[0] ? 0 : (v - r[0]) / (r[1] - r[0])
        vals.push(c.higherIsWorse ? n : 1 - n)
      }
      if (!ok) break
      parts[k] = vals.reduce((s, x) => s + x, 0) / vals.length
    }
    if (!ok) continue
    const score = dims.reduce((s, k) => s + (parts[k] ?? 0) * weights[k], 0) / wSum
    result.push({ territory: t, score, parts })
  }
  result.sort((a, b) => b.score - a.score)
  return { ranking: result, usedComponents: comps, dimensions: dims }
}
