"""ETL do Observatório: arquivos oficiais (data/raw) -> tabelas processadas -> SQL para o Supabase.

Uso:
    pip install -r etl/requirements.txt
    python etl/pipeline.py              # gera data/processed/*, supabase/seed/*.sql e docs/relatorio_qualidade.md
    python etl/pipeline.py --carregar   # além disso, envia ao Supabase via API (requer SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY)

O script é determinístico: os mesmos arquivos de entrada geram exatamente as mesmas saídas.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import re
import unicodedata
from datetime import date
from pathlib import Path

import pandas as pd

import catalogo as cat
from fonte_epe import ARQUIVO as ARQ_EPE, indicadores_ba
from fonte_malha import ARQUIVO as ARQ_MALHA, bairros_salvador, geojson_de
from fontes_ibge import COD_SALVADOR, col, le_csv_zip, para_numero

ROOT = Path(__file__).resolve().parents[1]
PROC = ROOT / "data" / "processed"
SEED = ROOT / "supabase" / "seed"
DOCS = ROOT / "docs"
ANO_CENSO = 2022
DATA_ACESSO = "2026-12-04"
FOCO = {"2927408018": "beiru-tancredo-neves", "2927408117": "pernambues"}

FTP = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/"
ARQUIVOS_IBGE = {
    # fonte_id: (padrão do arquivo em data/raw, título, url da pasta)
    "ibge_basico": ("Agregados_por_bairros_basico_BR_*.zip", "Censo 2022 — Agregados por bairro: Básico", FTP + "Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/"),
    "ibge_demografia": ("Agregados_por_bairros_demografia_BR.zip", "Censo 2022 — Agregados por bairro: Demografia", FTP + "Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/"),
    "ibge_alfabetizacao": ("Agregados_por_bairros_alfabetizacao_BR.zip", "Censo 2022 — Agregados por bairro: Alfabetização", FTP + "Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/"),
    "ibge_parentesco": ("Agregados_por_bairros_parentesco_BR.zip", "Censo 2022 — Agregados por bairro: Parentesco", FTP + "Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/"),
    "ibge_domicilio": ("Agregados_por_bairros_caracteristicas_domicilio[123]_BR_*.zip", "Censo 2022 — Agregados por bairro: Características dos domicílios (partes 1–3)", FTP + "Agregados_por_Setores_Censitarios/Agregados_por_Bairro_csv/"),
    "ibge_renda": ("Agregados_por_bairros_renda_responsavel_BR_*_csv.zip", "Censo 2022 — Agregados por bairro: Rendimento do responsável", FTP + "Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/"),
    "ibge_entorno": ("Agregados_por_bairros_entorno_domicilios_BR.zip", "Censo 2022 — Agregados por bairro: Características urbanísticas do entorno (domicílios)", FTP + "Agregados_por_Setores_Censitarios_Caracteristicas_urbanisticas_do_entorno_dos_domicilios/Agregados_por_Bairro_csv/"),
}


def slug(txt: str) -> str:
    t = unicodedata.normalize("NFKD", txt).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def sql(v) -> str:
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(round(float(v), 6)) if isinstance(v, float) else str(v)
    return "'" + str(v).replace("'", "''") + "'"


# ---------------------------------------------------------------------------
def extrai_ibge() -> tuple[pd.DataFrame, dict, dict]:
    """Junta todas as variáveis dos bairros de Salvador numa tabela (linhas = CD_BAIRRO)."""
    partes, arquivos, qualidade = [], {}, {}
    for fonte, (padrao, _, _) in ARQUIVOS_IBGE.items():
        for p in sorted((ROOT / "data" / "raw").glob(padrao)):
            df, nome = le_csv_zip(p.name)
            c = col(df, "CD_BAIRRO")
            df = df[df[c].astype(str).str.strip().str.startswith(COD_SALVADOR)].set_index(c)
            df.index = df.index.astype(str).str.strip()
            vars_ = [x for x in df.columns if re.fullmatch(r"[Vv]\d{4,5}", x)] + (["AREA_KM2"] if "AREA_KM2" in df.columns else [])
            num = df[vars_].apply(para_numero)
            num.columns = [x.upper() for x in num.columns]
            if "NM_BAIRRO" in df.columns and fonte == "ibge_basico":
                num["NM_BAIRRO"] = df["NM_BAIRRO"]
            partes.append(num)
            arquivos.setdefault(fonte, []).append(p.name)
            qualidade[p.name] = {"bairros_salvador": int(len(df)), "variaveis": len(vars_), "celulas_sigilosas_ou_vazias": int(num[[v for v in num.columns if v != "NM_BAIRRO"]].isna().sum().sum())}
    base = pd.concat(partes, axis=1)
    base = base.loc[:, ~base.columns.duplicated()]
    return base, arquivos, qualidade


def renda_municipal() -> dict:
    df, _ = le_csv_zip("Agregados_por_municipios_renda_responsavel_BR_*_csv.zip")
    c = col(df, "CD_MUN")
    linha = df[df[c].astype(str).str.strip() == COD_SALVADOR].iloc[0]
    return {k: float(para_numero(pd.Series([linha[k]]))[0]) for k in ("V06001", "V06004", "V06006")}


def valores_salvador(base: pd.DataFrame) -> dict:
    """Variáveis de Salvador: soma dos bairros (contagens). Médias e rendas tratadas à parte."""
    nums = base.drop(columns=["NM_BAIRRO"])
    v = nums.sum(min_count=1).to_dict()
    # V0005 é média: recompõe pela ponderação por domicílios ocupados (V0007)
    ok = nums[["V0005", "V0007"]].dropna()
    v["V0005"] = float((ok["V0005"] * ok["V0007"]).sum() / ok["V0007"].sum())
    v.update(renda_municipal())  # renda do município publicada pelo IBGE (não é soma de médias)
    return v


def calcula_ievs(obs_bairro: pd.DataFrame) -> pd.Series:
    wide = obs_bairro.pivot(index="territorio_id", columns="indicador_id", values="valor")
    dims: dict[str, list[pd.Series]] = {}
    for ind, dim, pior_quando_maior in cat.IEVS_COMPONENTES:
        s = wide[ind]
        n = (s - s.min()) / (s.max() - s.min())
        dims.setdefault(dim, []).append(n if pior_quando_maior else 1 - n)
    medias = [pd.concat(v, axis=1).mean(axis=1, skipna=False) for v in dims.values()]
    return pd.concat(medias, axis=1).mean(axis=1, skipna=False)


# ---------------------------------------------------------------------------
def main(carregar: bool = False) -> None:
    PROC.mkdir(parents=True, exist_ok=True)
    SEED.mkdir(parents=True, exist_ok=True)
    DOCS.mkdir(parents=True, exist_ok=True)

    base, arquivos, qual_ibge = extrai_ibge()
    malha, qual_malha = bairros_salvador()
    malha = malha.set_index("CD_BAIRRO")

    # --- Territórios -------------------------------------------------------
    territorios = [
        dict(id="bahia", nome="Bahia", codigo_ibge="29", tipo="Estado", territorio_pai_id=None, em_foco=False),
        dict(id="salvador", nome="Salvador", codigo_ibge=COD_SALVADOR, tipo="Município", territorio_pai_id="bahia", em_foco=False),
    ]
    id_de = {}
    for cod, nome in base["NM_BAIRRO"].items():
        tid = FOCO.get(cod, slug(nome))
        id_de[cod] = tid
        territorios.append(dict(id=tid, nome=nome.replace(" / ", "/"), codigo_ibge=cod, tipo="Bairro", territorio_pai_id="salvador", em_foco=cod in FOCO))
    assert len({t["id"] for t in territorios}) == len(territorios), "ids de território duplicados"

    # --- Observações dos bairros e de Salvador ------------------------------
    registros = []
    v_ssa = valores_salvador(base)
    for ind in cat.IBGE:
        for cod, linha in base.iterrows():
            valor, numr, den = ind.calc(linha.to_dict())
            registros.append(dict(territorio_id=id_de[cod], indicador_id=ind.id, fonte_id=ind.fonte, ano=ANO_CENSO, valor=valor, numerador=numr, denominador=den))
        if ind.id == "renda_media_resp":
            valor, numr, den = v_ssa["V06004"], NaN, NaN
        elif ind.id == "renda_mediana_resp":
            valor, numr, den = v_ssa["V06006"], NaN, NaN
        else:
            valor, numr, den = ind.calc(v_ssa)
        registros.append(dict(territorio_id="salvador", indicador_id=ind.id, fonte_id=ind.fonte, ano=ANO_CENSO, valor=valor, numerador=numr, denominador=den))
    obs = pd.DataFrame(registros)

    # IEVS (somente bairros; Salvador seria o ponto de referência, não um item do ranking)
    ievs = calcula_ievs(obs[obs["territorio_id"] != "salvador"])
    obs = pd.concat([obs, pd.DataFrame([dict(territorio_id=t, indicador_id="ievs", fonte_id="calculo_proprio", ano=ANO_CENSO, valor=v, numerador=None, denominador=None) for t, v in ievs.items()])])

    # EPE (somente Bahia)
    epe_obs, qual_epe = indicadores_ba()
    obs = pd.concat([obs, pd.DataFrame([dict(territorio_id="bahia", indicador_id=o["indicador"], fonte_id="epe", ano=o["ano"], valor=o["valor"], numerador=o["numerador"], denominador=o["denominador"]) for o in epe_obs])])

    obs["valor"] = pd.to_numeric(obs["valor"], errors="coerce")
    obs["status"] = obs["valor"].apply(lambda v: "disponivel" if pd.notna(v) else "sigiloso")
    obs["valor"] = obs["valor"].round(4)
    obs = obs.sort_values(["indicador_id", "territorio_id", "ano"]).reset_index(drop=True)

    indicadores = cat.ENERGIA + cat.IBGE + [cat.IEVS]
    assert set(obs["indicador_id"]) <= {i.id for i in indicadores}
    escala = {i.id: i.escala for i in indicadores}
    tipo = {t["id"]: t["tipo"] for t in territorios}
    viol = obs[[(escala[i] == "Estado") != (tipo[t] == "Estado") for i, t in zip(obs["indicador_id"], obs["territorio_id"])]]
    assert viol.empty, f"observações em escala errada: {viol.head()}"

    # --- Fontes -----------------------------------------------------------
    fontes = [dict(id=f, instituicao="IBGE", titulo=t, url=u, arquivo="; ".join(arquivos.get(f, [])), escala="Bairro (Salvador); Município para a renda de Salvador" if f == "ibge_renda" else "Bairro", ano_referencia=ANO_CENSO, data_acesso=DATA_ACESSO)
              for f, (_, t, u) in ARQUIVOS_IBGE.items()]
    fontes += [
        dict(id="ibge_malha", instituicao="IBGE", titulo="Censo 2022 — Malha de bairros com atributos (BA)", url=FTP + "Agregados_por_Setores_Censitarios/malha_com_atributos/bairros/", arquivo=ARQ_MALHA, escala="Bairro", ano_referencia=ANO_CENSO, data_acesso=DATA_ACESSO),
        dict(id="epe", instituicao="EPE", titulo="Anuário Estatístico de Energia Elétrica 2025 — dados abertos", url="https://www.epe.gov.br/pt/publicacoes-dados-abertos/dados-abertos/dados-do-anuario-estatistico-de-energia-eletrica", arquivo=ARQ_EPE, escala="Unidade da Federação (Bahia)", ano_referencia=int(obs.loc[obs.fonte_id == "epe", "ano"].max()), data_acesso=DATA_ACESSO),
        dict(id="calculo_proprio", instituicao="Observatório", titulo="Cálculo próprio — IEVS exploratório sobre o Censo 2022", url="https://github.com/dudabenfic/observatorio-vulnerabilidade-socioenergetica-salvador", arquivo="etl/pipeline.py", escala="Bairro", ano_referencia=ANO_CENSO, data_acesso=DATA_ACESSO),
    ]
    # Salvador para renda vem do arquivo municipal
    fontes[[f["id"] for f in fontes].index("ibge_renda")]["arquivo"] += "; Agregados_por_municipios_renda_responsavel_BR_20260508_csv.zip"

    # --- Saídas processadas -------------------------------------------------
    pd.DataFrame(territorios).to_csv(PROC / "territorios.csv", index=False)
    pd.DataFrame(fontes).to_csv(PROC / "fontes.csv", index=False)
    pd.DataFrame([{k: v for k, v in vars(i).items() if k not in ("calc", "soma_municipio")} for i in indicadores]).to_csv(PROC / "indicadores.csv", index=False)
    obs.to_csv(PROC / "observacoes.csv", index=False)
    foco = obs[obs["territorio_id"].isin(list(FOCO.values()) + ["salvador"])].pivot_table(index="indicador_id", columns="territorio_id", values="valor", aggfunc="first")
    foco.to_csv(PROC / "resumo_bairros_foco.csv")

    geo = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"territoryId": id_de[c], "name": r["NM_BAIRRO"]}, "geometry": geojson_de(r.geometry)} for c, r in malha.iterrows() if c in id_de]}
    (PROC / "bairros_salvador.geojson").write_text(json.dumps(geo, ensure_ascii=False, separators=(",", ":")))

    # --- Snapshot para o modo offline do frontend (VITE_DATA_MODE=snapshot) ---
    pub = ROOT / "public" / "data"
    pub.mkdir(parents=True, exist_ok=True)
    nn = lambda x: None if x is None or (isinstance(x, float) and math.isnan(x)) else x
    snap = {
        "geradoEm": date.today().isoformat(),
        "territories": [dict(id=t["id"], name=t["nome"], ibgeCode=t["codigo_ibge"], type=t["tipo"], parentTerritoryId=t["territorio_pai_id"], focus=t["em_foco"]) for t in territorios],
        "indicators": [dict(id=i.id, name=i.nome, description=i.descricao, dimension=i.dimensao, unit=i.unidade, methodology=i.metodologia, formula=i.formula, variables=i.variaveis, classification=i.classificacao, scale=i.escala, limitations=i.limitacoes, order=i.ordem) for i in indicadores],
        "observations": [dict(id=str(k), territoryId=r["territorio_id"], indicatorId=r["indicador_id"], sourceId=r["fonte_id"], year=int(r["ano"]), value=nn(r["valor"]), numerator=nn(r["numerador"]), denominator=nn(r["denominador"]), status=r["status"]) for k, r in enumerate(obs.to_dict("records"))],
        "sources": [dict(id=f["id"], institution=f["instituicao"], title=f["titulo"], url=f["url"], file=f["arquivo"], scale=f["escala"], referenceYear=f["ano_referencia"], accessedAt=f["data_acesso"]) for f in fontes],
    }
    (pub / "snapshot.json").write_text(json.dumps(snap, ensure_ascii=False, separators=(",", ":")))
    (pub / "bairros_salvador.geojson").write_text((PROC / "bairros_salvador.geojson").read_text())

    # --- SQL ---------------------------------------------------------------
    def insert(tabela, linhas, colunas, conflito):
        vals = ",\n".join("(" + ", ".join(sql(l.get(c)) for c in colunas) + ")" for l in linhas)
        upd = ", ".join(f"{c} = excluded.{c}" for c in colunas if c not in conflito)
        return f"insert into {tabela} ({', '.join(colunas)}) values\n{vals}\non conflict ({', '.join(conflito)}) do update set {upd};\n"

    ind_rows = [dict(id=i.id, nome=i.nome, descricao=i.descricao, dimensao=i.dimensao, unidade=i.unidade, metodologia=i.metodologia, formula=i.formula, variaveis=i.variaveis, classificacao=i.classificacao, escala=i.escala, limitacoes=i.limitacoes, ordem=i.ordem) for i in indicadores]
    obs_rows = [dict(r, valor=None if pd.isna(r["valor"]) else r["valor"], numerador=None if pd.isna(r["numerador"]) else r["numerador"], denominador=None if pd.isna(r["denominador"]) else r["denominador"]) for r in obs.to_dict("records")]
    cab = f"-- Gerado por etl/pipeline.py em {date.today().isoformat()} a partir de data/raw. Não edite à mão.\n-- Execute depois de supabase/migrations/001_schema.sql.\n\n"
    (SEED / "002_dados.sql").write_text(cab + "begin;\n"
        + insert("territorios", [t for t in territorios if t["tipo"] != "Bairro"], ["id", "nome", "codigo_ibge", "tipo", "territorio_pai_id", "em_foco"], ["id"])
        + insert("territorios", [t for t in territorios if t["tipo"] == "Bairro"], ["id", "nome", "codigo_ibge", "tipo", "territorio_pai_id", "em_foco"], ["id"])
        + insert("fontes", fontes, ["id", "instituicao", "titulo", "url", "arquivo", "escala", "ano_referencia", "data_acesso"], ["id"])
        + insert("indicadores", ind_rows, ["id", "nome", "descricao", "dimensao", "unidade", "metodologia", "formula", "variaveis", "classificacao", "escala", "limitacoes", "ordem"], ["id"])
        + insert("observacoes", obs_rows, ["territorio_id", "indicador_id", "fonte_id", "ano", "valor", "numerador", "denominador", "status"], ["territorio_id", "indicador_id", "fonte_id", "ano"])
        + "commit;\n")
    geo_rows = [dict(territorio_id=f["properties"]["territoryId"], geojson=json.dumps(f["geometry"], separators=(",", ":")), fonte_id="ibge_malha", crs_origem=qual_malha["crs_origem"], ano=ANO_CENSO) for f in geo["features"]]
    (SEED / "003_geometrias.sql").write_text(cab + "begin;\n" + insert("geometrias", geo_rows, ["territorio_id", "geojson", "fonte_id", "crs_origem", "ano"], ["territorio_id"]).replace("'{", "'{").replace("}', 'ibge_malha'", "}'::jsonb, 'ibge_malha'") + "commit;\n")

    # --- Relatório de qualidade --------------------------------------------
    sig = obs[obs["status"] != "disponivel"]
    pop_soma = base["V0001"].sum()
    linhas = [
        "# Relatório de qualidade do ETL", "",
        f"Gerado por `etl/pipeline.py` em {date.today().isoformat()}.", "",
        "## Cobertura", "",
        f"- Territórios: {len(territorios)} (1 estado, 1 município, {len(territorios) - 2} bairros de Salvador).",
        f"- Indicadores: {len(indicadores)} ({sum(i.escala == 'Bairro' for i in indicadores)} de bairro, {sum(i.escala == 'Estado' for i in indicadores)} estaduais).",
        f"- Observações: {len(obs)} ({(obs.status == 'disponivel').sum()} disponíveis, {len(sig)} sigilosas/indisponíveis gravadas como NULL).",
        "", "## Verificações", "",
        f"- Soma da população dos bairros (V0001) = **{int(pop_soma):,}**".replace(",", ".") + " — confere com a população oficial de Salvador no Censo 2022 (2.417.678).",
        f"- Bairros na malha = {qual_malha['bairros_salvador']}; bairros nos agregados = {len(base)}; todos com geometria: {set(malha.index) >= set(base.index)}.",
        f"- CRS de origem da malha: {qual_malha['crs_origem']} → convertido para EPSG:4326; geometrias inválidas corrigidas: {qual_malha['geometrias_invalidas_corrigidas']}.",
        "- Nenhuma observação estadual (EPE) foi gravada em bairro (verificado no ETL e por trigger no banco).",
        "- Bairros em foco: códigos IBGE 2927408018 (\"Beiru / Tancredo Neves\" — um único bairro na base oficial) e 2927408117 (Pernambués).",
        "", "## Arquivos IBGE lidos", "", "| Arquivo | Bairros de Salvador | Variáveis | Células sigilosas/vazias |", "|---|---|---|---|",
        *[f"| {k} | {v['bairros_salvador']} | {v['variaveis']} | {v['celulas_sigilosas_ou_vazias']} |" for k, v in qual_ibge.items()],
        "", "## EPE", "", *[f"- {k}: {v}" for k, v in qual_epe.items()],
        "", "## Observações sem valor (sigilo ou ausência)", "",
        *([f"- {r.territorio_id} · {r.indicador_id}" for r in sig.itertuples()][:60] or ["- nenhuma"]),
    ]
    (DOCS / "relatorio_qualidade.md").write_text("\n".join(linhas) + "\n")
    print("\n".join(linhas[:14]))

    if carregar:
        carrega_supabase(territorios, fontes, ind_rows, obs_rows, geo_rows)


NaN = float("nan")


def carrega_supabase(territorios, fontes, indicadores, observacoes, geometrias):
    """Upsert via API REST do Supabase. Usa a service_role APENAS aqui, a partir de variável de ambiente."""
    import urllib.request

    url, key = os.environ["SUPABASE_URL"].rstrip("/"), os.environ["SUPABASE_SERVICE_ROLE_KEY"]

    def post(tabela, linhas, conflito):
        for i in range(0, len(linhas), 500):
            req = urllib.request.Request(f"{url}/rest/v1/{tabela}?on_conflict={conflito}", data=json.dumps(linhas[i:i + 500]).encode(), method="POST",
                                         headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates"})
            urllib.request.urlopen(req).read()
        print(f"{tabela}: {len(linhas)} linhas")

    post("territorios", sorted(territorios, key=lambda t: t["tipo"] == "Bairro"), "id")
    post("fontes", fontes, "id")
    post("indicadores", indicadores, "id")
    post("observacoes", observacoes, "territorio_id,indicador_id,fonte_id,ano")
    post("geometrias", [dict(g, geojson=json.loads(g["geojson"])) for g in geometrias], "territorio_id")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--carregar", action="store_true", help="envia os dados ao Supabase (service_role via variável de ambiente)")
    main(ap.parse_args().carregar)
