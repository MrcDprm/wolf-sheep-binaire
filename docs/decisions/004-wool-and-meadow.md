# 004 Yün ve mera

Durum: kabul edildi, 2026-12-03

## Sorun
Puan bir unvan veriyor ama unvan bir yazıdan ibaret; harcanacak, görülecek bir karşılığı yok. Royal Match ve Gardenscapes gibi oyunlarda oyuncuyu asıl tutan şey bulmacanın kendisi değil, bulmacayla büyüyen bir yer. Bizim oyunda bu yer mera.

## Seçenekler
**Para birimi:**
1. Mevcut puanı harcanabilir yapmak. Puan unvanı belirliyor, harcayınca unvan düşer; karışık.
2. **Ayrı bir birim: yün.** Puan ve unvan olduğu gibi kalır.

**Bakiyenin saklanması:**
1. Bakiye sayacı: her kazançta artar, her alışta azalır. Kayıt bozulursa ya da iki yazma çakışırsa bakiye kayıtla çelişir.
2. **Kazanılan yün kayıtlardan hesaplanır, saklanan tek şey alınan parçaların listesi.** Bakiye = kazanılan − alınanların fiyatı.

**Mera düzeni:**
1. Serbest yerleştirme: sürükle bırak, döndür. Büyük iş, küçük ekranda zor.
2. **Sabit yerler:** Her parçanın meradaki yeri belli, alınınca orada belirir.

## Seçilen yol
Ayrı birim yün, hesaplanan bakiye, sabit yerler.

Yün kazanımı:
| Kaynak | Yün |
|---|---|
| Seviye | En iyi sonucun yıldız sayısı, yalnızca 1-300 numaralı seviyeler; en fazla 3 × 300 = 900 |
| Günün bulmacası | Çözülen gün başına 5 |
| Serbest oyun 6×6, 8×8, 10×10 | Çözülen bulmaca başına 2, 4, 6; sayılar `useFreePlayStore`'dan |

Seviye yünü `completedLevels` içinden yalnızca 1-300 arası anahtarlarla sayılır. Serbest oyun sonucu bu kayda hiç yazılmaz, karar kaydı 003; bu sınır eski ya da bozuk kayıtta başka anahtar olursa yünün 900'ü aşmasını da engeller.

Mera:
- 18 parça, toplam fiyat 1600 yün. 300 seviyeyi çoğunlukla 3 yıldızla bitiren oyuncu güncellemeyi alınca yaklaşık 900 yünle meranın yarısından fazlasını hemen kurabilir; kalanı birkaç haftalık günlük ve serbest oyunla gelir.
- Parçalar dört aşamada açılır, bir aşamanın parçalarının hepsi alınınca sonraki görünür. Her parça ayrı alınır, iki kuzu iki ayrı parçadır, dere ve köprü tek parçadır:

| Aşama | Kimlik | Parça | Fiyat |
|---|---|---|---|
| 1 | `fence` | Çit | 40 |
| 1 | `hay-bale` | Saman balyası | 40 |
| 1 | `water-trough` | Su yalağı | 40 |
| 1 | `tree` | Ağaç | 40 |
| 2 | `barn` | Ağıl | 70 |
| 2 | `sheepdog` | Çoban köpeği | 70 |
| 2 | `well` | Kuyu | 70 |
| 2 | `flower-field` | Çiçek tarlası | 70 |
| 2 | `lamb-1` | Birinci kuzu | 70 |
| 2 | `lamb-2` | İkinci kuzu | 70 |
| 3 | `stream-bridge` | Dere ve köprü | 120 |
| 3 | `shepherd-hut` | Çoban kulübesi | 120 |
| 3 | `beehive` | Arı kovanı | 120 |
| 3 | `fruit-tree` | Meyve ağacı | 120 |
| 4 | `windmill` | Yel değirmeni | 135 |
| 4 | `shepherd` | Çoban | 135 |
| 4 | `kaval` | Kaval, çobanın elinde | 135 |
| 4 | `rainbow` | Gökkuşağı | 135 |

Aşama toplamları 160, 420, 480 ve 540; hepsi 1600. Bir test, listenin 18 parça ve toplamın 1600 olduğunu denetler.
- Mera tek, yatay kaydırmasız bir sahne; 375×667 ekrana sığar. Tarz mevcut keçe ve dikiş diliyle aynı, gökyüzü gün dilimine göre değişir.
- Alınan parça kısa bir düşme ve toz animasyonuyla yerine konur; koyunlar ve kuzular merada yavaşça dolaşır.
- Menüde mera kartı: meranın küçük görünümü ve yün bakiyesi.

## Bedel
- 18 SVG çizim projenin en büyük işi. Yapay zekayla üretilmiş görsel yok; mevcut `Piece.tsx` gibi elle yazılmış SVG.
- Fiyatlar sonradan değişirse hesaplanan bakiye bazı oyuncularda eksiye düşebilir. Kural: bakiye en az 0 gösterilir, alınmış parça geri alınmaz. Fiyatlar yayından sonra düşürülebilir, yükseltilmez.
- Bakiye başka bir yoldan da eksiye düşebilir: günün bulmacası ya da serbest oyun kaydı bozulup boş okunursa kazanılan yün azalır, alınan parçalar kalır. O zaman bakiye 0 görünür ve sonraki kazançlar önce bu açığı kapatır; sonuç penceresi +5 dediği halde bakiye bir süre artmaz. Açık affedilmez: affetmek için açığı telefonda ayrıca saklamak gerekirdi, bu da bakiyeyi yeniden saklanan bir sayıya çevirirdi. Mera store'u yalnızca alınan parçaların listesini saklar.
- Para ile yün satın alınmaz. Satın alma eklenmesi ayrı bir karar olur.

## İsimler
- `src/constants/meadow.ts`: `MEADOW_ITEMS`, her parça için `id`, `stage`, `price`, sahnedeki `x`, `y`.
- `src/utils/wool.ts`: `earnedWool(user, daily, freePlay)`, `woolBalance(earned, ownedIds)`.
- Store: `useMeadowStore`, anahtar `koyun-kurt-meadow`, tek alan `owned: string[]`.
- Ekran: `app/(game)/meadow.tsx`, çizimler `src/components/meadow/`.
- Çeviri: `meadow.title` Mera, `meadow.wool` Yün.
