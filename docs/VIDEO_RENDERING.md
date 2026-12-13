# Route Reel Generator

Planlanan `apps/worker` süreci Redis/BullMQ üzerinden render işleri alır, FFmpeg ile MP4 üretir ve çıktıyı nesne depolamaya yükler. API iş kaydı oluşturur ve istemciye durum döner. Şablon girdisi, paylaşım izni olan veri snapshot’ı ve iş sahibinin entitlement’ından hazırlanır.

| Şablon | Onaylı veri |
| --- | --- |
| My Trip | Destinasyon, rota sırası, onaylı fotoğraf, tarih ve süre |
| Budget Breakdown | Paylaşıma açık bütçe, kategoriler ve maliyet kapsamı |
| Food Journey | Seçili yemek durakları, fotoğraflar, kişisel puan ve harcamalar |

Hedefler 9:16 ve 1:1, 15/30/60 saniye, ilerleme, iptal, güvenli tekrar deneme, MP4 indirme ve yerel paylaşım. Kayıtlı GPS izi yoksa rota bağlantısı öneri etiketi taşır. Çıktı sessiz veya ticari lisansı doğrulanmış müzikle hazırlanır. İş yeniden çalışırsa aynı çıktı anahtarı kontrol edilir. Süresi dolan veya iptal edilen medya ve ara dosyalar temizlenir.

Render altyapısı, şablonlar ve cihaz paylaşım testi Faz 1’de açıktır.
