import type { CSSProperties } from 'react'
import { categoryLabel } from '@trippath/localization'
import type { Expense, PublicTrip } from '@trippath/types'
import { money } from '../lib/format'
import { vocabulary } from '../lib/locale'

const palette = ['#176b60', '#df9b64', '#496f97', '#a46880', '#8f8c48', '#6e62a1', '#69978b']

export async function Budget({ trip }: { trip: PublicTrip }) {
  const budget = trip.budget
  if (!budget) return null
  const { locale, copy } = await vocabulary()
  const groups = new Map<Expense['category'], number>()
  for (const expense of trip.expenses) groups.set(expense.category, (groups.get(expense.category) ?? 0) + expense.amountMinor)
  const segments = [...groups.entries()]
  let previous = 0
  const stops = segments.map(([, amount], index) => {
    const angle = budget.totalMinor ? previous + amount * 360 / budget.totalMinor : 0
    const segment = palette[index] + ' ' + previous + 'deg ' + angle + 'deg'
    previous = angle
    return segment
  })
  return <section className="budget-panel" aria-labelledby="budget-title">
    <h2 id="budget-title">{copy('Trip expenses', 'Gezi harcamaları')}</h2>
    {!budget.complete && <p className="budget-note">{copy('Partial total based on the expenses shared.', 'Paylaşılan harcamalara göre kısmi toplam.')}</p>}
    <div className="budget-summary">
      <div><p>{copy('Total', 'Toplam')}</p><strong>{money(budget.totalMinor, budget.currency, locale)}</strong></div>
      <div><p>{copy('Per person', 'Kişi başı')}</p><strong>{money(budget.perPersonMinor, budget.currency, locale)}</strong></div>
    </div>
    <div className="budget-breakdown">
      {budget.totalMinor > 0 && <span className="budget-ring" style={{ '--budget-chart': 'conic-gradient(' + stops.join(', ') + ')' } as CSSProperties} aria-hidden />}
      <ul className="budget-items">
        {segments.map(([category, amount], index) => <li key={category}>
          <span style={{ '--expense-color': palette[index] } as CSSProperties}>{categoryLabel(category, locale)}</span>
          <strong>{money(amount, budget.currency, locale)}</strong>
        </li>)}
      </ul>
    </div>
  </section>
}
