# Test planı

## Mevcut otomasyon

| Komut | Doğrulama alanı |
| --- | --- |
| `pnpm typecheck` | Ortak paketler, NestJS, Next.js ve Expo strict TypeScript |
| `pnpm lint` | Depo kuralları ve statik hatalar |
| `pnpm audit --prod` | Kilitli üretim bağımlılıklarının güncel güvenlik bildirimi taraması |
| `pnpm test` | Bütçe, para birimi, slug, taslak ve kamusal görünürlük kuralları |
| `pnpm test:integration` | Yerel GoTrue ve Mailpit ile doğrulanmış kullanıcılar, PostGIS durakları, draft/publish, işlem çakışması, yetkisiz istek, cursor, kaynak ve Travel Mode |
| `pnpm test:e2e` | Gerçek web kaydı ve e-posta, profil, taslak, harcama, yayınlama, ikinci kullanıcının keşfi ve uyarlaması, EN/TR |
| `pnpm build` | NestJS üretim derlemesi ve Next.js üretim build |
| Expo export | iOS ve Android JavaScript ve asset paketleri |

Fixture’lar yalnızca yerel servislerde çalışır. Test e-postaları benzersizdir. Açılan hesaplar ve seyahatleri test sonunda silinir.

## Yayın testleri

- Mobil cihaz uçtan uca senaryosu kayıt ve profil, fotoğraf/durak, restoran/otel, masraflar, yayın, keşif, kaydetme, uyarlama, Travel Mode, video ve paylaşım, satın alma/restore, rapor, engelleme ve hesap silmeyi kapsar.
- Güvenlik senaryoları özel medya, gizli konaklama, taslak erişimi, admin rolü ve faturalandırma imzaları için negatif testler içerir.
- Referans cihaz olarak Android Pixel 7a ve iOS iPhone 12 önerilir. Cold start, akış ilk sayfa, kaydırma, taslak kaydı, harita etkileşimi, video export süresi ve düşük bant genişliği ölçülür.
- Harita lisansı, yedekten dönme, e-posta teslimi, crash ve Beta senaryoları [yayın kontrol listesinde](RELEASE_CHECKLIST.md) ayrı kayıt edilir.
