import dayjs from 'dayjs'
import type { TransactionResponse } from '../api/types'
import { BarChart, type TooltipProps } from '../components/tremor/BarChart'
import { useI18n } from '../i18n/I18nContext'
import { formatMoney } from '../utils/money'
import { dailyFlow } from './dailyFlow'

// Money in rises above the axis in green, money out drops below it in red, both on the same day
// slot (stacked with offset "sign"). Ordinary days are muted; the biggest income day and the
// biggest spending day are drawn in full colour. The muted shades reuse the "lime" and "pink"
// palette slots, recoloured by the wrapper class.
const IN_KEY = 'in'
const IN_PEAK_KEY = 'inPeak'
const OUT_KEY = 'out'
const OUT_PEAK_KEY = 'outPeak'

interface DailyFlowChartProps {
  /** The rows the totals card sums (already filtered); excludedFromStats rows are skipped. */
  items: Pick<TransactionResponse, 'date' | 'credit' | 'debit' | 'excludedFromStats'>[]
  /** First day of the period shown on the page. */
  from: dayjs.ConfigType
  /** Last day of the period shown on the page (inclusive). */
  to: dayjs.ConfigType
  currency: string
}

/** Compact one-slot-per-day income (up) and spending (down) chart for the transactions totals card. */
export function DailyFlowChart({ items, from, to, currency }: DailyFlowChartProps) {
  const { t } = useI18n()
  // Cheap (≤ a year of days) and the page passes fresh arrays each render — no memo.
  const days = dailyFlow(items, from, to)
  const peakIn = days.reduce((m, d) => Math.max(m, d.credit), 0)
  const peakOut = days.reduce((m, d) => Math.max(m, d.debit), 0)
  if (peakIn <= 0 && peakOut <= 0) return null

  // Day numbers fit a month; longer ranges need the month to stay unambiguous.
  const longRange = days.length > 31
  const data = days.map((d) => {
    const isPeakIn = d.credit > 0 && d.credit === peakIn
    const isPeakOut = d.debit > 0 && d.debit === peakOut
    return {
      date: d.date,
      credit: d.credit,
      debit: d.debit,
      label: longRange ? dayjs(d.date).format('DD/MM') : String(dayjs(d.date).date()),
      [IN_KEY]: isPeakIn ? 0 : d.credit,
      [IN_PEAK_KEY]: isPeakIn ? d.credit : 0,
      [OUT_KEY]: isPeakOut ? 0 : -d.debit,
      [OUT_PEAK_KEY]: isPeakOut ? -d.debit : 0,
    }
  })

  const renderTooltip = ({ active, payload }: TooltipProps) => {
    if (!active || !payload?.length) return null
    const datum = payload[0].payload as (typeof data)[number]
    return (
      <div className="grid gap-0.5 rounded-xl border bg-background px-3 py-2 text-xs shadow-lg">
        <div className="font-semibold">{dayjs(datum.date).format('DD/MM')}</div>
        {datum.credit > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {t('summary.colCredit')}:{' '}
            <strong className="tabular-nums">+{formatMoney({ amount: datum.credit, currency })}</strong>
          </div>
        )}
        {datum.debit > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            {t('summary.colDebit')}:{' '}
            <strong className="tabular-nums">−{formatMoney({ amount: datum.debit, currency })}</strong>
          </div>
        )}
      </div>
    )
  }

  return (
    <div data-testid="daily-flow-chart" data-days={days.length} data-peak-in={peakIn} data-peak-out={peakOut}>
      <BarChart
        className="h-32 [&_.fill-lime-500]:fill-emerald-300 dark:[&_.fill-lime-500]:fill-emerald-900 [&_.fill-pink-500]:fill-rose-300 dark:[&_.fill-pink-500]:fill-rose-900"
        data={data}
        index="label"
        categories={[IN_KEY, IN_PEAK_KEY, OUT_KEY, OUT_PEAK_KEY]}
        colors={['lime', 'emerald', 'pink', 'rose']}
        type="stacked"
        stackOffset="sign"
        autoMinValue
        valueFormatter={(value) => formatMoney({ amount: Math.abs(value), currency })}
        showLegend={false}
        showYAxis={false}
        showGridLines={false}
        barCategoryGap="12%"
        tickGap={8}
        customTooltip={renderTooltip}
      />
    </div>
  )
}
