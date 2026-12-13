ALTER TABLE trippath.trips
  ALTER COLUMN author_id DROP NOT NULL,
  ADD COLUMN guide_key text UNIQUE,
  ADD COLUMN content_tr jsonb,
  ADD CONSTRAINT trips_guide_identity CHECK (
    (author_id IS NOT NULL AND guide_key IS NULL)
    OR (
      author_id IS NULL AND guide_key IS NOT NULL AND experience = 'planned'
      AND start_date IS NULL AND end_date IS NULL AND NOT share_expenses AND NOT expenses_complete
    )
  );

ALTER TABLE trippath.days ADD COLUMN content_tr jsonb;
ALTER TABLE trippath.stops ADD COLUMN content_tr jsonb;

ALTER TABLE trippath.trips DROP COLUMN search_words;
ALTER TABLE trippath.trips ADD COLUMN search_words tsvector GENERATED ALWAYS AS (
  to_tsvector('simple',
    title || ' ' || city || ' ' || country || ' ' || description || ' '
    || coalesce(content_tr->>'title', '') || ' ' || coalesce(content_tr->>'description', '') || ' '
    || coalesce(content_tr->>'city', '') || ' ' || coalesce(content_tr->>'country', '') || ' '
    || replace(city_key, '-', ' ') || ' ' || replace(country_key, '-', ' ')
  )
) STORED;
CREATE INDEX trips_search_idx ON trippath.trips USING gin(search_words)
  WHERE publication = 'published' AND visibility = 'public';

-- The published catalogue is authored by TripPath and has no traveler accounts.
-- Stop times are itinerary suggestions. Positions in this migration define the stable guide IDs.
WITH catalogue AS (
  SELECT ('b4f28831-221b-4f8e-a2a7-' || lpad(position::text, 12, '0'))::uuid AS id, position, guide
  FROM jsonb_array_elements($guides$
[
  {
    "key": "istanbul",
    "city": ["İstanbul", "İstanbul"], "country": ["Türkiye", "Türkiye"], "currency": "TRY",
    "title": ["Istanbul tour · 3 days across two continents", "İstanbul turu · İki kıtada 3 gün"],
    "description": ["Spend a day in the old city, walk from Karaköy to Taksim, then take a ferry to Kadıköy. Check prayer times and palace opening days when choosing your dates.", "Bir günü tarihi yarımadaya ayır, Karaköy’den Taksim’e yürü, ardından Kadıköy’e vapurla geç. Tarih seçerken camilerin ziyaret saatlerini ve sarayın açık olduğu günleri kontrol et."],
    "days": [
      { "title": ["Sultanahmet and the imperial gardens", "Sultanahmet ve saray bahçeleri"], "stops": [
        { "time": "09:00", "category": "attraction", "lat": 41.0054, "lon": 28.9768, "name": ["Blue Mosque", "Sultanahmet Camii"], "notes": ["Start at the mosque and plan your visit around prayer times.", "Güne camide başla. Ziyareti ibadet saatlerine göre planla."] },
        { "time": "10:15", "category": "attraction", "lat": 41.0086, "lon": 28.9802, "name": ["Hagia Sophia", "Ayasofya"], "notes": ["Cross Sultanahmet Square and check the current visitor entrance and ticket rules.", "Sultanahmet Meydanı’nı geç. Güncel ziyaretçi girişini ve bilet koşullarını kontrol et."] },
        { "time": "13:00", "category": "museum", "lat": 41.0115, "lon": 28.9833, "name": ["Topkapı Palace", "Topkapı Sarayı"], "notes": ["Allow most of the afternoon for the courtyards and collections. Check the weekly closing day.", "Avlular ve koleksiyonlar için öğleden sonranın büyük kısmını ayır. Haftalık kapanış gününü kontrol et."] },
        { "time": "16:15", "category": "nature", "lat": 41.0140, "lon": 28.9806, "name": ["Gülhane Park", "Gülhane Parkı"], "notes": ["Finish with a downhill walk through the park towards the tram.", "Günü parkın içinden tramvaya doğru inerek bitir."] }
      ] },
      { "title": ["Karaköy, Galata and Beyoğlu", "Karaköy, Galata ve Beyoğlu"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 41.0225, "lon": 28.9766, "name": ["Karaköy waterfront", "Karaköy sahili"], "notes": ["Start by the ferry piers and walk up towards Galata. The climb is steep.", "Vapur iskelelerinden başlayıp Galata’ya doğru yürü. Yokuş dik."] },
        { "time": "11:00", "category": "attraction", "lat": 41.0256, "lon": 28.9743, "name": ["Galata Tower", "Galata Kulesi"], "notes": ["Leave time for the queue if you want to go up. Explore the surrounding streets if the wait is long.", "Kuleye çıkacaksan sıra için zaman ayır. Bekleme uzunsa çevredeki sokakları gez."] },
        { "time": "13:30", "category": "attraction", "lat": 41.0285, "lon": 28.9744, "name": ["İstiklal Avenue at Tünel", "Tünel ve İstiklal Caddesi"], "notes": ["Take a lunch break around Tünel and follow the avenue on foot.", "Tünel çevresinde öğle molası ver, ardından cadde boyunca yürü."] },
        { "time": "16:00", "category": "attraction", "lat": 41.0370, "lon": 28.9851, "name": ["Taksim Square", "Taksim Meydanı"], "notes": ["End at the square for metro connections or a break at Gezi Park.", "Metro bağlantısı veya Gezi Parkı’nda mola için günü meydanda bitir."] }
      ] },
      { "title": ["Ferry to the Asian side", "Vapurla Anadolu yakası"], "stops": [
        { "time": "09:30", "category": "transportation", "lat": 41.0175, "lon": 28.9742, "name": ["Eminönü ferry piers", "Eminönü vapur iskeleleri"], "notes": ["Check the ferry timetable and take a sailing marked Kadıköy.", "Vapur tarifesini kontrol et ve Kadıköy seferine bin."] },
        { "time": "10:30", "category": "shopping", "lat": 40.9903, "lon": 29.0254, "name": ["Kadıköy market", "Kadıköy Çarşısı"], "notes": ["Browse the market streets and pause for lunch before walking to Moda.", "Çarşı sokaklarını gez. Moda’ya geçmeden önce öğle molası ver."] },
        { "time": "14:00", "category": "nature", "lat": 40.9809, "lon": 29.0271, "name": ["Moda waterfront", "Moda sahili"], "notes": ["Follow the waterfront on foot and return to the Kadıköy piers at your own pace.", "Sahil boyunca yürü, ardından kendi temponda Kadıköy iskelelerine dön."] }
      ] }
    ]
  },
  {
    "key": "trabzon",
    "city": ["Trabzon", "Trabzon"], "country": ["Türkiye", "Türkiye"], "currency": "TRY",
    "title": ["Trabzon tour · 3 days on the Black Sea", "Trabzon turu · Karadeniz’de 3 gün"],
    "description": ["Spend one day in Trabzon, one in Maçka and one in Uzungöl. Arrange transport for the two outings and allow extra drive time in wet or foggy weather.", "Bir günü Trabzon merkeze, bir günü Maçka’ya, bir günü Uzungöl’e ayır. Şehir dışındaki iki gezi için ulaşımı önceden planla. Yağış ve sis varsa yol için ek süre bırak."],
    "days": [
      { "title": ["Trabzon’s old town and coastal landmarks", "Trabzon merkezi ve sahil"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 41.0057, "lon": 39.7290, "name": ["Trabzon Meydan", "Trabzon Meydanı"], "notes": ["Start at the square and walk west through the old shopping streets.", "Meydandan başlayıp eski çarşı sokaklarında batıya doğru yürü."] },
        { "time": "10:30", "category": "shopping", "lat": 41.0067, "lon": 39.7212, "name": ["Trabzon Bedesten area", "Trabzon Bedesteni çevresi"], "notes": ["Take a short detour through the historic market before heading west by bus or taxi.", "Otobüs veya taksiyle batıya geçmeden önce tarihi çarşıda kısa bir tur at."] },
        { "time": "13:30", "category": "attraction", "lat": 41.0035, "lon": 39.6961, "name": ["Trabzon Hagia Sophia", "Trabzon Ayasofya Camii"], "notes": ["See the building and grounds. Check visitor access around prayer times.", "Yapıyı ve bahçeyi gör. İbadet saatlerindeki ziyaret koşullarını kontrol et."] },
        { "time": "15:30", "category": "museum", "lat": 40.9848, "lon": 39.6891, "name": ["Atatürk Pavilion", "Atatürk Köşkü"], "notes": ["Take a bus or taxi uphill to Soğuksu and check the last admission time before leaving the coast.", "Soğuksu’ya otobüs veya taksiyle çık. Sahilden ayrılmadan önce son giriş saatini kontrol et."] }
      ] },
      { "title": ["Maçka and Sümela Monastery", "Maçka ve Sümela Manastırı"], "stops": [
        { "time": "09:00", "category": "transportation", "lat": 40.8100, "lon": 39.6132, "name": ["Maçka town centre", "Maçka ilçe merkezi"], "notes": ["Arrive from Trabzon and confirm how you will reach the valley and return.", "Trabzon’dan geldikten sonra vadiye gidiş ve dönüş ulaşımını netleştir."] },
        { "time": "11:00", "category": "museum", "lat": 40.6904, "lon": 39.6582, "name": ["Sümela Monastery", "Sümela Manastırı"], "notes": ["Allow time for the transfer and uphill walk. Check road access, opening status and weather before setting out.", "Aktarma ve yokuş yürüyüşü için süre ayır. Yola çıkmadan önce yolun durumunu, ziyarete açıklığı ve havayı kontrol et."] },
        { "time": "14:00", "category": "nature", "lat": 40.6950, "lon": 39.6621, "name": ["Altındere Valley", "Altındere Vadisi"], "notes": ["Break near the valley visitor area before returning to Trabzon.", "Trabzon’a dönmeden önce vadinin ziyaretçi alanı çevresinde mola ver."] }
      ] },
      { "title": ["A day around Uzungöl", "Uzungöl’de bir gün"], "stops": [
        { "time": "10:30", "category": "attraction", "lat": 40.6200, "lon": 40.2941, "name": ["Uzungöl village", "Uzungöl köy merkezi"], "notes": ["Leave Trabzon early and confirm your return transfer before starting the lake walk.", "Trabzon’dan erken çık. Göl yürüyüşüne başlamadan dönüş ulaşımını netleştir."] },
        { "time": "11:30", "category": "nature", "lat": 40.6188, "lon": 40.3005, "name": ["Uzungöl lakeside", "Uzungöl göl kıyısı"], "notes": ["Follow the public paths beside the lake and allow time for a lakeside meal before driving back.", "Gölün kıyısındaki açık yürüyüş yollarını takip et. Dönüşten önce yemek için zaman ayır."] }
      ] }
    ]
  },
  {
    "key": "paris",
    "city": ["Paris", "Paris"], "country": ["France", "Fransa"], "currency": "EUR",
    "title": ["Paris tour · 3 days along the Seine", "Paris turu · Seine kıyısında 3 gün"],
    "description": ["Start on Île de la Cité, set aside a museum day for the Louvre, then see the Eiffel Tower from both banks. Choose dates around closures and reserve timed entries where needed.", "Île de la Cité’de başla, Louvre’a bir müze günü ayır, sonra Eyfel Kulesi’ni nehrin iki yakasından gör. Tarih seçerken kapanış günlerini kontrol et, gerektiğinde saatli bilet al."],
    "days": [
      { "title": ["The island and the Latin Quarter", "Île de la Cité ve Latin Mahallesi"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 48.8530, "lon": 2.3499, "name": ["Notre-Dame de Paris", "Notre-Dame Katedrali"], "notes": ["Start in the square. Check the cathedral’s current entry process if you want to visit inside.", "Meydanda başla. İçeri girmek istiyorsan katedralin güncel ziyaret koşullarını kontrol et."] },
        { "time": "11:00", "category": "attraction", "lat": 48.8554, "lon": 2.3450, "name": ["Sainte-Chapelle", "Sainte-Chapelle"], "notes": ["Allow time for security and reserve a time slot if required.", "Güvenlik kontrolü için süre bırak. Gerekiyorsa saatli bilet al."] },
        { "time": "14:00", "category": "attraction", "lat": 48.8462, "lon": 2.3461, "name": ["Panthéon", "Panthéon"], "notes": ["Cross to the Left Bank and have lunch on the way up through the Latin Quarter.", "Sol yakaya geç. Latin Mahallesi’nden yukarı yürürken öğle molası ver."] },
        { "time": "15:30", "category": "nature", "lat": 48.8462, "lon": 2.3372, "name": ["Luxembourg Gardens", "Lüksemburg Bahçesi"], "notes": ["Finish the day in the gardens, keeping seasonal closing times in mind.", "Günü bahçede bitir. Mevsime göre değişen kapanış saatini göz önünde bulundur."] }
      ] },
      { "title": ["Louvre and the Tuileries", "Louvre ve Tuileries"], "stops": [
        { "time": "09:30", "category": "museum", "lat": 48.8606, "lon": 2.3376, "name": ["Louvre Museum", "Louvre Müzesi"], "notes": ["Pick a few collections in advance. Plan this day around the museum’s closing day and timed tickets.", "Önceden birkaç koleksiyon seç. Bu günü müzenin kapanış gününe ve saatli biletlere göre planla."] },
        { "time": "14:00", "category": "nature", "lat": 48.8638, "lon": 2.3270, "name": ["Tuileries Garden", "Tuileries Bahçesi"], "notes": ["Continue west on foot after lunch, through the central garden paths.", "Öğle yemeğinden sonra bahçenin ana yollarından batıya doğru yürü."] },
        { "time": "16:00", "category": "attraction", "lat": 48.8656, "lon": 2.3211, "name": ["Place de la Concorde", "Concorde Meydanı"], "notes": ["Finish by the western end of the garden for metro connections.", "Metro bağlantısı için günü bahçenin batı ucunda bitir."] }
      ] },
      { "title": ["Eiffel Tower and the Right Bank", "Eyfel Kulesi ve sağ yaka"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 48.8556, "lon": 2.2986, "name": ["Champ de Mars", "Champ de Mars"], "notes": ["Approach the tower from the park for a full view.", "Kuleyi bütünüyle görmek için parktan yaklaş."] },
        { "time": "11:00", "category": "attraction", "lat": 48.8584, "lon": 2.2945, "name": ["Eiffel Tower", "Eyfel Kulesi"], "notes": ["Use a timed ticket if going up. Keep the afternoon flexible for queues or weather.", "Kuleye çıkacaksan saatli bilet al. Sıra veya hava koşulları için öğleden sonrayı esnek tut."] },
        { "time": "14:30", "category": "attraction", "lat": 48.8629, "lon": 2.2880, "name": ["Trocadéro", "Trocadéro"], "notes": ["Cross Pont d’Iéna for the view from the opposite bank, if the pedestrian approach is open.", "Yaya geçişi açıksa Pont d’Iéna’dan karşı kıyıya geçip manzarayı izle."] },
        { "time": "16:30", "category": "attraction", "lat": 48.8738, "lon": 2.2950, "name": ["Arc de Triomphe", "Zafer Takı"], "notes": ["Continue by metro or on foot and use the pedestrian underpass to reach the monument.", "Metro veya yürüyüşle devam et. Anıta ulaşmak için yaya altgeçidini kullan."] }
      ] }
    ]
  },
  {
    "key": "moscow",
    "city": ["Moscow", "Moskova"], "country": ["Russia", "Rusya"], "currency": "RUB",
    "title": ["Moscow tour · 2 days in the city centre", "Moskova turu · Şehir merkezinde 2 gün"],
    "description": ["See the landmarks clustered around Red Square, then spend a day in Zamoskvorechye and along the river. Before booking, check your country’s current travel advice, entry rules and available payment methods.", "Kızıl Meydan çevresindeki yapıları gez, ikinci günü Zamoskvoreçye’ye ve nehir kıyısına ayır. Rezervasyondan önce ülkenin güncel seyahat duyurularını, giriş kurallarını ve kullanabileceğin ödeme yöntemlerini kontrol et."],
    "days": [
      { "title": ["Red Square and the river", "Kızıl Meydan ve nehir kıyısı"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 55.7539, "lon": 37.6204, "name": ["Red Square", "Kızıl Meydan"], "notes": ["Approach from the city centre and check for temporary closures around events.", "Şehir merkezi yönünden gel. Etkinlikler nedeniyle geçici kapanış olup olmadığını kontrol et."] },
        { "time": "11:00", "category": "museum", "lat": 55.7525, "lon": 37.6231, "name": ["St Basil’s Cathedral", "Aziz Vasil Katedrali"], "notes": ["Walk to the south end of the square. Check ticket availability if you want to visit inside.", "Meydanın güney ucuna yürü. İçeri girmek istiyorsan bilet durumunu kontrol et."] },
        { "time": "12:30", "category": "shopping", "lat": 55.7545, "lon": 37.6219, "name": ["GUM arcades", "GUM pasajları"], "notes": ["Use the covered arcades for a lunch or coffee break.", "Öğle yemeği veya kahve molası için kapalı pasajlara uğra."] },
        { "time": "15:00", "category": "nature", "lat": 55.7512, "lon": 37.6280, "name": ["Zaryadye Park", "Zaryadye Parkı"], "notes": ["End with the short walk to the riverfront viewpoints.", "Günü nehir manzaralı noktalara kısa bir yürüyüşle bitir."] }
      ] },
      { "title": ["Tretyakov Gallery and the riverside", "Tretyakov Galerisi ve nehir yürüyüşü"], "stops": [
        { "time": "10:30", "category": "museum", "lat": 55.7414, "lon": 37.6208, "name": ["State Tretyakov Gallery", "Devlet Tretyakov Galerisi"], "notes": ["Use the historic gallery entrance on Lavrushinsky Lane. Check its opening day and ticketing.", "Lavruşinskiy Sokağı’ndaki tarihi galeri girişini kullan. Açık olduğu günü ve bilet koşullarını kontrol et."] },
        { "time": "13:45", "category": "nature", "lat": 55.7357, "lon": 37.6055, "name": ["Muzeon Park of Arts", "Muzeon Sanat Parkı"], "notes": ["After lunch, walk west to the riverside sculpture park.", "Öğle yemeğinden sonra batıya, nehir kenarındaki heykel parkına yürü."] },
        { "time": "15:30", "category": "nature", "lat": 55.7300, "lon": 37.6035, "name": ["Gorky Park", "Gorki Parkı"], "notes": ["Continue along the embankment for a relaxed end to the day.", "Günü sakin bitirmek için nehir kıyısı boyunca devam et."] }
      ] }
    ]
  },
  {
    "key": "izmir",
    "city": ["İzmir", "İzmir"], "country": ["Türkiye", "Türkiye"], "currency": "TRY",
    "title": ["İzmir tour · 2 days in the city and Ephesus", "İzmir turu · Merkez ve Efes’te 2 gün"],
    "description": ["Explore central İzmir on foot, then take a separate day for Selçuk and Ephesus. Check both directions of transport to Selçuk before booking archaeological sites.", "İzmir merkezini yürüyerek gez, Selçuk ve Efes’e ayrı bir gün ayır. Ören yeri biletlerini almadan önce Selçuk’a gidiş ve dönüş ulaşımını kontrol et."],
    "days": [
      { "title": ["Konak, the bazaar and the coast", "Konak, çarşı ve Kordon"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 38.4189, "lon": 27.1287, "name": ["İzmir Clock Tower", "İzmir Saat Kulesi"], "notes": ["Start in Konak Square, close to the metro and ferry.", "Metro ve vapura yakın Konak Meydanı’ndan başla."] },
        { "time": "10:30", "category": "shopping", "lat": 38.4192, "lon": 27.1337, "name": ["Kemeraltı Bazaar", "Kemeraltı Çarşısı"], "notes": ["Walk through the market lanes and take a lunch break in the bazaar.", "Çarşı sokaklarında dolaş ve öğle molasını burada ver."] },
        { "time": "13:30", "category": "museum", "lat": 38.4184, "lon": 27.1384, "name": ["Agora of Smyrna", "Smyrna Agorası"], "notes": ["Continue uphill to the archaeological site. Check current visiting hours.", "Yokuş yukarı ören yerine devam et. Güncel ziyaret saatlerini kontrol et."] },
        { "time": "16:30", "category": "nature", "lat": 38.4332, "lon": 27.1379, "name": ["Kordon promenade", "Alsancak Kordon"], "notes": ["Return toward the waterfront for an evening walk in Alsancak.", "Alsancak’ta akşam yürüyüşü için sahile dön."] }
      ] },
      { "title": ["Ephesus and Selçuk", "Efes ve Selçuk"], "stops": [
        { "time": "09:30", "category": "museum", "lat": 37.9390, "lon": 27.3412, "name": ["Ephesus archaeological site", "Efes Antik Kenti"], "notes": ["Arrive early with water. Arrange your transfer from Selçuk and check your entry gate.", "Su alıp erken git. Selçuk’tan ören yerine ulaşımı ve kullanacağın giriş kapısını kontrol et."] },
        { "time": "14:00", "category": "museum", "lat": 37.9493, "lon": 27.3668, "name": ["Ephesus Museum", "Efes Müzesi"], "notes": ["Return to Selçuk for lunch and visit the museum in town.", "Öğle yemeği için Selçuk’a dön, ardından merkezdeki müzeyi gez."] },
        { "time": "16:00", "category": "attraction", "lat": 37.9531, "lon": 27.3677, "name": ["Basilica of St John", "Aziz Yuhanna Bazilikası"], "notes": ["Walk up Ayasuluk Hill if the site is open before your return departure.", "Dönüş saatin elveriyorsa ve ören yeri açıksa Ayasuluk Tepesi’ne yürü."] }
      ] }
    ]
  },
  {
    "key": "cappadocia",
    "city": ["Nevşehir", "Nevşehir"], "country": ["Türkiye", "Türkiye"], "currency": "TRY",
    "title": ["Cappadocia tour · 2 days of valleys and rock sites", "Kapadokya turu · Vadiler ve kaya yerleşimleriyle 2 gün"],
    "description": ["Base yourself in Göreme or Uçhisar. Spend the first day close to your base and reserve a car, driver or tour for the longer Kaymaklı–Ihlara outing.", "Göreme veya Uçhisar’ı üs olarak seç. İlk günü yakın çevreye ayır. Daha uzun Kaymaklı–Ihlara rotası için araç, şoför veya tur planla."],
    "days": [
      { "title": ["Göreme and Uçhisar", "Göreme ve Uçhisar"], "stops": [
        { "time": "09:00", "category": "museum", "lat": 38.6405, "lon": 34.8452, "name": ["Göreme Open Air Museum", "Göreme Açık Hava Müzesi"], "notes": ["See the rock-cut churches early and check rules for restricted interiors and photography.", "Kaya kiliselerini erken gez. Kısıtlı iç mekân ve fotoğraf kurallarını kontrol et."] },
        { "time": "12:00", "category": "attraction", "lat": 38.6431, "lon": 34.8289, "name": ["Göreme village centre", "Göreme köy merkezi"], "notes": ["Return to the village for lunch. Arrange a short ride to Uçhisar.", "Öğle yemeği için köye dön. Uçhisar’a kısa bir araç yolculuğu planla."] },
        { "time": "14:30", "category": "attraction", "lat": 38.6300, "lon": 34.8053, "name": ["Uçhisar Castle", "Uçhisar Kalesi"], "notes": ["See the panorama from the castle area. The upper stairways can be steep.", "Kale çevresinden manzarayı izle. Yukarıdaki merdivenler dik olabilir."] },
        { "time": "16:15", "category": "nature", "lat": 38.6222, "lon": 34.8080, "name": ["Pigeon Valley viewpoint", "Güvercinlik Vadisi manzara noktası"], "notes": ["Finish at the Uçhisar viewpoint. Check daylight and trail conditions before descending into the valley.", "Günü Uçhisar tarafındaki manzara noktasında bitir. Vadiye ineceksen gün ışığını ve patika durumunu kontrol et."] }
      ] },
      { "title": ["Kaymaklı and the Ihlara route", "Kaymaklı ve Ihlara rotası"], "stops": [
        { "time": "09:30", "category": "museum", "lat": 38.4600, "lon": 34.7516, "name": ["Kaymaklı Underground City", "Kaymaklı Yeraltı Şehri"], "notes": ["Visit in the morning. Expect stairs and low, narrow passages.", "Sabah ziyaret et. Merdivenlere, alçak ve dar geçitlere hazırlıklı ol."] },
        { "time": "12:30", "category": "nature", "lat": 38.2538, "lon": 34.2998, "name": ["Ihlara Valley entrance", "Ihlara Vadisi girişi"], "notes": ["Allow drive time and choose a short walk or arrange a pickup farther along the valley.", "Araç yolculuğuna süre bırak. Kısa bir yürüyüş seç ya da vadinin ilerisinden araçla alınmayı planla."] },
        { "time": "15:30", "category": "attraction", "lat": 38.2990, "lon": 34.2590, "name": ["Selime Monastery", "Selime Manastırı"], "notes": ["Visit the rock complex if access and daylight allow, then return to your base.", "Giriş ve gün ışığı elveriyorsa kaya yapılarını gez, ardından konakladığın yere dön."] }
      ] }
    ]
  },
  {
    "key": "antalya",
    "city": ["Antalya", "Antalya"], "country": ["Türkiye", "Türkiye"], "currency": "TRY",
    "title": ["Antalya tour · 2 days in the old town and on the coast", "Antalya turu · Eski şehir ve sahilde 2 gün"],
    "description": ["Walk compact Kaleiçi on the first day. Use transport on the second to combine Perge with the coastal waterfall and Lara.", "İlk günü yürüyerek gezilebilen Kaleiçi’ne ayır. İkinci gün Perge, kıyıdaki şelale ve Lara arasında araç kullan."],
    "days": [
      { "title": ["Kaleiçi and the old harbour", "Kaleiçi ve eski liman"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 36.8852, "lon": 30.7080, "name": ["Hadrian’s Gate", "Hadrian Kapısı"], "notes": ["Enter the old town here and explore the pedestrian lanes.", "Eski şehre buradan gir ve yaya sokaklarında dolaş."] },
        { "time": "11:00", "category": "attraction", "lat": 36.8875, "lon": 30.7051, "name": ["Yivli Minaret", "Yivli Minare"], "notes": ["Visit the landmark on the way down toward the harbour.", "Limana inmeden önce yol üzerindeki bu yapıya uğra."] },
        { "time": "13:00", "category": "attraction", "lat": 36.8842, "lon": 30.7014, "name": ["Old Harbour", "Kaleiçi Yat Limanı"], "notes": ["Pause for lunch near the harbour. Expect an uphill walk afterwards.", "Liman çevresinde öğle molası ver. Sonrasında yokuş yukarı yürüyeceğini hesaba kat."] },
        { "time": "16:00", "category": "nature", "lat": 36.8790, "lon": 30.7044, "name": ["Karaalioğlu Park", "Karaalioğlu Parkı"], "notes": ["End at the park’s public coastal viewpoints.", "Günü parkın kıyıya bakan seyir noktalarında bitir."] }
      ] },
      { "title": ["Perge, waterfall and Lara", "Perge, şelale ve Lara"], "stops": [
        { "time": "09:00", "category": "museum", "lat": 36.9608, "lon": 30.8532, "name": ["Perge Ancient City", "Perge Antik Kenti"], "notes": ["Start early at the open-air site and bring water, especially in warm weather.", "Açık hava ören yerine erken git. Özellikle sıcak havada su al."] },
        { "time": "13:30", "category": "nature", "lat": 36.8511, "lon": 30.7822, "name": ["Lower Düden Waterfall", "Aşağı Düden Şelalesi"], "notes": ["Ride to the lower waterfall where it meets the sea and use the public viewing path.", "Denize dökülen aşağı şelaleye araçla geç ve açık seyir yolunu kullan."] },
        { "time": "15:30", "category": "beach", "lat": 36.8485, "lon": 30.8173, "name": ["Lara public beach", "Lara Halk Plajı"], "notes": ["Continue east for a beach walk or a swim when conditions allow.", "Doğuya doğru devam et. Koşullar uygunsa denize gir, değilse sahilde yürü."] }
      ] }
    ]
  },
  {
    "key": "rome",
    "city": ["Rome", "Roma"], "country": ["Italy", "İtalya"], "currency": "EUR",
    "title": ["Rome tour · 3 days of ancient sites and piazzas", "Roma turu · Antik kent ve meydanlarda 3 gün"],
    "description": ["Give ancient Rome, the historic centre and the Vatican area a day each. Book timed museum entries where required and keep walking breaks between sites.", "Antik Roma’ya, tarihi merkeze ve Vatikan çevresine birer gün ayır. Gereken yerlerde saatli bilet al ve duraklar arasında yürüyüş molaları bırak."],
    "days": [
      { "title": ["Colosseum and the ancient city", "Kolezyum ve antik şehir"], "stops": [
        { "time": "09:00", "category": "attraction", "lat": 41.8902, "lon": 12.4923, "name": ["Colosseum", "Kolezyum"], "notes": ["Start at your reserved entry time and leave room for the security queue.", "Ayırdığın giriş saatinde başla. Güvenlik sırası için süre bırak."] },
        { "time": "11:30", "category": "attraction", "lat": 41.8929, "lon": 12.4853, "name": ["Roman Forum", "Roma Forumu"], "notes": ["Use the entrance specified on your ticket and allow time for uneven paths.", "Biletinde belirtilen girişi kullan ve engebeli yollar için zaman ayır."] },
        { "time": "14:00", "category": "attraction", "lat": 41.8892, "lon": 12.4876, "name": ["Palatine Hill", "Palatino Tepesi"], "notes": ["Continue within the archaeological area if your admission includes the hill.", "Biletin tepeyi de kapsıyorsa ören yeri içinden devam et."] }
      ] },
      { "title": ["Fountains and historic squares", "Çeşmeler ve tarihi meydanlar"], "stops": [
        { "time": "09:00", "category": "attraction", "lat": 41.9009, "lon": 12.4833, "name": ["Trevi Fountain", "Trevi Çeşmesi"], "notes": ["Start early and follow any current crowd-control directions.", "Erken başla ve ziyaretçi yoğunluğu için uygulanan yönlendirmelere uy."] },
        { "time": "10:45", "category": "attraction", "lat": 41.8986, "lon": 12.4769, "name": ["Pantheon", "Panteon"], "notes": ["Walk west through the centre. Check the entry and ticket rules.", "Merkezden batıya yürü. Giriş ve bilet kurallarını kontrol et."] },
        { "time": "12:30", "category": "attraction", "lat": 41.8992, "lon": 12.4731, "name": ["Piazza Navona", "Navona Meydanı"], "notes": ["Take lunch in the surrounding streets before continuing on foot.", "Yürüyüşe devam etmeden önce çevredeki sokaklarda öğle molası ver."] },
        { "time": "15:00", "category": "shopping", "lat": 41.8956, "lon": 12.4722, "name": ["Campo de’ Fiori", "Campo de’ Fiori"], "notes": ["End in the square. Come earlier on this day if seeing the market is a priority.", "Günü meydanda bitir. Pazarı görmek önceliğinse bu durağa daha erken gel."] }
      ] },
      { "title": ["Vatican area and the Tiber", "Vatikan çevresi ve Tiber"], "stops": [
        { "time": "09:00", "category": "museum", "lat": 41.9065, "lon": 12.4536, "name": ["Vatican Museums entrance", "Vatikan Müzeleri girişi"], "notes": ["Go to the museum entrance on Viale Vaticano at your booked time.", "Bilet saatinde Viale Vaticano üzerindeki müze girişine git."] },
        { "time": "13:30", "category": "attraction", "lat": 41.9022, "lon": 12.4573, "name": ["St Peter’s Square", "Aziz Petrus Meydanı"], "notes": ["Walk around to the square. Allow separate time for basilica security if visiting inside.", "Yürüyerek meydana geç. Bazilikaya gireceksen ayrı güvenlik sırası için zaman bırak."] },
        { "time": "16:00", "category": "attraction", "lat": 41.9031, "lon": 12.4663, "name": ["Castel Sant’Angelo", "Sant’Angelo Kalesi"], "notes": ["Follow the river for castle and bridge views. Check last entry if going inside.", "Kale ve köprü manzarası için nehre doğru yürü. İçeri gireceksen son giriş saatini kontrol et."] }
      ] }
    ]
  },
  {
    "key": "barcelona",
    "city": ["Barcelona", "Barselona"], "country": ["Spain", "İspanya"], "currency": "EUR",
    "title": ["Barcelona tour · 2 days from the Gothic Quarter to Gaudí", "Barselona turu · Gotik Mahalle’den Gaudí’ye 2 gün"],
    "description": ["Walk the old town and harbour first, then devote a day to modernist architecture. Reserve timed admission for the major sites and leave time between bookings.", "Önce eski şehir ile limanı yürüyerek gez, ardından modernist mimariye bir gün ayır. Ana yapılar için saatli bilet al ve rezervasyonların arasında yeterli süre bırak."],
    "days": [
      { "title": ["Gothic Quarter to Barceloneta", "Gotik Mahalle’den Barceloneta’ya"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 41.3839, "lon": 2.1762, "name": ["Barcelona Cathedral", "Barselona Katedrali"], "notes": ["Start at the cathedral and explore the narrow lanes nearby.", "Katedralden başlayıp çevredeki dar sokakları gez."] },
        { "time": "11:00", "category": "attraction", "lat": 41.3832, "lon": 2.1821, "name": ["Santa Maria del Mar", "Santa Maria del Mar Bazilikası"], "notes": ["Walk into El Born and take a lunch break in the neighbourhood.", "El Born’a yürüyüp mahallede öğle molası ver."] },
        { "time": "14:00", "category": "attraction", "lat": 41.3776, "lon": 2.1843, "name": ["Port Vell promenade", "Port Vell sahil yolu"], "notes": ["Follow the waterfront south-east towards Barceloneta.", "Sahili güneydoğu yönünde takip ederek Barceloneta’ya yürü."] },
        { "time": "16:00", "category": "beach", "lat": 41.3782, "lon": 2.1926, "name": ["Barceloneta Beach", "Barceloneta Plajı"], "notes": ["Finish with a seaside walk or a swim if the beach conditions allow.", "Günü sahilde yürüyerek bitir. Plaj koşulları uygunsa denize gir."] }
      ] },
      { "title": ["Modernist Barcelona", "Modernist Barselona"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 41.4036, "lon": 2.1744, "name": ["Sagrada Família", "Sagrada Família"], "notes": ["Book your preferred time and start with the basilica.", "İstediğin saate bilet al ve güne bazilikayla başla."] },
        { "time": "11:45", "category": "museum", "lat": 41.4116, "lon": 2.1744, "name": ["Sant Pau Art Nouveau Site", "Sant Pau Modernist Kompleksi"], "notes": ["Walk up Avinguda de Gaudí to the historic hospital complex.", "Avinguda de Gaudí boyunca tarihi hastane kompleksine yürü."] },
        { "time": "15:00", "category": "attraction", "lat": 41.4145, "lon": 2.1527, "name": ["Park Güell", "Güell Parkı"], "notes": ["Take transport uphill and check which gate serves your timed entry.", "Yokuşa araçla çık ve saatli biletin için hangi kapıyı kullanacağını kontrol et."] },
        { "time": "17:30", "category": "attraction", "lat": 41.4012, "lon": 2.1600, "name": ["Plaça de la Virreina", "Virreina Meydanı"], "notes": ["Head down into Gràcia for a late-afternoon break.", "Akşamüstü molası için Gràcia’ya doğru aşağı in."] }
      ] }
    ]
  },
  {
    "key": "amsterdam",
    "city": ["Amsterdam", "Amsterdam"], "country": ["Netherlands", "Hollanda"], "currency": "EUR",
    "title": ["Amsterdam tour · 2 days of canals and museums", "Amsterdam turu · Kanallar ve müzelerle 2 gün"],
    "description": ["Walk through the old centre and Jordaan on the first day. Keep the second near Museumplein and reserve museum entry times with a lunch break between them.", "İlk gün eski merkez ve Jordaan’da yürü. İkinci günü Museumplein çevresine ayır. Müze saatlerini araya öğle molası koyarak ayırt."],
    "days": [
      { "title": ["The old centre and Jordaan", "Eski merkez ve Jordaan"], "stops": [
        { "time": "09:30", "category": "transportation", "lat": 52.3780, "lon": 4.9003, "name": ["Amsterdam Centraal", "Amsterdam Merkez İstasyonu"], "notes": ["Start at the station and follow Damrak into the centre.", "İstasyondan başla ve Damrak boyunca merkeze yürü."] },
        { "time": "10:30", "category": "attraction", "lat": 52.3731, "lon": 4.8927, "name": ["Dam Square", "Dam Meydanı"], "notes": ["See the square and give yourself time to cross the canal streets westwards.", "Meydanı gör ve kanal sokaklarından batıya geçmek için zaman ayır."] },
        { "time": "13:00", "category": "museum", "lat": 52.3752, "lon": 4.8840, "name": ["Anne Frank House", "Anne Frank Evi"], "notes": ["Arrange admission well ahead. If tickets are unavailable, continue the walk along Prinsengracht.", "Bileti önceden ayarla. Yer yoksa Prinsengracht kanalı boyunca yürüyüşe devam et."] },
        { "time": "15:30", "category": "attraction", "lat": 52.3748, "lon": 4.8790, "name": ["Jordaan canal streets", "Jordaan kanal sokakları"], "notes": ["End the afternoon with a walk through the quieter streets west of the canal.", "Öğleden sonrayı kanalın batısındaki daha sakin sokaklarda yürüyerek geçir."] }
      ] },
      { "title": ["Museumplein and Vondelpark", "Museumplein ve Vondelpark"], "stops": [
        { "time": "09:30", "category": "museum", "lat": 52.3600, "lon": 4.8852, "name": ["Rijksmuseum", "Rijksmuseum"], "notes": ["Choose your priority galleries and leave time for lunch in the square.", "Öncelikli galerileri seç ve meydan çevresinde öğle molasına zaman bırak."] },
        { "time": "14:00", "category": "museum", "lat": 52.3584, "lon": 4.8811, "name": ["Van Gogh Museum", "Van Gogh Müzesi"], "notes": ["Book a separate time slot across Museumplein.", "Museumplein’in diğer tarafındaki bu müze için ayrı saatli bilet al."] },
        { "time": "16:30", "category": "nature", "lat": 52.3581, "lon": 4.8730, "name": ["Vondelpark", "Vondelpark"], "notes": ["Finish with a park walk and pay attention at cycle-path crossings.", "Günü park yürüyüşüyle bitir. Bisiklet yolu geçişlerine dikkat et."] }
      ] }
    ]
  },
  {
    "key": "london",
    "city": ["London", "Londra"], "country": ["United Kingdom", "Birleşik Krallık"], "currency": "GBP",
    "title": ["London tour · 2 days from Westminster to the Thames", "Londra turu · Westminster’dan Thames kıyısına 2 gün"],
    "description": ["Explore Westminster and its parks on day one. Follow the Thames from St Paul’s to Tower Bridge on day two, leaving time for indoor stops in wet weather.", "İlk gün Westminster ve parklarını keşfet. İkinci gün St Paul’s’dan Tower Bridge’e Thames kıyısını takip et. Yağışlı havada kapalı duraklara zaman ayır."],
    "days": [
      { "title": ["Westminster and Trafalgar Square", "Westminster ve Trafalgar Meydanı"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 51.5007, "lon": -0.1246, "name": ["Big Ben and Parliament", "Big Ben ve Parlamento"], "notes": ["Start by Westminster station for a view of the clock tower and Parliament.", "Saat kulesi ve Parlamento manzarası için Westminster istasyonunun yanında başla."] },
        { "time": "10:30", "category": "attraction", "lat": 51.4993, "lon": -0.1273, "name": ["Westminster Abbey", "Westminster Abbey"], "notes": ["Check visitor access and book a slot if you want to see the interior.", "İçeriyi görmek istiyorsan ziyaret koşullarını kontrol et ve gerekiyorsa saat ayırt."] },
        { "time": "13:00", "category": "nature", "lat": 51.5022, "lon": -0.1329, "name": ["St James’s Park", "St James’s Parkı"], "notes": ["Walk through the park after lunch and pause by the lake.", "Öğle yemeğinden sonra parkı yürü ve göl kenarında mola ver."] },
        { "time": "15:30", "category": "museum", "lat": 51.5089, "lon": -0.1283, "name": ["National Gallery", "Ulusal Galeri"], "notes": ["Cross Trafalgar Square and check current entry or booking guidance.", "Trafalgar Meydanı’nı geç ve güncel giriş ya da rezervasyon koşullarını kontrol et."] }
      ] },
      { "title": ["City of London and the South Bank", "City of London ve güney kıyısı"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 51.5138, "lon": -0.0984, "name": ["St Paul’s Cathedral", "St Paul Katedrali"], "notes": ["Start on the north bank and walk south across Millennium Bridge.", "Kuzey kıyısından başla ve Millennium Köprüsü’nden güneye geç."] },
        { "time": "11:15", "category": "museum", "lat": 51.5076, "lon": -0.0994, "name": ["Tate Modern", "Tate Modern"], "notes": ["Choose a few collections to keep enough time for the river walk.", "Nehir yürüyüşüne zaman kalması için birkaç koleksiyon seç."] },
        { "time": "13:15", "category": "shopping", "lat": 51.5055, "lon": -0.0903, "name": ["Borough Market", "Borough Market"], "notes": ["Check market opening days and stop for lunch before heading east.", "Pazarın açık olduğu günleri kontrol et ve doğuya yürümeden önce öğle molası ver."] },
        { "time": "16:00", "category": "attraction", "lat": 51.5055, "lon": -0.0754, "name": ["Tower Bridge", "Tower Bridge"], "notes": ["Approach from the south bank for views of the bridge and the Tower of London.", "Köprü ve Londra Kulesi manzarası için güney kıyısından yaklaş."] }
      ] }
    ]
  },
  {
    "key": "prague",
    "city": ["Prague", "Prag"], "country": ["Czechia", "Çekya"], "currency": "CZK",
    "title": ["Prague tour · 2 days in Old Town and the castle district", "Prag turu · Eski şehir ve kale bölgesinde 2 gün"],
    "description": ["Spend one day between Old Town and the river, and one on the castle hill. Reach the castle area by tram if you prefer to walk downhill.", "Bir günü Eski Şehir ile nehir arasında, diğerini kale tepesinde geçir. Yokuş aşağı yürümeyi tercih edersen kale bölgesine tramvayla çık."],
    "days": [
      { "title": ["Old Town and across the Vltava", "Eski Şehir ve Vltava’nın karşı yakası"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 50.0870, "lon": 14.4207, "name": ["Old Town Square", "Eski Şehir Meydanı"], "notes": ["Start at the square and look for the Astronomical Clock on the town hall wall.", "Meydandan başla ve belediye binasının cephesindeki Astronomik Saat’i gör."] },
        { "time": "11:00", "category": "attraction", "lat": 50.0868, "lon": 14.4163, "name": ["Clementinum", "Clementinum"], "notes": ["Check guided-tour times if entering. Otherwise continue on foot towards the river.", "İçeri gireceksen rehberli tur saatlerini kontrol et. Ardından nehre doğru yürü."] },
        { "time": "13:30", "category": "attraction", "lat": 50.0865, "lon": 14.4114, "name": ["Charles Bridge", "Karl Köprüsü"], "notes": ["Cross to the west bank and leave time for a busy pedestrian route.", "Batı yakasına geç. Yoğun olabilen yaya geçişine süre bırak."] },
        { "time": "15:30", "category": "nature", "lat": 50.0839, "lon": 14.4087, "name": ["Kampa Park", "Kampa Parkı"], "notes": ["Descend from the bridge area to the riverside park.", "Köprü çevresinden nehir kıyısındaki parka in."] }
      ] },
      { "title": ["Castle hill and Malá Strana", "Kale tepesi ve Malá Strana"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 50.0898, "lon": 14.3984, "name": ["Hradčany Square", "Hradčany Meydanı"], "notes": ["Start on the hill and approach the castle courtyards from the main square.", "Güne tepede başla ve ana meydandan kale avlularına geç."] },
        { "time": "10:30", "category": "attraction", "lat": 50.0909, "lon": 14.4005, "name": ["Prague Castle and St Vitus Cathedral", "Prag Kalesi ve Aziz Vitus Katedrali"], "notes": ["Check ticket coverage and opening times for the interiors you want to visit.", "Gezmek istediğin iç mekânların bilet kapsamını ve açık olduğu saatleri kontrol et."] },
        { "time": "14:00", "category": "attraction", "lat": 50.0885, "lon": 14.4011, "name": ["Nerudova Street", "Nerudova Sokağı"], "notes": ["Walk downhill through the historic houses and pause for lunch.", "Tarihi evlerin arasından aşağı yürü ve öğle molası ver."] },
        { "time": "15:30", "category": "attraction", "lat": 50.0882, "lon": 14.4031, "name": ["Malá Strana Square", "Malá Strana Meydanı"], "notes": ["Finish near St Nicholas Church and the tram stops.", "Günü Aziz Nikola Kilisesi ve tramvay durakları çevresinde bitir."] }
      ] }
    ]
  },
  {
    "key": "athens",
    "city": ["Athens", "Atina"], "country": ["Greece", "Yunanistan"], "currency": "EUR",
    "title": ["Athens tour · 2 days from the Acropolis to the Panathenaic Stadium", "Atina turu · Akropolis’ten Panathenaic Stadyumu’na 2 gün"],
    "description": ["Start early on the Acropolis and leave the afternoons flexible in hot weather. The second day links the Ancient Agora to the National Garden and the stadium.", "Akropolis’e erken çık. Sıcak havada öğleden sonraları esnek tut. İkinci gün Antik Agora’dan Ulusal Bahçe’ye ve stadyuma uzanıyor."],
    "days": [
      { "title": ["Acropolis and Plaka", "Akropolis ve Plaka"], "stops": [
        { "time": "08:30", "category": "attraction", "lat": 37.9715, "lon": 23.7266, "name": ["Acropolis", "Akropolis"], "notes": ["Choose an early slot if available and bring water for the exposed paths.", "Varsa erken saat dilimini seç. Gölgesiz yollar için su al."] },
        { "time": "11:30", "category": "museum", "lat": 37.9684, "lon": 23.7285, "name": ["Acropolis Museum", "Akropolis Müzesi"], "notes": ["Walk downhill to the museum and check its separate ticket rules.", "Yokuş aşağı müzeye yürü. Müzenin ayrı bilet koşullarını kontrol et."] },
        { "time": "14:30", "category": "attraction", "lat": 37.9729, "lon": 23.7303, "name": ["Plaka neighbourhood", "Plaka Mahallesi"], "notes": ["Take lunch on the lower streets and explore the neighbourhood on foot.", "Alt sokaklarda öğle yemeği ye ve mahalleyi yürüyerek keşfet."] },
        { "time": "17:00", "category": "attraction", "lat": 37.9763, "lon": 23.7257, "name": ["Monastiraki Square", "Monastiraki Meydanı"], "notes": ["End at the square for an easy metro connection.", "Kolay metro bağlantısı için günü meydanda bitir."] }
      ] },
      { "title": ["Ancient Agora and the garden district", "Antik Agora ve bahçe çevresi"], "stops": [
        { "time": "09:30", "category": "museum", "lat": 37.9753, "lon": 23.7223, "name": ["Ancient Agora", "Atina Antik Agorası"], "notes": ["Give the archaeological grounds and the Stoa museum a full morning.", "Ören yerine ve Stoa müzesine sabahın büyük kısmını ayır."] },
        { "time": "13:30", "category": "attraction", "lat": 37.9755, "lon": 23.7348, "name": ["Syntagma Square", "Sintagma Meydanı"], "notes": ["Walk east through the centre after lunch towards Parliament.", "Öğle yemeğinden sonra merkezden doğuya, Parlamento’ya doğru yürü."] },
        { "time": "14:30", "category": "nature", "lat": 37.9738, "lon": 23.7368, "name": ["National Garden", "Ulusal Bahçe"], "notes": ["Find a shaded path through the garden towards the stadium.", "Stadyuma doğru giderken bahçenin gölgeli yollarını seç."] },
        { "time": "16:00", "category": "attraction", "lat": 37.9683, "lon": 23.7411, "name": ["Panathenaic Stadium", "Panathenaic Stadyumu"], "notes": ["Check last admission if you want to go inside the marble stadium.", "Mermer stadyuma girmek istiyorsan son giriş saatini kontrol et."] }
      ] }
    ]
  },
  {
    "key": "tokyo",
    "city": ["Tokyo", "Tokyo"], "country": ["Japan", "Japonya"], "currency": "JPY",
    "title": ["Tokyo tour · 3 days by neighbourhood", "Tokyo turu · Mahalle mahalle 3 gün"],
    "description": ["Group your days around Asakusa, Harajuku–Shibuya and Tsukiji–Ginza to keep transfers short. Leave room for station walks and market opening hours.", "Aktarmaları kısa tutmak için günleri Asakusa, Harajuku–Shibuya ve Tsukiji–Ginza çevresinde grupla. İstasyon yürüyüşlerine ve pazar saatlerine zaman bırak."],
    "days": [
      { "title": ["Asakusa and the Sumida River", "Asakusa ve Sumida Nehri"], "stops": [
        { "time": "09:00", "category": "attraction", "lat": 35.7148, "lon": 139.7967, "name": ["Sensō-ji Temple", "Sensō-ji Tapınağı"], "notes": ["Approach via Kaminarimon and take your time in the temple grounds.", "Kaminarimon kapısından yaklaş ve tapınak alanını acele etmeden gez."] },
        { "time": "11:30", "category": "shopping", "lat": 35.7135, "lon": 139.7883, "name": ["Kappabashi Kitchen Town", "Kappabashi Mutfak Sokağı"], "notes": ["Walk west to browse kitchenware shops. Check shop hours if visiting on a holiday.", "Mutfak gereçleri dükkânlarını gezmek için batıya yürü. Tatil gününde dükkân saatlerini kontrol et."] },
        { "time": "15:00", "category": "nature", "lat": 35.7137, "lon": 139.8016, "name": ["Sumida Park", "Sumida Parkı"], "notes": ["Return towards the river for a walk on the Asakusa bank.", "Asakusa kıyısında yürümek için nehre dön."] }
      ] },
      { "title": ["Harajuku and Shibuya", "Harajuku ve Shibuya"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 35.6764, "lon": 139.6993, "name": ["Meiji Jingū", "Meiji Jingū Tapınağı"], "notes": ["Allow time for the wooded approach from Harajuku Station.", "Harajuku İstasyonu’ndan ormanlık giriş yolunu yürümek için süre ayır."] },
        { "time": "12:00", "category": "shopping", "lat": 35.6710, "lon": 139.7042, "name": ["Harajuku and Takeshita Street", "Harajuku ve Takeshita Sokağı"], "notes": ["Browse the side streets and have lunch before continuing south.", "Güneye devam etmeden önce ara sokakları gez ve öğle yemeği ye."] },
        { "time": "15:30", "category": "attraction", "lat": 35.6595, "lon": 139.7005, "name": ["Shibuya Crossing", "Shibuya Yaya Geçidi"], "notes": ["Walk or take the train to Shibuya and leave time for the station’s busy exits.", "Shibuya’ya yürü veya trenle geç. İstasyonun yoğun çıkışları için zaman bırak."] }
      ] },
      { "title": ["Tsukiji, the gardens and Ginza", "Tsukiji, bahçeler ve Ginza"], "stops": [
        { "time": "09:00", "category": "shopping", "lat": 35.6654, "lon": 139.7707, "name": ["Tsukiji Outer Market", "Tsukiji Dış Pazarı"], "notes": ["Visit early for breakfast and check when stalls are open.", "Kahvaltı için erken gel ve tezgâhların açık olduğu saatleri kontrol et."] },
        { "time": "11:30", "category": "nature", "lat": 35.6598, "lon": 139.7627, "name": ["Hamarikyū Gardens", "Hamarikyū Bahçeleri"], "notes": ["Walk to the garden entrance and allow time for its paths and ponds.", "Bahçenin girişine yürü. Patikalar ve göletler için zaman ayır."] },
        { "time": "15:00", "category": "shopping", "lat": 35.6710, "lon": 139.7651, "name": ["Ginza", "Ginza"], "notes": ["Continue north for a late lunch or an afternoon street walk.", "Geç öğle yemeği veya öğleden sonra sokak yürüyüşü için kuzeye devam et."] }
      ] }
    ]
  },
  {
    "key": "lisbon",
    "city": ["Lisbon", "Lizbon"], "country": ["Portugal", "Portekiz"], "currency": "EUR",
    "title": ["Lisbon tour · 2 days in Alfama and Belém", "Lizbon turu · Alfama ve Belém’de 2 gün"],
    "description": ["Climb gradually from the waterfront into Alfama, then keep a separate riverside day for Belém. Allow time for slopes, cobbled streets and ticket queues.", "Kıyıdan Alfama’ya yavaş yavaş çık. Belém’in nehir kıyısına ayrı bir gün ayır. Yokuşlar, taş sokaklar ve bilet sıraları için zaman bırak."],
    "days": [
      { "title": ["Baixa and the Alfama hillside", "Baixa ve Alfama yamaçları"], "stops": [
        { "time": "09:30", "category": "attraction", "lat": 38.7078, "lon": -9.1366, "name": ["Praça do Comércio", "Praça do Comércio"], "notes": ["Start by the river before climbing into the old town.", "Eski şehre tırmanmadan önce nehir kıyısında başla."] },
        { "time": "10:30", "category": "attraction", "lat": 38.7098, "lon": -9.1328, "name": ["Lisbon Cathedral", "Lizbon Katedrali"], "notes": ["Follow the uphill streets and check visitor hours for the cathedral.", "Yokuşlu sokakları takip et ve katedralin ziyaret saatlerini kontrol et."] },
        { "time": "12:30", "category": "attraction", "lat": 38.7110, "lon": -9.1302, "name": ["Santa Luzia viewpoint", "Santa Luzia seyir noktası"], "notes": ["Pause at the viewpoint and stop for lunch in Alfama before the last climb.", "Seyir noktasında mola ver. Son yokuştan önce Alfama’da öğle yemeği ye."] },
        { "time": "15:00", "category": "attraction", "lat": 38.7139, "lon": -9.1335, "name": ["São Jorge Castle", "São Jorge Kalesi"], "notes": ["End on the hill and check the ticket queue and last entry time.", "Günü tepede bitir. Bilet sırasını ve son giriş saatini kontrol et."] }
      ] },
      { "title": ["Belém on the river", "Nehir kıyısındaki Belém"], "stops": [
        { "time": "10:00", "category": "attraction", "lat": 38.6979, "lon": -9.2067, "name": ["Jerónimos Monastery", "Jerónimos Manastırı"], "notes": ["Take public transport to Belém and check the monastery’s opening day and queue.", "Belém’e toplu taşımayla geç. Manastırın açık olduğu günü ve giriş sırasını kontrol et."] },
        { "time": "13:15", "category": "attraction", "lat": 38.6936, "lon": -9.2057, "name": ["Monument to the Discoveries", "Keşifler Anıtı"], "notes": ["After a lunch break, use the pedestrian crossing to reach the riverside monument.", "Öğle molasının ardından nehir kıyısındaki anıta yaya geçidinden ulaş."] },
        { "time": "15:00", "category": "attraction", "lat": 38.6916, "lon": -9.2160, "name": ["Belém Tower", "Belém Kulesi"], "notes": ["Walk west for the shore view. Check current access before planning an interior visit.", "Kıyı manzarası için batıya yürü. İçeriyi gezmeyi planlıyorsan güncel giriş durumunu kontrol et."] }
      ] }
    ]
  }
]
$guides$::jsonb) WITH ORDINALITY AS source(guide, position)
), inserted_trips AS (
  INSERT INTO trippath.trips(id, guide_key, title, description, city, country, currency, country_key, city_key,
    content_tr, visibility, publication, published_at)
  SELECT id, guide->>'key', guide#>>'{title,0}', guide#>>'{description,0}', guide#>>'{city,0}', guide#>>'{country,0}',
    guide->>'currency',
    CASE guide#>>'{country,0}' WHEN 'Türkiye' THEN 'turkiye' ELSE replace(lower(guide#>>'{country,0}'), ' ', '-') END,
    CASE guide->>'key' WHEN 'cappadocia' THEN 'nevsehir' WHEN 'izmir' THEN 'izmir' ELSE guide->>'key' END,
    jsonb_build_object('title', guide#>>'{title,1}', 'description', guide#>>'{description,1}',
      'city', guide#>>'{city,1}', 'country', guide#>>'{country,1}'),
    'public', 'published', CURRENT_TIMESTAMP - (position - 1) * INTERVAL '1 millisecond'
  FROM catalogue
  RETURNING id
), guide_days AS MATERIALIZED (
  SELECT trips.id AS trip_id, day.position, day.data
  FROM inserted_trips trips JOIN catalogue USING (id)
  CROSS JOIN LATERAL jsonb_array_elements(catalogue.guide->'days') WITH ORDINALITY AS day(data, position)
), inserted_days AS (
  INSERT INTO trippath.days(trip_id, position, title, content_tr)
  SELECT trip_id, position, data#>>'{title,0}', jsonb_build_object('title', data#>>'{title,1}')
  FROM guide_days
  RETURNING id, trip_id, position
)
INSERT INTO trippath.stops(day_id, position, name, category, visit_time, coordinates, notes, content_tr)
SELECT day.id, stop.position, stop.data#>>'{name,0}', stop.data->>'category', (stop.data->>'time')::time,
  ST_SetSRID(ST_MakePoint((stop.data->>'lon')::double precision, (stop.data->>'lat')::double precision), 4326)::geography,
  stop.data#>>'{notes,0}', jsonb_build_object('name', stop.data#>>'{name,1}', 'notes', stop.data#>>'{notes,1}')
FROM inserted_days day JOIN guide_days USING (trip_id, position)
CROSS JOIN LATERAL jsonb_array_elements(guide_days.data->'stops') WITH ORDINALITY AS stop(data, position);
