import { useEffect, useMemo, useState } from 'react'
import { GeoJSON, MapContainer, TileLayer } from 'react-leaflet'
import type { Layer, PathOptions } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Map as MapIcon } from 'lucide-react'
import { useObservatory } from '../DataContext'
import { Pill, SectionHead, sourceLabel } from '../ui'
import { bairros, fmt, latest, localIndicators, quantileBreaks, rankAmong } from '../../lib/analysis'
import { dataService } from '../../services'
import type { TerritoryFeatureCollection } from '../../types/data'

const RAMP = ['#eef5f0', '#c4dfd0', '#86bfa3', '#3f8f6c', '#1c4f3d'] // claro = menor valor

export default function MapPage() {
  const { data, idx } = useObservatory()
  const [geo, setGeo] = useState<TerritoryFeatureCollection | null | undefined>(undefined)
  const inds = localIndicators(data).filter(i => i.unit === '%' || i.unit.includes('/') || i.unit.startsWith('R$') || i.id === 'ievs')
  const [indicatorId, setIndicatorId] = useState(inds.find(i => i.id === 'ievs')?.id ?? inds[0]?.id ?? '')
  useEffect(() => { dataService.getGeometries().then(setGeo).catch(() => setGeo(null)) }, [])

  const ind = data.indicators.find(i => i.id === indicatorId)
  const values = useMemo(() => bairros(data).map(t => latest(idx, t.id, indicatorId)?.value).filter((v): v is number => typeof v === 'number'), [data, idx, indicatorId])
  const breaks = quantileBreaks(values)
  const colorFor = (v: number | null | undefined) => (typeof v !== 'number' ? '#e3e3e3' : RAMP[breaks.filter(b => v >= b).length])
  const focus = data.territories.filter(t => t.focus)

  const style = (f?: GeoJSON.Feature): PathOptions => {
    const id = (f?.properties as { territoryId: string } | undefined)?.territoryId ?? ''
    const isFocus = focus.some(t => t.id === id)
    return { fillColor: colorFor(latest(idx, id, indicatorId)?.value), fillOpacity: 0.82, color: isFocus ? '#a35a0a' : '#ffffff', weight: isFocus ? 3.5 : 0.8 }
  }
  const onEach = (f: GeoJSON.Feature, layer: Layer) => {
    const p = f.properties as { territoryId: string; name: string }
    const o = latest(idx, p.territoryId, indicatorId)
    const r = rankAmong(idx, data, p.territoryId, indicatorId)
    layer.bindTooltip(`<b>${p.name}</b><br/>${ind?.name}: ${o?.value != null ? fmt(o.value, ind?.unit) : 'indisponível'}${r ? `<br/>${r.position}º de ${r.total} bairros` : ''}`, { sticky: true })
  }

  return <>
    <SectionHead eyebrow="MAPA DE VULNERABILIDADE" title="Os dois bairros no mapa de Salvador." text="Limites oficiais de bairros do IBGE (Censo 2022). As cores dividem os bairros de Salvador em cinco faixas (quintis) do indicador escolhido; os bairros em foco têm contorno laranja." />
    <section className="filterbar">
      <label>Camada temática
        <select value={indicatorId} onChange={e => setIndicatorId(e.target.value)}>{inds.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
      </label>
      {ind && <><Pill tone="light">{ind.classification}</Pill><Pill tone="neutral">{ind.unit}</Pill></>}
    </section>
    <section className="map-shell">
      {geo ? (
        <div className="map-real">
          <MapContainer center={[-12.95, -38.45]} zoom={12} scrollWheelZoom={false} style={{ height: '100%', minHeight: 480 }}>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <GeoJSON key={indicatorId} data={geo as GeoJSON.FeatureCollection} style={style} onEachFeature={onEach} />
          </MapContainer>
        </div>
      ) : (
        <div className="fake-map"><div className="map-grid" /><MapIcon size={38} />
          <h2>{geo === undefined ? 'Carregando limites…' : 'Geometria oficial não carregada'}</h2>
          <p>O mapa só desenha limites oficiais. Rode o ETL e carregue a tabela <code>geometrias</code> no Supabase.</p>
        </div>
      )}
      <aside>
        <Pill tone="green">Legenda · quintis</Pill>
        <h3>{ind?.name}</h3>
        <ul className="legend">
          {RAMP.map((c, i) => <li key={c}><i style={{ background: c }} />{i === 0 ? `< ${fmt(breaks[0], ind?.unit)}` : i === RAMP.length - 1 ? `≥ ${fmt(breaks[i - 1], ind?.unit)}` : `${fmt(breaks[i - 1], ind?.unit)} – ${fmt(breaks[i], ind?.unit)}`}</li>)}
          <li><i style={{ background: '#e3e3e3' }} />Sem dado / sigiloso</li>
        </ul>
        <hr />
        {focus.map(t => { const o = latest(idx, t.id, indicatorId); const r = rankAmong(idx, data, t.id, indicatorId); return <p key={t.id}><b>{t.name}</b><br />{o?.value != null ? fmt(o.value, ind?.unit) : 'indisponível'}{r && ` · ${r.position}º de ${r.total}`}</p> })}
        <small>{ind?.limitations}</small>
        <small>Fonte: {sourceLabel(data.sources, focus.map(t => latest(idx, t.id, indicatorId)))}</small>
      </aside>
    </section>
    <section className="mini-grid">
      <article className="card"><h3>Escala</h3><p>Bairro oficial de Salvador conforme a malha de bairros do IBGE para o Censo 2022 (Lei municipal 9.278/2017).</p></article>
      <article className="card"><h3>Classes</h3><p>Quintis entre os {values.length} bairros com dado. Mudar de faixa não significa diferença estatisticamente relevante.</p></article>
      <article className="card"><h3>Setores censitários</h3><p>Não exibidos: os bairros já agregam os setores, e a malha de setores multiplicaria o volume de dados sem mudar a comparação entre bairros.</p></article>
    </section>
  </>
}
