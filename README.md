# TripPath

Don’t just discover places. Discover how people explore them.

TripPath, gezginlerin seyahat rotalarını ve duraklarını yayınlamasını, başka gezginlerin rotalarını keşfetmesini ve bunları kendi planlarına uyarlamasını sağlar.

İlk Faz 1 teslimatı Next.js web uygulamasını, Expo mobil uygulamasını ve NestJS API’yi kapsar. PostgreSQL/PostGIS ve Supabase Auth üzerinde gerçek veriyle çalışır. Yayın kapsamı, test kanıtları ve açık maddeler [Faz 1 görevlerinde](docs/PHASE_1_TASKS.md) ve [yayın kontrol listesinde](docs/RELEASE_CHECKLIST.md) yer alır.

## Yerel geliştirme

Gerekenler Node.js 24 LTS, pnpm 11.25.0, Docker ve Docker Compose.

```sh
pnpm install --frozen-lockfile
pnpm setup:local
docker compose --env-file .env -f infrastructure/compose.yaml up -d --wait
pnpm db:migrate
pnpm build:packages
```

API ve web uygulamasını ayrı terminallerde başlat:

```sh
pnpm dev:api
pnpm dev:web
```

| Servis | Yerel adres |
| --- | --- |
| TripPath web | http://localhost:3000 |
| API | http://127.0.0.1:4000/api/v1 |
| Swagger | http://127.0.0.1:4000/docs |
| Geliştirme e-postaları | http://127.0.0.1:54324 |

Yerel hesap kayıt ve parola sıfırlama bağlantıları Mailpit’e düşer. Migration’lar, Keşfet ekranına TripPath’in Türkiye’den 5 ve diğer ülkelerden 10 hazır gezi planını ekler. Planlar İngilizce ve Türkçe hazırlanmıştır. Durakları ve önerilen saatleri inceleyebilir, oturum açarak planı kaydedebilir veya özel bir taslağa uyarlayabilirsin.

Mobil geliştirme için Expo ortamında `pnpm dev:mobile` çalıştır. Android emülatörü veya fiziksel cihaz kullanıyorsan cihazın erişebileceği API, web ve Auth adreslerini `.env` içindeki `EXPO_PUBLIC_*` değişkenlerinde belirt. İmzalı Android ve iOS doğrulamaları için [Dağıtım](docs/DEPLOYMENT.md) bölümüne bak.

## Doğrulama

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm test:integration
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
pnpm --filter @trippath/mobile export --platform all
```

Entegrasyon ve tarayıcı testleri yerel servisler çalışırken ayrı test hesapları oluşturur ve iş bitiminde bunları temizler. Kurulu Chromium için `TRIPPATH_CHROMIUM_PATH` ile yürütülebilir dosyayı seçebilirsin.

## Proje dizini

| Dizin | İçerik |
| --- | --- |
| `apps/api` | NestJS, REST, gerçek Auth doğrulaması, SQL ve OpenAPI |
| `apps/web` | Next.js App Router, SSR keşif, hesap ve taslak akışları |
| `apps/mobile` | Expo Router, Android/iOS, çevrimdışı şifreli taslak ve gezi planı |
| `packages` | Marka, tema, tipler, doğrulama, yerelleştirme ve API istemcisi |
| `infrastructure` | Yerel servisler, veritabanı migration’ları ve API Docker tanımı |
| `tests` | Birim, API entegrasyon ve Playwright testleri |

Ürün [vizyonu](docs/PRODUCT_VISION.md), [teknik mimari](docs/TECHNICAL_ARCHITECTURE.md), [kararlar](docs/DECISIONS.md) ve [bilinen konular](docs/KNOWN_ISSUES.md) depoda tutulur.
