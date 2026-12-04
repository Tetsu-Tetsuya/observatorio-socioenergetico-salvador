"""IBGE — malha de bairros do Censo 2022 (BA_bairros_CD2022, SIRGAS 2000 / EPSG:4674).

Converte para EPSG:4326 (exigido pelo Leaflet/GeoJSON), simplifica as bordas com
tolerância de ~5 m para reduzir o tamanho e calcula a área em km² numa projeção
métrica (SIRGAS 2000 / UTM 24S, EPSG:31984).
"""
from __future__ import annotations

import json
from pathlib import Path

import geopandas as gpd

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"
ARQUIVO = "BA_bairros_CD2022.zip"
COD_SALVADOR = "2927408"


def bairros_salvador() -> tuple[gpd.GeoDataFrame, dict]:
    g = gpd.read_file(f"zip://{RAW / ARQUIVO}!BA_bairros_CD2022.shp")
    crs_origem = g.crs.to_string()
    g = g[g["CD_MUN"] == COD_SALVADOR].copy()
    g["area_km2_malha"] = g.to_crs(31984).area / 1e6
    invalidas = int((~g.is_valid).sum())
    g["geometry"] = g.geometry.make_valid()
    g = g.to_crs(4326)
    g["geometry"] = g.geometry.simplify(0.00005, preserve_topology=True)
    qualidade = {"arquivo": ARQUIVO, "crs_origem": crs_origem, "bairros_salvador": int(len(g)), "geometrias_invalidas_corrigidas": invalidas}
    return g[["CD_BAIRRO", "NM_BAIRRO", "area_km2_malha", "geometry"]], qualidade


def geojson_de(geom) -> dict:
    """Geometria em GeoJSON com coordenadas arredondadas a 5 casas (~1 m)."""
    gj = json.loads(gpd.GeoSeries([geom]).to_json())["features"][0]["geometry"]

    def arred(c):
        return [arred(x) for x in c] if isinstance(c[0], list) else [round(c[0], 5), round(c[1], 5)]

    gj["coordinates"] = arred(gj["coordinates"])
    return gj
