# Observatório de Vulnerabilidade Socioenergética de Salvador

Dashboard que integra dados oficiais do **IBGE (Censo 2022)** e da **EPE (Anuário Estatístico de Energia Elétrica)** para caracterizar e comparar **Beiru/Tancredo Neves** e **Pernambués** (Salvador/BA), com Salvador como referência.

Ciclo completo: **dados oficiais → ETL (Python) → PostgreSQL/Supabase → dashboard React → GitHub → Vercel → análise territorial**.

| Peça | Onde |
|---|---|
| ETL reprodutível | `etl/pipeline.py` (+ `catalogo.py`, `fontes_ibge.py`, `fonte_epe.py`, `fonte_malha.py`) |
| Esquema do banco | `supabase/migrations/001_schema.sql` (tabelas, trigger de escala, view, RLS) |
| Dados para o banco | `supabase/seed/002_dados.sql` e `003_geometrias.sql` (gerados pelo ETL) |
| Relatório de qualidade | `docs/relatorio_qualidade.md` |
| Catálogo de indicadores e fontes | `docs/catalogo_indicadores.md` (31 indicadores) |
| Relatório analítico | `docs/RELATORIO.md` |
| Frontend | `src/` (React + Vite + TypeScript, Recharts, Leaflet) |

## Telas

| Rota | Conteúdo |
|---|---|
| `/` | Visão geral: seletor de bairro, 8 cartões com fonte/ano/classificação, perfil × Salvador, posição entre os 169 bairros |
| `/comparativo` | Filtro por dimensão, barras lado a lado, estrutura etária, tabela com diferença absoluta (p.p. para %) e relativa |
| `/mapa` | Mapa coroplético dos 170 bairros oficiais (quintis), camadas temáticas, legenda, bairros em foco destacados |
| `/energia` | Consumo, consumidores, consumo médio, Tarifa Social e faixa ≤100 kWh — **somente Bahia** |
| `/ievs` | Índice exploratório com pesos ajustáveis e teste de sensibilidade |
| `/metodologia` | Dicionário de indicadores, fórmulas, variáveis, escala, limitações e fontes |

## Passo a passo

### 1. Rodar localmente

```bash
npm install
cp .env.example .env          # ajuste VITE_DATA_MODE
npm run dev
```

`VITE_DATA_MODE`: `supabase` (produção), `snapshot` (dados oficiais lidos de `public/data`, sem banco — útil para demonstração offline) ou `mock` (fictício, para testes).

### 2. Regerar os dados (ETL)

```bash
pip install -r etl/requirements.txt
# coloque os arquivos oficiais em data/raw (lista em data/raw/README.md)
python etl/pipeline.py
```

### 3. Criar o banco no Supabase

1. Crie um projeto em https://supabase.com (plano gratuito).
2. **SQL Editor → New query**: cole e execute `supabase/migrations/001_schema.sql`.
3. Execute `supabase/seed/002_dados.sql` e depois `supabase/seed/003_geometrias.sql` (arquivos grandes: se o editor reclamar, use `python etl/pipeline.py --carregar` com `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` definidos **só no terminal**).
4. Confira: `select tipo, count(*) from territorios group by 1;` → 1 Estado, 1 Município, 170 Bairros; `select count(*) from observacoes;` → 4364.
5. Em **Project Settings → API**, copie a *Project URL* e a chave **anon public**.

### 4. Publicar na Vercel

1. https://vercel.com → **Add New → Project** → importe este repositório do GitHub.
2. Framework: **Vite** (build `npm run build`, saída `dist`).
3. **Environment Variables**: `VITE_DATA_MODE=supabase`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. **Nunca** cadastre a `service_role`.
4. Deploy. Cada push na `main` publica de novo; PRs geram URLs de pré-visualização.

## Qualidade

`npm run lint`, `npm run typecheck`, `npm test` (regras de comparabilidade e IEVS), `npm run build`. O esquema foi testado em PostgreSQL 16: carga idempotente, trigger impede gravar dado da EPE em bairro, RLS permite só leitura ao `anon`.

## Limitações principais

- EPE só existe por UF: nenhum valor energético é atribuído aos bairros.
- O IVS do IPEA disponível é de 2010 (municípios/UDHs); a atualização com o Censo 2022 está em andamento. O IEVS deste projeto segue a lógica de dimensões do IVS, mas é exploratório e **não** é oficial.
- Renda do Censo 2022 por bairro = rendimento do responsável (média e mediana), não renda domiciliar per capita.
- Entorno (iluminação, pavimentação, calçada, árvores) foi levantado na face de quadra e não mede qualidade do fornecimento elétrico.
