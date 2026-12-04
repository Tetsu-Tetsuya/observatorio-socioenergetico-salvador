# Relatório de qualidade do ETL

Gerado por `etl/pipeline.py` em 2026-12-04.

## Cobertura

- Territórios: 172 (1 estado, 1 município, 170 bairros de Salvador).
- Indicadores: 31 (25 de bairro, 6 estaduais).
- Observações: 4364 (4339 disponíveis, 25 sigilosas/indisponíveis gravadas como NULL).

## Verificações

- Soma da população dos bairros (V0001) = **2.417.678** — confere com a população oficial de Salvador no Censo 2022 (2.417.678).
- Bairros na malha = 170; bairros nos agregados = 170; todos com geometria: True.
- CRS de origem da malha: EPSG:4674 → convertido para EPSG:4326; geometrias inválidas corrigidas: 0.
- Nenhuma observação estadual (EPE) foi gravada em bairro (verificado no ETL e por trigger no banco).
- Bairros em foco: códigos IBGE 2927408018 ("Beiru / Tancredo Neves" — um único bairro na base oficial) e 2927408117 (Pernambués).

## Arquivos IBGE lidos

| Arquivo | Bairros de Salvador | Variáveis | Células sigilosas/vazias |
|---|---|---|---|
| Agregados_por_bairros_basico_BR_20260520.zip | 170 | 10 | 7 |
| Agregados_por_bairros_demografia_BR.zip | 170 | 36 | 36 |
| Agregados_por_bairros_alfabetizacao_BR.zip | 170 | 362 | 362 |
| Agregados_por_bairros_parentesco_BR.zip | 170 | 182 | 182 |
| Agregados_por_bairros_caracteristicas_domicilio1_BR_20261021.zip | 170 | 89 | 89 |
| Agregados_por_bairros_caracteristicas_domicilio2_BR_20250417.zip | 170 | 406 | 406 |
| Agregados_por_bairros_caracteristicas_domicilio3_BR_20250417.zip | 170 | 148 | 148 |
| Agregados_por_bairros_renda_responsavel_BR_20260508_csv.zip | 169 | 6 | 0 |
| Agregados_por_bairros_entorno_domicilios_BR.zip | 170 | 35 | 35 |

## EPE

- arquivo: EPE_Anuario_Dados_brutos.xlsx
- linhas_residencial_ba: 4338
- anos_completos: 2011–2025
- anos_incompletos_descartados: []
- tipos_consumidor: ['Cativo']
- consumidores_nulos: 1
- consumo_nulo: 96

## Observações sem valor (sigilo ou ausência)

- aeroporto · densidade_dem
- aeroporto · dom_ocupados
- aeroporto · ievs
- aeroporto · moradores_por_dom
- aeroporto · pct_agua_dentro
- aeroporto · pct_agua_rede
- aeroporto · pct_arborizacao
- aeroporto · pct_bueiro
- aeroporto · pct_calcada
- aeroporto · pct_dom_5mais
- aeroporto · pct_esgoto_adequado
- aeroporto · pct_idade_0a14
- aeroporto · pct_idade_15a29
- aeroporto · pct_idade_30a59
- aeroporto · pct_idade_60mais
- aeroporto · pct_iluminacao_publica
- aeroporto · pct_lixo_coletado
- aeroporto · pct_pavimentacao
- aeroporto · pct_resp_mulher
- aeroporto · pct_sem_banheiro
- aeroporto · pop
- aeroporto · razao_dependencia
- aeroporto · renda_media_resp
- aeroporto · renda_mediana_resp
- aeroporto · taxa_analfabetismo_15
