import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto'
import { Directory, File, Paths } from 'expo-file-system'
import * as SecureStore from 'expo-secure-store'
import { Buffer } from 'buffer'
import type { OwnedTrip, TripProgress } from '@trippath/types'

type Draft = { trip: OwnedTrip; dirty: boolean }
export type TravelSnapshot = Pick<OwnedTrip, 'id' | 'title' | 'days' | 'experience' | 'publication' | 'startDate'> & {
  progress: TripProgress
}

const keys = new Map<string, Promise<AESEncryptionKey>>()
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function location(userId: string, kind: 'draft' | 'travel', tripId: string) {
  if (!idPattern.test(userId) || !idPattern.test(tripId)) throw new Error('Invalid local route ID')
  const directory = new Directory(Paths.document, 'trippath-' + userId)
  return { directory, file: new File(directory, kind + '-' + tripId + '.sealed') }
}

function keyFor(userId: string) {
  const current = keys.get(userId)
  if (current) return current
  const key = (async () => {
    const name = 'trippath.offline.' + userId
    const stored = await SecureStore.getItemAsync(name)
    if (stored) return AESEncryptionKey.import(stored, 'base64')
    const next = await AESEncryptionKey.generate()
    await SecureStore.setItemAsync(name, await next.encoded('base64'), {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    })
    return next
  })().catch(error => {
    keys.delete(userId)
    throw error
  })
  keys.set(userId, key)
  return key
}

async function write<T>(userId: string, type: 'draft' | 'travel', id: string, value: T) {
  const { directory, file } = location(userId, type, id)
  const key = await keyFor(userId)
  const sealed = await aesEncryptAsync(Buffer.from(JSON.stringify(value), 'utf8'), key)
  const encoded = await sealed.combined('base64')
  if (!keys.has(userId)) throw new Error('Offline cache was cleared')
  directory.create({ idempotent: true, intermediates: true })
  const temporary = new File(directory, file.name + '.tmp')
  temporary.create({ overwrite: true })
  try {
    await temporary.write(encoded)
    await temporary.move(file, { overwrite: true })
  } finally {
    // Relocate updates the File object's URI. Clean up only the temporary pathname.
    const leftover = new File(directory, file.name + '.tmp')
    if (leftover.exists) leftover.delete()
  }
}

async function read<T>(userId: string, type: 'draft' | 'travel', id: string): Promise<T | null> {
  try {
    const { file } = location(userId, type, id)
    if (!file.exists) return null
    const key = await keyFor(userId)
    const sealed = AESSealedData.fromCombined(await file.text())
    const plain = await aesDecryptAsync(sealed, key)
    return JSON.parse(Buffer.from(plain).toString('utf8')) as T
  } catch {
    return null
  }
}

export const cachedDraft = (user: string, id: string) => read<Draft>(user, 'draft', id)
export const cacheDraft = (user: string, value: Draft) => write(user, 'draft', value.trip.id, value)
export const cachedTravel = (user: string, id: string) => read<TravelSnapshot>(user, 'travel', id)
export const cacheTravel = (user: string, value: TravelSnapshot) => write(user, 'travel', value.id, value)

export async function cachedRoutes(userId: string) {
  if (!idPattern.test(userId)) return []
  const directory = new Directory(Paths.document, 'trippath-' + userId)
  if (!directory.exists) return []
  const ids = new Set<string>()
  for (const file of directory.list()) {
    if (!(file instanceof File)) continue
    const match = file.name.match(/^(?:draft|travel)-([0-9a-f-]{36})\.sealed$/i)
    if (match && idPattern.test(match[1])) ids.add(match[1])
  }

  const entries = await Promise.all([...ids].map(async id => {
    const [draft, travel] = await Promise.all([cachedDraft(userId, id), cachedTravel(userId, id)])
    if (!draft && !travel) return null
    return { id, title: draft?.trip.title ?? travel?.title ?? '', canEdit: Boolean(draft), canTravel: Boolean(travel) }
  }))
  return entries.filter(entry => entry !== null)
}

export async function clearOffline(userId: string) {
  if (!idPattern.test(userId)) return
  const opening = keys.get(userId)
  keys.delete(userId)
  await opening?.catch(() => {})
  await SecureStore.deleteItemAsync('trippath.offline.' + userId)
  const directory = new Directory(Paths.document, 'trippath-' + userId)
  if (directory.exists) directory.delete()
}
