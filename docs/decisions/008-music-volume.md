# 008 Müzik ses düzeyi ve yeni parça

Durum: kabul edildi, 2026-12-06. Karar kaydı 001'deki müzik parçasının ve `musicEnabled` ayarının yerine geçer.

## Sorun
TestFlight denemesinde müzik tiz ve rahatsız edici bulundu. Bazı oyuncular müziği tamamen kapatmak istemez, yalnızca kısmak ister; bugün tek seçenek açık ya da kapalı.

## Seçenekler
**Ayar biçimi:**
1. Kaydırıcı: `@react-native-community/slider`, yeni yerel bağımlılık. İnce ayar verir ama küçük ekranda tutması zor, ekran okuyucuyla kullanımı ayrıca ayarlanmalı.
2. **Dört kademe:** Kapalı, Düşük, Orta, Yüksek. Mevcut düğme bileşenleriyle yapılır, bağımlılık yok, tek dokunuşla seçilir. Oyunlarda müzik ayarı çoğunlukla bu kadar ince gerekmez.

**Parça:**
1. Mevcut parçanın ses düzeyini düşürmek. Tizlik ses düzeyinden değil, yüksek perdeden ve keskin tınıdan geliyor; düşürmek yetmez.
2. **Yeni parça, aynı yoldan:** `scripts/make-music.py` ile yeniden sentez. Telif riski yine sıfır.

## Seçilen yol
Dört kademe ve yeni parça.

- Ayar `musicVolume`: 0 Kapalı, 1 Düşük, 2 Orta, 3 Yüksek. Varsayılan 1 Düşük.
- Kademelerin ses kazancı: 0, 0,15, 0,30, 0,45. Bugünkü sabit düzey 0,35.
- 1.2 henüz mağazada değil, `musicEnabled` yalnızca TestFlight kayıtlarında var. Yine de geçiş yazılır: eski kayıtta `musicEnabled` false ise `musicVolume` 0 olur, yoksa varsayılan.
- Ayarlar'da Müzik satırı dört parçalı bir seçici olur. Ekran okuyucu her kademeyi seçilebilir düğme olarak okur.
- Kademe değişince müzik kesilmeden yeni düzeye kısa bir geçişle iner ya da çıkar, karar kaydı 007'deki ses düğümüyle.

**Yeni parça:**
- Tizliği gidermek için: melodi alçak perdede kalır, en yüksek nota do5'in altında; sert başlayan tınılar yerine yumuşak girişli sesler; yüksek frekanslar hafif bir süzgeçle kısılır.
- Karakter sakin akustik, kullanıcı 2026-12-05'te seçti; ambient dolgu ve marimba da konuşuldu. Alçak perdede yumuşak tel ve gitar benzeri çekme sesler, dakikada 70 civarı vuruş.
- Bu yönde iki aday üretilir, her biri yaklaşık 20 saniyelik örnek olarak dinletilir; seçilen tam parça olarak üretilir.
- Dosya adı aynı kalır, `assets/music/meadow.mp3`; tohum ve parametreler betikte durur.
- 2026-12-07'de iki aday dinletildi: A parmakla gitar, B viyolonsel ve gitar. Kullanıcı B'yi seçti: Fa majör, dakikada 66 vuruş, 16 ölçü, yaklaşık 58 saniye. Melodi Fa3 ile La4 arasında. Dokunuş notaları Sol3'ten Do5'e iner ve melodiyle aynı Fa pentatonikte kalır: Sol La Do Re Fa Sol La Do. Betik her dosya için 2 kHz üstü enerji oranını yazdırır.
- Dokunuş notaları da aynı alçak aralığa çekilir ki müzikle uyumlu kalsın; nota sayısı ve sırası değişmez.

## Bedel
- Dört kademe, kaydırıcı kadar ince ayar vermez; yetmezse kademe sayısı artırılır, kayıt biçimi bunu kaldırır.
- Yeni parça beğenilmezse yeniden sentez gerekir; aday dinletme bunu baştan azaltır.
- `musicEnabled` alanı kayıttan kalkar; kayıt denetimi `musicVolume` için 0 ile 3 arası tam sayı kabul eder, dışındaki değerde varsayılana döner. Bunu yakalayan test yazılır.

## İsimler
2026-12-07'de kodla eşlendi. Çeviri anahtarları iç içe değil düz yazıldı, çünkü `settings` altındaki diğer anahtarlar da düz, örneğin `settings.soundEffects`. Kazançlar dizi yerine kademe numarasıyla okunan bir nesnede durur; tür, her kademenin bir kazancı olduğunu denetler.

- Ayar: `musicVolume`, tür `MusicVolume = 0 | 1 | 2 | 3`; `persistedData.ts` içinde kendi denetimiyle. Store eylemi `setMusicVolume`.
- Sabitler, `src/constants/audio.ts`: `MUSIC_GAINS` kademe başına kazanç, `MUSIC_VOLUMES` kademelerin sırası, `DEFAULT_MUSIC_VOLUME`, denetim için `isMusicVolume`.
- Çeviri: `settings.musicOff`, `settings.musicLow`, `settings.musicMedium`, `settings.musicHigh`.
