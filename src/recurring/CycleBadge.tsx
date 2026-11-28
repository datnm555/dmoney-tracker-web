import { Repeat } from 'lucide-react'
import type { RecurringPaymentResponse } from '../api/types'
import { useI18n } from '../i18n/I18nContext'

/** "Hằng quý" / "Hằng năm" pill for non-monthly items; monthly items (the default) show nothing. */
export function CycleBadge({ item }: { item: Pick<RecurringPaymentResponse, 'id' | 'cycle'> }) {
  const { t } = useI18n()
  if (!item.cycle || item.cycle === 'monthly') return null
  return (
    <span
      data-testid={`cycle-${item.id}`}
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary ring-1 ring-inset ring-primary/20"
    >
      <Repeat className="size-3 shrink-0" aria-hidden />
      {t(`recurring.cycle.${item.cycle}`)}
    </span>
  )
}
