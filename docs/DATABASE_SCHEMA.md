# Veritabanı şeması

`trippath` şeması uygulama verisini saklar. Yerel GoTrue, `auth` şemasında ayrı kimlik verisi tutar. Yönetilen Supabase Auth kullanılabilmesi için uygulamadaki profil UUID’si kimlik sağlayıcısının UUID’sine karşılık gelir.

| Tablo | Anahtarlar ve veri |
| --- | --- |
| `profiles` | UUID PK, benzersiz kullanıcı adı, görünen ad, görünürlük |
| `trips` | UUID PK, gezgin rotaları için yazar FK, isteğe bağlı kaynak rota FK, hedef, deneyim ve yayın durumu, görünürlük, para birimi, tarihler, versiyon |
| `days` | UUID PK, rota FK, rota içinde benzersiz sıra, başlık ve ilerleme |
| `stops` | UUID PK, gün FK, gün içinde benzersiz sıra, kategori, yerel saat, PostGIS konumu, kişisel not ve puan, hassasiyet ve ziyaret durumu |
| `expenses` | UUID PK, rota FK, rota içinde benzersiz sıra, kategori ve küçük para biriminde tamsayı tutar |
| `saved_trips` | Kullanıcı ve rota FK’ları birleşik PK |

`trips` üzerinde kamusal yayın zamanı, hedef ve GIN tam metin indeksleri bulunur. `stops.coordinates` GiST ile indekslenir. Ebeveyn rotası silindiğinde kaynak FK boşalır. Rota veya profil silme zinciri ilgili gün, durak, harcama ve kayıtları kaldırır. Sıralama kısıtları transaction sonunda doğrulanarak kalıcı ID’lerle yeniden sıralamaya izin verilir.

TripPath gezi planları `guide_key` ile tanımlanır ve gezgin profili olmadan yayınlanır. Türkçe başlık, açıklama ve durak metinleri ilgili tablonun `content_tr` alanında saklanır. Arama dizini rota adlarını ve destinasyonları iki dilde kapsar.

Yayın durumu ve deneyim durumu bağımsızdır. Görünürlük hem rota hem profil üzerinde kontrol edilir. Kamusal gezi ve ayrıntı yanıtları dahil edilen veri kümesine göre hesaplanır.

Migration çalıştırıcısı `trippath_migrations` içinde checksum kaydı tutar ve PostgreSQL danışma kilidi kullanır. Sonraki tablolar mekân, ayrıntılı inceleme, medya, sosyal grafik, koleksiyon, moderasyon, abonelik, video işi, tercih ve audit kayıtlarıdır.
