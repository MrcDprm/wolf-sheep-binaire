/**
 * Oyun Grubu Layout
 *
 * Tüm oyun ekranlarını sarar:
 * - Gün/gece döngüsüne göre dinamik arka plan rengi
 * - Günlük ipucu ödülü kontrolü
 * - Günlük hatırlatmaların kurulması ve hatırlatmaya dokununca günün bulmacası
 *
 * Tahtalı ekranlarda geri dönmek için yalnızca ekranın sol kenarından kaydırılır. Taş parmak
 * değdiği anda konduğu için, karar kaydı 007, tahtanın üstünden başlayan geri kaydırma bir taş
 * koyardı. iOS 26 ekranın her yerinden kaydırmayı varsayılan olarak açıyor; bu ekranlarda kapalı.
 */
import { Stack } from 'expo-router';
import { useDayPhase } from '../../src/hooks/useDayPhase';
import { useDailyReward } from '../../src/hooks/useDailyReward';
import { useDailyReminders } from '../../src/hooks/useDailyReminders';
import { useReminderTaps } from '../../src/hooks/useReminderTaps';

/** Tahtalı ekranlar: kenardan geri kaydırma açık, ekranın her yerinden kaydırma kapalı */
const BOARD_SCREEN = { fullScreenGestureEnabled: false } as const;

export default function GameLayout() {
  useDayPhase();       // Arka plan rengi hesaplaması için state sağlar
  useDailyReward();    // Günlük giriş bonusunu kontrol et
  useDailyReminders(); // Hatırlatmaları kur ve güncel tut
  useReminderTaps();   // Hatırlatmaya dokununca günün bulmacasını aç

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
      }}
    >
      {/* İlk sırada: listelenen ekranlar öne geçer, ilk ekran ana menü kalsın. Uygulama kapalıyken
          koyunkurt://settings gibi bir bağlantıyla açılınca arkada numarasız seviye ekranı açılmasın. */}
      <Stack.Screen name="index" />
      <Stack.Screen name="level/[id]" options={BOARD_SCREEN} />
      <Stack.Screen name="daily" options={BOARD_SCREEN} />
      <Stack.Screen name="free-play/index" options={BOARD_SCREEN} />
    </Stack>
  );
}
