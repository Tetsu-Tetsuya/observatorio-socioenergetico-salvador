"""Leitura dos arquivos oficiais do IBGE (Censo 2022 — agregados por bairro) e da malha de bairros.

Os arquivos .zip ficam em data/raw/ exatamente como baixados do FTP do IBGE.
Nenhum valor é digitado à mão: tudo é lido dos arquivos e filtrado pelo código do município.
"""
from __future__ import annotations

import io
import re
import unicodedata
import zipfile
from pathlib import Path

import pandas as pd

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"
COD_SALVADOR = "2927408"

# Marcadores de dado ausente/sigiloso usados pelo IBGE nos agregados
SIGILO = {"X", "x", "-", "..", "...", ""}


def normaliza(txt: str) -> str:
    """Remove acentos, caixa e pontuação para casar nomes de bairro."""
    t = unicodedata.normalize("NFKD", str(txt)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", t.lower()).strip()


def acha_arquivo(padrao: str) -> Path:
    achados = sorted(RAW.glob(padrao))
    if not achados:
        raise FileNotFoundError(f"Arquivo '{padrao}' não encontrado em {RAW}. Baixe-o do FTP do IBGE (veja etl/README.md).")
    return achados[-1]  # versão mais recente quando há mais de uma


def le_csv_zip(padrao: str) -> tuple[pd.DataFrame, str]:
    """Lê o CSV de dentro do .zip do IBGE como texto (para preservar 'X' de sigilo)."""
    caminho = acha_arquivo(padrao)
    with zipfile.ZipFile(caminho) as z:
        nome = next(n for n in z.namelist() if n.lower().endswith(".csv"))
        bruto = z.read(nome)
    for enc in ("utf-8-sig", "latin-1"):
        try:
            texto = bruto.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    sep = ";" if texto[:2000].count(";") > texto[:2000].count(",") else ","
    df = pd.read_csv(io.StringIO(texto), sep=sep, dtype=str, keep_default_na=False)
    df.columns = [c.strip() for c in df.columns]
    return df, caminho.name


def para_numero(serie: pd.Series) -> pd.Series:
    """Converte para número; marcadores de sigilo viram NaN (nunca zero)."""
    s = serie.astype(str).str.strip()
    s = s.where(~s.isin(SIGILO))
    # Formato brasileiro: 1.234,56 -> 1234.56 (só quando há vírgula decimal)
    tem_virgula = s.str.contains(",", na=False)
    s = s.where(~tem_virgula, s.str.replace(".", "", regex=False).str.replace(",", ".", regex=False))
    return pd.to_numeric(s, errors="coerce")


def col(df: pd.DataFrame, *candidatas: str) -> str:
    """Acha uma coluna pelo nome, tolerando variações de caixa."""
    mapa = {c.upper(): c for c in df.columns}
    for c in candidatas:
        if c.upper() in mapa:
            return mapa[c.upper()]
    raise KeyError(f"Nenhuma das colunas {candidatas} existe. Colunas: {list(df.columns)[:15]}…")


def filtra_salvador(df: pd.DataFrame) -> pd.DataFrame:
    c_mun = col(df, "CD_MUN")
    return df[df[c_mun].astype(str).str.strip() == COD_SALVADOR].copy()
