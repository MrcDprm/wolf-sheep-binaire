/**
 * Ses motorunun uygulamaya bağlanması
 *
 * Kök layout'ta bir kez çağrılır.
 * - Motoru açılışta kurar; kısa sesler ilk dokunuştan önce belleğe çözülür.
 * - Uygulama arka plana geçince bütün sesler durur, dönünce kaldığı yerden sürer.
 * - Ayarlar telefondan yüklenmeden müzik çalmaz: müziği kapatan oyuncu açılışta bir an bile duymasın.
 * - Tarayıcı dokunuştan önce ses çalmaya izin vermez; web'de ilk dokunuşta ses bağlamı yeniden açılır.
 */
import { useEffect } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';
import { audio } from '../services/audio';
import { useSettingsStore } from '../store/useSettingsStore';
import { useSettingsHydrated } from './useSettingsHydrated';

/** Müziğin ses düzeyi: efektlerin ve notaların belirgin şekilde altında */
export const MUSIC_VOLUME = 0.35;

/** Uygulama ön planda mı? ("unknown" gibi ara durumlar ön plan sayılır) */
const isForeground = (state: AppStateStatus) => state !== 'background' && state !== 'inactive';

export function useAudio() {
  const musicEnabled = useSettingsStore((s) => s.musicEnabled);
  const hydrated = useSettingsHydrated();

  useEffect(() => {
    void audio.init();
    const sub = AppState.addEventListener('change', (state) => {
      if (isForeground(state)) audio.resume();
      else audio.suspend();
    });
    if (Platform.OS !== 'web' || typeof document === 'undefined') return () => sub.remove();
    const unlock = () => audio.resume();
    document.addEventListener('pointerdown', unlock, { once: true });
    return () => {
      sub.remove();
      document.removeEventListener('pointerdown', unlock);
    };
  }, []);

  useEffect(() => {
    audio.setMusicVolume(hydrated && musicEnabled ? MUSIC_VOLUME : 0);
  }, [hydrated, musicEnabled]);
}
