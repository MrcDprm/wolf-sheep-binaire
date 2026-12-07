# 007 Ses motoru ve dokunuş hızı

Durum: kabul edildi, 2026-12-06. Karar kaydı 001'in ses çalma kısmının yerine geçer; müzik ve notaların kendisi 001'de kalır.

## Sorun
1.2.0 build 5 TestFlight denemesinde iki şikayet:
1. Hızlı oynarken konan taşların çoğu nota çalmıyor. Oyuncu bilerek hızlı oynuyor, çünkü kısa süre daha iyi sonuç.
2. Art arda iki hızlı dokunuş 1.1'de rahat çalışıyordu, şimdi oyun ağır hissettiriyor.

1.1 ile 1.2 arasında dokunuş yolundaki tek yeni iş nota çalmak. 1.1'de `handleTapCell` yalnızca `tapCell` ve titreşim yapıyordu; 1.2'de her taşta `playNote` da çalışıyor, `src/hooks/useGameEngine.ts:260`. Tahta bileşenlerindeki değişiklikler yalnızca çözüm anına ait, dokunuşta çalışmıyor.

Koddan görülen nedenler; telefonda ölçülmedi, ölçüm bu kaydın uygulama adımında yapılır:
- **Oynatıcı ilk dokunuşta oluşuyor.** Her notanın oynatıcısı o nota ilk kez gerektiğinde `createAudioPlayer` ile oluşturuluyor ve oyun ekranı kapanınca siliniyor. Her seviyenin ilk sekiz dokunuşunda dosya yüklenirken `play()` çağrılıyor; yüklenmemiş oynatıcı sesi ya geç çalıyor ya hiç çalmıyor. Oluşturma JavaScript iş parçacığında yapılıyor, dokunuşu da bekletiyor.
- **Her notanın tek oynatıcısı var.** `expo-audio` iOS'ta AVPlayer kullanıyor. AVPlayer uzun parça çalmak için yapılmış: başlama gecikmesi var ve `seekTo(0)` eşzamansız. Hemen ardından gelen `play()` geri sarma bitmeden çalışınca çalış kaybolabiliyor.
- **Her dokunuşta birkaç yerel çağrı** aynı iş parçacığında sırayla yapılıyor: geri sarma, çalma, titreşim.

## Seçenekler
1. **`expo-audio` içinde düzeltme:** Oynatıcılar uygulama açılınca bir kez yüklenir, her nota için 3 oynatıcılık havuz kurulur, geri sarma beklenmeden sıradaki boş oynatıcı çalar. Yeni bağımlılık yok. Ama AVPlayer'ın başlama gecikmesi kalır; çok hızlı dokunuşta yine kayıp olabilir.
2. **`react-native-audio-api`:** Software Mansion'ın Web Audio API karşılığı. Ses dosyaları bir kez çözülüp bellekte tutulur, her dokunuşta çok hafif bir kaynak düğümü oluşturulup çalınır; aynı nota üst üste sınırsız çalabilir, gecikme milisaniyeler düzeyinde. Expo'nun kendi ses belgesi, oyunlardaki üst üste binen efektler için bu kütüphaneyi öneriyor. Yerel bağımlılık, yeni derleme ister.
3. **`expo-av`:** Kullanımdan kalktı, seçilmez.

## Seçilen yol
Seçenek 2, bütün sesler için: notalar, efektler ve müzik. `expo-audio` kaldırılır.

- Uygulamada tek bir ses bağlamı olur, `src/services/audio.ts`. Açılışta bütün kısa sesler çözülüp belleğe alınır; dokunuş yolunda dosya yüklenmez.
- Nota çalmak her dokunuşta yeni bir kaynak düğümü oluşturup başlatmaktır; önceki nota kesilmez, kendi kendine söner.
- Hata ve tamamlama sesleri notaları susturma kuralı aynen korunur: çalan notalar ortak bir ses düğümüne bağlanır, hata sesi gelince o düğümün sesi kısa bir sürede sıfıra iner.
- Müzik de aynı bağlamda döngüde çalar; ses düzeyi ayarı ses düğümüyle yapılır, karar kaydı 008. Her müzik kaynağının kendi ses düğümü olur: müzik kısılırken yeniden açılırsa yeni kaynak eskisiyle aynı yerden başlar, eskisi kendi düğümünde söner ve ikisi yankı yapmaz.
- Uygulama arka plandayken hiçbir kaynak başlatılmaz. Kütüphane, askıdaki bağlamda başlatılan kaynağın bağlamı kendiliğinden yeniden çalıştırdığı için bu durum motorda tutulur; arka plandayken çözülmesi biten müzik öne gelince başlar.
- Web'de ses bağlamı, tarayıcının kullanıcı etkileşimi saydığı ilk olayda açılır: dokunmatik ekranda parmak kalkınca, fareyle basınca, klavyede.
- iOS ses oturumu bu kütüphanenin `AudioManager`'ı ile ambient kurulur: sessiz anahtarına uyar, oyuncunun kendi müziğiyle karışır. 001'deki davranış değişmez.
- Neden müzik de taşınıyor: iki ayrı ses kütüphanesi aynı iOS ses oturumunu ayrı ayrı ayarlar ve birbirinin ayarını ezebilir. Tek motor, tek oturum demek.

**Dokunuş hızı:**
- Önce telefonda ölçüm: dokunuştan tahtanın değişmesine kadar geçen süre, eski ve yeni ses yoluyla. Ses düzeltmesi hantallığı da gideriyorsa başka değişiklik yapılmaz.
- Gidermiyorsa hücre dokunuşu parmak kalkınca değil değince işlenir, `onPressIn`. Bulmaca oyunlarında yaygın yol bu; tahta kaymadığı için yanlış dokunuş riski düşük. Ekran okuyucu açıksa `onPress` kalır, çünkü VoiceOver'ın çift dokunuşu yalnızca `onPress`'i tetikler.

## Bedel
- Yeni yerel bağımlılık. Kod yazılmadan önce Expo 57 ve React Native 0.86 ile uyumu, sürüm notları ve eş bağımlılıklarıyla kontrol edilir; derlenebildiği `ios-native.yml` iş akışında görülür.
- Müzik bellekte çözülmüş durur: 48 saniye mono, yaklaşık 8 MB. Kısa sesler toplam 1 MB'ın altında.
- Uygulama boyutu kütüphane kadar büyür, yaklaşık birkaç MB.
- Web önizlemesinde kütüphane tarayıcının kendi Web Audio API'sine düşer; çalışmazsa web'de ses kapalı kalır, oyun etkilenmez.
- Telefonda ölçmeden bitmiş sayılmaz. Bu iş ve 010'daki yerel değişiklik için telefonda deneme gerekiyor; nasıl deneneceği plan'da.

## İsimler
2026-12-06'da kodla eşlendi. Taslaktaki ayrı başlat ve durdur çağrıları tek bir ses düzeyi çağrısında birleşti, çünkü müziği açmak, kısmak ve durdurmak aynı durum değişikliği; kulaklık ve arka plan için iki çağrı eklendi.

- Motor: `src/services/audioEngine.ts`, `createAudioEngine`. Kütüphaneye doğrudan bağlı değildir, sahte bağlamla test edilir.
- Servis: `src/services/audio.ts`, motoru kütüphaneye bağlayan `audio` nesnesi: `init`, `playNote(index)`, `playEffect(name)`, `setMusicVolume(volume)`, `holdMusic` kulaklık çıkınca, `suspend` ve `resume` arka plan için, `isRunning` web'de bağlamın açılıp açılmadığı için.
- Efekt adları `EffectName` türünde; eski `SoundName` ile aynı altı ad.
- Hook: `useMusic` yerine `useAudio`, kök `_layout.tsx` içinde bir kez.
- `useGameEngine` içindeki oynatıcı havuzları kalkar. `playOnce` adı oyun motorunda kalır ama yalnızca `audio.playEffect`'i çağırır. Nota sırası `src/utils/tapNotes.ts` aynen kalır.

## Uygulamada, dokunuş: 2026-12-07
- Telefonda ölçüm yapılmadı. Kullanıcı 2026-12-07'de geliştirme derlemesinden vazgeçti; build 6 projenin son derlemesi ve projede `expo-updates` yok, sonradan JavaScript düzeltmesi de gönderilemiyor. Bu yüzden ses düzeltmesinin hantallığı tek başına giderip gidermediği beklenmeden ikinci adım da uygulandı.
- Hücre dokunuşu `onPressIn` ile. Kural `src/utils/cellPress.ts` içinde, testli.
  - `pressRetentionOffset` çok büyük tutuldu: React Native, parmak dokunma alanından çıkıp geri girince `onPressIn`'i yeniden çağırıyor. Alan hücreden yalnızca 20-30 px taştığı için parmağı kaydırıp geri getiren oyuncu tek dokunuşta iki taş koyardı. Bağımsız incelemede bulundu.
  - `delayPressIn: 0` yalnızca react-native-web için: web onPressIn'i 50 ms geciktiriyor ve parmak o süreden önce kalkarsa hiç çağırmıyor. iOS'ta Pressable bu ayarı kullanmıyor, oradaki gecikme zaten 0.
  - Ekran okuyucu açıksa `onPress` kalır, erişilebilirlikte standart yol bu. Yukarıdaki seçilen yol bölümündeki gerekçe eksikti: iOS'ta VoiceOver'ın çift dokunuşu bir dokunuşun başını ve sonunu birlikte gönderiyor, yani `onPressIn` de çağrılırdı; `onPress` iki durumda da bir kez çağrılıyor.
- Tahtalı üç ekranda, seviye, günün bulmacası ve serbest oyun, ekranın her yerinden geri kaydırma kapatıldı, kenardan geri kaydırma açık kaldı. iOS 26'da tam ekran kaydırma varsayılan olarak açık; parmak değince taş konduğu için tahtanın üstünden başlayan bir geri kaydırma önce taş koyardı. Tahta ekran kenarından 30 px içeride başlıyor, kenardan kaydırmayla çakışmıyor.
- Oyun grubunda `Stack.Screen` listelenince bu ekranlar sıranın başına geçiyor. Grubun ilk ekranı ana menü kalsın diye `index` listenin başına yazıldı; yoksa uygulama kapalıyken bir bağlantıyla açılınca arkada numarasız bir seviye ekranı açılırdı.
