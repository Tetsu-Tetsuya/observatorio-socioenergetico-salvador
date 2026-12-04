import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { TriangleAlert } from 'lucide-react'
import { useObservatory } from '../DataContext'
import { ChartCard, COLORS, Pill, SectionHead } from '../ui'
import { computeIevs, fmt, IEVS_LABELS, type IevsComponent, type IevsWeights } from '../../lib/analysis'

/** Componentes do IEVS exploratório. higherIsWorse indica o sentido da vulnerabilidade. */
const IEVS_COMPONENTS: IevsComponent[] = [
  // Mesma definição de etl/catalogo.py (IEVS_COMPONENTES)
  { indicatorId: 'renda_mediana_resp', dimension: 'renda', higherIsWorse: false },
  { indicatorId: 'taxa_analfabetismo_15', dimension: 'renda', higherIsWorse: true },
  { indicatorId: 'pct_esgoto_adequado', dimension: 'habitacao', higherIsWorse: false },
  { indicatorId: 'pct_agua_dentro', dimension: 'habitacao', higherIsWorse: false },
  { indicatorId: 'pct_lixo_coletado', dimension: 'habitacao', higherIsWorse: false },
  { indicatorId: 'pct_dom_5mais', dimension: 'habitacao', higherIsWorse: true },
  { indicatorId: 'pct_iluminacao_publica', dimension: 'urbana', higherIsWorse: false },
  { indicatorId: 'pct_pavimentacao', dimension: 'urbana', higherIsWorse: false },
  { indicatorId: 'pct_calcada', dimension: 'urbana', higherIsWorse: false },
  { indicatorId: 'pct_arborizacao', dimension: 'urbana', higherIsWorse: false },
]
const SCENARIOS: { name: string; w: IevsWeights }[] = [
  { name: 'Pesos iguais', w: { renda: 1, habitacao: 1, urbana: 1 } },
  { name: 'Renda 50%', w: { renda: 2, habitacao: 1, urbana: 1 } },
  { name: 'Habitação 50%', w: { renda: 1, habitacao: 2, urbana: 1 } },
  { name: 'Urbana 50%', w: { renda: 1, habitacao: 1, urbana: 2 } },
]

export default function Ievs() {
  const { data, idx } = useObservatory()
  const [w, setW] = useState<IevsWeights>({ renda: 1, habitacao: 1, urbana: 1 })
  const { ranking, usedComponents, dimensions } = computeIevs(idx, data, IEVS_COMPONENTS, w)
  const focus = data.territories.filter(t => t.focus)
  const top = ranking.slice(0, 12)
  const extra = ranking.filter(r => r.territory.focus && !top.includes(r))
  const chart = [...top, ...extra].map(r => ({ name: r.territory.name, score: Math.round(r.score * 1000) / 1000, focus: r.territory.focus, pos: ranking.indexOf(r) + 1 }))
  const wSum = dimensions.reduce((s, k) => s + w[k], 0) || 1

  return <>
    <SectionHead eyebrow="IEVS EXPLORATÓRIO" title="Um índice para discutir, não para rotular." text="Índice Exploratório de Vulnerabilidade Socioenergética: combina renda, moradia e condições urbanas dos bairros de Salvador. Não é índice oficial nem medida validada de pobreza energética." />
    <section className="method-note warn"><TriangleAlert size={20} /><span><b>Leitura obrigatória.</b> Cada componente é normalizado entre o menor e o maior valor dos bairros de Salvador (0 = menos vulnerável, 1 = mais). As dimensões são médias simples dos seus componentes e o IEVS é a média ponderada das dimensões. O resultado é relativo à cidade: mostra posição, não nível absoluto de privação.</span></section>

    <section className="grid-2">
      <ChartCard title="Bairros com maior IEVS" caption={`12 maiores valores entre ${ranking.length} bairros + bairros em foco · 0 a 1`} source="Cálculo próprio sobre IBGE — Censo Demográfico 2022, agregados por bairro" note="Bairros com poucos moradores (ex.: Centro Administrativo, ilhas) oscilam mais: um pequeno número de domicílios muda muito os percentuais.">
        <ResponsiveContainer width="100%" height={Math.max(300, chart.length * 26)}>
          <BarChart data={chart} layout="vertical" margin={{ left: 10, right: 20 }}>
            <CartesianGrid horizontal={false} stroke="#ececf0" />
            <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 11 }} tickFormatter={(n: string) => { const c = chart.find(x => x.name === n); return `${c?.pos}º ${n}` }} />
            <Tooltip formatter={(v: number) => fmt(v, '', 3)} />
            <Bar dataKey="score" name="IEVS" radius={[0, 6, 6, 0]}>{chart.map(c => <Cell key={c.name} fill={c.focus ? COLORS.warn : COLORS.a} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <section className="card">
        <Pill tone="light">Pesos das dimensões</Pill>
        {dimensions.map(k => <label key={k} className="slider"><span>{IEVS_LABELS[k]} <b>{fmt((w[k] / wSum) * 100, '%', 0)}</b></span>
          <input type="range" min={0} max={4} step={1} value={w[k]} onChange={e => setW({ ...w, [k]: Number(e.target.value) })} aria-label={`Peso de ${IEVS_LABELS[k]}`} /></label>)}
        {(['renda', 'habitacao', 'urbana'] as const).filter(k => !dimensions.includes(k)).map(k => <p key={k} className="muted">Dimensão “{IEVS_LABELS[k]}” fora do índice: sem variáveis disponíveis na escala de bairro.</p>)}
        <hr />
        <b>Componentes usados</b>
        <ul className="plain">{usedComponents.map(c => { const i = data.indicators.find(x => x.id === c.indicatorId)!; return <li key={c.indicatorId}>{IEVS_LABELS[c.dimension]} · {i.name} <small>({c.higherIsWorse ? 'quanto maior, mais vulnerável' : 'quanto menor, mais vulnerável'})</small></li> })}</ul>
      </section>
    </section>

    <section className="card table-wrap section">
      <div className="chart-title" style={{ padding: '20px 20px 0' }}><div><h3>Teste de sensibilidade</h3><p>Posição dos bairros em foco quando os pesos mudam (1º = mais vulnerável)</p></div></div>
      <table>
        <thead><tr><th>Cenário</th>{focus.map(t => <th key={t.id}>{t.name}</th>)}</tr></thead>
        <tbody>{SCENARIOS.map(s => { const r = computeIevs(idx, data, IEVS_COMPONENTS, s.w).ranking; return <tr key={s.name}><td><strong>{s.name}</strong></td>
          {focus.map(t => { const p = r.findIndex(x => x.territory.id === t.id); return <td key={t.id}>{p < 0 ? 'sem dado' : `${p + 1}º de ${r.length} · IEVS ${fmt(r[p].score, '', 3)}`}</td> })}</tr> })}</tbody>
      </table>
    </section>
  </>
}
