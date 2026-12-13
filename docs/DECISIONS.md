# Teknik kararlar

| Karar | Gerekçe ve etkisi |
| --- | --- |
| pnpm monorepo, Node 24, TypeScript 6 | Sürümler paket kayıtları ve peer aralıklarıyla doğrulandı. Lockfile kurulumun tekrarlanabilirliğini sağlar. |
| Drizzle ve SQL migration’ları | PostGIS geography, mekânsal indeks, tam metin ve transaction’ları açık SQL’le kontrol etmek için. |
| Yönetilen Supabase Auth ile uyumlu yerel GoTrue | E-posta doğrulamasını gerçek servis ve Mailpit ile test edebilmek için. Uygulama şeması sağlayıcıdan bağımsız kalır. |
| Maliyet küçük para biriminde, tek orijinal para birimi | Yuvarlama tutarlılığı için. Kur dönüşümü, kaynak ve dönüşüm tarihi Faz 1 keşif işinde eklenir. |
| Sıralı gün/durak için stabil istemci UUID’si | Düzenleme, Travel Mode ilerlemesi ve gelecekteki medya bağları için. Çakışan sahiplik API’de reddedilir. |
| Kaynak görünürlüğü yeniden kontrol edilir | Kaynak gizlendiğinde kamusal uyarlama üzerinden bağlantı ve yazar kimliği kaldırılır. |
| Tamamlanmamış turda konaklama ve tarihler gizli | Gezi sırasında özel konum paylaşımını varsayılan olarak sınırlamak için. |
| MapLibre stili sağlayıcı ayarına bağlı | Kamuya açık demo tile sunucularına yük bindirmeden lisanslı harita çalıştırabilmek için. Durak koordinatları operatör verisinden gelir. |
| Metin tabanlı ilk editör ve cihaz önbelleği | Çalışan yazma döngüsünü test etmek için. Fotoğraf, EXIF önerisi ve genişletilmiş inceleme sonraki Faz 1 işleri. |
| Web dilleri kullanıcı tercihiyle seçilir | İlk teslimatta tek kanonik URL ve EN varsayılanı korunur. Yerelleştirilmiş SEO URL’leri ayrı bir iyileştirme. |
| Native UI ve web UI ayrı | Tasarım tokenları ortak. İlk Expo akışları platformun yerel StyleSheet ve form bileşenleriyle uyumlu. NativeWind, gelişmiş hareket ve MapLibre Native dev-client birlikte doğrulanacak. |
| Keşif listesi gerçek yayın sırasına dayanır | Yapay popülerlik üretmeden küçük toplulukta açıklanabilir sıralama sağlar. Sosyal sinyaller gerçek etkileşimlerle eklenecek. |
| Mobil paket kimliği | Expo, Android ve iOS için `com.metabtw.trippath` kullanır. Mağaza hesaplarında kimlik uygunluğu yayın öncesi doğrulanır. |
| Açık tema metin kontrastı | Küçük ikincil metin ve hata metinleri, açık zeminlerde okunabilirlik için marka örneğinden daha koyu ton kullanır. |
| Expo fingerprint bağımlılığı | `minimatch` düzeltmesi yalnızca Expo fingerprint zincirine sınırlandı. [GitHub güvenlik bildirimi](https://github.com/advisories/GHSA-g3hv-75wg-m249) |
