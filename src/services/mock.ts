// Dados FICTÍCIOS usados apenas em desenvolvimento e testes (VITE_DATA_MODE=mock).
// Os dados reais vêm do Supabase, carregados pelo ETL em /etl.
import type { DataService } from './contracts'
import type { Indicator, Observation, Source, Territory } from '../types/data'

export const territories: Territory[] = [
  { id: 'salvador', name: 'Salvador', type: 'Município', focus: false },
  { id: 'beiru', name: 'Beiru/Tancredo Neves', type: 'Bairro', parentTerritoryId: 'salvador', focus: true },
  { id: 'pernambues', name: 'Pernambués', type: 'Bairro', parentTerritoryId: 'salvador', focus: true },
  { id: 'bahia', name: 'Bahia', type: 'Estado', focus: false },
]
export const sources: Source[] = [
  { id: 'ibge', institution: 'IBGE', title: 'Censo Demográfico 2022 (demonstrativo)', url: 'https://www.ibge.gov.br/estatisticas/sociais/populacao/22827-censo-demografico-2022.html', accessedAt: '2026-12-04' },
  { id: 'epe', institution: 'EPE', title: 'Anuário Estatístico de Energia Elétrica (demonstrativo)', url: 'https://www.epe.gov.br/', accessedAt: '2026-12-04' },
]
const base = { methodology: 'Valor fictício.', limitations: 'Demonstrativo; não é dado oficial.' }
export const indicators: Indicator[] = [
  { ...base, id: 'pop', name: 'População residente', description: 'Pessoas residentes.', dimension: 'Demográfica', unit: 'pessoas', classification: 'Dado observado', scale: 'Bairro', order: 1 },
  { ...base, id: 'dom_ocupados', name: 'Domicílios particulares ocupados', description: 'Domicílios.', dimension: 'Demográfica', unit: 'domicílios', classification: 'Dado observado', scale: 'Bairro', order: 2 },
  { ...base, id: 'pct_agua_rede', name: 'Abastecimento por rede geral', description: 'Domicílios com rede geral.', dimension: 'Habitacional', unit: '%', formula: 'a/b*100', classification: 'Indicador derivado', scale: 'Bairro', order: 10 },
  { ...base, id: 'pct_esgoto_adequado', name: 'Esgotamento adequado', description: 'Rede geral ou fossa ligada à rede.', dimension: 'Habitacional', unit: '%', formula: 'a/b*100', classification: 'Indicador derivado', scale: 'Bairro', order: 11 },
  { ...base, id: 'consumo_res_ba', name: 'Consumo residencial de energia', description: 'Consumo residencial na Bahia.', dimension: 'Energética', unit: 'GWh', classification: 'Dado observado', scale: 'Estado', order: 50 },
  { ...base, id: 'consumidores_res_ba', name: 'Consumidores residenciais', description: 'Unidades consumidoras residenciais.', dimension: 'Energética', unit: 'unidades', classification: 'Dado observado', scale: 'Estado', order: 51 },
]
const rows: [string, string, number, string, number][] = [
  ['salvador', 'pop', 2400000, 'ibge', 2022], ['beiru', 'pop', 40000, 'ibge', 2022], ['pernambues', 'pop', 60000, 'ibge', 2022],
  ['salvador', 'dom_ocupados', 900000, 'ibge', 2022], ['beiru', 'dom_ocupados', 14000, 'ibge', 2022], ['pernambues', 'dom_ocupados', 22000, 'ibge', 2022],
  ['salvador', 'pct_agua_rede', 98, 'ibge', 2022], ['beiru', 'pct_agua_rede', 97, 'ibge', 2022], ['pernambues', 'pct_agua_rede', 99, 'ibge', 2022],
  ['salvador', 'pct_esgoto_adequado', 90, 'ibge', 2022], ['beiru', 'pct_esgoto_adequado', 85, 'ibge', 2022], ['pernambues', 'pct_esgoto_adequado', 92, 'ibge', 2022],
  ...[2020, 2021, 2022, 2023, 2024].flatMap((y, i): [string, string, number, string, number][] => [
    ['bahia', 'consumo_res_ba', 7000 + i * 300, 'epe', y], ['bahia', 'consumidores_res_ba', 5000000 + i * 100000, 'epe', y],
  ]),
]
export const observations: Observation[] = rows.map(([territoryId, indicatorId, value, sourceId, year], i) => ({ id: `demo-${i}`, territoryId, indicatorId, value, sourceId, year, status: 'disponivel' }))

export const mockService: DataService = {
  async getTerritories() { return territories },
  async getIndicators() { return indicators },
  async getObservations(f = {}) {
    return observations.filter(o => (!f.territoryIds || f.territoryIds.includes(o.territoryId)) && (!f.indicatorIds || f.indicatorIds.includes(o.indicatorId)) && (!f.year || f.year === o.year))
  },
  async getSources() { return sources },
  async getGeometries() { return null },
}
