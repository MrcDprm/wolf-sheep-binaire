# Koyun & Kurt 1.2 planı

Durum: onaylandı, 2026-12-03.

## Amaç

1.1'de oyunun kendisi tamam: 300 seviye, günün bulmacası, seri, istatistik, gerekçeli ipucu. 300 seviyeyi bitiren oyuncunun geri gelmesi için bir neden yok ve oyun dışarıya kendini anlatmıyor. 1.2 üç işi çözer:

1. **His:** Çözüm anı ve müzik. Oynamak elde iyi hissettirsin, videoda da iyi görünsün.
2. **Geri dönme nedeni:** Bitmeyen içerik, aylık rozet, koleksiyon ve büyüyen mera.
3. **Yayılma:** Metinle paylaşım ve Game Center sıralaması.

İlkeler değişmez: hesap yok, reklam yok, satın alma yok, kendi sunucumuz yok. Game Center tek dış servis ve Apple'ın kendi altyapısı.

## Kapsam ve iş sırası

Her madde ayrı branch ve ayrı PR. Sıra, küçük ve bağımsız işten büyüğe; her PR kendi başına yayınlanabilir durumda bırakır.

| # | Branch | İş | Karar kaydı | Boyut |
|---|---|---|---|---|
| 0 | `docs/v1-2-plan` | Bu plan ve karar kayıtları | hepsi | - |
| 0b | `chore/ci` | Yapıldı, PR #29: test, tip ve lint çalıştıran CI, PR şablonu, `main` için branch koruması | yok | S |
| 1 | `feat/solve-celebration` | Çözüm anı: satır satır dalga, koyun zıplar, kurt başını kaldırır, yün parçacıkları. Hareketi azalt açıksa yalnızca kısa bir parlama | yok | S |
| 2 | `feat/music` | Mera müziği döngüsü, taş koyunca yükselen notalar, Ayarlar'da Müzik ve Ses ayrı | 001 | S-M |
| 3 | `feat/share-text` | Günün bulmacası için metinle paylaşım | yok | S |
| 4 | `feat/monthly-badges` | Aylık rozetler: 10, 20 ve bütün gün; İstatistikler'de rozet rafı | 002 | S-M |
| 5 | `feat/free-play` | Serbest oyun: 6×6, 8×8, 10×10, üç zorluk, bitmeyen bulmaca | 003 | M |
| 6 | `feat/wool` | Yün hesabı: kazanılan yün kayıtlardan hesaplanır | 004 | S |
| 7 | `feat/meadow` | Mera ekranı: yünle alınan parçalar, sabit yerlerde | 004 | L |
| 8 | `feat/collection` | Koleksiyon: koyun ve kurt görünümleri, mevsim şapkası | 005 | M |
| 9 | `feat/game-center` | Game Center: günün bulmacası günlük sıralaması ve toplam yıldız sıralaması | 006 | M |
| 10 | `chore/release-1-2` | Sürüm 1.2.0, mağaza metinleri ve görselleri, takuzu ve binairo kelimeleri, derleme | yok | S |

### 1. Çözüm anı
- Tahta çözülünce sonuç penceresinden önce 1,3 saniyelik bir gösteri: satırlar yukarıdan aşağı sırayla hafifçe zıplar, her satırda koyunlar zıplar, kurtlar başını kaldırır, sonunda keçeden yün parçacıkları yükselir.
- `react-native-reanimated` zaten projede; yeni bağımlılık yok.
- Ekrana dokununca gösteri atlanır, sonuç penceresi hemen gelir.
- Hareketi azalt açıksa zıplama ve parçacık yok, tahta bir kez parlar.

### 2. Müzik ve dokunuş notaları
- Ayrıntı karar kaydı 001'de.
- Ayarlar'da Ses anahtarı ikiye ayrılır: Müzik ve Ses efektleri. Eski `soundEnabled` ayarı Ses efektleri olarak korunur; Müzik varsayılan açık, ses düzeyi düşük.
- Müzik menüde ve oyunda çalar, uygulama arka plana geçince durur. Telefonun sessiz anahtarına uyar.
- Taş koyunca kısa bir tel sesi; arka arkaya hızlı konan taşlarda notalar pentatonik dizide yükselir, 1,5 saniye ara verilince dizinin başına döner.

### 3. Metinle paylaşım
Günün bulmacası sonucunda mevcut görsel paylaşımın yanına Metin olarak paylaş düğmesi. Örnek:

```
Koyun & Kurt · 3 Aralık · Zor
⏱️ 01:23 · 💡 0 · 🔥 12 gün
🐑🐺🐑🐺🐑🐺
https://apps.apple.com/app/id6829908940
```

Bulmacanın cevabı metne girmez; altıncı satırdaki hayvan dizisi süsdür, her gün aynıdır. Metin `src/utils/shareText.ts` içinde saf fonksiyon, testli.

### 4-9
Karar kayıtlarında.

### 10. Yayın
- Mağaza açıklamasında takuzu, binairo, mantık bulmacası kelimeleri doğal cümle içinde. Tango hiçbir mağaza alanına girmez: başka bir uygulamanın adı, Apple 2.3.7 maddesiyle reddeder.
- Yeni ekran görüntüleri: mera, serbest oyun, koleksiyon, çözüm anı.
- App Privacy formu Game Center için gözden geçirilir.

## Ölçüler

- 8×8 ve 10×10 üretimi 2026-12-03'te Node'da ölçüldü. Zor için planlanan açık taş sayılarıyla, 6×6'da 11, 8×8'de 19, 10×10'da 30, her boyutta 30'ar bulmaca üretildi; hepsi en fazla 2 denemede ipucu motoruyla tahminsiz çözülebilir çıktı. 10×10'da ortanca 27 ms, en fazla 125 ms. Deneme sınırı ve sınır dolunca ne olacağı karar kaydı 003'te.
- 10×10 tahtada iPhone SE genişliğinde hücre yaklaşık 26 px olur. Dokunma alanı küçük ama kullanılabilir; 10×10 için hücreler arası boşluk 5 px'ten 3 px'e iner.

## Test ve deneme

- Saf mantık için Node testleri: yün hesabı, rozet, açılma koşulları, serbest oyun tohumu ve kayıt denetimi, paylaşım metni.
- Ekranlar Expo web önizlemesinde, port 8090.
- Game Center tek yerel değişiklik. Telefonda deneme için bir TestFlight derlemesi, yayın için bir derleme: toplam 2 iOS derlemesi. Odd Lives'ın 14 Aralık çıkışı Aralık bütçesinden önce gelir, bu yüzden Koyun & Kurt derlemeleri 14 Aralık'tan sonra.

## Kayıt değişiklikleri

Yeni store'lar ayrı anahtarlarla eklenir, eski kayıtlara dokunulmaz:

| Store | Anahtar | İçerik |
|---|---|---|
| `useFreePlayStore` | `koyun-kurt-free-play` | Boyut ve zorluk başına çözülen sayısı, en iyi süre, yarım bulmacanın tohumu |
| `useMeadowStore` | `koyun-kurt-meadow` | Alınan mera parçalarının listesi |
| `useCollectionStore` | `koyun-kurt-collection` | Seçili koyun, seçili kurt, mevsim şapkası açık mı |
| `useSettingsStore` | mevcut | `musicEnabled` eklenir, `persistedData.ts` içindeki `SettingsData` ve `BOOLEAN_SETTINGS`'e de girer; `soundEnabled` anlamı korunur |

Her yeni store `safeJSONStorage` ve `persistedData.ts` tarzı alan alan denetimle yazılır.

Seviye numarası aralıkları, karar kaydı 003:
| Aralık | Ne |
|---|---|
| 1-300 | Sabit seviyeler; puan, unvan, yün ve toplam yıldız yalnızca bunlardan |
| 100000-199999 | Günün bulmacası, 100000 artı gün numarası |
| 200000 ve üstü | Serbest oyun, `FREE_PLAY_ID_BASE + boyut × 10000 + zorluk × 1000` |
