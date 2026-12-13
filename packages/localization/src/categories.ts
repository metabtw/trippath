const labels = {
  attraction: ['Attraction', 'Gezilecek yer'],
  museum: ['Museum', 'Müze'],
  restaurant: ['Restaurant', 'Restoran'],
  cafe: ['Café', 'Kafe'],
  hotel: ['Hotel', 'Otel'],
  hostel: ['Hostel', 'Hostel'],
  beach: ['Beach', 'Plaj'],
  nature: ['Nature', 'Doğa'],
  shopping: ['Shopping', 'Alışveriş'],
  transportation: ['Transportation', 'Ulaşım'],
  entertainment: ['Entertainment', 'Eğlence'],
  other: ['Other', 'Diğer'],
  accommodation: ['Accommodation', 'Konaklama'],
  food: ['Food', 'Yeme içme'],
  activities: ['Activities', 'Aktiviteler'],
  entrance_fees: ['Entrance fees', 'Giriş ücretleri'],
} as const

export function categoryLabel(category: keyof typeof labels, locale: 'en' | 'tr') {
  return labels[category][locale === 'tr' ? 1 : 0]
}
