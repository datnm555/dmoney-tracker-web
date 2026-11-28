import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DailyFlowChart } from './DailyFlowChart'

vi.mock('../i18n/I18nContext', () => ({
  useI18n: () => ({ t: (key: string) => key, lang: 'vi' }),
}))

const vnd = (amount: number) => ({ amount, currency: 'VND' })
const row = (date: string, debit: number, credit = 0, excludedFromStats = false) => ({
  date,
  debit: vnd(debit),
  credit: vnd(credit),
  excludedFromStats,
})

// Recharts' ResponsiveContainer renders nothing in jsdom — assert on the wrapper only.
describe('DailyFlowChart', () => {
  it('renders one slot per day with the peak income and the peak spending day totals', () => {
    render(
      <DailyFlowChart
        items={[
          row('2026-11-03', 40_000),
          row('2026-11-03', 10_000),
          row('2026-11-10', 20_000),
          row('2026-11-05', 0, 5_000_000),
          row('2026-11-12', 0, 300_000),
        ]}
        from="2026-11-01"
        to="2026-11-30"
        currency="VND"
      />,
    )
    const chart = screen.getByTestId('daily-flow-chart')
    expect(chart).toHaveAttribute('data-days', '30')
    expect(chart).toHaveAttribute('data-peak-in', '5000000')
    expect(chart).toHaveAttribute('data-peak-out', '50000')
  })

  it('shows a period with income but no spending', () => {
    render(<DailyFlowChart items={[row('2026-11-05', 0, 5_000_000)]} from="2026-11-01" to="2026-11-30" currency="VND" />)
    const chart = screen.getByTestId('daily-flow-chart')
    expect(chart).toHaveAttribute('data-peak-in', '5000000')
    expect(chart).toHaveAttribute('data-peak-out', '0')
  })

  it('is hidden when the period has nothing counted on either side', () => {
    render(
      <DailyFlowChart
        items={[row('2026-11-03', 0, 5_000_000, true), row('2026-11-04', 300_000, 0, true)]}
        from="2026-11-01"
        to="2026-11-30"
        currency="VND"
      />,
    )
    expect(screen.queryByTestId('daily-flow-chart')).not.toBeInTheDocument()
  })
})
