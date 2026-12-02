# HABER BÜLTENİ — ilk mobil MVP

React Native + Expo ile Android ve iOS için hazırlanmış başlangıç uygulaması.

## Tasarım güncellemesi
- Koyu lacivert marka başlığı, kırmızı vurgu rengi ve açık gri içerik zemini
- Öne çıkan haber kartı ve daha belirgin haber hiyerarşisi
- RSS öğesinde mevcutsa haber görselini otomatik gösterme; görsel yoksa tasarım yedeği
- Haber akışının üzerinde tıklanabilir son dakika şeridi
- Standart haber kartlarında küçük görsel alanı
- Yenilenmiş kategori sekmeleri, arama alanı, kayıt durumu ve alt gezinme
- Reklam alanları için daha bütünleşik sponsorlu alan tasarımı

## İçerik
- Google Haberler RSS aramasından Türkçe haber akışı
- Gündem, Dünya, Ekonomi, Spor, Teknoloji ve Sağlık kategorileri
- Haber arama
- Haberleri kaydetme (şimdilik uygulama belleğinde; uygulama kapanınca sıfırlanır)
- Habere dokununca yayıncının/orijinal haber sayfasının açılması
- Reklam yer tutucuları (gerçek reklam değildir)

## Çalıştırma
1. Node.js LTS kurun.
2. Bu klasörde terminal açın.
3. `npm install`
4. `npx expo start`
5. Android için Expo Go ile QR kodu tarayın. iPhone için Expo Go ile QR kodu tarayın.

Gerekirse:
- `npx expo start --clear`

## Önemli yayın öncesi işler
- Google Haberler RSS erişimi/kararlılığı test edilmeli; üretim sürümünde RSS sağlayıcısının koşulları ve haber yayıncılarının kullanım hakları incelenmelidir.
- Haber başlığı, kısa açıklama, kaynak ve orijinal bağlantı gösterilir. Tam haber metni kopyalanmaz.
- Reklam kutuları yalnızca tasarım yer tutucusudur. Gerçek reklam için AdMob hesabı, uygulama kimlikleri, reklam birimi kimlikleri, gizlilik bildirimi ve gerekli izinler eklenmelidir. `react-native-google-mobile-ads` Expo Go'da doğrudan çalışmaz; EAS development/production build gerekir.
- Kaydedilen haberler kalıcı değildir; sonraki aşamada AsyncStorage veya Supabase eklenmelidir.
- Üretim sürümünde RSS isteklerini sunucu tarafında önbellekleyen bir API katmanı önerilir.
- Uygulama mağazalarına gönderim öncesi gizlilik politikası, içerik kaynakları, uygulama ikonları, ekran görüntüleri ve mağaza kayıtları tamamlanmalıdır.

## Paket
Expo SDK 54. Paket sürümleri proje başlangıç ayarlarıdır; `npx expo install --check` ile uyumluluğu doğrulayın.

## Bildirim durumu
Bu kaynak paketinde haber akışının üstünde görünen "SON DAKİKA" şeridi bulunur. Cihazın bildirim merkezine gerçek zamanlı push bildirimi gönderimi henüz etkin değildir. Bunun için Expo Notifications yapılandırması ve sunucu tarafında push token kaydı/gönderimi (ör. Expo Push Service) gerekir; bu ZIP tek başına push altyapısı içermez.
