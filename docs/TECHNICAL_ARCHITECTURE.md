# Teknik mimari

```mermaid
flowchart LR
  Browser --> Web[Next.js]
  Mobile[Expo iOS ve Android] --> API[NestJS REST]
  Web --> API
  Web --> Auth[Supabase Auth]
  Mobile --> Auth
  API --> Auth
  API --> DB[(PostgreSQL / PostGIS)]
  Mobile --> Device[Şifreli yerel taslak ve seyahat planı]
```

Web form işlemleri Next.js sunucusundan JWT ile API’ye iletilir. Mobil uygulama aynı REST sözleşmesini kullanır. API korunan isteklerde Supabase Auth üzerinden doğrulanmış kullanıcı kimliğini alır, kaynak sahipliğini PostgreSQL koşullarında doğrular. Supabase Data API uygulama verisinin taşıma katmanı olarak kullanılmaz.

Kamusal sayfalar dinamik SSR ile görünürlüğü istek anında okur. Yayınlanmış rota listesi `published_at, id` cursor’ı ve tam metin araması kullanır. Bir taslağın üst bilgisi, günleri, durakları ve harcamaları tek transaction ile güncellenir. Versiyon alanı eşzamanlı değişiklikleri tespit eder.

Konum alanı WGS84 PostGIS geography point. Web MapLibre, yapılandırılmış lisanslı harita stilini kullanır. Yakınlık, adres/mekân arama ve yönlendirme için ayrı sağlayıcı sınırları bir sonraki uygulama işidir. Bugünkü yönlendirme, kayıtlı koordinatlar üzerinden harici navigasyona gider.

Planlanan büyüme bileşenleri `apps/worker` içinde kuyruktan video işleme ve `apps/admin` içinde rol tabanlı moderasyon arayüzüdür. Video, medya ve faturalandırma entegrasyonlarının planları [Faz 1 görevlerinde](PHASE_1_TASKS.md) yer alır.
