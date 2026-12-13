'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, MapPin, Plus, Trash2 } from 'lucide-react'
import type { Expense, Stop, TripDay, TripDraft } from '@trippath/types'
import { categoryLabel, messages, type Locale } from '@trippath/localization'
import { categories, currencies, expenseCategories, parseExpenseMinor } from '@trippath/validation'
import { money } from '../lib/format'

type Copy = (en: string, tr: string) => string

function reordered<T>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction
  if (target < 0 || target >= items.length) return items
  const result = [...items]
  result[index] = items[target]
  result[target] = items[index]
  return result
}

function stopTemplate(): Stop {
  return { id: crypto.randomUUID(), name: '', category: 'attraction', time: null, coordinates: null, notes: '', rating: null, sensitive: false }
}

function OrderControls({ name, index, size, move, remove, copy }: {
  name: string
  index: number
  size: number
  move: (direction: -1 | 1) => void
  remove: () => void
  copy: Copy
}) {
  return <div className="order-controls">
    <button className="icon-button" type="button" onClick={() => move(-1)} disabled={index === 0}
      aria-label={copy('Move up ', 'Yukarı taşı ') + name}><ArrowUp size={16} aria-hidden /></button>
    <button className="icon-button" type="button" onClick={() => move(1)} disabled={index === size - 1}
      aria-label={copy('Move down ', 'Aşağı taşı ') + name}><ArrowDown size={16} aria-hidden /></button>
    <button className="icon-button danger-icon" type="button" onClick={remove}
      aria-label={copy('Remove ', 'Kaldır ') + name}><Trash2 size={16} aria-hidden /></button>
  </div>
}

function CoordinatesField({ coordinates, update, copy }: { coordinates: Stop['coordinates']; update: (value: Stop['coordinates']) => void; copy: Copy }) {
  const [input, setInput] = useState(coordinates ? coordinates.latitude + ', ' + coordinates.longitude : '')
  const [invalid, setInvalid] = useState(false)

  function apply() {
    if (!input.trim()) {
      setInvalid(false)
      if (coordinates) update(null)
      return
    }
    const parts = input.split(',').map(value => value.trim())
    const [latitude, longitude] = parts.map(Number)
    if (parts.length !== 2 || parts.some(part => !part || !/^-?\d+(\.\d+)?$/.test(part))
      || !(latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    if (!coordinates || latitude !== coordinates.latitude || longitude !== coordinates.longitude) update({ latitude, longitude })
  }

  return <label className="field">
    <span><MapPin size={15} aria-hidden />{copy('Latitude, longitude (optional)', 'Enlem, boylam (isteğe bağlı)')}</span>
    <input value={input} onChange={event => setInput(event.target.value)} onBlur={apply} maxLength={60}
      aria-invalid={invalid} placeholder="41.01, 28.97" />
    {invalid && <span className="error-text" role="alert">{copy('Enter two coordinates separated by a comma.', 'Virgülle ayrılmış iki koordinat gir.')}</span>}
  </label>
}

export function Basics({ draft, change, locale, copy }: { draft: TripDraft; change: (patch: Partial<TripDraft>) => void; locale: Locale; copy: Copy }) {
  const texts = messages[locale]
  return <div className="form-stack">
    <label className="field">{copy('Trip name', 'Rota adı')}<input value={draft.title} maxLength={120} onChange={event => change({ title: event.target.value })} /></label>
    <label className="field">{copy('Description', 'Açıklama')}<textarea value={draft.description} rows={4} maxLength={8000}
      onChange={event => change({ description: event.target.value })} /></label>
    <div className="form-columns">
      <label className="field">{copy('Country', 'Ülke')}<input value={draft.country} maxLength={80} onChange={event => change({ country: event.target.value })} /></label>
      <label className="field">{copy('City', 'Şehir')}<input value={draft.city} maxLength={80} onChange={event => change({ city: event.target.value })} /></label>
      <label className="field">{copy('Start date', 'Başlangıç tarihi')}<input type="date" value={draft.startDate ?? ''} onChange={event => change({ startDate: event.target.value || null })} /></label>
      <label className="field">{copy('End date', 'Bitiş tarihi')}<input type="date" value={draft.endDate ?? ''} min={draft.startDate ?? undefined}
        onChange={event => change({ endDate: event.target.value || null })} /></label>
      <label className="field">{copy('Experience status', 'Deneyim durumu')}<select value={draft.experience}
        onChange={event => change({ experience: event.target.value as TripDraft['experience'] })}>
        <option value="planned">{texts.planned}</option><option value="in_progress">{texts.in_progress}</option><option value="completed">{texts.completed}</option>
      </select></label>
      <label className="field">{copy('Number of travelers', 'Gezgin sayısı')}<input type="number" min={1} max={100} value={draft.travelers}
        onChange={event => change({ travelers: event.target.valueAsNumber || 1 })} /></label>
    </div>
  </div>
}

export function Itinerary({ draft, change, locale, copy }: { draft: TripDraft; change: (patch: Partial<TripDraft>) => void; locale: Locale; copy: Copy }) {
  function dayPatch(id: string, patch: Partial<TripDay>) {
    change({ days: draft.days.map(day => day.id === id ? { ...day, ...patch } : day) })
  }

  function stopPatch(day: TripDay, id: string, patch: Partial<Stop>) {
    dayPatch(day.id, { stops: day.stops.map(stop => stop.id === id ? { ...stop, ...patch } : stop) })
  }

  return <div className="form-stack">
    {draft.days.map((day, index) => <section className="editor-day" key={day.id}>
      <div className="editor-row">
        <h3>{messages[locale].day} {index + 1}</h3>
        <OrderControls name={messages[locale].day + ' ' + (index + 1)} index={index} size={draft.days.length}
          copy={copy} move={direction => change({ days: reordered(draft.days, index, direction) })}
          remove={() => change({ days: draft.days.filter(item => item.id !== day.id) })} />
      </div>
      <label className="field">{copy('Day title (optional)', 'Gün başlığı (isteğe bağlı)')}
        <input value={day.title} maxLength={120} onChange={event => dayPatch(day.id, { title: event.target.value })} />
      </label>
      <div className="editor-stops form-stack">
        {day.stops.map((stop, stopIndex) => <section className="editor-stop" key={stop.id}>
          <div className="editor-row">
            <h4>{copy('Stop', 'Durak')} {stopIndex + 1}</h4>
            <OrderControls name={copy('stop ', 'durak ') + (stopIndex + 1)} index={stopIndex} size={day.stops.length} copy={copy}
              move={direction => dayPatch(day.id, { stops: reordered(day.stops, stopIndex, direction) })}
              remove={() => dayPatch(day.id, { stops: day.stops.filter(item => item.id !== stop.id) })} />
          </div>
          <label className="field">{copy('Stop name', 'Durak adı')}<input value={stop.name} maxLength={120}
            onChange={event => stopPatch(day, stop.id, { name: event.target.value })} /></label>
          <div className="form-columns">
            <label className="field">{copy('Category', 'Kategori')}<select value={stop.category} onChange={event => stopPatch(day, stop.id, { category: event.target.value as Stop['category'] })}>
              {categories.map(category => <option key={category} value={category}>{categoryLabel(category, locale)}</option>)}
            </select></label>
            <label className="field">{copy('Visit time', 'Ziyaret saati')}<input type="time" value={stop.time ?? ''}
              onChange={event => stopPatch(day, stop.id, { time: event.target.value || null })} /></label>
          </div>
          <CoordinatesField coordinates={stop.coordinates} copy={copy} update={coordinates => stopPatch(day, stop.id, { coordinates })} />
          <details className="editor-details">
            <summary>{copy('Personal review', 'Kişisel değerlendirme')}</summary>
            <div className="form-stack">
              <label className="field">{copy('Personal notes', 'Kişisel notlar')}<textarea rows={3} maxLength={2000} value={stop.notes}
                onChange={event => stopPatch(day, stop.id, { notes: event.target.value })} /></label>
              <label className="field">{copy('Personal rating (1–10)', 'Kişisel puan (1–10)')}<select value={stop.rating ?? ''}
                onChange={event => stopPatch(day, stop.id, { rating: event.target.value ? Number(event.target.value) : null })}>
                <option value="">{copy('Unrated', 'Puanlanmadı')}</option>
                {Array.from({ length: 10 }, (_, index) => index + 1).map(value => <option key={value} value={value}>{value}</option>)}
              </select></label>
            </div>
          </details>
          <label className="check-field"><input type="checkbox" checked={stop.sensitive} onChange={event => stopPatch(day, stop.id, { sensitive: event.target.checked })} />
            {copy('Keep this stop private', 'Bu durağı gizli tut')}
          </label>
        </section>)}
      </div>
      <button className="button button-outline" type="button" disabled={day.stops.length >= 60} onClick={() => dayPatch(day.id, { stops: [...day.stops, stopTemplate()] })}>
        <Plus size={17} aria-hidden />{copy('Add stop', 'Durak ekle')}
      </button>
    </section>)}
    <button className="button button-outline editor-add-day" type="button" disabled={draft.days.length >= 31}
      onClick={() => change({ days: [...draft.days, { id: crypto.randomUUID(), title: '', stops: [] }] })}>
      <Plus size={17} aria-hidden />{copy('Add day', 'Gün ekle')}
    </button>
  </div>
}

export function ExpenseEditor({ draft, change, locale, copy }: { draft: TripDraft; change: (patch: Partial<TripDraft>) => void; locale: Locale; copy: Copy }) {
  const [category, setCategory] = useState<Expense['category']>('food')
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)

  function addExpense() {
    const amountMinor = parseExpenseMinor(value, draft.currency)
    if (amountMinor === null) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setValue('')
    change({ expenses: [...draft.expenses, { category, amountMinor }] })
  }

  return <div className="form-stack">
    <label className="field">{copy('Currency', 'Para birimi')}
      <select value={draft.currency} disabled={draft.expenses.length > 0}
        onChange={event => change({ currency: event.target.value })}>
        {currencies.map(currency => <option key={currency} value={currency}>{currency}</option>)}
      </select>
      {draft.expenses.length > 0 && <span className="field-note">{copy('Remove the expense entries to change their currency.', 'Para birimini değiştirmek için harcama kayıtlarını kaldır.')}</span>}
    </label>
    {draft.expenses.length > 0 && <ul className="expense-editor-list">
      {draft.expenses.map((expense, index) => <li key={index}>
        <span>{categoryLabel(expense.category, locale)}</span>
        <strong>{money(expense.amountMinor, draft.currency, locale)}</strong>
        <button className="icon-button danger-icon" type="button" onClick={() => change({ expenses: draft.expenses.filter((_, item) => item !== index) })}
          aria-label={copy('Remove expense', 'Harcamayı kaldır') + ' ' + (index + 1)}><Trash2 size={16} aria-hidden /></button>
      </li>)}
    </ul>}
    <div className="form-columns">
      <label className="field">{copy('Expense category', 'Harcama kategorisi')}
        <select value={category} onChange={event => setCategory(event.target.value as Expense['category'])}>
          {expenseCategories.map(item => <option key={item} value={item}>{categoryLabel(item, locale)}</option>)}
        </select>
      </label>
      <label className="field">{copy('Amount', 'Tutar')}
        <input inputMode="decimal" value={value} onChange={event => setValue(event.target.value)} maxLength={14} aria-invalid={invalid}
          onKeyDown={event => { if (event.key === 'Enter' && draft.expenses.length < 100) { event.preventDefault(); addExpense() } }} />
      </label>
    </div>
    {invalid && <p className="error-text" role="alert">{copy('Enter a valid amount in this currency.', 'Bu para biriminde geçerli bir tutar gir.')}</p>}
    <button className="button button-outline editor-add-day" type="button" onClick={addExpense} disabled={draft.expenses.length >= 100}>
      <Plus size={17} aria-hidden />{copy('Add expense', 'Harcama ekle')}
    </button>
    <label className="check-field"><input type="checkbox" checked={draft.shareExpenses} onChange={event => change({ shareExpenses: event.target.checked })} />
      {copy('Share the expense breakdown on the public route', 'Harcama dökümünü herkese açık rotada paylaş')}
    </label>
    <label className="check-field"><input type="checkbox" checked={draft.expensesComplete} onChange={event => change({ expensesComplete: event.target.checked })} />
      {copy('All trip expenses have been recorded', 'Tüm gezi harcamaları kaydedildi')}
    </label>
  </div>
}
