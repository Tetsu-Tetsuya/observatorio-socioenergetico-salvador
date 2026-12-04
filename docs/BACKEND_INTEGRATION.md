# Integração frontend ↔ Supabase

O adapter `src/services/supabase.ts` implementa o contrato `DataService` (`src/services/contracts.ts`) lendo as tabelas de `supabase/migrations/001_schema.sql`:

| Operação | Tabela | Observação |
|---|---|---|
| `getTerritories()` | `territorios` | `em_foco = true` marca Beiru/Tancredo Neves e Pernambués |
| `getIndicators()` | `indicadores` | ordem, fórmula, variáveis, classificação, escala, limitações |
| `getObservations(filtro)` | `observacoes` | filtros por território, indicador, fonte e ano; paginação de 1000 em 1000 |
| `getSources()` | `fontes` | instituição, arquivo, escala, ano de referência, acesso |
| `getGeometries()` | `geometrias` | GeoJSON EPSG:4326 da malha oficial de bairros |

Regras garantidas no banco: valor nulo ⇔ status sigiloso/indisponível (nunca zero); indicadores com `escala = 'Estado'` só em territórios do tipo Estado (trigger); RLS com leitura pública e sem escrita para `anon`. Consultas por dimensão podem usar a view `vw_observacoes`.
