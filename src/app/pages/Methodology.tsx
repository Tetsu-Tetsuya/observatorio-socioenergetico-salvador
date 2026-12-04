import { ArrowRight, CircleHelp } from 'lucide-react'
import { useObservatory } from '../DataContext'
import { Pill, SectionHead } from '../ui'

export default function Methodology() {
  const { data } = useObservatory()
  const inds = [...data.indicators].sort((a, b) => a.order - b.order)
  return <>
    <SectionHead eyebrow="METODOLOGIA E FONTES" title="Rastreabilidade antes de interpretação." text="Dicionário de indicadores: fórmula, variáveis oficiais, escala geográfica, classificação e limitações. Cada valor no banco guarda fonte e ano." />
    <section className="method-note"><CircleHelp size={20} /><span><b>Classificação.</b> <em>Dado observado</em>: publicado diretamente pela fonte. <em>Indicador derivado</em>: cálculo com fórmula documentada sobre variáveis oficiais. <em>Proxy/estimativa</em>: aproximação de um fenômeno não medido diretamente (ex.: risco energético). Baixa renda não comprova pobreza energética; iluminação pública não mede a qualidade do fornecimento residencial.</span></section>
    <section className="card table-wrap">
      <table>
        <thead><tr><th>Indicador</th><th>Dimensão</th><th>Fórmula / variáveis</th><th>Escala</th><th>Tipo</th><th>Limitações</th></tr></thead>
        <tbody>{inds.map(i => <tr key={i.id}>
          <td><strong>{i.name}</strong><small>{i.unit} · <code>{i.id}</code></small><small>{i.description}</small></td>
          <td>{i.dimension}</td>
          <td><small>{i.formula ?? i.methodology}</small>{i.variables && <small><code>{i.variables}</code></small>}</td>
          <td><Pill tone="neutral">{i.scale}</Pill></td>
          <td><Pill tone="light">{i.classification}</Pill></td>
          <td><small>{i.limitations}</small></td>
        </tr>)}</tbody>
      </table>
    </section>
    <section className="sources section">
      <h2>Fontes oficiais</h2>
      {data.sources.map(s => <a className="source-row" href={s.url} target="_blank" rel="noreferrer" key={s.id}>
        <span className="source-logo">{s.institution}</span>
        <span><strong>{s.title}</strong><small>{[s.file && `Arquivo: ${s.file}`, s.scale && `Escala: ${s.scale}`, s.referenceYear && `Referência: ${s.referenceYear}`, `Acesso: ${new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(s.accessedAt))}`].filter(Boolean).join(' · ')}</small></span>
        <ArrowRight size={18} />
      </a>)}
    </section>
  </>
}
