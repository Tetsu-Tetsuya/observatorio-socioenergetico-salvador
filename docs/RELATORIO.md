# Relatório comparativo — Beiru/Tancredo Neves e Pernambués

**Observatório de Vulnerabilidade Socioenergética de Salvador · AV3 · Desenvolvimento Fullstack**

Base: IBGE, Censo Demográfico 2022, agregados por bairro (universo), incluindo rendimento do responsável e entorno dos domicílios. Contexto energético: EPE, Anuário Estatístico de Energia Elétrica 2025, dados abertos 2011–2025, **somente na escala da Bahia**. Salvador e os 169 bairros com dado servem de referência. "Nº de 169" indica a posição do bairro do maior para o menor valor. Todos os números saem de `data/processed/observacoes.csv` e estão no banco.

## Recorte territorial

Na base oficial do IBGE, **"Beiru / Tancredo Neves" é um único bairro** (código 2927408018, 1,64 km²). Por isso não houve junção nem separação de áreas. Pernambués tem o código 2927408117 e 3,21 km². Os dois seguem a delimitação da Lei municipal 9.278/2017 adotada pelo IBGE.

## 1. Qual é o perfil demográfico?

| | Beiru/T. Neves | Pernambués | Salvador |
|---|---|---|---|
| População | 38.329 | 52.564 | 2.417.678 |
| Densidade (hab/km²) | **23.426** (27º) | 16.388 (53º) | 7.867 |
| Moradores por domicílio | 2,50 | 2,40 | 2,52 |
| 0 a 14 anos | **18,0%** | 15,8% | 16,8% |
| 60 anos ou mais | 15,0% | 15,0% | 16,5% |
| Razão de dependência | 49,2 | **44,6** (150º) | 50,0 |

Os dois bairros são populosos, ocupando o 10º e o 3º lugar em Salvador. A densidade de Beiru é três vezes a da cidade. Beiru tem mais crianças. Pernambués concentra adultos de 30 a 59 anos (47,9%, 21º lugar) e tem uma das menores razões de dependência da cidade. Nos dois, a parcela de idosos fica abaixo da média de Salvador.

## 2. Como se distribui o rendimento?

| | Beiru/T. Neves | Pernambués | Salvador |
|---|---|---|---|
| Rendimento **mediano** do responsável | R$ 1.212 | R$ 1.212 | R$ 1.230 |
| Rendimento **médio** do responsável | R$ 2.036 | R$ 2.316 | R$ 3.161 |

Nos dois bairros, a mediana é **exatamente um salário mínimo de 2022** (R$ 1.212). Isso quer dizer que pelo menos metade dos responsáveis com rendimento ganha até 1 SM. A média fica bem acima da mediana porque poucos rendimentos altos a puxam para cima. Em Beiru, a variância publicada pelo IBGE (V06005) é extremamente alta, o que indica valores extremos. Por isso a interpretação usa a mediana. Os dois ficam abaixo da média de Salvador, mas no meio da distribuição dos bairros (67º e 60º lugar na média). **Limitação:** a variável mede só o rendimento do responsável que tem rendimento. Não é a renda domiciliar per capita e deixa de fora os responsáveis sem renda.

## 3. Quais condições habitacionais podem representar vulnerabilidade?

O saneamento básico está praticamente universalizado nos dois bairros:

| | Beiru/T. Neves | Pernambués | Salvador |
|---|---|---|---|
| Água por rede geral | 99,8% | 99,7% | 99,1% |
| Esgoto adequado (rede ou fossa ligada à rede) | 98,2% | 98,8% | 94,9% |
| Lixo coletado | 97,3% (134º) | **95,4%** (155º) | 98,1% |
| 5 ou mais moradores | 5,7% | 5,1% | 5,9% |

O ponto fraco é a **coleta de lixo**: Pernambués está entre os 15 piores bairros de Salvador nesse indicador. O adensamento por domicílio é baixo. A vulnerabilidade habitacional aparece mais na **densidade do território** (Beiru) do que dentro da casa. **Limitações:** o Censo não mede a regularidade da água, a frequência da coleta nem o número de moradores por dormitório.

## 4. Quais diferenças existem na infraestrutura urbana?

| Entorno (face de quadra) | Beiru/T. Neves | Pernambués | Salvador |
|---|---|---|---|
| Iluminação pública | 97,6% (124º) | 99,4% | 98,5% |
| Via pavimentada | 99,3% | 99,6% | 98,2% |
| **Calçada** | **39,9%** (122º) | **38,9%** (123º) | 57,1% |
| Bueiro (drenagem) | 61,6% | 69,5% | 55,8% |
| **Arborização** (≥1 árvore) | **24,8%** (102º) | 34,3% | 34,6% |

As maiores diferenças em relação à cidade aparecem em **calçadas** (17 a 18 p.p. abaixo de Salvador nos dois bairros) e na **arborização de Beiru**: três de cada quatro domicílios ficam em faces de quadra sem nenhuma árvore. Beiru também tem iluminação pública um pouco abaixo da média da cidade. A pavimentação está praticamente completa nos dois.

## 5. Quais indicadores permitem discutir riscos de vulnerabilidade energética?

Nenhum indicador disponível por bairro mede vulnerabilidade energética diretamente. Os que permitem **discutir o risco** são estes, todos classificados como proxy ou contexto:

- **Renda mediana de 1 SM:** restringe o gasto com energia e a compra de equipamentos eficientes, o que pode levar a cortes de consumo.
- **Densidade muito alta e pouca arborização** (sobretudo em Beiru): favorecem ilhas de calor e aumentam a necessidade de ventilação e refrigeração, ou seja, o desconforto térmico.
- **Crianças (Beiru) e idosos:** são grupos mais sensíveis ao calor e à falta de energia.
- **Analfabetismo mais alto em Beiru** (5,0%, 35º maior): pode dificultar o acesso à Tarifa Social e a programas de eficiência.
- **Iluminação pública:** só indica a presença de infraestrutura elétrica pública, não a qualidade do fornecimento residencial.

O **IEVS exploratório** reúne esses sinais. Com pesos iguais, Beiru fica em 48º e Pernambués em 98º de 169 (1º = mais vulnerável). Mudando os pesos, Beiru varia entre 38º (renda 50%) e 62º (habitação 50%), e Pernambués entre 95º e 99º. Assim, Beiru fica sempre na metade mais vulnerável, e Pernambués sempre na metade menos vulnerável. Os bairros mais vulneráveis da cidade são Ilha de Maré, Cassange e Palestina.

## 6. Como os dados energéticos da Bahia contextualizam os territórios?

Os números abaixo são **da Bahia** (mercado cativo residencial, EPE) e não valem para os bairros:

| | 2022 | 2025 |
|---|---|---|
| Consumo residencial | 7.555 GWh | 8.049 GWh |
| Unidades consumidoras residenciais | 5,79 milhões | 6,24 milhões |
| Consumo médio por unidade | 110 kWh/mês | 109 kWh/mês |
| Unidades na Tarifa Social | 28,2% | 32,9% |
| Unidades com até 100 kWh/mês | 59,9% | 56,6% |

O número de unidades cresce mais rápido que o consumo médio, que ficou estável em torno de 110 kWh/mês. Quase uma em cada três unidades está na Tarifa Social, e mais da metade consome até 100 kWh/mês. É um padrão de consumo baixo, que é compatível com restrição de uso mas não a comprova. Com mediana de 1 SM, Beiru e Pernambués têm perfil compatível com a elegibilidade à Tarifa Social (inscrição no CadÚnico com renda de até ½ SM per capita), mas **não há dado da EPE por bairro** que confirme isso. Os saltos da série em 2012 e 2015 são mudanças cadastrais, não mudanças reais.

## 7. Que informações faltam para medir a vulnerabilidade energética familiar diretamente?

- Consumo e faturas por unidade consumidora, de forma anonimizada, por bairro ou setor (a distribuidora Neoenergia Coelba e a ANEEL têm esses dados).
- Beneficiários da Tarifa Social por bairro e famílias elegíveis não inscritas (cruzamento com o CadÚnico).
- Cortes por inadimplência, religações, ligações irregulares, além de DEC/FEC (duração e frequência das interrupções) por conjunto elétrico.
- Peso da conta de luz na renda familiar e fontes de energia para cozinhar (POF/PNAD Contínua, que não chegam ao bairro).
- Equipamentos e conforto térmico: geladeira, ventilador, ar-condicionado, temperatura interna (pesquisa de campo).
- O IVS do IPEA atualizado com o Censo 2022 na escala de UDH (está em elaboração).

## 8. Que intervenções poderiam ser priorizadas?

1. **Busca ativa para a Tarifa Social em Beiru** (CRAS e agentes comunitários): concentra renda de 1 SM, mais crianças e mais analfabetismo. Exige pouco investimento e pode trazer resultado rápido.
2. **Arborização e calçadas**, com prioridade em Beiru: reduzem o calor e melhoram a mobilidade a pé. Atacam diretamente os indicadores urbanos em que os dois bairros estão no terço pior da cidade.
3. **Coleta de lixo em Pernambués:** o bairro está entre os 15 piores de Salvador nesse quesito.
4. **Eficiência energética em residências de baixa renda** (troca de geladeiras e lâmpadas pelo Programa de Eficiência Energética da distribuidora).
5. **Obter os dados da questão 7** antes de ações caras. O diagnóstico atual aponta onde olhar, não o tamanho da privação energética.

## Limitações gerais

- Os indicadores são **relativos e transversais** (2022). O IEVS mostra a posição de cada bairro dentro de Salvador, não um nível absoluto de privação, e **não é índice oficial**.
- A EPE só publica dados por estado, e nenhum valor energético foi atribuído aos bairros. A trava no banco impede isso.
- Baixa renda não comprova pobreza energética. Iluminação pública não mede a qualidade do fornecimento.
- Variáveis sob sigilo foram gravadas como NULL, nunca como zero (25 observações, todas do bairro Aeroporto, sem dados publicados pelo IBGE).
- O IPEA entrou como referência metodológica (estrutura de dimensões do IVS). O IVS publicado (2010) tem ano e escala incompatíveis com o Censo 2022 por bairro.
