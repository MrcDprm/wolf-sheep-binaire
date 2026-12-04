/**
 * Ekran okuyucu (VoiceOver) açık mı?
 *
 * İlk değer telefondan sorulur, sonra ayar değiştikçe güncellenir. Soru yanıtlanana kadar
 * kapalı sayılır, hata olursa da kapalı kalır. Web'de hiç sorulmaz: react-native-web bu soruya
 * her zaman açık yanıtını verir, oysa web yalnızca geliştirme önizlemesi.
 */
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

export function useScreenReaderEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((on) => {
        if (active) setEnabled(on);
      })
      .catch(() => {
        // Sorulamadıysa kapalı kabul edilir
      });
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setEnabled);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  return enabled;
}
