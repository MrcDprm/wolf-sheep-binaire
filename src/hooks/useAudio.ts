/**
 * Ses motorunun uygulamaya bağlanması
 *
 * Kök layout'ta bir kez çağrılır.
 * - Motoru açılışta kurar; kısa sesler ilk dokunuştan önce belleğe çözülür.
 * - Uygulama arka plana geçince bütün sesler durur, dönünce kaldığı yerden sürer.
 * - Ayarlar telefondan yüklenmeden müzik çalmaz: müziği kapatan oyuncu açılışta bir an bile duymasın.
 * - Tarayıcı kullanıcı etkileşiminden önce ses çalmaya izin vermez; web'de ses bağlamı
 *   ilk geçerli dokunuşta açılır.
 */
import { useEffect } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';
import { audio } from '../services/audio';
import { useSettingsStore } from '../store/useSettingsStore';
import { useSettingsHydrated } from './useSettingsHydrated';

/** Müziğin ses düzeyi: efektlerin ve notaların belirgin şekilde altında */
export const MUSIC_VOLUME = 0.35;

/** Web'de ses bağlamını açabilen olaylar; pointerdown dokunmatik ekranda sayılmaz */
const UNLOCK_EVENTS = ['pointerup', 'touchend', 'mousedown', 'keydown'] as const;

/** Uygulama ön planda mı? ("unknown" gibi ara durumlar ön plan sayılır) */
const isForeground = (state: AppStateStatus) => state !== 'background' && state !== 'inactive';

export function useAudio() {
  const musicEnabled = useSettingsStore((s) => s.musicEnabled);
  const hydrated = useSettingsHydrated();

  useEffect(() => {
    void audio.init();
    const sub = AppState.addEventListener('change', (state) => {
      if (isForeground(state)) void audio.resume();
      else audio.suspend();
    });
    if (Platform.OS !== 'web' || typeof document === 'undefined') return () => sub.remove();

    // Tarayıcının kullanıcı etkileşimi saydığı olaylar: dokunmatik ekranda parmak kalkınca,
    // fareyle basınca, klavyede. Dinleyici ses bağlamı gerçekten çalışana kadar kalır;
    // reddedilen bir deneme sonraki dokunuşta yinelenir.
    const stop = () => UNLOCK_EVENTS.forEach((name) => document.removeEventListener(name, unlock));
    const unlock = () => {
      void audio.resume().then(() => {
        if (audio.isRunning()) stop();
      });
    };
    UNLOCK_EVENTS.forEach((name) => document.addEventListener(name, unlock));
    return () => {
      sub.remove();
      stop();
    };
  }, []);

  useEffect(() => {
    audio.setMusicVolume(hydrated && musicEnabled ? MUSIC_VOLUME : 0);
  }, [hydrated, musicEnabled]);
}
