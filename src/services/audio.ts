/**
 * Uygulamanın tek ses motoru, karar kaydı 007
 *
 * `audioEngine.ts`'deki motoru `react-native-audio-api`'ye bağlar.
 * - iOS ses oturumu bağlam kurulmadan önce ambient olarak ayarlanır: telefonun sessiz anahtarına
 *   uyar ve oyuncunun kendi dinlediği müziği durdurmaz, onunla birlikte çalar.
 * - Kulaklık çıkarılınca müzik durur; ses hoparlörden birden çıkmasın diye kendiliğinden
 *   başlamaz, uygulamaya dönüşte ya da ayar değişince sürer.
 * - Telefonda ses dosyası `require` numarasıyla doğrudan çözülür. Web'de bu numara çözülemez,
 *   dosyanın adresi verilir.
 */
import { Asset } from 'expo-asset';
import { Platform } from 'react-native';
import { AudioContext, AudioManager } from 'react-native-audio-api';
import { createAudioEngine, type AudioContextLike, type EffectName } from './audioEngine';

type SoundModule = number;

// Sesler scripts/make-sounds.py ile, notalar scripts/make-music.py ile sentezlenir
const EFFECTS: Record<EffectName, SoundModule> = {
  wolf: require('../../assets/sounds/wolf.mp3'),
  sheep: require('../../assets/sounds/sheep.mp3'),
  error: require('../../assets/sounds/error.mp3'),
  complete: require('../../assets/sounds/complete.mp3'),
  timeup: require('../../assets/sounds/timeup.mp3'),
  hint: require('../../assets/sounds/hint.mp3'),
};

// Taş konunca çalan tel notaları, pentatonik dizide yükselir
const NOTES: SoundModule[] = [
  require('../../assets/sounds/note-1.mp3'),
  require('../../assets/sounds/note-2.mp3'),
  require('../../assets/sounds/note-3.mp3'),
  require('../../assets/sounds/note-4.mp3'),
  require('../../assets/sounds/note-5.mp3'),
  require('../../assets/sounds/note-6.mp3'),
  require('../../assets/sounds/note-7.mp3'),
  require('../../assets/sounds/note-8.mp3'),
];

const MEADOW: SoundModule = require('../../assets/music/meadow.mp3');

/** Motorun kurduğu bağlam; çözme bu bağlamla yapılır */
let context: AudioContext | null = null;

function createContext(): AudioContextLike {
  if (Platform.OS === 'ios') {
    AudioManager.setSystemOptions({
      ios: { category: 'ambient', mode: 'default', options: ['mixWithOthers'] },
    });
    AudioManager.addSystemEventListener('routeChange', (event) => {
      if (event.reason === 'OldDeviceUnavailable') audio.holdMusic();
    });
  }
  context = new AudioContext();
  return context;
}

function decode(source: SoundModule) {
  if (!context) return Promise.reject(new Error('Ses bağlamı kurulmadı'));
  const input = Platform.OS === 'web' ? Asset.fromModule(source).uri : source;
  return context.decodeAudioData(input);
}

export const audio = createAudioEngine<SoundModule>({
  createContext,
  decode,
  notes: NOTES,
  effects: EFFECTS,
  music: MEADOW,
});

export type { EffectName };
