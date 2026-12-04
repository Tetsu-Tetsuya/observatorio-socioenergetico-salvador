/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { dataService } from '../services'
import { indexObservations, type ObsIndex } from '../lib/analysis'
import type { ObservatoryData } from '../types/data'

interface Ctx { data: ObservatoryData; idx: ObsIndex }
const DataCtx = createContext<Ctx | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ObservatoryData | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    Promise.all([dataService.getTerritories(), dataService.getIndicators(), dataService.getObservations(), dataService.getSources()])
      .then(([territories, indicators, observations, sources]) => { if (alive) setData({ territories, indicators, observations, sources }) })
      .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : String(e)) })
    return () => { alive = false }
  }, [])
  const value = useMemo(() => (data ? { data, idx: indexObservations(data.observations) } : null), [data])
  if (error) return <div className="state-box error" role="alert"><strong>Não foi possível carregar os dados.</strong><span>{error}</span></div>
  if (!value) return <div className="state-box" aria-busy="true">Carregando dados do observatório…</div>
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>
}

export function useObservatory() {
  const c = useContext(DataCtx)
  if (!c) throw new Error('useObservatory fora do DataProvider')
  return c
}
