# 005 Koleksiyon ve mevsim şapkası

Durum: kabul edildi, 2026-12-03

## Sorun
Taşlar oyunun yüzü ama hep aynı. Yeni görünümler hem bir hedef hem de video için değişiklik demek. Sınır: 1.0'dan beri koyun yuvarlak, kurt köşeli; renk körü oyuncu bu şekil farkıyla oynuyor. Görünüm bu farkı bozmamalı.

## Seçenekler
**Açılma:**
1. Yünle satın alma. Yün mera ile yarışır, oyuncu ikisinden birini seçmek zorunda kalır.
2. **Başarıyla açılma:** Yıldız, rozet, serbest oyun sayısı. Yün meraya kalır.

**Saklama:**
1. Açılan görünümlerin listesini saklamak.
2. **Açılmayı her seferinde kayıtlardan hesaplamak**, yalnızca seçimi saklamak. Rozet ve yünle aynı ilke.

## Seçilen yol
Başarıyla açılma, hesaplanan durum.

Koyunlar, silüet her zaman yuvarlak:
| Görünüm | Açılma |
|---|---|
| Kıvırcık | Baştan açık |
| Merinos, kabarık yün | 100 yıldız |
| Karaman, kahverengi yüz | 300 yıldız |
| Sakız, göz çevresi siyah | İlk altın rozet |
| Kara koyun | 10×10'da 10 bulmaca |

Kurtlar, silüet her zaman köşeli:
| Görünüm | Açılma |
|---|---|
| Gri kurt | Baştan açık |
| Kızıl kurt | 200 yıldız |
| Kış kurdu, beyaz | 3 rozet, herhangi kademe |
| Gece kurdu, siyah ve sarı göz | 50 serbest oyun bulmacası |
| Yaşlı kurt, gri burun | 900 yıldız, bütün seviyeler 3 yıldız |

Mevsim şapkası:
- Mevsim telefonun tarihinden: Aralık-Şubat bere ve atkı, Mart-Mayıs çiçek tacı, Haziran-Ağustos hasır şapka, Eylül-Kasım yaprak.
- Varsayılan açık, Koleksiyon ekranından kapatılır. Koşulu yok, herkese açık; amaç her mevsim oyunun ve videoların değişmesi.
- Şapka taşın üst kısmına çizilir, silüeti değiştirmez.

Görünüm her yerde geçerli: tahta, takvim, paylaşım görseli, öğretici.

## Bedel
- 8 yeni görünüm ve 4 şapka çizimi. `Piece.tsx` bir `variant` ve `hat` alacak şekilde açılır.
- Yeni bir görünüm eklemek için kod değişikliği gerekir; bu bilerek böyle, ayrı bir veri dosyası yok.

## İsimler
- `src/constants/collection.ts`: `SHEEP_SKINS`, `WOLF_SKINS`, `seasonOf(date)`.
- `src/utils/unlocks.ts`: `unlockedSkins(stats)`; koşullar saf fonksiyon, testli.
- Store: `useCollectionStore`, anahtar `koyun-kurt-collection`: `sheepSkin`, `wolfSkin`, `seasonalHat`.
- Ekran: `app/(game)/collection.tsx`.
