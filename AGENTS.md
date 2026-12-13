# TripPath çalışma kuralları

## Mimari

- Aktif kapsam Faz 1. [Görev planı](docs/PHASE_1_TASKS.md), [kararlar](docs/DECISIONS.md) ve [yayın listesi](docs/RELEASE_CHECKLIST.md) değişen işlevleri izler.
- pnpm monorepo içinde NestJS API, Next.js web ve Expo Router mobil uygulaması bulunur. `packages/types`, `packages/validation`, `packages/api-client` ve `packages/localization` platformlar arası sözleşmeleri barındırır.
- PostgreSQL/PostGIS SQL migration’ları `infrastructure/migrations` dizininde sıralıdır. Uygulanan migration’ı düzenlemek yerine sonraki migration’ı ekle. API PostgreSQL’e Drizzle üzerinden bağlanır.
- Marka yapılandırması `packages/config`, tema renkleri `packages/design-tokens` içinde tutulur. Mobil ve web bileşenleri kendi platformunun erişilebilirlik araçlarını kullanır.

## Geliştirme ve test

- Depoyu ve çalışma ağacını incele. Kullanıcı değişikliklerini koru ve bağımsız işleri ayrı commit’lerde tut.
- Güncel ve uyumlu sürümleri kayıt kaynağı ve peer dependencies üzerinden doğrula. `pnpm-lock.yaml` dosyasını değişiklikle birlikte güncelle.
- Yeni davranışı normal giriş noktasından test et. `pnpm typecheck`, `pnpm lint`, `pnpm test` ve ilgili `pnpm test:integration` veya `pnpm test:e2e` komutlarını çalıştır.
- Web veya mobil paket değiştiğinde ilgili üretim build ya da Expo export komutunu çalıştır. Cihaz ve mağaza testlerini yalnızca kanıt varsa işaretle.
- API, veri modeli ve kullanıcı akışları değiştiğinde yürürlükteki dokümanları güncelle.

## Güvenlik ve veri

- Her korunan API isteğinde doğrulanmış kullanıcı kimliğini ve gerekli kapsamı kontrol et. Sahiplik, rol ve görünürlük kararlarını API ve SQL katmanında uygula.
- Kullanıcı veya harici sağlayıcı metnini, konumunu, JWT’yi, e-postayı ve SQL parametrelerini loglara yazma. Ortam değişkenlerini `.env.example` içinde anahtar adı ve yerel örneklerle açıkla.
- Özel taslak, hassas durak, gizli profil, tamamlanmamış gezinin konaklaması ve kaynak görünürlüğü senaryolarını her kamusal veri değişikliğinde doğrula.
- Üretim kodu ve dağıtımlar gerçek içerik ve gerçek servisler üzerinden çalışır. Test verisi yalnızca testin kendi yerel hesaplarıyla üretilir ve temizlenir.
- Sağlayıcı kısıtı, eksik donanım ve mağaza erişimi gibi yayın engellerini açık bırak. Kullanıcı arayüzüne tamamlanmamış kontrol veya boş işlev ekleme.
