# Faz 1 görev planı

Görevler milestone sırasını izler. **Hazır** ilk teslimatta çalışan kapsama, **Kısmi** daha geniş kabul yükümlülüğü açık olan çalışan özelliğe, **Açık** planlanan işe karşılık gelir.

| İş | Açıklama | Bağımlılık | Kabul ölçütü | Test senaryosu | Durum |
| --- | --- | --- | --- | --- | --- |
| 1.1 | Depo, pnpm workspace ve strict tipler | GitHub | Her platform aynı sözleşme paketlerini derler | Temiz kurulum, typecheck | Hazır |
| 1.2 | PostGIS şeması, migration, test verisi izolasyonu | 1.1, Docker | Boş DB başlar, migration tekrar çalışır, PostGIS sorgulanır | Migration ve API entegrasyonu | Hazır |
| 1.3 | E-posta, parola, onay, profil | 1.2, Auth ve SMTP | Onaylı kullanıcı yazabilir, parola sıfırlayabilir | Mailpit kayıt/verify ve tarayıcı oturumu | Hazır |
| 1.4 | Apple/Google OAuth ve onboarding | 1.3, uygulama kimlikleri | Mobil ikisiyle giriş, isteğe bağlı stil ve grup, profil atlama | iOS/Android sandbox OAuth, kimlik bağlama | Açık |
| 1.5 | Ortak marka ve tema, EN/TR, CI | 1.1 | Ortak token, tek komutlu lint/test ve GitHub CI | CI, dil ve dark mode kontrolleri | Kısmi |
| 2.1 | Trip/day/stop ve özel taslak | 1.2, 1.3 | Kalıcı sıra, sahiplik, taslak ve yayın, aynı versiyona karşı tek yazma | API update yarışı, ikinci kullanıcı 404 | Hazır |
| 2.2 | Harcama, kişisel puan ve gizlilik | 2.1 | Küçük para birimi, bütçe tercihi, korumalı duraklar, restoran ve otel ayrıntıları | Yuvarlama, tam/kısmi, gizli konaklama, özel puanlar | Kısmi |
| 2.3 | Medya ve EXIF | 2.1, R2/S3 | Sahiplikli presigned upload, MIME ve boyut, temiz EXIF, küçük görsel, onaylanan durak önerisi | Sahte MIME ve yetkisiz medya, upload retry, cihaz izinleri | Açık |
| 2.4 | Geocoding, Places, Directions | 1.2, lisanslı servis | Mekân arama ve sağlayıcı izinleri, mekan detayında rota ilişkisi | Gerçek sağlayıcı, yönlendirme ve rate limit | Açık |
| 2.5 | Rota modeli ayrıntıları | 2.1, 2.2, 2.4 | Grup, çoklu şehir, zaman dilimi, mesafe ve ulaşım, konaklama ve Final Experience | Dönüşen tarih ve birimler, yer/rota FK | Açık |
| 3.1 | Mobil Home, Explore ve Trip Detail | 2.1, 2.2 | Gerçek liste, rota ve filtreler, harita/rozet, boş ve hata durumları | Sekmeler, arama, özel rota yokluğu | Kısmi |
| 3.2 | Mobil editör ve cihaz taslağı | 2.1, 2.3 | Fotoğraflı oluşturma, yeniden sıralama, çevrimdışı taslak, senkronizasyon | Uygulama kapat/aç, ağ kesintisi ve çakışma | Kısmi |
| 3.3 | Travel Mode | 2.1, 3.2 | Önceden açılmış plan çevrimdışı okunur, ziyaret ve atlama, gün ve gezi tamamlama | Başka kullanıcı erişemez, ziyaret+atlama+tamamlama ve yeniden yayın | Kısmi |
| 3.4 | Global keşif ve harita filtreleri | 2.4, 3.1, kur kaynağı | Liste/harita geçişi, tüm filtreler/sıralama ve oran tarihçesi | Düşük bütçe, farklı döviz, mesafe ve harita | Açık |
| 4.1 | Kaydet ve Route Remix | 2.1, 3.1 | Kaynak erişimi korunur, ayrı özel Planned kopya ve deneyim sıfırlama | İki kullanıcı, gizli kaynak, ayrı kimlik ve tamamlanma | Hazır |
| 4.2 | Takip, beğeni, yorum/reply ve mention | 1.3, 2.1 | Sahiplik, iyimser UI, gerçek sayılar, düzenleme ve silme | Follow/unfollow, yorum zinciri ve duplicate | Açık |
| 4.3 | Koleksiyon, takipçi yönetimi ve mekân kaydetme | 2.4, 4.1, 4.2 | Koleksiyon düzenle/sil/paylaş, özel profil takipçi kontrolü | Özel koleksiyon 404, kamu paylaşım bağlantısı | Açık |
| 4.4 | Bildirim ve tercihler | 4.2, Expo push ve sağlayıcı bilgileri | İzinli push/in-app, kategori kontrolleri ve moderasyon | Tercih kapalı, mention, takip ve iptal | Açık |
| 4.5 | Rapor, engelleme ve moderasyon | 1.3, 4.2 | Engelleme anında etkili, kuyruk, yetkili yaptırım, audit ve itiraz | Bloklu içerik, rapordan yaptırıma ve itiraza | Açık |
| 5.1 | Kamusal web ve SEO | 2.1, 4.1 | Landing, keşif, destinasyon, rota, profil, canonical, OG, kaynak gizliliği | SSR, sayfalama, paylaşım ve özel 404 | Hazır |
| 5.2 | Place, koleksiyon, destek ve deep links | 2.4, 4.3, 5.1, alan adı | Kalan web sayfaları, doğrulanmış App/Universal Link, sitemap büyüme | Uygulama var/yok, cihaz ve içerik türleri | Açık |
| 6.1 | Render worker ve depolama | 2.3, Redis, FFmpeg | İş başlatma, ilerleme, iptal, retry ve MP4 | Başarı, render hatası, iptal ve tekrarlanan iş | Açık |
| 6.2 | Üç video şablonu ve paylaşım | 6.1 | Her oran/süre, onaylı veri, kamusal kapanış URL’si, yerel paylaşım | Üç şablon, iOS ve Android paylaşım, MP4 indirme | Açık |
| 7.1 | Plus ve güvenli entitlement | 6.2, mağaza hesapları | iOS/Android ve web ödeme, restore, doğrulanan webhook, iade ve expiration | Sandbox satın alma ve restore, tekrar webhook ve refund | Açık |
| 7.2 | Admin ve audit | 4.5, 6.1, 7.1 | Rollere bağlı ekranlar, gerçek operasyon ve abonelik metrikleri | Üye 403, moderator kapsamı, audit | Açık |
| 7.3 | Analitik ve crash izleme | 5.1, 6.2 | İzinli gerçek funnel ve kırılım, PII’siz crash takibi | İzleme kapalı ve olay doğrulaması | Açık |
| 8.1 | Hesap export/silme ve yedek | 1.3, 2.3, 4.5 | Uygulama içinde doğrulanan silme ve veri aktarımı, restore tatbikatı | Oturum iptali ve medya/DB temizliği, yedekten dönüş | Açık |
| 8.2 | Performans, kapsamlı güvenlik ve sistem testi | 3.4–8.1 | Referans cihaz ölçümü ve release ana senaryoları, kritik hata sıfır | 20 akış, izin, yetkisiz medya ve admin | Açık |
| 8.3 | Yasal içerik ve mağaza varlıkları | 7.2, 8.1 | Privacy/Terms/Guidelines/Support, ikon, splash, screenshot, iki dil ve açıklamalar | Linkler, cihaz görüntüsü, mağaza ön kontrolü | Kısmi |
| 8.4 | Beta, imzalı build ve üretim | 8.2, 8.3, mağaza ve sağlayıcılar | Android/iOS production, web/API yayını, beta ve release gate | Cihaz ve mağaza testi, hata takibi, geri dönüş | Açık |
