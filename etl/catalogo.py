"""Catálogo de indicadores: definição, fórmula, variáveis oficiais, classificação e limitações.

Indicadores de bairro são calculados a partir dos agregados por bairro do Censo 2022.
`calc` recebe um dicionário {código da variável: valor} de UM território e devolve
(valor, numerador, denominador). Valores ausentes/sigilosos propagam NaN (nunca zero).
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Callable

NaN = float("nan")
Vars = dict[str, float]


def razao(num: float, den: float, escala: float = 100.0):
    if any(map(lambda x: x is None or math.isnan(x), (num, den))) or den == 0:
        return NaN, num, den
    return num / den * escala, num, den


def soma(v: Vars, *codigos: str) -> float:
    vals = [v.get(c, NaN) for c in codigos]
    return NaN if any(math.isnan(x) for x in vals) else sum(vals)


@dataclass
class Indicador:
    id: str
    nome: str
    descricao: str
    dimensao: str
    unidade: str
    classificacao: str
    escala: str
    metodologia: str
    limitacoes: str
    fonte: str
    formula: str | None = None
    variaveis: str | None = None
    calc: Callable[[Vars], tuple[float, float, float]] | None = field(default=None, repr=False)
    ordem: int = 100
    soma_municipio: bool = False  # True: contagem que pode ser somada para obter Salvador


LIM_CENSO = "Censo 2022, resultados do universo agregados por bairro. Bairros com poucos domicílios podem ter variáveis sob sigilo (exibidas como indisponíveis)."
LIM_EPE = "Escala estadual (Bahia). Não pode ser atribuído a bairros. Inclui apenas mercado cativo; mudanças cadastrais da Tarifa Social (2012–2014 e 2015) quebram a comparabilidade da série de baixa renda."

ENERGIA: list[Indicador] = [
    Indicador("consumo_res_ba", "Consumo residencial de eletricidade", "Consumo anual da classe residencial na Bahia.", "Energética", "GWh", "Dado observado", "Estado",
              "Soma dos 12 meses do campo Consumo (MWh) da classe Residencial, UF = BA, dividida por 1.000.", LIM_EPE, "epe", ordem=60),
    Indicador("consumidores_res_ba", "Consumidores residenciais", "Unidades consumidoras residenciais em dezembro.", "Energética", "unidades", "Dado observado", "Estado",
              "Soma do campo Consumidores da classe Residencial, UF = BA, no mês de dezembro.", LIM_EPE, "epe", ordem=61),
    Indicador("consumo_medio_res_ba", "Consumo médio residencial", "Consumo médio mensal por unidade consumidora residencial.", "Energética", "kWh/mês", "Indicador derivado", "Estado",
              "Média mensal por unidade consumidora.", LIM_EPE + " Média estadual esconde desigualdades entre famílias.", "epe",
              formula="consumo anual (kWh) ÷ média mensal de consumidores ÷ 12", ordem=62),
    Indicador("pct_baixa_renda_ba", "Consumidores na Tarifa Social (baixa renda)", "Parcela das unidades residenciais classificadas como Baixa Renda.", "Energética", "%", "Indicador derivado", "Estado",
              "Consumidores Baixa Renda ÷ consumidores residenciais, dezembro.", LIM_EPE + " Depende de cadastro (CadÚnico), não da renda medida.", "epe",
              formula="consumidores 'Baixa Renda' (dez) ÷ consumidores residenciais (dez) × 100", ordem=63),
    Indicador("consumo_medio_baixa_renda_ba", "Consumo médio das unidades baixa renda", "Consumo médio mensal das unidades da Tarifa Social.", "Energética", "kWh/mês", "Indicador derivado", "Estado",
              "Média mensal por unidade consumidora baixa renda.", LIM_EPE, "epe",
              formula="consumo anual Baixa Renda (kWh) ÷ média mensal de consumidores Baixa Renda ÷ 12", ordem=64),
    Indicador("pct_ate_100kwh_ba", "Unidades residenciais com até 100 kWh/mês", "Parcela das unidades residenciais nas faixas 0–30 e 31–100 kWh.", "Energética", "%", "Proxy/estimativa", "Estado",
              "Consumo muito baixo pode indicar restrição de uso (proxy de privação), mas também domicílios pequenos ou eficientes.", LIM_EPE, "epe",
              formula="consumidores nas faixas 0-30 e 31-100 kWh (dez) ÷ consumidores residenciais (dez) × 100", ordem=65),
]


# ---------------------------------------------------------------------------
# IBGE — Censo 2022, agregados por bairro (variáveis conforme o dicionário oficial
# dicionario_de_dados_agregados_por_setores_censitarios_20261113.xlsx, de renda
# dicionario_de_dados_renda_responsavel_20260508.xlsx e de entorno dicionario_entorno_domicilios.xlsx)
# ---------------------------------------------------------------------------
def obs(cod: str):
    return lambda v: (v.get(cod, NaN), NaN, NaN)


def pct(num: list[str], den: list[str]):
    return lambda v: razao(soma(v, *num), soma(v, *den))


DPPO = "V00001 = domicílios particulares permanentes ocupados (DPPO)"
LIM_ENTORNO = ("Entorno levantado pelo recenseador na face de quadra, apenas em setores urbanos selecionados; "
               "domicílios com informação 'não declarado/saltado' ficam fora do denominador. "
               "Iluminação pública NÃO mede a continuidade nem a qualidade do fornecimento elétrico residencial.")
LIM_RENDA = ("Rendimento nominal mensal (2022) apenas da pessoa responsável com rendimento; não é renda domiciliar "
             "per capita e não inclui responsáveis sem rendimento. Média é sensível a valores extremos; prefira a mediana.")

IBGE: list[Indicador] = [
    # Demográfica
    Indicador("pop", "População residente", "Total de pessoas residentes.", "Demográfica", "pessoas", "Dado observado", "Bairro",
              "Variável V0001 do arquivo Básico.", LIM_CENSO, "ibge_basico", variaveis="V0001", calc=obs("V0001"), ordem=1, soma_municipio=True),
    Indicador("dom_ocupados", "Domicílios particulares ocupados", "Domicílios particulares permanentes e improvisados ocupados.", "Demográfica", "domicílios", "Dado observado", "Bairro",
              "Variável V0007 do arquivo Básico (DPPO + DPIO).", LIM_CENSO, "ibge_basico", variaveis="V0007", calc=obs("V0007"), ordem=2, soma_municipio=True),
    Indicador("moradores_por_dom", "Moradores por domicílio", "Média de moradores em domicílios particulares ocupados.", "Demográfica", "pessoas/dom.", "Dado observado", "Bairro",
              "Variável V0005 do arquivo Básico, publicada pelo IBGE.", LIM_CENSO, "ibge_basico", variaveis="V0005", calc=obs("V0005"), ordem=3),
    Indicador("densidade_dem", "Densidade demográfica", "Pessoas por km² de área do bairro.", "Demográfica", "hab/km²", "Indicador derivado", "Bairro",
              "População dividida pela área oficial do bairro.", LIM_CENSO + " Área inclui trechos não residenciais (vias, parques).", "ibge_basico",
              formula="V0001 ÷ AREA_KM2", variaveis="V0001, AREA_KM2", calc=lambda v: razao(v.get("V0001", NaN), v.get("AREA_KM2", NaN), 1), ordem=4),
    Indicador("pct_idade_0a14", "Pessoas de 0 a 14 anos", "Participação de crianças e adolescentes na população.", "Demográfica", "%", "Indicador derivado", "Bairro",
              "Faixas etárias do arquivo Demografia.", LIM_CENSO, "ibge_demografia", formula="(V01031+V01032+V01033) ÷ V01006 × 100",
              variaveis="V01006, V01031–V01033", calc=pct(["V01031", "V01032", "V01033"], ["V01006"]), ordem=5),
    Indicador("pct_idade_15a29", "Pessoas de 15 a 29 anos", "Participação de jovens na população.", "Demográfica", "%", "Indicador derivado", "Bairro",
              "Faixas etárias do arquivo Demografia.", LIM_CENSO, "ibge_demografia", formula="(V01034+V01035+V01036) ÷ V01006 × 100",
              variaveis="V01006, V01034–V01036", calc=pct(["V01034", "V01035", "V01036"], ["V01006"]), ordem=6),
    Indicador("pct_idade_30a59", "Pessoas de 30 a 59 anos", "Participação de adultos na população.", "Demográfica", "%", "Indicador derivado", "Bairro",
              "Faixas etárias do arquivo Demografia.", LIM_CENSO, "ibge_demografia", formula="(V01037+V01038+V01039) ÷ V01006 × 100",
              variaveis="V01006, V01037–V01039", calc=pct(["V01037", "V01038", "V01039"], ["V01006"]), ordem=7),
    Indicador("pct_idade_60mais", "Pessoas de 60 anos ou mais", "Participação de idosos na população.", "Demográfica", "%", "Indicador derivado", "Bairro",
              "Faixas etárias do arquivo Demografia. Idosos são mais sensíveis ao calor e à falta de energia (ex.: equipamentos de saúde).", LIM_CENSO, "ibge_demografia",
              formula="(V01040+V01041) ÷ V01006 × 100", variaveis="V01006, V01040, V01041", calc=pct(["V01040", "V01041"], ["V01006"]), ordem=8),
    Indicador("razao_dependencia", "Razão de dependência", "Pessoas de 0–14 e 60+ anos para cada 100 pessoas de 15–59 anos.", "Demográfica", "por 100", "Indicador derivado", "Bairro",
              "Razão de dependência total (convenção 15–59 anos, ajustada às faixas publicadas por bairro).", LIM_CENSO, "ibge_demografia",
              formula="(V01031..V01033 + V01040 + V01041) ÷ (V01034..V01039) × 100", variaveis="V01031–V01041",
              calc=lambda v: razao(soma(v, "V01031", "V01032", "V01033", "V01040", "V01041"), soma(v, "V01034", "V01035", "V01036", "V01037", "V01038", "V01039")), ordem=9),
    # Econômica
    Indicador("renda_media_resp", "Rendimento médio do responsável", "Rendimento nominal médio mensal das pessoas responsáveis com rendimento.", "Econômica", "R$", "Dado observado", "Bairro",
              "Variável V06004 do arquivo Rendimento do Responsável (2022).", LIM_RENDA, "ibge_renda", variaveis="V06004", calc=obs("V06004"), ordem=20),
    Indicador("renda_mediana_resp", "Rendimento mediano do responsável", "Valor que divide ao meio os responsáveis com rendimento.", "Econômica", "R$", "Dado observado", "Bairro",
              "Variável V06006 do arquivo Rendimento do Responsável (2022). Em 2022 o salário mínimo era R$ 1.212.", LIM_RENDA, "ibge_renda", variaveis="V06006", calc=obs("V06006"), ordem=21),
    # Social
    Indicador("taxa_analfabetismo_15", "Taxa de analfabetismo (15 anos ou mais)", "Pessoas de 15+ anos que não sabem ler e escrever.", "Social", "%", "Indicador derivado", "Bairro",
              "Arquivo Alfabetização.", LIM_CENSO, "ibge_alfabetizacao", formula="V00901 ÷ (V00900 + V00901) × 100", variaveis="V00900, V00901",
              calc=pct(["V00901"], ["V00900", "V00901"]), ordem=30),
    Indicador("pct_resp_mulher", "Domicílios chefiados por mulheres", "Pessoas responsáveis do sexo feminino.", "Social", "%", "Indicador derivado", "Bairro",
              "Arquivo Parentesco.", LIM_CENSO + " Chefia feminina não implica, por si, vulnerabilidade.", "ibge_parentesco",
              formula="V01063 ÷ V01042 × 100", variaveis="V01042, V01063", calc=pct(["V01063"], ["V01042"]), ordem=31),
    # Habitacional
    Indicador("pct_agua_rede", "Abastecimento de água por rede geral", "Domicílios que usam principalmente a rede geral.", "Habitacional", "%", "Indicador derivado", "Bairro",
              "Arquivo Características do Domicílio 1/2.", LIM_CENSO + " Não mede regularidade do abastecimento.", "ibge_domicilio",
              formula="V00111 ÷ V00001 × 100", variaveis=f"V00111; {DPPO}", calc=pct(["V00111"], ["V00001"]), ordem=40),
    Indicador("pct_agua_dentro", "Água encanada dentro do domicílio", "Água chega encanada até dentro da casa.", "Habitacional", "%", "Indicador derivado", "Bairro",
              "Arquivo Características do Domicílio.", LIM_CENSO, "ibge_domicilio", formula="V00199 ÷ V00001 × 100", variaveis=f"V00199; {DPPO}",
              calc=pct(["V00199"], ["V00001"]), ordem=41),
    Indicador("pct_esgoto_adequado", "Esgotamento sanitário adequado", "Esgoto em rede geral/pluvial ou fossa séptica ligada à rede.", "Habitacional", "%", "Indicador derivado", "Bairro",
              "Arquivo Características do Domicílio.", LIM_CENSO + " Rede pluvial é contada junto com a rede geral pelo IBGE.", "ibge_domicilio",
              formula="(V00309 + V00310) ÷ V00001 × 100", variaveis=f"V00309, V00310; {DPPO}", calc=pct(["V00309", "V00310"], ["V00001"]), ordem=42),
    Indicador("pct_lixo_coletado", "Lixo coletado", "Lixo coletado em casa ou depositado em caçamba do serviço de limpeza.", "Habitacional", "%", "Indicador derivado", "Bairro",
              "Arquivo Características do Domicílio.", LIM_CENSO + " Não mede frequência da coleta.", "ibge_domicilio",
              formula="(V00397 + V00398) ÷ V00001 × 100", variaveis=f"V00397, V00398; {DPPO}", calc=pct(["V00397", "V00398"], ["V00001"]), ordem=43),
    Indicador("pct_sem_banheiro", "Domicílios sem banheiro exclusivo", "Sem banheiro de uso exclusivo com chuveiro e vaso.", "Habitacional", "%", "Indicador derivado", "Bairro",
              "Arquivo Características do Domicílio.", LIM_CENSO, "ibge_domicilio", formula="V00495 ÷ V00001 × 100", variaveis=f"V00495; {DPPO}",
              calc=pct(["V00495"], ["V00001"]), ordem=44),
    Indicador("pct_dom_5mais", "Domicílios com 5 ou mais moradores", "Proxy de adensamento domiciliar.", "Habitacional", "%", "Proxy/estimativa", "Bairro",
              "O Censo por bairro não publica cômodos/dormitórios; o tamanho do domicílio aproxima o adensamento.", LIM_CENSO + " Não mede moradores por dormitório.", "ibge_domicilio",
              formula="(V00021 + … + V00026) ÷ V00001 × 100", variaveis=f"V00021–V00026; {DPPO}",
              calc=pct(["V00021", "V00022", "V00023", "V00024", "V00025", "V00026"], ["V00001"]), ordem=45),
    # Urbana (entorno)
    Indicador("pct_iluminacao_publica", "Iluminação pública na face", "Domicílios em face de quadra com iluminação pública.", "Urbana", "%", "Indicador derivado", "Bairro",
              "Arquivo Entorno dos Domicílios.", LIM_ENTORNO, "ibge_entorno", formula="V05012 ÷ (V05012 + V05013) × 100", variaveis="V05012, V05013",
              calc=pct(["V05012"], ["V05012", "V05013"]), ordem=50),
    Indicador("pct_pavimentacao", "Via pavimentada", "Domicílios em face com via pavimentada.", "Urbana", "%", "Indicador derivado", "Bairro",
              "Arquivo Entorno dos Domicílios.", LIM_ENTORNO, "ibge_entorno", formula="V05006 ÷ (V05006 + V05007) × 100", variaveis="V05006, V05007",
              calc=pct(["V05006"], ["V05006", "V05007"]), ordem=51),
    Indicador("pct_calcada", "Calçada na face", "Domicílios em face com calçada.", "Urbana", "%", "Indicador derivado", "Bairro",
              "Arquivo Entorno dos Domicílios.", LIM_ENTORNO, "ibge_entorno", formula="V05021 ÷ (V05021 + V05022) × 100", variaveis="V05021, V05022",
              calc=pct(["V05021"], ["V05021", "V05022"]), ordem=52),
    Indicador("pct_bueiro", "Bueiro/boca de lobo na face", "Domicílios em face com bueiro (drenagem).", "Urbana", "%", "Indicador derivado", "Bairro",
              "Arquivo Entorno dos Domicílios.", LIM_ENTORNO, "ibge_entorno", formula="V05009 ÷ (V05009 + V05010) × 100", variaveis="V05009, V05010",
              calc=pct(["V05009"], ["V05009", "V05010"]), ordem=53),
    Indicador("pct_arborizacao", "Arborização na face", "Domicílios em face com pelo menos uma árvore.", "Urbana", "%", "Indicador derivado", "Bairro",
              "Arquivo Entorno dos Domicílios. Falta de árvores agrava o desconforto térmico (e a demanda por ventilação/refrigeração).", LIM_ENTORNO, "ibge_entorno",
              formula="(V05031 + V05032 + V05033) ÷ (V05030 + … + V05033) × 100", variaveis="V05030–V05033",
              calc=pct(["V05031", "V05032", "V05033"], ["V05030", "V05031", "V05032", "V05033"]), ordem=54),
]

# IEVS exploratório: mesmos componentes e regra do frontend (src/app/pages/Ievs.tsx)
IEVS_COMPONENTES = [
    ("renda_mediana_resp", "renda", False), ("taxa_analfabetismo_15", "renda", True),
    ("pct_esgoto_adequado", "habitacao", False), ("pct_agua_dentro", "habitacao", False), ("pct_lixo_coletado", "habitacao", False), ("pct_dom_5mais", "habitacao", True),
    ("pct_iluminacao_publica", "urbana", False), ("pct_pavimentacao", "urbana", False), ("pct_calcada", "urbana", False), ("pct_arborizacao", "urbana", False),
]
IEVS = Indicador("ievs", "IEVS exploratório (pesos iguais)", "Índice Exploratório de Vulnerabilidade Socioenergética: renda, habitação e condições urbanas.",
                 "Socioenergética", "0–1", "Proxy/estimativa", "Bairro",
                 "Cada componente é normalizado por min-máx entre os bairros de Salvador (0 = menos, 1 = mais vulnerável); média simples por dimensão; média das 3 dimensões com pesos iguais.",
                 "NÃO é índice oficial nem medida validada de pobreza energética. É relativo a Salvador (posição, não nível absoluto). Sensível à escolha de componentes e pesos — ver teste de sensibilidade.",
                 "calculo_proprio", formula="IEVS = (R + H + U) ÷ 3, com R, H, U = médias dos componentes normalizados",
                 variaveis=", ".join(c for c, _, _ in IEVS_COMPONENTES), ordem=70)
