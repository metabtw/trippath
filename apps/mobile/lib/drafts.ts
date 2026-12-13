import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { ApiError } from '@trippath/api-client'
import type { OwnedTrip } from '@trippath/types'
import { draftSchema } from '@trippath/validation'
import { connectionFailed, member } from './data'
import { cacheDraft, cachedDraft } from './offline'

export async function loadDraft(user: string, id: string) {
  const local = await cachedDraft(user, id)
  try {
    const trip = await member<OwnedTrip>('/me/trips/' + id)
    if (local?.dirty) {
      return { ...local, conflict: local.trip.version !== trip.version || trip.publication !== 'draft' }
    }
    await cacheDraft(user, { trip, dirty: false }).catch(() => {})
    return { trip, dirty: false, conflict: false }
  } catch (error) {
    if (!local || !connectionFailed(error)) throw error
    return { ...local, conflict: false }
  }
}

type SaveState = 'saved' | 'waiting' | 'device' | 'invalid' | 'conflict' | 'error'

export function useDraftStore(user: string, initial: { trip: OwnedTrip; dirty: boolean; conflict: boolean }) {
  const [trip, setTrip] = useState(initial.trip)
  const [status, setStatus] = useState<SaveState>(initial.conflict ? 'conflict' : initial.dirty ? 'device' : 'saved')
  const snapshot = useRef(initial.trip)
  const revision = useRef(initial.dirty ? 1 : 0)
  const persisted = useRef(0)
  const conflict = useRef(initial.conflict)
  const working = useRef<Promise<number | null> | null>(null)

  function change(patch: Partial<OwnedTrip>) {
    snapshot.current = { ...snapshot.current, ...patch }
    revision.current += 1
    setTrip(snapshot.current)
    setStatus(conflict.current ? 'conflict' : 'waiting')
  }

  const flush = useCallback((): Promise<number | null> => {
    if (working.current) return working.current
    if (revision.current === persisted.current) return Promise.resolve(snapshot.current.version)
    working.current = (async () => {
      while (revision.current > persisted.current) {
        const current = snapshot.current
        const generation = revision.current
        const cached = await cacheDraft(user, { trip: current, dirty: true }).then(() => true, () => false)
        if (conflict.current) return null
        const input = draftSchema.safeParse(current)
        if (!input.success) {
          setStatus('invalid')
          return null
        }
        try {
          const result = await member<{ version: number }>('/me/trips/' + current.id, {
            method: 'PUT', body: JSON.stringify(input.data),
          })
          persisted.current = generation
          snapshot.current = { ...snapshot.current, version: result.version }
          await cacheDraft(user, { trip: snapshot.current, dirty: revision.current > generation }).catch(() => {})
        } catch (error) {
          if (error instanceof ApiError && error.status === 409) {
            conflict.current = true
            setStatus('conflict')
          } else {
            setStatus(cached ? 'device' : 'error')
          }
          return null
        }
      }
      setStatus('saved')
      return snapshot.current.version
    })().finally(() => { working.current = null })
    return working.current
  }, [user])

  useEffect(() => {
    if (revision.current === persisted.current) return
    const timer = setTimeout(() => { void flush() }, 450)
    return () => clearTimeout(timer)
  }, [trip, flush])

  useEffect(() => {
    const listener = AppState.addEventListener('change', state => { if (state !== 'active') void flush() })
    return () => { listener.remove(); void flush() }
  }, [flush])

  return { trip, status, change, flush }
}
