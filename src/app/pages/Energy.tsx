import { Database } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useObservatory } from '../DataContext'
import { ChartCard, COLORS, Metric, Pill, SectionHead, sourceLabel } from '../ui'
import { fmt, state } from '../../lib/analysis'

export default function Energy() {
  const { data, idx } = useObservatory()
  const ba = state(data)
  const inds = data.indicators.filter(i => i.scale === 'Estado').sort((a, b) => a.order - b.order)
  const series = (id: string) => (idx.get(`${ba?.id}|${id}`) ?? []).filter(o => o.value !== null).sort((a, b) => a.year - b.year)
  const consumo = series('consumo_res_ba'), consumidores = series('consumidores_res_ba'), medio = series('consumo_medio_res_ba')
  const br = series('pct_baixa_renda_ba'), ate100 = series('pct_ate_100kwh_ba'), medioBr = series('consumo_medio_baixa_renda_ba')
  const years = [...new Set([...consumo, ...consumidores].map(o => o.year))].sort()
  const chart = years.map(y => ({
    year: y,
    consumo: consumo.find(o => o.year === y)?.value ?? null,
    consumidores: (consumidores.find(o => o.year === y)?.value ?? NaN) / 1e6 || null,
    medio: medio.find(o => o.year === y)?.value ?? null,
    medioBr: medioBr.find(o => o.year === y)?.value ?? null,
    br: br.find(o => o.year === y)?.value ?? null,
    ate100: ate100.find(o => o.year === y)?.value ?? null,
  }))
  const src = sourceLabel(data.sources, [...consumo, ...consumidores])
  const lastYear = years.at(-1)

  return <>
    <SectionHead eyebrow="ANÁLISE ENERGÉTICA" title="Energia em escala estadual, interpretada com cuidado." text="A EPE publica consumo e consumidores por UF. Estes números contextualizam a Bahia e não são atribuídos a Beiru/Tancredo Neves nem a Pernambués." />
    <section className="energy-banner">
      <div><Pill tone="green">Escala geográfica: {ba?.name ?? 'Bahia'}</Pill><h2>Contexto do consumo residencial</h2><p>Os bairros só aparecem aqui por meio de indicadores do Censo (renda, moradia, entorno), que sinalizam risco, mas não medem consumo nem acesso efetivo à energia.</p></div>
      <Database size={52} />
    </section>
    <div className="metric-grid energy-metrics">
      {inds.map(i => { const o = series(i.id).at(-1); return <Metric key={i.id} indicator={i} obs={o} source={data.sources.find(s => s.id === o?.sourceId)} /> })}
    </div>
    {chart.length > 0 && <section className="grid-2 section">
      <ChartCard title="Consumo residencial de eletricidade" caption={`${ba?.name} · GWh por ano`} source={src}>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={chart}><CartesianGrid vertical={false} stroke="#ececf0" /><XAxis dataKey="year" /><YAxis tickFormatter={v => fmt(v)} tick={{ fontSize: 11 }} width={60} /><Tooltip formatter={(v: number) => fmt(v, 'GWh')} />
            <Line dataKey="consumo" name="Consumo (GWh)" stroke={COLORS.a} strokeWidth={3} dot={{ r: 4 }} /></LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Consumidores residenciais" caption={`${ba?.name} · milhões de unidades consumidoras`} source={src}>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={chart}><CartesianGrid vertical={false} stroke="#ececf0" /><XAxis dataKey="year" /><YAxis tickFormatter={v => fmt(v, '', 2)} tick={{ fontSize: 11 }} width={50} domain={['auto', 'auto']} /><Tooltip formatter={(v: number) => `${fmt(v, '', 2)} milhões`} />
            <Line dataKey="consumidores" name="Consumidores (milhões)" stroke={COLORS.b} strokeWidth={3} dot={{ r: 4 }} /></LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </section>}
    {medio.length > 0 && <section className="grid-2 section">
      <ChartCard title="Consumo médio por unidade residencial" caption={`${ba?.name} · kWh/mês · derivado = consumo ÷ consumidores ÷ 12`} source={src}
        note={`Em ${lastYear}: média geral ${fmt(medio.at(-1)?.value, 'kWh/mês')}; unidades da Tarifa Social ${fmt(medioBr.at(-1)?.value, 'kWh/mês')}. A média estadual esconde a desigualdade entre famílias e não vale para os bairros.`}>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chart}><CartesianGrid vertical={false} stroke="#ececf0" /><XAxis dataKey="year" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={40} domain={[0, 'auto']} /><Tooltip formatter={(v: number) => fmt(v, 'kWh/mês')} /><Legend />
            <Bar dataKey="medio" name="Todas as unidades" fill={COLORS.a} radius={[4, 4, 0, 0]} />
            <Bar dataKey="medioBr" name="Tarifa Social (baixa renda)" fill={COLORS.b} radius={[4, 4, 0, 0]} /></BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Baixa renda e consumo muito baixo" caption={`${ba?.name} · % das unidades residenciais em dezembro`} source={src}
        note="Saltos em 2012 e 2015 refletem mudanças cadastrais da Tarifa Social, não mudança real nas famílias. Consumo até 100 kWh/mês é proxy de possível restrição de uso.">
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chart}><CartesianGrid vertical={false} stroke="#ececf0" /><XAxis dataKey="year" tick={{ fontSize: 11 }} /><YAxis tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} width={44} domain={[0, 100]} /><Tooltip formatter={(v: number) => fmt(v, '%')} /><Legend />
            <Line dataKey="br" name="Tarifa Social" stroke={COLORS.warn} strokeWidth={3} dot={{ r: 3 }} />
            <Line dataKey="ate100" name="Até 100 kWh/mês" stroke={COLORS.accent} strokeWidth={3} dot={{ r: 3 }} /></LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </section>}
  </>
}
