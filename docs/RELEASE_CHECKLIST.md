# Faz 1 yayın kontrol listesi

V1.0, doğrulama kanıtı ve üretim yapılandırması tamamlanan maddelerle işaretlenir. İlk teslimat geliştirme ve test kapsamındadır.

## Doğrulanacak ürün işlevleri

- [x] PostgreSQL/PostGIS migration, yerel Auth ve gerçek veriyle çalışan API
- [x] Web rota yazma, kaydetme, yayınlama ve Route Remix çekirdeği
- [x] Gizli taslak, gizli profil ve tamamlanmamış konaklama erişimine karşı API testleri
- [x] API üzerinden Travel Mode ziyaret, atlama, gün ve gezi tamamlama
- [x] Next.js üretim derlemesi ve e-posta doğrulamalı Playwright akışları
- [x] Android ve iOS JavaScript ve asset export
- [ ] Apple ve Google Sign-In, yönetilen e-posta teslimi, tamamlanmış onboarding
- [ ] Fotoğraf ve EXIF, restoran/otel ayrıntıları, gerçek mekân sağlayıcısı ve mobil harita
- [ ] Travel Mode cihaz ve çevrimdışı yaşam döngüsü testi
- [ ] Sosyal etkileşim, bildirim, koleksiyon, engelleme ve moderasyon
- [ ] Gerçek cihazda video render, MP4 dışa aktarım ve paylaşım
- [ ] Mağaza satın alma ve restore, iade ve backend entitlement kontrolü
- [ ] Admin paneli, audit, gerçek analitik metrikleri
- [ ] Hesap silme ve veri dışa aktarımı, özel medya ve admin yetki testleri

## Dağıtım ve mağaza

- [ ] Ayrı Vercel preview/production projesi, HTTPS kanonik alan ve API host
- [ ] Managed PostgreSQL, least-privilege runtime rolü, backup ve restore tatbikatı
- [ ] Cloudflare R2/S3, CDN, Redis, lisanslı harita ve mekân verisi
- [ ] Android production imzalı build ve Google Play test kanalı
- [ ] iOS production imzalı build, fiziksel cihaz ve TestFlight
- [ ] Mağaza IAP sandbox ürünleri, imza ve webhook erişimleri
- [ ] Crash reporting, izinli analitik, maliyet ve altyapı izleme
- [ ] Kurulum ve cihaz referanslarıyla performans ve güvenlik testi
- [ ] EN/TR çevirilerin tam kapsamı ve mağaza metinleri
- [ ] Privacy Policy, Terms, Community Guidelines, Support ve sorumlu iletişim bilgileri
- [ ] İkon ve splash için mağaza kontrolü, ekran görüntüleri ve açıklamalar
- [ ] Harita ve medya lisans kaydı, universal links/App Links, mağaza güncel kriterleri
- [ ] Beta geri bildirimi ve kritik/yüksek öncelikli hata kapanışı

Yönetilen hizmetler, gerçek mağaza erişimi, lisanslı servis anahtarları ve beta cihazları paylaşılana dek ilgili üretim kutuları açık kalır.
