import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { compare, computeIevs, indexObservations } from '../lib/analysis'
import { indicators, observations, territories, sources } from '../services/mock'

const app = () => render(<BrowserRouter><App /></BrowserRouter>)
afterEach(cleanup)

describe('Observatório', () => {
  it('mostra aviso de modo demonstrativo e o painel territorial', async () => {
    app()
    expect(screen.getByText(/modo demonstrativo/i)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /vulnerabilidade socioenergética se entende/i })).toBeInTheDocument()
  })
  it('navega para o comparativo', async () => {
    const user = userEvent.setup(); app()
    await user.click(await screen.findByRole('link', { name: 'Comparativo' }))
    expect(await screen.findByRole('heading', { name: /compare com contexto/i })).toBeInTheDocument()
  })
})

describe('regras de análise', () => {
  const idx = indexObservations(observations)
  it('não compara indicador estadual entre bairros', () => {
    const r = compare(idx, indicators.find(i => i.id === 'consumo_res_ba')!, 'beiru', 'pernambues')
    expect(r.comparable).toBe(false)
  })
  it('calcula diferença em pontos percentuais para %', () => {
    const r = compare(idx, indicators.find(i => i.id === 'pct_esgoto_adequado')!, 'beiru', 'pernambues')
    expect(r.comparable).toBe(true)
    expect(r.absDiff).toBe(-7)
    expect(r.pctDiff).toBeUndefined()
  })
  it('IEVS normaliza entre 0 e 1 e ordena do mais vulnerável', () => {
    const d = { territories, indicators, observations, sources }
    const { ranking } = computeIevs(idx, d, [{ indicatorId: 'pct_esgoto_adequado', dimension: 'habitacao', higherIsWorse: false }], { renda: 1, habitacao: 1, urbana: 1 })
    expect(ranking[0].territory.id).toBe('beiru')
    expect(ranking[0].score).toBe(1)
    expect(ranking.at(-1)!.score).toBe(0)
  })
})
