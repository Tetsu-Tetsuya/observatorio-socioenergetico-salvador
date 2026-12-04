import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, ChevronDown, Layers3, MapPin } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useObservatory } from '../DataContext'
import { ChartCard, COLORS, Metric, Pill, SectionHead, sourceLabel } from '../ui'
import { focusTerritories, fmt, latest, localIndicators, municipality, rankAmong } from '../../lib/analysis'

// Ordem de preferência dos cartões da visão geral (os ausentes no banco são ignorados)
const HEADLINE = ['pop', 'densidade_dem', 'renda_media_resp', 'renda_mediana_resp', 'taxa_analfabetismo_15', 'pct_idade_60mais', 'pct_calcada', 'pct_arborizacao']

export default function Overview() {
  const { data, idx } = useObservatory()
  const focus = focusTerritories(data)
  const ref = municipality(data)
  const [territory, setTerritory] = useState(focus[0]?.id ?? '')
  const t = data.territories.find(x => x.id === territory)
  const headline = HEADLINE.map(id => data.indicators.find(i => i.id === id)).filter(Boolean).slice(0, 8) as typeof data.indicators
  const pctInds = localIndicators(data).filter(i => i.unit === '%' && !i.id.startsWith('pct_idade_'))
  const chart = pctInds.map(i => ({ name: i.name, [t?.name ?? 'Bairro']: latest(idx, territory, i.id)?.value ?? null, [ref?.name ?? 'Salvador']: ref ? latest(idx, ref.id, i.id)?.value ?? null : null }))
  const chartObs = pctInds.flatMap(i => [latest(idx, territory, i.id), ref && latest(idx, ref.id, i.id)])

  return <>
    <section className="landing-intro">
      <div className="intro-copy">
        <div className="intro-kicker"><MapPin size={15} /> Salvador, Bahia <span /> Plataforma de leitura territorial</div>
        <h1>Vulnerabilidade socioenergética se <em>entende no território.</em></h1>
        <p>Este observatório reúne dimensões sociais, habitacionais, urbanas e energéticas para apoiar uma leitura responsável de Beiru/Tancredo Neves e Pernambués.</p>
        <div className="actions"><a href="#indicadores" className="primary">Ver indicadores <ArrowRight size={18} /></a><Link to="/metodologia" className="secondary">Conhecer metodologia</Link></div>
      </div>
      <aside className="scope-card">
        <div className="scope-top"><span>Recorte de análise</span><Layers3 size={20} /></div>
        <strong>{String(focus.length).padStart(2, '0')} <small>territórios</small></strong>
        <div className="territory-list">{focus.map((f, i) => <span key={f.id}><i className={i ? 'dot-b' : 'dot-a'} />{f.name}</span>)}</div>
        <div className="scope-footer"><BookOpen size={16} /><span>Censo 2022 como eixo; IPEA e EPE apenas na escala em que são publicados.</span></div>
      </aside>
    </section>
    <section className="orientation-strip">
      <div><span>O que está em análise</span><strong>Condições sociais e urbanas que ajudam a contextualizar possíveis vulnerabilidades.</strong></div>
      <div><span>Como ler</span><strong>Não compare valores sem equivalência de unidade, período e escala.</strong></div>
      <div><span>Fontes</span><strong>{[...new Set(data.sources.map(s => s.institution))].join(' · ')}</strong></div>
    </section>

    <section id="indicadores" className="section">
      <div className="between">
        <SectionHead eyebrow="PAINEL TERRITORIAL" title="Indicadores no seu devido contexto." text={`Valores do bairro selecionado, com ${ref?.name ?? 'o município'} como referência. Cada cartão mostra fonte, ano e classificação.`} />
        <label className="select">Território
          <select value={territory} onChange={e => setTerritory(e.target.value)}>{focus.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
          <ChevronDown size={15} />
        </label>
      </div>
      <div className="metric-grid">
        {headline.map(i => <Metric key={i.id} indicator={i} obs={latest(idx, territory, i.id)} refObs={ref && latest(idx, ref.id, i.id)} refName={ref?.name} source={data.sources.find(s => s.id === latest(idx, territory, i.id)?.sourceId)} />)}
      </div>
    </section>

    <section className="grid-2 section">
      <ChartCard title={`Perfil de ${t?.name ?? ''} frente a ${ref?.name ?? 'Salvador'}`} caption="Indicadores percentuais · mesmo ano e fonte" source={sourceLabel(data.sources, chartObs)}>
        <ResponsiveContainer width="100%" height={Math.max(260, chart.length * 46)}>
          <BarChart data={chart} layout="vertical" margin={{ left: 10, right: 20 }}>
            <CartesianGrid horizontal={false} stroke="#ececf0" />
            <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => fmt(v, '%')} />
            <Legend />
            <Bar dataKey={t?.name ?? 'Bairro'} fill={COLORS.a} radius={[0, 6, 6, 0]} />
            <Bar dataKey={ref?.name ?? 'Salvador'} fill={COLORS.ref} radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <section className="card reading">
        <Pill tone="green">Posição em Salvador</Pill>
        <h2>Onde {t?.name} se situa entre os bairros da cidade.</h2>
        <ul className="rank-list">
          {pctInds.slice(0, 6).map(i => { const r = rankAmong(idx, data, territory, i.id); return r && <li key={i.id}><span>{i.name}</span><b>{r.position}º de {r.total}</b></li> })}
        </ul>
        <p>Posição 1 = maior valor do indicador entre os bairros de Salvador no Censo 2022. Ser maior pode ser bom (ex.: cobertura de esgoto) ou ruim (ex.: analfabetismo).</p>
        <Link to="/comparativo">Abrir comparativo <ArrowRight size={16} /></Link>
      </section>
    </section>
  </>
}
