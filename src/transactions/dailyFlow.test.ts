import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { dailyFlow } from './dailyFlow'

const vnd = (amount: number) => ({ amount, currency: 'VND' })
const row = (date: string, debit: number, credit = 0, excludedFromStats = false) => ({
  date,
  debit: vnd(debit),
  credit: vnd(credit),
  excludedFromStats,
})
const day = (date: string, credit = 0, debit = 0) => ({ date, credit, debit })

describe('dailyFlow', () => {
  it('covers every day of the range, zero days included', () => {
    const days = dailyFlow([row('2026-11-02', 50_000)], '2026-11-01', '2026-11-04')
    expect(days).toEqual([day('2026-11-01'), day('2026-11-02', 0, 50_000), day('2026-11-03'), day('2026-11-04')])
  })

  it('sums several debits and several credits on the same day', () => {
    const days = dailyFlow(
      [row('2026-11-01', 10), row('2026-11-01', 25), row('2026-11-01', 0, 100), row('2026-11-01', 0, 50)],
      '2026-11-01',
      '2026-11-01',
    )
    expect(days).toEqual([day('2026-11-01', 150, 35)])
  })

  it('counts income on its own side (a salary day is not a spending day)', () => {
    const days = dailyFlow([row('2026-11-01', 0, 900), row('2026-11-02', 5, 900)], '2026-11-01', '2026-11-02')
    expect(days).toEqual([day('2026-11-01', 900, 0), day('2026-11-02', 900, 5)])
  })

  it('skips rows flagged excludedFromStats on both sides', () => {
    const days = dailyFlow(
      [row('2026-11-01', 100, 0, true), row('2026-11-01', 0, 400, true), row('2026-11-01', 7)],
      '2026-11-01',
      '2026-11-01',
    )
    expect(days).toEqual([day('2026-11-01', 0, 7)])
  })

  it('includes both range boundaries and drops rows outside them', () => {
    const days = dailyFlow(
      [row('2026-10-31', 1), row('2026-11-01', 2), row('2026-11-03', 3), row('2026-11-04', 4)],
      dayjs('2026-11-01'),
      dayjs('2026-11-03').endOf('day'),
    )
    expect(days).toEqual([day('2026-11-01', 0, 2), day('2026-11-02'), day('2026-11-03', 0, 3)])
  })

  it('spans month boundaries for arbitrary ranges', () => {
    const days = dailyFlow([row('2026-12-01', 9)], '2026-11-29', '2026-12-02')
    expect(days.map((d) => d.date)).toEqual(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'])
    expect(days[2].debit).toBe(9)
  })

  it('returns an empty list when the range is inverted', () => {
    expect(dailyFlow([row('2026-11-01', 1)], '2026-11-05', '2026-11-01')).toEqual([])
  })
})
