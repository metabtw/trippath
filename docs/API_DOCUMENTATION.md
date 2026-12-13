# API dokümantasyonu

Yerel Swagger UI `http://127.0.0.1:4000/docs`, JSON şeması `/docs-json`. REST öneki `/api/v1`.

| Yöntem ve yol | Erişim | İşlem |
| --- | --- | --- |
| GET `/health` | Herkes | API liveness |
| GET `/trips` | Herkes | Yayın sırasına göre cursor listesi, `q`, `experience`, `country`, `city`, `author`, `locale`, `limit` |
| GET `/trips/:slug` | Herkes | Kamusal rota, yazar, sıralı gün/durak, izinli harcamalar, kaynak ve isteğe bağlı `locale` |
| GET `/destinations`, `/destinations/:country`, `/destinations/:country/:city` | Herkes | Yayınlanmış rotalardan türetilen destinasyonlar |
| GET `/profiles/by-username/:username` | Herkes | Kamusal profil ve istatistikleri |
| GET, PUT `/profiles/me` | Doğrulanmış üye | Profil kaydı |
| GET, POST `/me/trips` | Doğrulanmış üye | Kendi rotaları ve yeni taslak |
| GET, PUT, DELETE `/me/trips/:id` | Sahip | Taslak/rota oku, versiyonla düzenle veya sil |
| POST `/me/trips/:id/publish`, `/me/trips/:id/unpublish` | Sahip | Yayınlama ve düzenleme için taslağa dönme |
| GET, PATCH `/me/trips/:id/progress` | Sahip | Gezi ilerlemesi oku ve bir durak durumunu değiştir |
| POST `/me/trips/:id/days/:dayId/complete`, `/me/trips/:id/complete` | Sahip | Gün ve gezi tamamlama |
| POST `/trips/:id/remix` | Doğrulanmış üye | Görülebilen rotadan özel plan üret |
| GET `/me/saved` | Doğrulanmış üye | Cursor ile kaydedilen ve hâlâ görülebilen rotalar |
| GET, PUT, DELETE `/me/saved/:id` | Doğrulanmış üye | Kayıt durumunu oku, ekle veya kaldır |

Hazır TripPath planları `author: null` ve `experience: "planned"` döndürür. İstemciler `locale=tr` ile bu planların Türkçe metinlerini okuyabilir, kaydedilenlerde gösterebilir veya özel taslağa uyarlayabilir.

Korunan yollar `Authorization: Bearer <access-token>` bekler. `packages/types` yanıt tiplerini ve `packages/validation` girdi sınırlarını sağlar. PUT taslak gövdesi bütün geziyi ve okunan `version` değerini içerir. POST publish gövdesi `{ "version": 4 }` biçimindedir. Gezi ilerlemesi PATCH gövdesi `stopId` ve `status` alanlarını bekler. Durumlar `pending`, `visited`, `skipped`.

Kamusal ve kayıtlı listeler `{ items, nextCursor }` döndürür. Sonraki istek aynı filtrelerle `cursor` parametresini taşır. Gizli ve bulunamayan kaynaklar 404, süresi dolan/sahte kimlikler 401, versiyon çakışması 409, girdi hatası 400 döndürür. İstek sınırı aşıldığında 429 döner.
