import { lazy, Suspense, useState, type ReactNode } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { Menu, Sparkles, X } from 'lucide-react'
import { dataMode } from '../services'
import { DataProvider } from './DataContext'
import Overview from './pages/Overview'

const Comparison = lazy(() => import('./pages/Comparison'))
const MapPage = lazy(() => import('./pages/MapPage'))
const Energy = lazy(() => import('./pages/Energy'))
const Ievs = lazy(() => import('./pages/Ievs'))
const Methodology = lazy(() => import('./pages/Methodology'))

const nav = [['/', 'Visão geral'], ['/comparativo', 'Comparativo'], ['/mapa', 'Mapa'], ['/energia', 'Energia'], ['/ievs', 'IEVS'], ['/metodologia', 'Metodologia']] as const

function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <>
    <header>
      <NavLink to="/" className="brand"><span className="brand-dot">O</span><span>Observatório<br /><small>Socioenergético</small></span></NavLink>
      <button className="menu" onClick={() => setOpen(!open)} aria-label="Abrir navegação">{open ? <X /> : <Menu />}</button>
      <nav className={open ? 'open' : ''}>{nav.map(([to, label]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} end={to === '/'}>{label}</NavLink>)}</nav>
    </header>
    {dataMode === 'mock' && <div className="notice"><Sparkles size={15} /> Modo demonstrativo — dados fictícios. Configure o Supabase para ver os dados oficiais.</div>}
    {dataMode === 'snapshot' && <div className="notice"><Sparkles size={15} /> Modo offline — dados oficiais lidos do retrato gerado pelo ETL, sem consulta ao Supabase.</div>}
    <main>{children}</main>
    <footer><span>Observatório de Vulnerabilidade Socioenergética</span><span>Salvador, Bahia · Projeto acadêmico · Dados: IBGE (Censo 2022) e EPE · Método inspirado no IVS/IPEA</span></footer>
  </>
}

export default function App() {
  return <Layout>
    <DataProvider>
      <Suspense fallback={<div className="state-box">Carregando…</div>}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/comparativo" element={<Comparison />} />
          <Route path="/mapa" element={<MapPage />} />
          <Route path="/energia" element={<Energy />} />
          <Route path="/ievs" element={<Ievs />} />
          <Route path="/metodologia" element={<Methodology />} />
        </Routes>
      </Suspense>
    </DataProvider>
  </Layout>
}
