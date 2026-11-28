import dayjs from 'dayjs'
import type { AccountResponse, RecurringCycle, RecurringScheduleItemResponse } from '../api/types'
import { statementRemaining, statementSettled } from './accounts'

export type ScheduleStatus = 'paid' | 'overdue' | 'dueSoon' | 'upcoming'

/** Status of anything due on `dueDate` (YYYY-MM-DD) as of `today`: paid, overdue, due within 3 days, or later. */
export function dueStatus(paid: boolean, dueDate: string, today: string): { status: ScheduleStatus; daysLeft: number } {
  const daysLeft = dayjs(dueDate).diff(dayjs(today), 'day')
  if (paid) return { status: 'paid', daysLeft }
  if (daysLeft < 0) return { status: 'overdue', daysLeft }
  return { status: daysLeft <= 3 ? 'dueSoon' : 'upcoming', daysLeft }
}

export function scheduleStatus(
  row: RecurringScheduleItemResponse,
  today: string,
): { status: ScheduleStatus; daysLeft: number } {
  return dueStatus(!!row.record, row.dueDate, today)
}

export type CardDue = {
  account: AccountResponse
  /** The statement amount. */
  amount: number
  /** Still to pay: the statement minus transfers into the card since its reading. */
  remaining: number
  dueDate: string
  paid: boolean
  untracked: boolean
}

/** Credit-card statements (paid or not) whose latest-snapshot due date falls in `month` (YYYY-MM). */
export function cardDuesInMonth(accounts: AccountResponse[], month: string): CardDue[] {
  const result: CardDue[] = []
  for (const account of accounts) {
    const snap = account.latestSnapshot
    if (account.type !== 'credit_card' || !snap || !snap.dueDate) continue
    if (!snap.dueDate.startsWith(month)) continue
    const amount = snap.statementAmount?.amount ?? 0
    if (amount <= 0) continue
    const paid = statementSettled(account)
    result.push({
      account,
      amount,
      remaining: paid ? 0 : statementRemaining(account),
      dueDate: snap.dueDate,
      paid,
      untracked: snap.statementUntracked,
    })
  }
  return result.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}

export function scheduleTotals(
  rows: RecurringScheduleItemResponse[],
  cards: CardDue[],
): { total: number; paid: number; remaining: number } {
  let total = 0
  let paid = 0
  for (const r of rows) {
    if (r.record) {
      total += r.record.amount.amount
      paid += r.record.amount.amount
    } else {
      total += r.item.amount.amount
    }
  }
  for (const c of cards) {
    total += c.amount
    paid += c.amount - c.remaining
  }
  return { total, paid, remaining: total - paid }
}

const CYCLE_MONTHS: Record<RecurringCycle, number> = { monthly: 1, quarterly: 3, yearly: 12 }

/** A start month the backend accepts: YYYY-MM. */
export const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

/**
 * The next `count` due dates (YYYY-MM-DD) of an item, one cycle apart from its anchor month, on or
 * after `today`, each day clamped to its month's end (mirrors the backend's schedule rule). Empty
 * when the start month is not YYYY-MM.
 */
export function upcomingDueDates(
  cycle: RecurringCycle,
  startPeriod: string,
  dayOfMonth: number,
  count = 2,
  today = dayjs().format('YYYY-MM-DD'),
): string[] {
  if (!PERIOD_PATTERN.test(startPeriod)) return []
  const step = CYCLE_MONTHS[cycle]
  const anchor = dayjs(`${startPeriod}-01`)
  const dueIn = (i: number) => {
    const month = anchor.add(i * step, 'month')
    return month.date(Math.min(dayOfMonth, month.daysInMonth())).format('YYYY-MM-DD')
  }
  // Skip whole cycles until the due date is not before today (ISO strings compare chronologically).
  let first = Math.max(0, Math.floor(dayjs(today).startOf('month').diff(anchor, 'month') / step))
  while (dueIn(first) < today) first++
  return Array.from({ length: count }, (_, i) => dueIn(first + i))
}
