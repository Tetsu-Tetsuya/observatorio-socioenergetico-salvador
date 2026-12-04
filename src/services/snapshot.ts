// Modo offline (VITE_DATA_MODE=snapshot): lê o retrato gerado pelo ETL em public/data/.
// Serve para demonstração sem rede/Supabase e para testes; em produção use VITE_DATA_MODE=supabase.
import type { DataService } from './contracts'
import type { ObservatoryData, TerritoryFeatureCollection } from '../types/data'

let cache: Promise<ObservatoryData> | null = null
const load = (): Promise<ObservatoryData> => (cache ??= fetch("/data/snapshot.json").then(r => { if (!r.ok) throw new Error("snapshot.json não encontrado — rode python etl/pipeline.py"); return r.json() as Promise<ObservatoryData> }))

export const snapshotService: DataService = {
  async getTerritories() { return (await load()).territories },
  async getIndicators() { return (await load()).indicators },
  async getObservations(f = {}) {
    return (await load()).observations.filter(o => (!f.territoryIds || f.territoryIds.includes(o.territoryId)) && (!f.indicatorIds || f.indicatorIds.includes(o.indicatorId)) && (!f.year || f.year === o.year) && (!f.sourceIds || f.sourceIds.includes(o.sourceId)))
  },
  async getSources() { return (await load()).sources },
  async getGeometries() {
    const r = await fetch('/data/bairros_salvador.geojson')
    return r.ok ? ((await r.json()) as TerritoryFeatureCollection) : null
  },
}
