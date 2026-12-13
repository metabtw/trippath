'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Cloud, Eye, Globe, LockKeyhole, MapPin } from 'lucide-react'
import type { OwnedTrip, TripDraft } from '@trippath/types'
import { messages, type Locale } from '@trippath/localization'
import { canShareStop, publishSchema } from '@trippath/validation'
import { persistDraft, publishTrip, type WriteError } from '../app/my-trips/actions'
import { Basics, ExpenseEditor, Itinerary } from './trip-editor-parts'

type State = 'saved' | 'waiting' | 'saving' | WriteError

function useDraft(initial: OwnedTrip) {
  const [draft, setDraft] = useState<TripDraft>(initial)
  const [status, setStatus] = useState<State>('saved')
  const snapshot = useRef<TripDraft>(initial)
  const revision = useRef(0)
  const synced = useRef(0)
  const version = useRef(initial.version)
  const work = useRef<Promise<number | null> | null>(null)

  function change(patch: Partial<TripDraft>) {
    snapshot.current = { ...snapshot.current, ...patch }
    revision.current += 1
    setDraft(snapshot.current)
    setStatus('waiting')
  }

  const flush = useCallback((): Promise<number | null> => {
    if (work.current) return work.current
    if (revision.current === synced.current) return Promise.resolve(version.current)
    work.current = (async () => {
      setStatus('saving')
      while (revision.current > synced.current) {
        const saving = revision.current
        const result = await persistDraft(initial.id, { ...snapshot.current, version: version.current }).catch(() => null)
        if (!result?.ok) {
          setStatus(result?.reason ?? 'unavailable')
          return null
        }
        version.current = result.data.version
        synced.current = saving
      }
      setStatus('saved')
      return version.current
    })().finally(() => { work.current = null })
    return work.current
  }, [initial.id])

  useEffect(() => {
    if (revision.current === synced.current) return
    const timer = setTimeout(() => { void flush() }, 650)
    return () => clearTimeout(timer)
  }, [draft, flush])

  useEffect(() => {
    function guard(event: BeforeUnloadEvent) {
      if (revision.current === synced.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    function saveOnHide() {
      if (document.visibilityState === 'hidden') void flush()
    }
    window.addEventListener('beforeunload', guard)
    document.addEventListener('visibilitychange', saveOnHide)
    return () => {
      window.removeEventListener('beforeunload', guard)
      document.removeEventListener('visibilitychange', saveOnHide)
    }
  }, [flush])

  return { draft, status, change, flush }
}

export function TripEditor({ initial, locale, profileIsPublic }: { initial: OwnedTrip; locale: Locale; profileIsPublic: boolean }) {
  const router = useRouter()
  const { draft, status, change, flush } = useDraft(initial)
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [publishError, setPublishError] = useState<WriteError | null>(null)
  const copy = (en: string, tr: string) => locale === 'tr' ? tr : en
  const steps = [copy('Trip info', 'Gezi bilgisi'), copy('Itinerary', 'Duraklar'), copy('Expenses', 'Harcamalar'), copy('Review & publish', 'Önizle ve yayınla')]
  const states: Record<State, string> = {
    saved: copy('Draft saved', 'Taslak kaydedildi'),
    waiting: copy('Unsaved changes', 'Kaydedilmemiş değişiklikler'),
    saving: copy('Saving draft…', 'Taslak kaydediliyor…'),
    conflict: copy('This draft changed in another session. Reload to continue.', 'Taslak başka bir oturumda değişti. Devam etmek için sayfayı yenile.'),
    invalid: copy('Check your dates, traveler count, and route information.', 'Tarihleri, gezgin sayısını ve rota bilgilerini kontrol et.'),
    unavailable: copy('Couldn’t save your draft. Try again.', 'Taslak kaydedilemedi. Tekrar dene.'),
    session: copy('Sign in again in another tab, then retry saving.', 'Başka bir sekmede yeniden giriş yap, sonra kaydetmeyi dene.'),
  }
  const visible = draft.days.flatMap(day => day.stops).filter(stop => draft.visibility === 'private' || canShareStop(stop, draft.experience === 'completed'))

  async function publish() {
    if (!publishSchema.safeParse(draft).success) {
      setPublishError('invalid')
      return
    }
    setBusy(true)
    setPublishError(null)
    try {
      const version = await flush()
      if (version === null) return
      const result = await publishTrip(initial.id, version)
      if (result.ok) {
        router.replace(draft.visibility === 'public' && profileIsPublic
          ? '/trip/' + encodeURIComponent(result.data.slug)
          : '/my-trips')
      } else {
        setPublishError(result.reason)
      }
    } catch {
      setPublishError('unavailable')
    } finally {
      setBusy(false)
    }
  }

  function goTo(next: number) {
    setStep(next)
    setPublishError(null)
  }

  return <section className="editor-panel">
    <nav className="editor-steps" aria-label={copy('Trip editor steps', 'Rota düzenleme adımları')}>
      {steps.map((name, index) => <button key={name} type="button" disabled={busy} aria-current={step === index ? 'step' : undefined}
        onClick={() => goTo(index)}>{name}</button>)}
    </nav>
    <div className="draft-status" aria-live="polite">
      <Cloud size={17} aria-hidden /><span>{states[status]}</span>
      {(status === 'waiting' || status === 'unavailable' || status === 'session') && <button type="button" className="text-link" onClick={() => void flush()}>
        {copy('Save now', 'Şimdi kaydet')}
      </button>}
    </div>
    <fieldset disabled={busy} className="editor-fields">
      <h2>{steps[step]}</h2>
      {step === 0 && <Basics draft={draft} change={change} locale={locale} copy={copy} />}
      {step === 1 && <Itinerary draft={draft} change={change} locale={locale} copy={copy} />}
      {step === 2 && <ExpenseEditor draft={draft} change={change} locale={locale} copy={copy} />}
      {step === 3 && <div className="form-stack">
        <label className="field">{copy('Trip visibility', 'Rota görünürlüğü')}
          <select value={draft.visibility} onChange={event => change({ visibility: event.target.value as TripDraft['visibility'] })}>
            <option value="private">{copy('Private', 'Özel')}</option><option value="public">{copy('Public', 'Herkese açık')}</option>
          </select>
        </label>
        <div className="form-notice">
          {draft.visibility === 'private' ? <LockKeyhole size={19} aria-hidden /> : <Globe size={19} aria-hidden />}
          <p>{draft.visibility === 'private'
            ? copy('Only you can see this route.', 'Bu rotayı yalnızca sen görebilirsin.')
            : copy('Public trips are visible to anyone with the link when your profile is public. Keep home addresses and live locations out of your public titles, notes, and descriptions. Accommodation stops and travel dates stay hidden until the trip is completed.', 'Profilin herkese açıksa bağlantıyı bilen herkes rotanı görebilir. Ev adreslerini ve canlı konumlarını herkese açık başlık, not ve açıklamalara ekleme. Konaklama durakları ve seyahat tarihleri gezi tamamlanana dek gizli kalır.')}</p>
        </div>
        <div className="editor-preview">
          <span className="location-line"><Eye size={17} aria-hidden />{copy('Preview', 'Önizleme')}</span>
          <h3>{draft.title || copy('Untitled trip', 'Adsız rota')}</h3>
          <p>{[draft.city, draft.country].filter(Boolean).join(', ')}</p>
          <p>{messages[locale][draft.experience]} · {visible.length} {copy('stops', 'durak')}</p>
          {visible.length > 0 && <ul>{visible.map(stop => <li key={stop.id}><MapPin size={14} aria-hidden />{stop.name || copy('Unnamed stop', 'Adsız durak')}</li>)}</ul>}
        </div>
        {publishError && <p className="error-text" role="alert">{publishError === 'invalid'
          ? copy('Add a title, city, country, and at least one visible stop. Give every stop a name.', 'Başlık, şehir, ülke ve en az bir görünür durak ekle. Her durağa bir ad ver.')
          : states[publishError]}</p>}
      </div>}
      <div className="editor-nav">
        {step > 0 && <button type="button" className="button button-quiet" onClick={() => goTo(step - 1)}><ArrowLeft size={17} aria-hidden />{copy('Back', 'Geri')}</button>}
        {step < steps.length - 1
          ? <button type="button" className="button" onClick={() => goTo(step + 1)}>{copy('Continue', 'Devam et')}<ArrowRight size={17} aria-hidden /></button>
          : <button type="button" className="button" onClick={() => void publish()}>{busy ? copy('Publishing…', 'Yayınlanıyor…') : copy('Publish trip', 'Rotayı yayınla')}</button>}
      </div>
    </fieldset>
  </section>
}
