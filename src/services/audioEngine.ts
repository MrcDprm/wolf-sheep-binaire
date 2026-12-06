/**
 * Ses motoru, karar kaydı 007
 *
 * Bütün sesler tek bir ses bağlamında çalar: dokunuş notaları, efektler ve müzik.
 * - Kısa sesler açılışta bir kez çözülüp bellekte tutulur; dokunuş yolunda dosya yüklenmez.
 * - Her nota ve efekt için yeni bir kaynak düğümü oluşturulur. Düğüm bir kez çalar ve kendi
 *   kendine söner; bu yüzden aynı nota üst üste çalabilir, hızlı dokunuşta ses kaybolmaz.
 * - Notalar ortak bir ses düğümüne bağlanır. Efekt gelince o düğümün sesi kısa sürede sıfıra
 *   iner ve sonraki notalar için yeni bir düğüm kurulur: hata sesi notaların üstüne binmez.
 * - Müzik döngüde çalar; her müzik kaynağının kendi ses düğümü vardır. Ses düzeyi sıfırsa
 *   kısılarak durur ve yeri saklanır; açılınca kaldığı yerden sürer. Kısılma bitmeden yeniden
 *   açılırsa yeni kaynak eskisiyle aynı yerden başlar: ikisi üst üste binip yankı yapmaz.
 *   Müzik hiç açılmazsa dosyası çözülmez.
 * - Uygulama arka plandayken hiçbir kaynak başlatılmaz. Kütüphane, askıdaki bağlamda başlatılan
 *   kaynağın bağlamı kendiliğinden yeniden çalıştırdığı için bu durum motorda tutulur.
 *
 * Kütüphaneye doğrudan bağlı değildir: bağlam ve çözme dışarıdan verilir, testte sahtesi kullanılır.
 * Gerçek bağlantı `audio.ts` içinde.
 */

/** Kısa sesler: hata, tamamlama, süre dolması ve ipucu sesleri */
export type EffectName = 'wolf' | 'sheep' | 'error' | 'complete' | 'timeup' | 'hint';

export interface AudioParamLike {
  setValueAtTime(value: number, startTime: number): unknown;
  linearRampToValueAtTime(value: number, endTime: number): unknown;
  cancelScheduledValues(cancelTime: number): unknown;
}

export interface AudioNodeLike {
  connect(destination: never): unknown;
  disconnect(): unknown;
}

export interface GainNodeLike extends AudioNodeLike {
  readonly gain: AudioParamLike;
}

export interface AudioBufferLike {
  readonly duration: number;
}

export interface BufferSourceLike extends AudioNodeLike {
  buffer: AudioBufferLike | null;
  loop: boolean;
  start(when?: number, offset?: number): unknown;
  stop(when?: number): unknown;
}

export interface AudioContextLike {
  readonly currentTime: number;
  readonly destination: unknown;
  /** 'running' dışındaki durumlarda ses çıkmaz; tarayıcı ilk dokunuşa kadar 'suspended' tutar */
  readonly state: string;
  createGain(): GainNodeLike;
  createBufferSource(): BufferSourceLike;
  resume(): Promise<unknown>;
  suspend(): Promise<unknown>;
}

export interface AudioEngineDeps<Source> {
  /** Ses bağlamını kurar; iOS ses oturumu bundan önce ayarlanır */
  createContext(): AudioContextLike;
  /** Bir ses dosyasını, kurulan bağlamla belleğe çözer; yalnızca bağlam kurulduktan sonra çağrılır */
  decode(source: Source): Promise<AudioBufferLike>;
  notes: readonly Source[];
  effects: Readonly<Record<EffectName, Source>>;
  music: Source;
  /** Bekleme; testte sahtesi verilir */
  later?(run: () => void, ms: number): void;
}

/** Efekt gelince notaların susma süresi, saniye; anında kesmek tık sesi çıkarır */
export const NOTE_FADE_S = 0.03;
/** Müziğin açılış ve kapanış geçişi, saniye */
export const MUSIC_FADE_S = 0.4;
/** Susturulan nota düğümünün bağlamdan ayrılması için bekleme, ms */
const RELEASE_MS = 200;

export interface AudioEngine {
  /** Bağlamı kurar ve kısa sesleri çözer; birden çok çağrılırsa ilk çağrının sözünü verir */
  init(): Promise<void>;
  /** Sıradaki notayı çalar; sıra `tapNotes.ts` içinde belirlenir */
  playNote(index: number): void;
  /** Efekti çalar; çalan notaları ve önceki efekti susturur */
  playEffect(name: EffectName): void;
  /** Müziğin ses düzeyi, 0 ile 1 arası; 0 müziği durdurur */
  setMusicVolume(volume: number): void;
  /** Kulaklık çıkarıldı: müzik durur, uygulamaya dönüşte ya da ayar değişince sürer */
  holdMusic(): void;
  /** Uygulama arka plana geçti: bütün sesler durur, yeni ses başlatılmaz */
  suspend(): void;
  /** Uygulama öne geldi: sesler kaldığı yerden sürer; bağlam yeniden çalışınca söz tamamlanır */
  resume(): Promise<void>;
  /** Ses bağlamı şu an ses çıkarıyor mu; web'de ilk dokunuşun işe yarayıp yaramadığını söyler */
  isRunning(): boolean;
}

/** Bir müzik kaynağı ve kendi ses düğümü */
interface MusicVoice {
  source: BufferSourceLike;
  gain: GainNodeLike;
  /** Bağlam zamanında başladığı an ve parçanın hangi saniyesinden başladığı */
  startedAt: number;
  offset: number;
  /** Kısılarak durduruluyorsa durma anı */
  stopAt: number | null;
  /** Ses düğümünün son hedef düzeyi; geçişler buradan başlar */
  level: number;
}

/**
 * Bir ses düğümünü bilinen düzeyinden hedefe kısa bir geçişle götürür. Başlangıç düzeyi
 * düğümden okunmaz: geçişin ortasında okunan değer kütüphaneye göre değişebilir.
 */
function rampTo(param: AudioParamLike, from: number, target: number, now: number, seconds: number) {
  param.cancelScheduledValues(now);
  param.setValueAtTime(from, now);
  param.linearRampToValueAtTime(target, now + seconds);
}

/** Ses hatası oyunu durdurmaz: her çağrı sessizce geçer */
function quietly(run: () => void) {
  try {
    run();
  } catch {
    // Ses çalınamadıysa oyun sessizce devam eder
  }
}

export function createAudioEngine<Source>(deps: AudioEngineDeps<Source>): AudioEngine {
  const later = deps.later ?? ((run: () => void, ms: number) => void setTimeout(run, ms));

  let context: AudioContextLike | null = null;
  let initPromise: Promise<void> | null = null;
  const noteBuffers: (AudioBufferLike | undefined)[] = [];
  const effectBuffers: Partial<Record<EffectName, AudioBufferLike>> = {};

  let notesBus: GainNodeLike | null = null;
  let currentEffect: BufferSourceLike | null = null;

  /** Uygulama arka planda: kaynak başlatmak bağlamı uyandıracağı için hiçbir ses başlamaz */
  let suspended = false;

  // Müzik durumu
  let musicBuffer: AudioBufferLike | null = null;
  let musicLoad: Promise<void> | null = null;
  /** Çalan müzik; kısılarak duran kaynak buradan çıkar, `fadingVoice` olur */
  let musicVoice: MusicVoice | null = null;
  let fadingVoice: MusicVoice | null = null;
  /** Müzik yeniden açılınca parçanın başlayacağı saniye */
  let musicOffset = 0;
  let musicVolume = 0;
  let musicHeld = false;

  function connectToOutput(node: AudioNodeLike) {
    node.connect(context!.destination as never);
  }

  function newBus(): GainNodeLike {
    const bus = context!.createGain();
    connectToOutput(bus);
    return bus;
  }

  /** Bir tamponu bir kez çalan yeni kaynak düğümü */
  function playBuffer(buffer: AudioBufferLike, output: AudioNodeLike | null): BufferSourceLike {
    const source = context!.createBufferSource();
    source.buffer = buffer;
    if (output) source.connect(output as never);
    else connectToOutput(source);
    source.start();
    return source;
  }

  async function decodeQuietly(source: Source): Promise<AudioBufferLike | undefined> {
    try {
      return await deps.decode(source);
    } catch {
      // Çözülemeyen ses çalmaz; diğerleri etkilenmez
      return undefined;
    }
  }

  function init(): Promise<void> {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        context = deps.createContext();
        notesBus = newBus();
      } catch {
        context = null;
        return;
      }
      const notes = deps.notes.map(async (source, index) => {
        noteBuffers[index] = await decodeQuietly(source);
      });
      const effects = (Object.keys(deps.effects) as EffectName[]).map(async (name) => {
        effectBuffers[name] = await decodeQuietly(deps.effects[name]);
      });
      await Promise.all([...notes, ...effects]);
      // Ayarlar çözme sürerken geldiyse müzik şimdi başlar
      applyMusic();
    })();
    return initPromise;
  }

  function playNote(index: number) {
    const buffer = noteBuffers[index];
    if (!context || !notesBus || !buffer || suspended) return;
    quietly(() => playBuffer(buffer, notesBus));
  }

  function playEffect(name: EffectName) {
    const buffer = effectBuffers[name];
    if (!context || !buffer || suspended) return;
    quietly(() => {
      const now = context!.currentTime;
      // Çalan notalar kısa sürede susar; sonraki notalar yeni düğümden çıkar
      if (notesBus) {
        const old = notesBus;
        rampTo(old.gain, 1, 0, now, NOTE_FADE_S);
        notesBus = newBus();
        later(() => quietly(() => old.disconnect()), RELEASE_MS);
      }
      // Sesler üst üste binmez: önceki efekt kesilir
      if (currentEffect) {
        const previous = currentEffect;
        quietly(() => previous.stop());
      }
      currentEffect = playBuffer(buffer, null);
    });
  }

  /** Bir müzik kaynağının şu anki yeri, saniye; döngü başa sardıysa parçanın içine katlanır */
  function voicePosition(voice: MusicVoice, now: number): number {
    const duration = musicBuffer?.duration ?? 0;
    if (duration <= 0) return 0;
    return (voice.offset + (now - voice.startedAt)) % duration;
  }

  function loadMusic() {
    if (musicLoad || !context) return;
    musicLoad = decodeQuietly(deps.music).then((buffer) => {
      musicBuffer = buffer ?? null;
      if (buffer) applyMusic();
    });
  }

  /** Müziği istenen duruma getirir: başlatır, sesini değiştirir ya da durdurur */
  function applyMusic() {
    if (!context) return;
    const want = musicVolume > 0 && !musicHeld;
    quietly(() => {
      const now = context!.currentTime;
      if (want && !musicVoice) {
        if (!musicBuffer) {
          loadMusic();
          return;
        }
        // Arka plandayken başlatılmaz; resume() başlatır
        if (suspended) return;
        // Kısılan kaynak henüz susmadıysa yeni kaynak onunla aynı yerden başlar
        const fading = fadingVoice;
        const offset =
          fading && fading.stopAt !== null && now < fading.stopAt ? voicePosition(fading, now) : musicOffset;
        const gain = newBus();
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(musicVolume, now + MUSIC_FADE_S);
        const source = context!.createBufferSource();
        source.buffer = musicBuffer;
        source.loop = true;
        source.connect(gain as never);
        source.start(now, offset);
        musicVoice = { source, gain, startedAt: now, offset, stopAt: null, level: musicVolume };
      } else if (want && musicVoice) {
        rampTo(musicVoice.gain.gain, musicVoice.level, musicVolume, now, MUSIC_FADE_S);
        musicVoice.level = musicVolume;
      } else if (!want && musicVoice) {
        // Kısılarak durur; yeniden açılınca kısılmanın başladığı yerden sürer
        const voice = musicVoice;
        musicVoice = null;
        musicOffset = voicePosition(voice, now);
        voice.stopAt = now + MUSIC_FADE_S;
        rampTo(voice.gain.gain, voice.level, 0, now, MUSIC_FADE_S);
        voice.level = 0;
        voice.source.stop(voice.stopAt);
        fadingVoice = voice;
        later(() => {
          quietly(() => voice.gain.disconnect());
          if (fadingVoice === voice) fadingVoice = null;
        }, MUSIC_FADE_S * 1000 + RELEASE_MS);
      }
    });
  }

  function setMusicVolume(volume: number) {
    const next = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0;
    // Ayar değişince kulaklıkla durdurulan müzik de sürer
    musicHeld = false;
    musicVolume = next;
    applyMusic();
  }

  function holdMusic() {
    musicHeld = true;
    applyMusic();
  }

  function suspend() {
    suspended = true;
    if (!context) return;
    context.suspend().catch(() => {});
  }

  async function resume() {
    suspended = false;
    if (!context) return;
    const resumed = context.resume().catch(() => {});
    // Kulaklıkla duran ya da arka plandayken açılan müzik şimdi başlar
    musicHeld = false;
    applyMusic();
    await resumed;
  }

  function isRunning() {
    return context?.state === 'running';
  }

  return { init, playNote, playEffect, setMusicVolume, holdMusic, suspend, resume, isRunning };
}
