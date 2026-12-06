# 009 Numaralı serbest oyun ve 10×10'un kaldırılması

Durum: kabul edildi, 2026-12-06. Karar kaydı 003'teki boyut ve zorluk seçimli serbest oyunun yerine geçer; üretici, deneme sınırı ve tahminsiz çözülebilirlik kuralı 003'te kalır.

## Sorun
- Bugünkü serbest oyunda oyuncu boyut ve zorluk seçiyor, sonra aynı türden bulmacalar geliyor. Bir hedef, bir ilerleme ve sürpriz yok. Tomb of the Mask gibi oyunlarda oyuncuyu tutan şey numaralı, bitmeyen seviyeler: Seviye 412'yi geçtim demek.
- 10×10'da hücreler çok küçülüyor ve gözü yoruyor.

## Seçenekler
**Seviyenin içeriği:**
1. Her seviye için rastgele tohum, telefonda. Her oyuncunun Seviye 412'si farklı olur; sıralamada aynı seviyeyi karşılaştırmak anlamsızlaşır.
2. **Seviye numarasından türetilen tohum:** Seviye 412 herkes için aynı bulmaca. Sıralama adil olur, oyuncular aynı seviyeyi konuşabilir. Kayda yalnızca seviye numarası yazılır.

**Boyut ve zorluk:**
- Her seviyede boyut, 6×6 ya da 8×8, ve zorluk, Kolay, Orta ya da Zor, seviye numarasının tohumundan rastgele seçilir. Bir seviye 6×6 Zor, sonraki 8×8 Kolay olabilir.
- Seviye ilerledikçe zorluğun ağırlığı artsın mı, kullanıcıyla seçilir; aşağıdaki açık soru.

## Seçilen yol
Seçenek 2, seviye numarasından türetilen tohum.

- Seviyeler 1'den başlar, sınırı yoktur. Oyuncu sırayla oynar; seviye geçilmeden sonraki açılmaz, atlama yok.
- Seviye `n` için tohum `levelSeed(n)`: `n` sabit bir sayıyla karıştırılıp 32 bitlik tohuma çevrilir. Aynı tohumdan önce boyut ve zorluk, sonra bulmaca üretilir.
- **Altın test:** İlk 50 seviyenin boyut, zorluk ve tahtası bir özet değeriyle teste sabitlenir. Üreticide yapılan bir değişiklik herkesin seviyelerini değiştirirse test kırılır; seviyeler yanlışlıkla değişmez.
- Seviye sonunda pencere: süre, Seviye 413'e geç düğmesi. Yıldız yok; yün 004'teki gibi boyut ve zorluğa göre gelir.
- Yarım seviye saklanır: kayıtta yalnızca seviye numarası durur, açılışta aynı bulmaca yeniden üretilir.
- Seviye numarası aralığı: `FREE_PLAY_ID_BASE + n`, `FREE_PLAY_ID_BASE = 200000` aynı kalır. Boyut ve zorluktan türeyen eski numaralar kalkar.
- Menüdeki Serbest oyun girişinde sıradaki seviye görünür: Serbest oyun · Seviye 413. Boyut ve zorluk seçim ekranı kalkar.

**Zorluğun ilerlemesi, ağırlıklı rastgele:**
- Tamamen rastgele seçenek de konuşuldu; kullanıcı 2026-12-05'te ağırlıklıyı seçti.
- Her seviyede altı türün hepsi çıkabilir; yalnızca olasılıklar seviye numarasıyla kayar. Kayma 200. seviyede tavana ulaşır, sonrası sabit.
- Zorluk payı: Seviye 1'de Kolay yüzde 45, Orta yüzde 35, Zor yüzde 20. Seviye 200 ve sonrasında Kolay yüzde 20, Orta yüzde 35, Zor yüzde 45. Arası doğrusal.
- 8×8 payı: Seviye 1'de yüzde 30, Seviye 200 ve sonrasında yüzde 60. Arası doğrusal.
- Dağılım saf fonksiyon, testli: 1., 100. ve 200. seviye çevresinde binlerce seviye üretilip oranların hedefe yakın çıktığı denetlenir.

**10×10 kaldırılır:**
- `BoardSize` yalnızca `6 | 8`. 10×10'a ait boşluk kuralı `SMALL_GAP` kalkar.
- Koleksiyondaki kara koyun bugün 10×10'da 10 bulmaca istiyor, `src/constants/collection.ts:91`. Yeni koşul: serbest oyunda 30. seviyeyi geçmek.
- README, README.tr, App Store metinleri, inceleme notu ve serbest oyun ekran görüntüsü 10×10'u anıyor; yayın PR'ında güncellenir.

**Kayıt:**
- 1.2 henüz mağazada değil; serbest oyun kaydı yalnızca TestFlight cihazlarında var. Yeni anahtar kullanılır, `koyun-kurt-free-play-v2`; eski anahtar okunmaz ve açılışta silinir.
- Kayıtta: sıradaki seviye, yarım seviye var mı, boyut ve zorluk başına çözülen sayısı ve en iyi süre. Son ikisi yün hesabı ve istatistikler bugünkü haliyle çalışsın diye kalır.
- Kayıt denetimi seviye numarası için 1 ve üstü güvenli tam sayı kabul eder; bozuk kayıtta seviye 1'e değil, çözülen sayılarının toplamı artı bire döner. Böylece bozulan kayıt oyuncunun ilerlemesini sıfırlamaz.

## Bedel
- Seviyeler üretici koda bağlı. Üretici ileride değişirse seviyeler de değişir; altın test bunu yakalar, değişiklik bilerek yapılırsa sürüm notunda söylenir.
- Atlama olmadığı için zor bir seviyede takılan oyuncu ipucuna başvurur; ipucu sınırsız olduğu için kilitlenme olmaz.
- 8×8 Zor üretimi Node'da en fazla 27 ms; telefonda yine ekran açıldıktan sonraki karede yapılır.

## İsimler
- Motor: `src/engine/freePlay.ts`: `levelSeed(n)`, `freePlayLevelSpec(n)` boyut, zorluk ve bulmaca tohumunu verir, `createFreePlayLevel(n)`, `freePlayLevelId(n)`, `isFreePlayLevelId`.
- Store: `useFreePlayStore`, alanlar `nextLevel`, `inProgress`, `records`.
- Ekran: `app/(game)/free-play/index.tsx` doğrudan sıradaki seviyeyi açar; `[key].tsx` yerine `[level].tsx`.
- Çeviri: `freePlay.level` Seviye {{n}}, `freePlay.next` Seviye {{n}}'e geç.
