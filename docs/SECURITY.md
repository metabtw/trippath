# Güvenlik

- Supabase Auth erişim belirteçlerini API, doğrulanmış kullanıcıyı alan sunucu çağrısıyla kontrol eder. E-posta onayı ve sahte/anonim belirteçler kontrol edilir.
- Rota, gün, durak ve ilerleme değişiklikleri doğrulanmış sahiplik koşullarında çalışır. Rota ve profil görünürlüğü, herkese açık sorgularda birlikte doğrulanır.
- Eşzamanlı düzenlemeler transaction kilidi ve sürüm karşılaştırmasıyla korunur. Girdi boyutu, sayfalama ve istek sıklığı sınırları API’de uygulanır.
- JWT’ler Next.js’te HttpOnly cookie ve mobilde SecureStore üzerinden saklanır. HTTPS ortamında cookie Secure bayrağı kullanır. Mobil yerel taslak ve Travel Mode kayıtları SecureStore anahtarıyla AES-GCM şifrelenir.
- SQL parametreleri uygulama hata kaydına aktarılmaz. Kod içinde sağlayıcı gizli anahtarı veya gerçek test hesabı bulunmaz.
- Üretim kurulumunda uygulama rolü veri şemasıyla sınırlanmalı, migration rolü ayrı tutulmalı, ağ erişimi TLS ile sınırlandırılmalı ve bağımlılıklar taranmalıdır.

İstek sınırı şu anda süreç başına çalışır. Çoklu instance önünde istemci kimliğiyle dağıtık sınırlama, gerçek trafik testi, hesap silme, medya erişimi, admin RBAC ve olay izleme yayın öncesi tamamlanır.
