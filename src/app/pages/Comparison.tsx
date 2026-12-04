import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useObservatory } from '../DataContext'
import { ChartCard, COLORS, Pill, SectionHead, sourceLabel } from '../ui'
import { compare, focusTerritories, fmt, latest, localIndicators, municipality } from '../../lib/analysis'
import { DIMENSIONS, type Dimension } from '../../types/data'

export default function Comparison() {
  const { data, idx } = useObservatory()
  const [a, b] = focusTerritories(data)
  const ref = municipality(data)
  const [dimension, setDimension] = useState<Dimension | 'Todas'>('Todas')
  if (!a || !b) return <p>São necessários dois territórios em foco.</p>
  const inds = localIndicators(data).filter(i => dimension === 'Todas' || i.dimension === dimension)
  const rows = inds.filter(i => !i.id.startsWith('pct_idade_')).map(i => compare(idx, i, a.id, b.id, ref?.id))
  const pctRows = rows.filter(r => r.comparable && r.indicator.unit === '%')
  const bar = pctRows.map(r => ({ name: r.indicator.name, [a.name]: r.a!.value, [b.name]: r.b!.value, [ref?.name ?? 'Salvador']: r.ref?.value ?? null }))
  const age = localIndicators(data).filter(i => i.id.startsWith('pct_idade_'))
  const ageData = age.map(i => ({ name: i.name.replace('População de ', '').replace('Pessoas de ', ''), [a.name]: latest(idx, a.id, i.id)?.value ?? null, [b.name]: latest(idx, b.id, i.id)?.value ?? null, [ref?.name ?? 'Salvador']: ref ? latest(idx, ref.id, i.id)?.value ?? null : null }))
  const years = [...new Set(rows.flatMap(r => [r.a?.year, r.b?.year]).filter(Boolean))]

  return <>
    <SectionHead eyebrow="COMPARATIVO TERRITORIAL" title="Compare com contexto." text="Diferenças só são calculadas quando os dois bairros têm o dado no mesmo ano e na mesma fonte. Em porcentagens, a diferença é em pontos percentuais (p.p.)." />
    <section className="filterbar">
      <label>Dimensão
        <select value={dimension} onChange={e => setDimension(e.target.value as Dimension | 'Todas')}><option>Todas</option>{DIMENSIONS.filter(d => d !== 'Energética').map(x => <option key={x}>{x}</option>)}</select>
      </label>
      <Pill tone="light">{a.name} × {b.name}</Pill><Pill tone="neutral">{years.join(', ') || '—'}</Pill><Pill tone="neutral">Referência: {ref?.name}</Pill>
    </section>

    {bar.length > 0 && <ChartCard title="Indicadores percentuais lado a lado" caption={`${a.name}, ${b.name} e ${ref?.name} · %`} source={sourceLabel(data.sources, pctRows.flatMap(r => [r.a, r.b]))}>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={bar}>
          <CartesianGrid vertical={false} stroke="#ececf0" />
          <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={80} />
          <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v: number) => fmt(v, '%')} /><Legend />
          <Bar dataKey={a.name} fill={COLORS.a} radius={[6, 6, 0, 0]} />
          <Bar dataKey={b.name} fill={COLORS.b} radius={[6, 6, 0, 0]} />
          <Bar dataKey={ref?.name ?? 'Salvador'} fill={COLORS.ref} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>}

    {ageData.length > 0 && (dimension === 'Todas' || dimension === 'Demográfica') && <div className="section"><ChartCard title="Estrutura etária" caption="Participação de cada faixa na população residente · %" source={sourceLabel(data.sources, age.map(i => latest(idx, a.id, i.id)))}>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={ageData}>
          <CartesianGrid vertical={false} stroke="#ececf0" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v: number) => fmt(v, '%')} /><Legend />
          <Bar dataKey={a.name} fill={COLORS.a} radius={[6, 6, 0, 0]} />
          <Bar dataKey={b.name} fill={COLORS.b} radius={[6, 6, 0, 0]} />
          <Bar dataKey={ref?.name ?? 'Salvador'} fill={COLORS.ref} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard></div>}

    <section className="card table-wrap">
      <table>
        <thead><tr><th>Indicador</th><th>{a.name}</th><th>{b.name}</th><th>Diferença ({a.name.split('/')[0]} − {b.name})</th><th>{ref?.name}</th><th>Compatibilidade</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.indicator.id}>
          <td><strong>{r.indicator.name}</strong><small>{r.indicator.unit} · {r.indicator.dimension} · {r.indicator.classification}</small></td>
          <td>{r.a?.value != null ? fmt(r.a.value, r.indicator.unit) : r.a?.status === 'sigiloso' ? 'Sigiloso' : 'Indisponível'}</td>
          <td>{r.b?.value != null ? fmt(r.b.value, r.indicator.unit) : r.b?.status === 'sigiloso' ? 'Sigiloso' : 'Indisponível'}</td>
          <td>{r.comparable ? (r.indicator.unit === '%' ? `${fmt(r.absDiff, '', 1)} p.p.` : `${fmt(r.absDiff, r.indicator.unit)}${r.pctDiff !== undefined ? ` (${fmt(r.pctDiff, '', 1)}%)` : ''}`) : '—'}</td>
          <td>{r.ref?.value != null ? fmt(r.ref.value, r.indicator.unit) : '—'}</td>
          <td><Pill tone={r.comparable ? 'green' : 'warning'}>{r.comparable ? 'Compatível' : r.reason}</Pill></td>
        </tr>)}</tbody>
      </table>
    </section>
  </>
}
