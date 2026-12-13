export const locales = ['en', 'tr'] as const
export type Locale = (typeof locales)[number]

export const messages = {
  en: {
    explore: 'Explore', saved: 'Saved', signIn: 'Sign in', join: 'Join TripPath', create: 'Create a trip',
    home: 'Home', guide: 'Travel guide', suggestedTimes: 'Stop times are suggested. Check opening hours before you go.', planned: 'Planned', in_progress: 'In progress', completed: 'Completed', loading: 'Loading routes…',
    empty: 'No published routes match your search.', unavailable: 'Routes are temporarily unavailable.',
    retry: 'Try again', search: 'Search routes', searchPlaceholder: 'City, country, or route',
    regionEyebrow: 'THE TRAVEL COMMUNITY', heroFirst: 'See the world', heroSecond: 'through their routes.',
    heroText: 'Browse ready-made itineraries and routes shared by travelers. Pick a plan and make it your own.',
    heroAction: 'Explore routes', location: 'Manarola, Italy', latest: 'Latest routes',
    latestSubtitle: 'Explore a new destination, one stop at a time.', timeline: 'Day-by-day itinerary',
    day: 'Day', remix: 'Make this trip yours', save: 'Save route', unsave: 'Remove from saved', noDays: 'No public stops to show.',
  },
  tr: {
    explore: 'Keşfet', saved: 'Kaydedilenler', signIn: 'Giriş yap', join: 'TripPath’e katıl', create: 'Rota oluştur',
    home: 'Ana sayfa', guide: 'Hazır gezi planı', suggestedTimes: 'Durak saatleri öneridir. Gitmeden önce ziyaret saatlerini kontrol et.', planned: 'Planlandı', in_progress: 'Devam ediyor', completed: 'Tamamlandı', loading: 'Rotalar yükleniyor…',
    empty: 'Aramanla eşleşen yayınlanmış rota yok.', unavailable: 'Rotalara şu anda ulaşılamıyor.',
    retry: 'Tekrar dene', search: 'Rota ara', searchPlaceholder: 'Şehir, ülke veya rota adı',
    regionEyebrow: 'SEYAHAT TOPLULUĞU', heroFirst: 'Dünyayı', heroSecond: 'onların rotalarıyla keşfet.',
    heroText: 'Hazır gezi planlarına ve gezginlerin paylaştığı rotalara göz at. Beğendiğin rotayı kendine uyarla.',
    heroAction: 'Rotaları keşfet', location: 'Manarola, İtalya', latest: 'En yeni rotalar',
    latestSubtitle: 'Yeni bir destinasyonu durak durak keşfet.', timeline: 'Gün gün seyahat rotası',
    day: 'Gün', remix: 'Bu rotayı kendine uyarla', save: 'Rotayı kaydet', unsave: 'Kaydı kaldır', noDays: 'Gösterilecek herkese açık durak yok.',
  },
} as const

export { categoryLabel } from './categories.js'
