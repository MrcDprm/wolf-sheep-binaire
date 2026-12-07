/**
 * Hücre dokunuşunun ne zaman işlendiği (karar kaydı 007)
 *
 * Taş parmak hücreye değdiği anda konur, onPressIn: parmağın kalkması beklenmez, hızlı art arda
 * dokunuşta tahta gecikmeden değişir. Bulmaca oyunlarında yaygın yol bu; tahta kaymadığı için
 * yanlış dokunuş riski düşük.
 *
 * pressRetentionOffset çok büyük: React Native, parmak hücrenin dokunma alanından çıkıp geri
 * girince onPressIn'i yeniden çağırır. Alan hücreden yalnızca 20-30 px taşar; parmağı kaydırıp
 * geri getiren oyuncunun tek dokunuşu iki taş koyardı. Alan bütün ekranı kapsayınca parmak
 * alandan hiç çıkmış sayılmaz, her dokunuşta tek çağrı olur.
 *
 * Ekran okuyucu açıksa erişilebilirlikte standart yol olan onPress kalır. iOS'ta VoiceOver'ın çift
 * dokunuşu bir dokunuşun başını ve sonunu birlikte gönderir; onPress bir kez çağrılır.
 *
 * delayPressIn açıkça 0 ve bunu yalnızca react-native-web okur: web'de onPressIn varsayılan olarak
 * 50 ms gecikir, parmak o süreden önce kalkarsa hiç çağrılmaz. iOS'ta Pressable bu ayarı
 * kullanmaz, oradaki gecikme zaten 0. Web önizlemesi de telefonla aynı davransın.
 */
export interface CellPressHandlers {
  onPressIn?: () => void;
  delayPressIn?: number;
  pressRetentionOffset?: number;
  onPress?: () => void;
}

/** Dokunma alanının hücreden taşma payı, piksel; bütün ekrandan büyük */
export const CELL_PRESS_RETENTION = 10000;

export function cellPressHandlers(onTap: () => void, screenReaderOn: boolean): CellPressHandlers {
  return screenReaderOn
    ? { onPress: onTap }
    : { onPressIn: onTap, delayPressIn: 0, pressRetentionOffset: CELL_PRESS_RETENTION };
}
