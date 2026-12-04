# 001 Müzik ve dokunuş notaları

Durum: kabul edildi, 2026-12-03

## Sorun
Oyunda yalnızca altı kısa efekt var, müzik yok. Müzik hem oyunun havasını kurar hem de TikTok ve Shorts videolarında oyunun tanınan sesi olur. Videoda kullanılan müzik telif bildirimi almamalı.

## Seçenekler
1. **Kendi sentezimiz:** `scripts/make-music.py`, mevcut `make-sounds.py` gibi numpy ve scipy ile tohumlu üretim. Kaval benzeri üflemeli ses, yumuşak tel, alçak bir dolgu. Telif sorunu yok, tekrar üretilebilir, mülakatta anlatılır. Kalite sınırlı; sentez bir melodiyi ancak sade tuttuğumuzda iyi taşır.
2. **CC0 parça:** OpenGameArt gibi kaynaklardan kamu malı bir parça. Kalite daha yüksek olabilir ama aynı parça başka oyunlarda ve videolarda da çıkar; TikTok'ta bazı serbest parçalar yine de içerik eşleşmesine düşebiliyor.
3. **Pixabay benzeri lisanslı parça:** Uygulamada kullanım serbest ama lisans metni değişebilir ve video platformlarında hak talebi riski var.

## Seçilen yol
Seçenek 1. Oyunun kendine ait ve hiçbir yerde başka çalmayan bir sesi olur; videolarda telif riski sıfır. Sesler zaten bu yolla üretildi, aynı araç zinciri kullanılır.

Müzik:
- Yaklaşık 48 saniyelik, kesintisiz dönen tek parça. Do majör pentatonik, dakikada 84 vuruş.
- Gün dilimine göre değişmez; tek parça. Ses düzeyi efektlerin altında.
- `assets/music/meadow.mp3`, 128 kbps mono, yaklaşık 750 KB.

Dokunuş notaları:
- Pentatonik dizide 8 kısa tel notası, `assets/sounds/note-1.mp3` … `note-8.mp3`.
- Taş konunca sıradaki nota çalar; 1,5 saniye dokunulmazsa sıra başa döner. Taş silinince nota çalmaz.
- Notalar mevcut `playOnce` kuralına girmez, kendi oynatıcı havuzundan çalar; hata ve tamamlama sesleri notayı keser.

## Bedel
- Uygulama boyutu yaklaşık 1 MB artar.
- Müzik beğenilmezse yeniden sentezlemek gerekir; tohum ve parametreler betikte durduğu için hızlı.
- `expo-audio` ile döngü: `player.loop = true`. Arka plana geçişte durdurma `AppState` ile, mevcut duraklatma akışına eklenir.
- Ses oturumu açılışta `setAudioModeAsync` ile ambient kurulur: sessiz anahtarına uyar, oyuncunun kendi müziğiyle birlikte çalar. Kurulmazsa iOS'un varsayılan oturumu diğer uygulamaların sesini keser.
- Kulaklık çıkarılınca iOS müziği durdurur ve uygulama onu kendiliğinden yeniden başlatmaz; ses hoparlörden birden çıkmasın diye bilerek böyle bırakıldı. Müzik uygulamaya dönüşte ya da ayar açılıp kapatılınca sürer.

## İsimler
- Ayar: `musicEnabled`, varsayılan `true`. Mevcut `soundEnabled` Ses efektleri olarak kalır.
- Kayıt denetimi: `musicEnabled`, `src/store/persistedData.ts` içindeki `SettingsData` türüne ve `BOOLEAN_SETTINGS` listesine eklenir. Eklenmezse kayıttan okunurken alan atılır ve kapatılan müzik uygulama yeniden açılınca geri gelir; bunu yakalayan bir test yazılır. Eski kayıtta alan yoksa varsayılan `true` kullanılır.
- Çeviri anahtarları: `settings.music`, `settings.soundEffects`.
- Hook: `useMusic`, kök `_layout.tsx` içinde bir kez.
