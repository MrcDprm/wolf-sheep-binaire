# 002 Aylık rozetler

Durum: kabul edildi, 2026-12-03

## Sorun
Seri tek bir kaçırılan günde sıfırlanır ve oyuncu o noktada bırakabilir. Günün bulmacası yalnızca o gün oynanabiliyor, geçmiş günler açılmıyor. Ayın bütün günlerini isteyen tek bir rozet, ayın ilk kaçırılan gününden sonra anlamını yitirir.

## Seçenekler
1. **Tek rozet, ayın bütün günleri:** Sudoku.com'daki gibi. Kaçırılan bir günden sonra o ay için hedef kalmaz.
2. **Geçmiş günleri açmak ve tek rozet:** Rozet kolaylaşır, seri anlamını kaybeder; günün bulmacasının bugüne ait olma fikri bozulur.
3. **Kademeli rozet:** Ayda 10 gün bronz, 20 gün gümüş, bütün günler altın.

## Seçilen yol
Seçenek 3. Kaçırılan gün oyuncuyu oyundan koparmaz, bir alt kademe hâlâ ulaşılabilir. Geçmiş günler kapalı kalır.

- Rozet saklanmaz, `useDailyStore` kayıtlarından hesaplanır: ay başına çözülen gün sayısı. 1.1'deki seri ve istatistik kararıyla aynı ilke; ayrı sayaç kayıtla çelişemez.
- Her ayın kendi çizimi var: Ocak kardan koyun, Şubat atkılı kurt, Mart kuzu, Nisan çiçek, Mayıs arı, Haziran kırkım, Temmuz hasır şapka, Ağustos karpuz, Eylül yaprak, Ekim mantar, Kasım şemsiye, Aralık bere. Dini ve resmi günlere bağlı çizim yok.
- İstatistikler ekranında yıl yıl rozet rafı. Kazanılmamış rozet gri silüet, içinde bulunulan ay için ilerleme çubuğu.
- Kademe dolduğu gün sonuç penceresinde rozet gösterilir.
- 1.2'den önce çözülen günler de sayılır; Kasım 2026'da oynayan oyuncunun rozeti güncellemeyle görünür.

## Bedel
- 12 çizim, üç kademe için renk farkı: bronz, gümüş, altın aynı çizimin çerçevesi.
- Saat ileri alınarak gelecek günün bulmacası çözülebilir; 1.1'den beri böyle, rozet bu açığı büyütmez.

## İsimler
- `src/utils/badges.ts`: `monthlyBadges(dailyResults)`, `badgeTier(solvedDays, daysInMonth)`.
- Tür: `BadgeTier = 'bronze' | 'silver' | 'gold'`.
- Bileşen: `src/components/stats/BadgeShelf.tsx`, çizimler `src/components/badges/`.
