import type { Indicator, Observation, ObservationFilter, Source, Territory, TerritoryFeatureCollection } from '../types/data'

export interface DataService {
  getTerritories(): Promise<Territory[]>
  getIndicators(): Promise<Indicator[]>
  getObservations(filters?: ObservationFilter): Promise<Observation[]>
  getSources(): Promise<Source[]>
  /** Limites oficiais dos bairros; null se não houver geometria validada */
  getGeometries(): Promise<TerritoryFeatureCollection | null>
}
