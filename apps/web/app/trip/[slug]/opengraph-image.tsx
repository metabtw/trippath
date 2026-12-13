import { ImageResponse } from 'next/og'
import { brand } from '@trippath/config'
import { colors } from '@trippath/design-tokens'
import { publicTrip } from '../../../lib/data'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const dynamic = 'force-dynamic'

export default async function OpenGraph({ params }: { params: Promise<{ slug: string }> }) {
  const trip = await publicTrip((await params).slug)
  const title = Array.from(trip.title)
  return new ImageResponse(
    <div style={{ display: 'flex', alignItems: 'flex-start', flexDirection: 'column', justifyContent: 'space-between',
      width: '100%', height: '100%', padding: 64, background: colors.background, color: colors.text }}>
      <div style={{ display: 'flex', alignItems: 'center', borderRadius: 22, background: colors.primary, color: '#fff',
        padding: '14px 26px', fontSize: 32, fontWeight: 700 }}>{brand.name}</div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ color: colors.primary, fontSize: 38 }}>{trip.city}, {trip.country}</span>
        <span style={{ fontSize: title.length > 54 ? 60 : 78, lineHeight: 1.13, fontWeight: 700 }}>{title.length > 100 ? title.slice(0, 100).join('') + '…' : trip.title}</span>
      </div>
      <span style={{ fontSize: 26, color: colors.textSecondary }}>{trip.author?.displayName ?? brand.name}</span>
    </div>,
    { ...size, headers: { 'Cache-Control': 'no-store' } },
  )
}
