# Dağıtım

## Yerel

`pnpm setup:local` yerel bir JWT imza sırrı üretir. `infrastructure/compose.yaml` PostGIS, e-posta doğrulaması yapan GoTrue, yerel Auth ağ geçidi ve Mailpit çalıştırır. Bunlar yerel kullanıcı geliştirme servisleridir. Kurulum ve komutlar [README](../README.md) içindedir.

## Web ve API

Web’i Vercel’de monorepo kökünden kur. Proje dizini `apps/web`. Kuruluma kökteki workspace’i dahil et ve ortak paketleri web build’den önce derle. Web uygulaması `TRIPPATH_API_URL`, `TRIPPATH_SITE_URL`, `SUPABASE_URL` ve `SUPABASE_PUBLISHABLE_KEY` ortam değişkenlerini kullanır. `TRIPPATH_INDEXABLE=true` yalnızca kanonik HTTPS alanında etkinleştirilir. Lisanslı ve istemciye açık MapLibre stil URL’si için `TRIPPATH_PUBLIC_MAP_STYLE_URL` kullanılabilir.

API image `docker build -f infrastructure/api.Dockerfile -t trippath-api .` ile oluşturulur. Çalıştırmadan önce yönetilen PostgreSQL’de PostGIS ve migration’ları etkinleştir. Başlatma değişkenleri `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `API_HOST` ve `API_PORT`. TLS reverse proxy, güvenli ağ ve az yetkili uygulama DB rolü barındırma ortamında yapılandırılır.

Supabase Auth için web URL’si, gönderici alanı ve e-posta şablonları ortamda tanımlanır. Doğrulama şablonu kullanıcıyı `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`, parola sıfırlama şablonu aynı yolun `type=recovery` sürümüne yönlendirir. Yönetilen SMTP teslimi ve OAuth App ID/redirect yapılandırmaları yayın kontrolleridir.

## Mobil

`EXPO_PUBLIC_TRIPPATH_API_URL`, `EXPO_PUBLIC_TRIPPATH_SITE_URL`, `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` mobil derlemede sağlanır. Bunlar istemciye açıktır. Mobilde Supabase gizli anahtarı kullanılmaz. Android emülatörü için sunucular emülatör tarafından erişilebilir bir ada bağlanır. Bir fiziksel cihazda doğrulama için HTTPS test ortamı kullanılır.

Expo export, Android/iOS JavaScript ve asset paketlerini doğrular. `apps/mobile/eas.json` dahili test ve mağaza dağıtımı için derleme profillerini tanımlar. Paket kimliklerini, EAS kimlik bilgilerini, uygulama imzasını, iOS universal link ve Android App Link dosyalarını, Play/App Store test dağıtımını ve cihaz testlerini mağaza erişimiyle doğrula.

## Operasyon

CI typecheck, lint, unit, gerçek Auth/PostGIS entegrasyonu, tarayıcı testleri, mobil paketleme ve API image işlemlerini çalıştırır. Üretim açılmadan önce Sentry, izinli analitik, nesne depolama ve medya işleme, uptime/error SLO, PostGIS backup ve restore denemesi, rollback planı ve ayrı preview/production projeleri tamamlanır.
