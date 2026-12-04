import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { DataService } from './contracts'
import type { Indicator, Observation, ObservationStatus, Source, Territory, TerritoryFeatureCollection } from '../types/data'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Somente a chave anônima (pública) é usada aqui. A service_role fica restrita ao ETL.
export const supabaseClient: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null

function client(): SupabaseClient {
  if (!supabaseClient) throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para usar o modo Supabase.')
  return supabaseClient
}

const PAGE = 1000 // limite padrão de linhas por requisição da API do Supabase

/** Busca todas as páginas de uma consulta (o Supabase devolve no máximo 1000 linhas por vez). */
async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1)
    if (error) throw new Error(`Supabase: ${error.message}`)
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) return rows
  }
}

type Row = Record<string, unknown>
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v))

export const supabaseService: DataService = {
  async getTerritories() {
    const rows = await fetchAll<Row>((a, b) => client().from('territorios').select('*').order('nome').range(a, b))
    return rows.map((r): Territory => ({
      id: String(r.id), name: String(r.nome), ibgeCode: (r.codigo_ibge as string) ?? undefined,
      type: r.tipo as Territory['type'], parentTerritoryId: (r.territorio_pai_id as string) ?? undefined, focus: Boolean(r.em_foco),
    }))
  },
  async getIndicators() {
    const rows = await fetchAll<Row>((a, b) => client().from('indicadores').select('*').order('ordem').range(a, b))
    return rows.map((r): Indicator => ({
      id: String(r.id), name: String(r.nome), description: String(r.descricao), dimension: r.dimensao as Indicator['dimension'],
      unit: String(r.unidade), methodology: String(r.metodologia), formula: (r.formula as string) ?? undefined,
      variables: (r.variaveis as string) ?? undefined, classification: r.classificacao as Indicator['classification'],
      scale: r.escala as Indicator['scale'], limitations: String(r.limitacoes), order: Number(r.ordem),
    }))
  },
  async getObservations(filters = {}) {
    const rows = await fetchAll<Row>((a, b) => {
      let q = client().from('observacoes').select('id,territorio_id,indicador_id,fonte_id,ano,valor,numerador,denominador,status').order('id')
      if (filters.territoryIds?.length) q = q.in('territorio_id', filters.territoryIds)
      if (filters.indicatorIds?.length) q = q.in('indicador_id', filters.indicatorIds)
      if (filters.sourceIds?.length) q = q.in('fonte_id', filters.sourceIds)
      if (filters.year) q = q.eq('ano', filters.year)
      return q.range(a, b)
    })
    return rows.map((r): Observation => ({
      id: String(r.id), territoryId: String(r.territorio_id), indicatorId: String(r.indicador_id), sourceId: String(r.fonte_id),
      year: Number(r.ano), value: num(r.valor), numerator: num(r.numerador), denominator: num(r.denominador), status: r.status as ObservationStatus,
    }))
  },
  async getSources() {
    const rows = await fetchAll<Row>((a, b) => client().from('fontes').select('*').order('instituicao').range(a, b))
    return rows.map((r): Source => ({
      id: String(r.id), institution: String(r.instituicao), title: String(r.titulo), url: String(r.url), file: (r.arquivo as string) ?? undefined,
      scale: (r.escala as string) ?? undefined, referenceYear: num(r.ano_referencia) ?? undefined, accessedAt: String(r.data_acesso),
    }))
  },
  async getGeometries() {
    const rows = await fetchAll<Row>((a, b) => client().from('geometrias').select('territorio_id,geojson,territorios(nome)').range(a, b))
    if (!rows.length) return null
    const fc: TerritoryFeatureCollection = {
      type: 'FeatureCollection',
      features: rows.map(r => ({
        type: 'Feature',
        properties: { territoryId: String(r.territorio_id), name: String((r.territorios as { nome?: string } | null)?.nome ?? r.territorio_id) },
        geometry: r.geojson as GeoJSON.Geometry,
      })),
    }
    return fc
  },
}
