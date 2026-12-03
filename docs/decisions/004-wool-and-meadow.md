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
| Seviye | En iyi sonucun yıldız sayısı; en fazla 3 × 300 = 900 |
| Günün bulmacası | Çözülen gün başına 5 |
| Serbest oyun 6×6, 8×8, 10×10 | Çözülen bulmaca başına 2, 4, 6 |

Mera:
- 18 parça, toplam fiyat 1600 yün. 300 seviyeyi çoğunlukla 3 yıldızla bitiren oyuncu güncellemeyi alınca yaklaşık 900 yünle meranın yarısından fazlasını hemen kurabilir; kalanı birkaç haftalık günlük ve serbest oyunla gelir.
- Parçalar dört aşamada açılır, bir aşamanın parçalarının hepsi alınınca sonraki görünür:
  1. Çit, saman balyası, su yalağı, ağaç
  2. Ağıl, çoban köpeği, kuyu, çiçek tarlası, iki kuzu
  3. Dere ve köprü, çoban kulübesi, arı kovanı, meyve ağacı
  4. Yel değirmeni, çoban, kaval, gökkuşağı
- Mera tek, yatay kaydırmasız bir sahne; 375×667 ekrana sığar. Tarz mevcut keçe ve dikiş diliyle aynı, gökyüzü gün dilimine göre değişir.
- Alınan parça kısa bir düşme ve toz animasyonuyla yerine konur; koyunlar ve kuzular merada yavaşça dolaşır.
- Menüde mera kartı: meranın küçük görünümü ve yün bakiyesi.

## Bedel
- 18 SVG çizim projenin en büyük işi. Yapay zekayla üretilmiş görsel yok; mevcut `Piece.tsx` gibi elle yazılmış SVG.
- Fiyatlar sonradan değişirse hesaplanan bakiye bazı oyuncularda eksiye düşebilir. Kural: bakiye en az 0 gösterilir, alınmış parça geri alınmaz. Fiyatlar yayından sonra düşürülebilir, yükseltilmez.
- Para ile yün satın alınmaz. Satın alma eklenmesi ayrı bir karar olur.

## İsimler
- `src/constants/meadow.ts`: `MEADOW_ITEMS`, her parça için `id`, `stage`, `price`, sahnedeki `x`, `y`.
- `src/utils/wool.ts`: `earnedWool(user, daily, freePlay)`, `woolBalance(earned, ownedIds)`.
- Store: `useMeadowStore`, anahtar `koyun-kurt-meadow`, tek alan `owned: string[]`.
- Ekran: `app/(game)/meadow.tsx`, çizimler `src/components/meadow/`.
- Çeviri: `meadow.title` Mera, `meadow.wool` Yün.
