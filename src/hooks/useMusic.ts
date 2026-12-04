/**
 * Mera müziği
 *
 * Kök layout'ta bir kez çağrılır; müzik menüde, oyunda ve ayarlarda kesintisiz döner.
 * - Ayarlar telefondan yüklenmeden çalmaz: müziği kapatan oyuncu açılışta bir an bile duymasın.
 * - Uygulama arka plana geçince ya da müzik kapatılınca durur, dönünce kaldığı yerden sürer.
 * - Ses oturumu ilk çalıştan önce ambient olarak kurulur: telefonun sessiz anahtarına uyar ve
 *   oyuncunun kendi dinlediği müziği durdurmaz, onunla birlikte çalar. Kurulmazsa iOS'un
 *   varsayılan oturumu diğer uygulamaların sesini keser.
 * - Kulaklık çıkarılınca iOS müziği durdurur; ses hoparlörden birden çıkmasın diye bilerek
 *   yeniden başlatılmaz, uygulamaya dönüşte ya da ayarı açıp kapatınca sürer.
 * - Oynatıcı ilk çalışta oluşturulur; müzik hiç açılmazsa dosya yüklenmez.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';
import { useSettingsStore } from '../store/useSettingsStore';
import { useSettingsHydrated } from './useSettingsHydrated';

const MEADOW = require('../../assets/music/meadow.mp3');

/** Müziğin ses düzeyi: efektlerin ve notaların belirgin şekilde altında */
export const MUSIC_VOLUME = 0.35;

/** Uygulama ön planda mı? ("unknown" gibi ara durumlar ön plan sayılır) */
const isForeground = (state: AppStateStatus) => state !== 'background' && state !== 'inactive';

/** Uygulamanın bütün sesleri için iOS ses oturumu: sessiz anahtarına uyar, diğer seslerle karışır */
function configureAudioSession(): Promise<void> {
  return setAudioModeAsync({
    playsInSilentMode: false,
    interruptionMode: 'mixWithOthers',
    shouldPlayInBackground: false,
  });
}

export function useMusic() {
  const musicEnabled = useSettingsStore((s) => s.musicEnabled);
  const hydrated = useSettingsHydrated();
  const [appActive, setAppActive] = useState(() => isForeground(AppState.currentState));
  const [sessionReady, setSessionReady] = useState(false);
  const playerRef = useRef<AudioPlayer | null>(null);

  useEffect(() => {
    let active = true;
    // Kurulamasa da müzik çalmayı dener; o zaman iOS'un varsayılan oturumu kullanılır
    configureAudioSession()
      .catch(() => {})
      .finally(() => {
        if (active) setSessionReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setAppActive(isForeground(state)));
    return () => sub.remove();
  }, []);

  const shouldPlay = sessionReady && hydrated && musicEnabled && appActive;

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
      // Oynatıcı oluşturulamazsa oyun müziksiz devam eder
    }

    // Tarayıcı dokunuştan önce çalmaya izin vermez; web'de ilk dokunuşta bir kez daha dener.
    // Web oynatıcısı reddedilse de kendini çalıyor sayar, bu yüzden koşulsuz çağrılır;
    // zaten çalan sese play() bir şey yapmaz
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const retry = () => playerRef.current?.play();
    document.addEventListener('pointerdown', retry, { once: true });
    return () => document.removeEventListener('pointerdown', retry);
  }, [shouldPlay]);

  useEffect(
    () => () => {
      playerRef.current?.remove();
      playerRef.current = null;
    },
    [],
  );
}
