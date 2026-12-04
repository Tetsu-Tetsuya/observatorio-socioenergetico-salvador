export type Dimension = 'Demográfica' | 'Econômica' | 'Social' | 'Habitacional' | 'Urbana' | 'Energética' | 'Socioenergética'
export const DIMENSIONS: Dimension[] = ['Demográfica', 'Econômica', 'Social', 'Habitacional', 'Urbana', 'Energética', 'Socioenergética']
export type Classification = 'Dado observado' | 'Indicador derivado' | 'Proxy/estimativa'
export type Scale = 'Bairro' | 'Estado'
export type TerritoryType = 'Bairro' | 'Município' | 'Estado'
export type ObservationStatus = 'disponivel' | 'sigiloso' | 'indisponivel'

export interface Territory { id: string; name: string; ibgeCode?: string; type: TerritoryType; parentTerritoryId?: string; focus: boolean }
export interface Source { id: string; institution: string; title: string; url: string; file?: string; scale?: string; referenceYear?: number; accessedAt: string }
export interface Indicator {
  id: string; name: string; description: string; dimension: Dimension; unit: string
  methodology: string; formula?: string; variables?: string
  classification: Classification; scale: Scale; limitations: string; order: number
}
export interface Observation {
  id: string; territoryId: string; indicatorId: string; sourceId: string; year: number
  /** null quando o dado é sigiloso ou indisponível — nunca zero */
  value: number | null; numerator?: number | null; denominator?: number | null; status: ObservationStatus
}
export interface ObservationFilter { territoryIds?: string[]; indicatorIds?: string[]; year?: number; sourceIds?: string[] }

/** FeatureCollection GeoJSON (EPSG:4326); cada feature tem properties.territoryId */
export interface TerritoryFeatureCollection {
  type: 'FeatureCollection'
  features: { type: 'Feature'; properties: { territoryId: string; name: string }; geometry: GeoJSON.Geometry }[]
}

export interface ObservatoryData {
  territories: Territory[]
  indicators: Indicator[]
  observations: Observation[]
  sources: Source[]
}
