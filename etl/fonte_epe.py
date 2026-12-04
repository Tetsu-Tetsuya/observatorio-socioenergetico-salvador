"""EPE — Anuário Estatístico de Energia Elétrica (dados abertos, 'Dados_brutos.xlsx').

Escala publicada: Unidade da Federação. Os indicadores daqui são gravados APENAS no
território 'bahia' (tipo Estado) — nunca nos bairros.

Campos (dicionário da EPE): Data (AAAAMMDD), TipoConsumidor, Sistema, UF,
Setor Econômico N1/N2/N3, Tensão N1/N2/N3, Faixa de Consumo N1/N2,
Consumidores (unidades consumidoras), Consumo (MWh).
"""
from __future__ import annotations

from pathlib import Path

import pandas as pd

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"
ARQUIVO = "EPE_Anuario_Dados_brutos.xlsx"


def carrega_residencial_ba() -> pd.DataFrame:
    cache = RAW.parent / "processed" / "epe_residencial_ba.csv"
    if cache.exists() and cache.stat().st_mtime > (RAW / ARQUIVO).stat().st_mtime:
        return pd.read_csv(cache)
    df = pd.read_excel(RAW / ARQUIVO, engine="openpyxl")
    df = df[(df["UF"] == "BA") & (df["Setor Econômico - N1"] == "Residencial")].copy()
    df["ano"] = df["Data"] // 10000
    df["mes"] = (df["Data"] // 100) % 100
    df["baixa_renda"] = df["Setor Econômico - N2"].eq("Baixa Renda")
    df = df.rename(columns={"Faixa de Consumo N2": "faixa", "Consumidores": "consumidores", "Consumo": "consumo_mwh"})
    df = df[["ano", "mes", "TipoConsumidor", "baixa_renda", "faixa", "consumidores", "consumo_mwh"]]
    cache.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(cache, index=False)
    return df


def indicadores_ba() -> tuple[list[dict], dict]:
    """Retorna observações anuais da Bahia e um resumo de qualidade."""
    df = carrega_residencial_ba()
    meses = df.groupby("ano")["mes"].nunique()
    anos = [int(a) for a, n in meses.items() if n == 12]  # só anos completos
    obs: list[dict] = []
    for ano in anos:
        d = df[df["ano"] == ano]
        consumo_mwh = d["consumo_mwh"].sum()
        # consumidores: média dos 12 meses (estoque), para o consumo médio; dezembro para a contagem do ano
        por_mes = d.groupby("mes")["consumidores"].sum()
        dez = d[d["mes"] == 12]
        cons_dez = dez["consumidores"].sum()
        br_dez = dez.loc[dez["baixa_renda"], "consumidores"].sum()
        ate100 = dez.loc[dez["faixa"].isin(["0-30 kWh", "31-100 kWh"]), "consumidores"].sum()
        br = d[d["baixa_renda"]]
        br_mes = br.groupby("mes")["consumidores"].sum()
        obs += [
            dict(indicador="consumo_res_ba", ano=ano, valor=round(consumo_mwh / 1000, 1), numerador=consumo_mwh, denominador=None),
            dict(indicador="consumidores_res_ba", ano=ano, valor=float(cons_dez), numerador=None, denominador=None),
            dict(indicador="consumo_medio_res_ba", ano=ano, valor=round(consumo_mwh * 1000 / por_mes.mean() / 12, 1), numerador=consumo_mwh * 1000, denominador=por_mes.mean() * 12),
            dict(indicador="pct_baixa_renda_ba", ano=ano, valor=round(br_dez / cons_dez * 100, 1), numerador=br_dez, denominador=cons_dez),
            dict(indicador="consumo_medio_baixa_renda_ba", ano=ano, valor=round(br["consumo_mwh"].sum() * 1000 / br_mes.mean() / 12, 1), numerador=br["consumo_mwh"].sum() * 1000, denominador=br_mes.mean() * 12),
            dict(indicador="pct_ate_100kwh_ba", ano=ano, valor=round(ate100 / cons_dez * 100, 1), numerador=ate100, denominador=cons_dez),
        ]
    qualidade = {
        "arquivo": ARQUIVO,
        "linhas_residencial_ba": int(len(df)),
        "anos_completos": f"{min(anos)}–{max(anos)}",
        "anos_incompletos_descartados": [int(a) for a, n in meses.items() if n < 12],
        "tipos_consumidor": sorted(df["TipoConsumidor"].unique().tolist()),
        "consumidores_nulos": int(df["consumidores"].isna().sum()),
        "consumo_nulo": int(df["consumo_mwh"].isna().sum()),
    }
    return obs, qualidade
