import { useState } from 'react'
import { View } from 'react-native'
import { randomUUID } from 'expo-crypto'
import type { Expense, OwnedTrip, Stop, TripDay } from '@trippath/types'
import { categoryLabel } from '@trippath/localization'
import { categories, expenseCategories, parseExpenseMinor } from '@trippath/validation'
import { useMobile } from '../lib/provider'
import { Body, Button, Field, Heading, Panel, styles } from './ui'
import { routeMoney } from './routes'

type Patch = (patch: Partial<OwnedTrip>) => void

export function DraftBasics({ trip, patch }: { trip: OwnedTrip; patch: Patch }) {
  const { copy, text } = useMobile()
  return <Panel>
    <Field label={copy('Trip name', 'Rota adı')} value={trip.title} maxLength={120} onChangeText={title => patch({ title })} />
    <Field label={copy('Description', 'Açıklama')} value={trip.description} maxLength={8000} onChangeText={description => patch({ description })} multiline />
    <Field label={copy('Country', 'Ülke')} value={trip.country} maxLength={80} onChangeText={country => patch({ country })} />
    <Field label={copy('City', 'Şehir')} value={trip.city} maxLength={80} onChangeText={city => patch({ city })} />
    <Field label={copy('Start date (YYYY-MM-DD)', 'Başlangıç (YYYY-AA-GG)')} value={trip.startDate ?? ''} maxLength={10}
      onChangeText={startDate => patch({ startDate: startDate || null })} />
    <Field label={copy('End date (YYYY-MM-DD)', 'Bitiş (YYYY-AA-GG)')} value={trip.endDate ?? ''} maxLength={10}
      onChangeText={endDate => patch({ endDate: endDate || null })} />
    <Field label={copy('Number of travelers', 'Gezgin sayısı')} value={String(trip.travelers)} keyboardType="number-pad" maxLength={3}
      onChangeText={value => patch({ travelers: Number(value) || 1 })} />
    <Heading>{copy('Experience status', 'Deneyim durumu')}</Heading>
    <View style={styles.row}>
      {(['planned', 'in_progress', 'completed'] as const).map(experience => <Button key={experience} label={text[experience]} selected={trip.experience === experience}
        onPress={() => patch({ experience })} kind={trip.experience === experience ? 'primary' : 'outline'} />)}
    </View>
  </Panel>
}

function shifted<T>(values: T[], index: number) {
  if (index < 1) return values
  const result = [...values]
  result[index - 1] = values[index]
  result[index] = values[index - 1]
  return result
}

function StopFields({ stop, position, edit, remove, move }: {
  stop: Stop
  position: number
  edit: (patch: Partial<Stop>) => void
  remove: () => void
  move: () => void
}) {
  const { copy, locale } = useMobile()
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [coordinates, setCoordinates] = useState(stop.coordinates ? stop.coordinates.latitude + ', ' + stop.coordinates.longitude : '')
  const [badLocation, setBadLocation] = useState(false)
  function saveLocation() {
    if (!coordinates.trim()) {
      setBadLocation(false)
      if (stop.coordinates) edit({ coordinates: null })
      return
    }
    const pieces = coordinates.split(',').map(value => value.trim())
    const [latitude, longitude] = pieces.map(Number)
    if (pieces.length !== 2 || pieces.some(value => !/^-?\d+(\.\d+)?$/.test(value))
      || !(latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180)) {
      setBadLocation(true)
    } else {
      setBadLocation(false)
      edit({ coordinates: { latitude, longitude } })
    }
  }
  return <Panel>
    <Heading>{copy('Stop', 'Durak')} {position + 1}</Heading>
    <Field label={copy('Stop name', 'Durak adı')} value={stop.name} maxLength={120} onChangeText={name => edit({ name })} />
    <Button label={copy('Category', 'Kategori') + ' · ' + categoryLabel(stop.category, locale)} kind="outline" icon="chevron-down"
      onPress={() => setCategoriesOpen(!categoriesOpen)} />
    {categoriesOpen && <View style={styles.row}>
      {categories.map(category => <Button key={category} label={categoryLabel(category, locale)} kind="outline" onPress={() => {
        edit({ category })
        setCategoriesOpen(false)
      }} />)}
    </View>}
    <Field label={copy('Visit time (HH:MM)', 'Ziyaret saati (SS:DD)')} value={stop.time ?? ''} maxLength={5}
      onChangeText={time => edit({ time: time || null })} />
    <Field label={copy('Latitude, longitude (optional)', 'Enlem, boylam (isteğe bağlı)')} value={coordinates} maxLength={60}
      onChangeText={setCoordinates} onBlur={saveLocation} placeholder="41.01, 28.97" />
    {badLocation && <Body error>{copy('Enter two coordinates separated by a comma.', 'Virgülle ayrılmış iki koordinat gir.')}</Body>}
    <Button label={copy('Personal review', 'Kişisel değerlendirme')} kind="plain" onPress={() => setReviewOpen(!reviewOpen)} />
    {reviewOpen && <>
      <Field label={copy('Personal notes', 'Kişisel notlar')} value={stop.notes} onChangeText={notes => edit({ notes })} maxLength={2000} multiline />
      <Field label={copy('Personal rating (1–10)', 'Kişisel puan (1–10)')} value={stop.rating === null ? '' : String(stop.rating)}
        onChangeText={value => edit({ rating: value ? Number(value) || null : null })} maxLength={2} keyboardType="number-pad" />
    </>}
    <Button label={stop.sensitive ? copy('Stop is private', 'Durak gizli') : copy('Keep this stop private', 'Bu durağı gizli tut')}
      kind={stop.sensitive ? 'primary' : 'outline'} selected={stop.sensitive} icon="lock-closed-outline" onPress={() => edit({ sensitive: !stop.sensitive })} />
    <View style={styles.row}>
      {position > 0 && <Button label={copy('Move stop up', 'Durağı yukarı taşı')} kind="plain" icon="arrow-up" onPress={move} />}
      <Button label={copy('Remove stop', 'Durağı kaldır')} kind="plain" icon="trash-outline" onPress={remove} />
    </View>
  </Panel>
}

export function DraftDays({ trip, patch }: { trip: OwnedTrip; patch: Patch }) {
  const { copy, text } = useMobile()
  function edit(dayId: string, updates: Partial<TripDay>) {
    patch({ days: trip.days.map(day => day.id === dayId ? { ...day, ...updates } : day) })
  }
  return <View style={styles.section}>
    {trip.days.map((day, index) => <Panel key={day.id}>
      <Heading>{text.day} {index + 1}</Heading>
      <Field label={copy('Day title (optional)', 'Gün başlığı (isteğe bağlı)')} value={day.title} maxLength={120} onChangeText={title => edit(day.id, { title })} />
      {day.stops.map((stop, position) => <StopFields key={stop.id} stop={stop} position={position}
        edit={updates => edit(day.id, { stops: day.stops.map(item => item.id === stop.id ? { ...item, ...updates } : item) })}
        move={() => edit(day.id, { stops: shifted(day.stops, position) })}
        remove={() => edit(day.id, { stops: day.stops.filter(item => item.id !== stop.id) })} />)}
      <Button label={copy('Add stop', 'Durak ekle')} icon="add" kind="outline" disabled={day.stops.length >= 60} onPress={() => edit(day.id, { stops: [
        ...day.stops,
        { id: randomUUID(), name: '', time: null, category: 'attraction', coordinates: null, notes: '', rating: null, sensitive: false },
      ] })} />
      <View style={styles.row}>
        {index > 0 && <Button label={copy('Move day up', 'Günü yukarı taşı')} kind="plain" icon="arrow-up" onPress={() => patch({ days: shifted(trip.days, index) })} />}
        <Button label={copy('Remove day', 'Günü kaldır')} kind="plain" onPress={() => patch({ days: trip.days.filter(item => item.id !== day.id) })} />
      </View>
    </Panel>)}
    <Button label={copy('Add day', 'Gün ekle')} icon="add" kind="outline" disabled={trip.days.length >= 31}
      onPress={() => patch({ days: [...trip.days, { id: randomUUID(), title: '', stops: [] }] })} />
  </View>
}

export function DraftExpenses({ trip, patch }: { trip: OwnedTrip; patch: Patch }) {
  const { locale, copy } = useMobile()
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<Expense['category']>('food')
  const [error, setError] = useState(false)

  function add() {
    const amountMinor = parseExpenseMinor(amount, trip.currency)
    setError(amountMinor === null)
    if (amountMinor === null) return
    patch({ expenses: [...trip.expenses, { category, amountMinor }] })
    setAmount('')
  }

  return <Panel>
    <Field label={copy('Currency code', 'Para birimi kodu')} value={trip.currency} onChangeText={value => patch({ currency: value.toUpperCase() })}
      autoCapitalize="characters" maxLength={3} editable={!trip.expenses.length} />
    {trip.expenses.map((expense, index) => <View key={index} style={styles.row}>
      <Body>{categoryLabel(expense.category, locale)} · {routeMoney(expense.amountMinor, trip.currency, locale)}</Body>
      <Button label={copy('Remove', 'Kaldır')} kind="plain" icon="trash-outline" onPress={() => patch({
        expenses: trip.expenses.filter((_, item) => item !== index),
      })} />
    </View>)}
    <View style={styles.row}>
      {expenseCategories.map(item => <Button key={item} label={categoryLabel(item, locale)}
        onPress={() => setCategory(item)} kind={category === item ? 'primary' : 'outline'} selected={category === item} />)}
    </View>
    <Field label={copy('Amount', 'Tutar')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" maxLength={14} />
    {error && <Body error>{copy('Enter a supported currency and a valid amount.', 'Desteklenen bir para birimi ve geçerli bir tutar gir.')}</Body>}
    <Button label={copy('Add expense', 'Harcama ekle')} icon="add" kind="outline" disabled={trip.expenses.length >= 100} onPress={add} />
    <Button label={trip.shareExpenses ? copy('Expenses shared', 'Harcamalar paylaşılıyor') : copy('Share expenses', 'Harcamaları paylaş')}
      selected={trip.shareExpenses} kind={trip.shareExpenses ? 'primary' : 'outline'} onPress={() => patch({ shareExpenses: !trip.shareExpenses })} />
    <Button label={copy('All expenses recorded', 'Tüm harcamalar kaydedildi')} selected={trip.expensesComplete}
      kind={trip.expensesComplete ? 'primary' : 'outline'} onPress={() => patch({ expensesComplete: !trip.expensesComplete })} />
  </Panel>
}
