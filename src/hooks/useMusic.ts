/**
 * Mera müziği
 *
 * Kök layout'ta bir kez çağrılır; müzik menüde, oyunda ve ayarlarda kesintisiz döner.
 * - Ayarlar telefondan yüklenmeden çalmaz: müziği kapatan oyuncu açılışta bir an bile duymasın.
 * - Uygulama arka plana geçince ya da müzik kapatılınca durur, dönünce kaldığı yerden sürer.
 * - Ses oturumu expo-audio'nun varsayılanı: telefonun sessiz anahtarına uyar ve oyuncunun
 *   kendi dinlediği müziği durdurmaz, onunla birlikte çalar.
 * - Oynatıcı ilk çalışta oluşturulur; müzik hiç açılmazsa dosya yüklenmez.
 */
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useSettingsStore } from '../store/useSettingsStore';
import { useSettingsHydrated } from './useSettingsHydrated';

const MEADOW = require('../../assets/music/meadow.mp3');

/** Müziğin ses düzeyi: efektlerin ve notaların belirgin şekilde altında */
export const MUSIC_VOLUME = 0.35;

/** Uygulama ön planda mı? ("unknown" gibi ara durumlar ön plan sayılır) */
const isForeground = (state: AppStateStatus) => state !== 'background' && state !== 'inactive';

export function useMusic() {
  const musicEnabled = useSettingsStore((s) => s.musicEnabled);
  const hydrated = useSettingsHydrated();
  const [appActive, setAppActive] = useState(() => isForeground(AppState.currentState));
  const playerRef = useRef<AudioPlayer | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setAppActive(isForeground(state)));
    return () => sub.remove();
  }, []);

  const shouldPlay = hydrated && musicEnabled && appActive;

  useEffect(() => {
    try {
      if (!shouldPlay) {
        playerRef.current?.pause();
        return;
      }
      let player = playerRef.current;
      if (!player) {
        player = createAudioPlayer(MEADOW);
        player.loop = true;
        player.volume = MUSIC_VOLUME;
        playerRef.current = player;
      }
      player.play();
    } catch {
      // Müzik çalınamazsa (ör. web'de dokunuştan önce) oyun sessizce devam eder
    }
  }, [shouldPlay]);

  useEffect(
    () => () => {
      playerRef.current?.remove();
      playerRef.current = null;
    },
    [],
  );
}
