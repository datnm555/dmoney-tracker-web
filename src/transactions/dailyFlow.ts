import dayjs from 'dayjs'
import type { TransactionResponse } from '../api/types'

export interface DailyFlowDatum {
  /** YYYY-MM-DD */
  date: string
  /** Total credit (money in) that day, 0 when nothing came in. */
  credit: number
  /** Total debit (spending) that day, 0 when nothing was spent. */
  debit: number
}

type FlowRow = Pick<TransactionResponse, 'date' | 'credit' | 'debit' | 'excludedFromStats'>

/**
 * Money in and money out per day for every day in [from, to] (inclusive, zero days included).
 * Mirrors the totals card: rows flagged `excludedFromStats` are skipped on both sides.
 */
export function dailyFlow(items: FlowRow[], from: dayjs.ConfigType, to: dayjs.ConfigType): DailyFlowDatum[] {
  const start = dayjs(from).startOf('day')
  const end = dayjs(to).startOf('day')
  if (!start.isValid() || !end.isValid() || start.isAfter(end)) return []

  const totals = new Map<string, { credit: number; debit: number }>()
  for (const tx of items) {
    if (tx.excludedFromStats) continue
    const credit = Math.max(0, tx.credit.amount)
    const debit = Math.max(0, tx.debit.amount)
    if (credit === 0 && debit === 0) continue
    const sum = totals.get(tx.date) ?? { credit: 0, debit: 0 }
    totals.set(tx.date, { credit: sum.credit + credit, debit: sum.debit + debit })
  }

  const days: DailyFlowDatum[] = []
  for (let day = start; !day.isAfter(end); day = day.add(1, 'day')) {
    const date = day.format('YYYY-MM-DD')
    const sum = totals.get(date)
    days.push({ date, credit: sum?.credit ?? 0, debit: sum?.debit ?? 0 })
  }
  return days
}
