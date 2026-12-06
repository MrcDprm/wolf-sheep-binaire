/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSIC_FADE_S,
  NOTE_FADE_S,
  createAudioEngine,
  type AudioBufferLike,
  type AudioContextLike,
  type EffectName,
} from '../src/services/audioEngine';

/**
 * Sahte ses düğümleri react-native-audio-api gibi davranır:
 * - ses geçişi değeri birden değiştirmez, yalnızca kaydedilir;
 * - bir kaynak yalnızca bir kez başlar, başlamadan durdurulamaz;
 * - askıdaki bağlamda başlatılan kaynak bağlamı yeniden çalıştırır.
 */
class FakeParam {
  value = 1;
  events: string[] = [];
  setValueAtTime(value: number, time: number) {
    this.events.push(`set ${value}@${time}`);
    this.value = value;
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.events.push(`ramp ${value}@${time}`);
  }
  cancelScheduledValues(time: number) {
    this.events.push(`cancel@${time}`);
  }
}

class FakeNode {
  output: unknown = null;
  disconnected = false;
  connect(destination: unknown) {
    this.output = destination;
  }
  disconnect() {
    this.disconnected = true;
  }
}

class FakeGain extends FakeNode {
  readonly gain = new FakeParam();
}

class FakeSource extends FakeNode {
  buffer: AudioBufferLike | null = null;
  loop = false;
  started: [number | undefined, number | undefined] | null = null;
  stoppedAt: number | undefined | null = null;
  constructor(private readonly context: { state: string }) {
    super();
  }
  start(when?: number, offset?: number) {
    if (this.started) throw new Error('InvalidStateError: bir kaynak yalnızca bir kez başlar');
    this.started = [when, offset];
    if (this.context.state === 'suspended') this.context.state = 'running';
  }
  stop(when?: number) {
    if (!this.started) throw new Error('InvalidStateError: başlamamış kaynak durdurulamaz');
    this.stoppedAt = when;
  }
}

type Name = string;

function setup(options: { failDecode?: Name[]; failContext?: boolean; slowMusic?: boolean } = {}) {
  const destination = { name: 'hoparlör' };
  const sources: FakeSource[] = [];
  const gains: FakeGain[] = [];
  const decoded: Name[] = [];
  const waiting: (() => void)[] = [];
  const calls: string[] = [];
  let finishMusic: () => void = () => {};
  const musicReady = options.slowMusic
    ? new Promise<void>((resolve) => (finishMusic = resolve))
    : Promise.resolve();
  const context = {
    currentTime: 10,
    destination,
    state: 'running',
    createGain: () => {
      const gain = new FakeGain();
      gains.push(gain);
      return gain;
    },
    createBufferSource: () => {
      const source = new FakeSource(context);
      sources.push(source);
      return source;
    },
    resume: async () => {
      calls.push('resume');
      context.state = 'running';
    },
    suspend: async () => {
      calls.push('suspend');
      context.state = 'suspended';
    },
  };
  const effects: Record<EffectName, Name> = {
    wolf: 'wolf',
    sheep: 'sheep',
    error: 'error',
    complete: 'complete',
    timeup: 'timeup',
    hint: 'hint',
  };
  const engine = createAudioEngine<Name>({
    createContext: () => {
      if (options.failContext) throw new Error('ses bağlamı kurulamadı');
      return context as unknown as AudioContextLike;
    },
    decode: async (name) => {
      decoded.push(name);
      if (name === 'music') await musicReady;
      if (options.failDecode?.includes(name)) throw new Error(`${name} çözülemedi`);
      return { duration: name === 'music' ? 48 : 0.5, name } as AudioBufferLike;
    },
    notes: ['note-1', 'note-2', 'note-3'],
    effects,
    music: 'music',
    later: (run) => waiting.push(run),
  });
  const music = () => sources.filter((source) => source.loop);
  return { engine, context, destination, sources, gains, decoded, waiting, calls, music, finishMusic };
}

/** Müzik çözmesi gibi arkada süren işlerin bitmesini bekler */
const settle = () => new Promise((resolve) => setImmediate(resolve));
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test('açılışta kısa sesler bir kez çözülür, müzik çözülmez', async () => {
  const { engine, decoded } = setup();
  await Promise.all([engine.init(), engine.init()]);
  assert.deepEqual(
    [...decoded].sort(),
    ['complete', 'error', 'hint', 'note-1', 'note-2', 'note-3', 'sheep', 'timeup', 'wolf'],
  );
});

test('aynı nota art arda iki kez çalınca iki ayrı kaynak çalar', async () => {
  const { engine, sources, gains } = setup();
  await engine.init();
  engine.playNote(0);
  engine.playNote(0);
  assert.equal(sources.length, 2);
  assert.notEqual(sources[0], sources[1]);
  for (const source of sources) {
    assert.ok(source.started, 'her kaynak başlatılmalı');
    assert.equal(source.stoppedAt, null, 'önceki nota kesilmemeli');
    assert.equal(source.output, gains[0], 'notalar nota düğümüne bağlanır');
  }
  assert.equal(sources[0]!.buffer, sources[1]!.buffer, 'tampon yeniden çözülmez, paylaşılır');
});

test('açılış bitmeden ya da çözülemeyen notada hiçbir şey çalmaz ve hata atılmaz', async () => {
  const { engine, sources } = setup({ failDecode: ['note-2'] });
  engine.playNote(0);
  await engine.init();
  engine.playNote(1);
  engine.playNote(99);
  assert.equal(sources.length, 0);
  engine.playNote(2);
  assert.equal(sources.length, 1);
});

test('ses bağlamı kurulamazsa oyun sessizce sürer', async () => {
  const { engine, sources } = setup({ failContext: true });
  await engine.init();
  engine.playNote(0);
  engine.playEffect('error');
  engine.setMusicVolume(0.3);
  engine.suspend();
  await engine.resume();
  assert.equal(sources.length, 0);
  assert.equal(engine.isRunning(), false);
});

test('efekt çalınca notalar susar, sonraki notalar yeni düğümden çıkar', async () => {
  const { engine, sources, gains, destination, waiting } = setup();
  await engine.init();
  const firstBus = gains[0]!;
  engine.playNote(0);
  engine.playEffect('error');

  assert.ok(firstBus.gain.events.includes(`ramp 0@${10 + NOTE_FADE_S}`), 'eski nota düğümü kısa sürede susar');
  const effect = sources[1]!;
  assert.equal(effect.output, destination, 'efekt doğrudan hoparlöre gider');
  assert.ok(effect.started);

  engine.playNote(1);
  const newBus = sources[2]!.output as FakeGain;
  assert.notEqual(newBus, firstBus);
  assert.equal(newBus.output, destination);
  assert.deepEqual(newBus.gain.events, [], 'yeni nota düğümü kısılmamış');

  assert.equal(firstBus.disconnected, false);
  waiting.forEach((run) => run());
  assert.equal(firstBus.disconnected, true, 'susan düğüm sonra bağlamdan ayrılır');
});

test('yeni efekt öncekini keser', async () => {
  const { engine, sources } = setup();
  await engine.init();
  engine.playEffect('sheep');
  engine.playEffect('complete');
  assert.notEqual(sources[0]!.stoppedAt, null);
  assert.equal(sources[1]!.stoppedAt, null);
});

test('müzik açılınca bir kez çözülür ve kendi ses düğümüyle döngüde baştan çalar', async () => {
  const { engine, gains, decoded, music, destination } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  engine.setMusicVolume(0.3);
  await settle();
  assert.equal(decoded.filter((name) => name === 'music').length, 1);
  assert.equal(music().length, 1);
  const source = music()[0]!;
  assert.deepEqual(source.started, [10, 0]);
  const musicGain = source.output as FakeGain;
  assert.notEqual(musicGain, gains[0], 'müzik notalarla aynı düğümde değil');
  assert.equal(musicGain.output, destination);
  assert.deepEqual(musicGain.gain.events, ['set 0@10', `ramp 0.3@${10 + MUSIC_FADE_S}`], 'müzik yavaşça açılır');
});

test('uygulamadaki sırayla: açılış başlar, ayar hemen gelir, müzik bir kez başlar', async () => {
  const { engine, decoded, music } = setup();
  const starting = engine.init();
  engine.setMusicVolume(0.3);
  await starting;
  await settle();
  assert.equal(decoded.filter((name) => name === 'music').length, 1);
  assert.equal(music().length, 1);
});

test('müzik çözülürken açılıp kapatılırsa dosya bir kez çözülür, son ayar geçerli olur', async () => {
  const { engine, decoded, music, finishMusic } = setup({ slowMusic: true });
  await engine.init();
  engine.setMusicVolume(0.3);
  engine.setMusicVolume(0);
  engine.setMusicVolume(0.15);
  finishMusic();
  await settle();
  assert.equal(decoded.filter((name) => name === 'music').length, 1);
  assert.equal(music().length, 1);
  const gain = music()[0]!.output as FakeGain;
  assert.ok(gain.gain.events.includes(`ramp 0.15@${10 + MUSIC_FADE_S}`));
});

test('müzik çözülürken kapatılırsa çözme bitince başlamaz', async () => {
  const { engine, music, finishMusic } = setup({ slowMusic: true });
  await engine.init();
  engine.setMusicVolume(0.3);
  engine.setMusicVolume(0);
  finishMusic();
  await settle();
  assert.equal(music().length, 0);
});

test('ses düzeyi sıfırsa müzik hiç çözülmez', async () => {
  const { engine, decoded, sources } = setup();
  await engine.init();
  engine.setMusicVolume(0);
  await settle();
  assert.equal(decoded.includes('music'), false);
  assert.equal(sources.length, 0);
});

test('çalan müziğin sesi değişince yeni kaynak açılmaz, ses yavaşça değişir', async () => {
  const { engine, music } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  engine.setMusicVolume(0.15);
  assert.equal(music().length, 1);
  const gain = music()[0]!.output as FakeGain;
  assert.ok(gain.gain.events.includes(`ramp 0.15@${10 + MUSIC_FADE_S}`));
});

test('müzik kapanınca kısılarak durur, açılınca kısılmanın başladığı yerden sürer', async () => {
  const { engine, music, context, waiting } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  const first = music()[0]!;
  const firstGain = first.output as FakeGain;

  context.currentTime = 30;
  engine.setMusicVolume(0);
  assert.equal(first.stoppedAt, 30 + MUSIC_FADE_S, 'kısılarak durur');
  assert.ok(firstGain.gain.events.includes(`ramp 0@${30 + MUSIC_FADE_S}`));
  waiting.forEach((run) => run());
  assert.equal(firstGain.disconnected, true, 'kısılan düğüm sonra ayrılır');

  context.currentTime = 100;
  engine.setMusicVolume(0.3);
  // 10'da baştan başladı, 30'da kısılmaya başladı: parçanın 20. saniyesinden sürer
  assert.ok(close(music()[1]!.started![1]!, 20));
});

test('müzik kısılırken yeniden açılırsa yeni kaynak eskisiyle aynı yerden başlar, üst üste binmez', async () => {
  const { engine, music, context } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  const first = music()[0]!;
  const firstGain = first.output as FakeGain;

  context.currentTime = 30;
  engine.setMusicVolume(0);
  context.currentTime = 30.1;
  engine.setMusicVolume(0.3);

  const second = music()[1]!;
  const secondGain = second.output as FakeGain;
  assert.notEqual(secondGain, firstGain, 'her kaynağın kendi ses düğümü var');
  // Eski kaynak 30.1'de parçanın 20.1. saniyesinde; yeni kaynak da oradan başlar
  assert.deepEqual(second.started![0], 30.1);
  assert.ok(close(second.started![1]!, 20.1));
  assert.equal(first.stoppedAt, 30 + MUSIC_FADE_S, 'eski kaynak kendi kısılmasıyla söner');
  assert.deepEqual(
    firstGain.gain.events,
    ['set 0@10', `ramp 0.3@${10 + MUSIC_FADE_S}`, 'cancel@30', 'set 0.3@30', `ramp 0@${30 + MUSIC_FADE_S}`],
    'eski kaynak çaldığı düzeyden yavaşça kısılır, yeniden açılış onun sesine dokunmaz',
  );
});

test('kaldığı yer döngü başa sardıysa parçanın içine katlanır', async () => {
  const { engine, music, context } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  context.currentTime = 10 + 48 * 2 + 5;
  engine.setMusicVolume(0);
  context.currentTime = 500;
  engine.setMusicVolume(0.3);
  assert.ok(close(music()[1]!.started![1]!, 5));
});

test('arka plandayken müzik çözmesi biterse müzik başlamaz ve bağlam uyanmaz', async () => {
  const { engine, music, context, finishMusic } = setup({ slowMusic: true });
  await engine.init();
  engine.setMusicVolume(0.3);
  engine.suspend();
  await settle();
  finishMusic();
  await settle();
  assert.equal(music().length, 0);
  assert.equal(context.state, 'suspended', 'bağlam arka planda uyanmamalı');

  await engine.resume();
  assert.equal(music().length, 1, 'öne gelince müzik başlar');
  assert.equal(context.state, 'running');
});

test('arka plandayken nota ve efekt çalmaz, bağlam uyanmaz', async () => {
  const { engine, sources, context } = setup();
  await engine.init();
  engine.suspend();
  await settle();
  engine.playNote(0);
  engine.playEffect('timeup');
  assert.equal(sources.length, 0);
  assert.equal(context.state, 'suspended');
});

test('arka plandayken müzik kapatılırsa hata atılmaz ve bağlam uyanmaz', async () => {
  const { engine, music, context } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  engine.suspend();
  await settle();
  engine.setMusicVolume(0);
  assert.notEqual(music()[0]!.stoppedAt, null);
  assert.equal(context.state, 'suspended');
});

test('kulaklık çıkarılınca müzik durur, uygulamaya dönüşte sürer', async () => {
  const { engine, music, calls } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  engine.holdMusic();
  assert.notEqual(music()[0]!.stoppedAt, null);

  engine.suspend();
  await engine.resume();
  assert.deepEqual(calls, ['suspend', 'resume']);
  assert.equal(music().length, 2, 'dönüşte müzik yeniden başlar');
  assert.equal(music()[1]!.stoppedAt, null);
});

test('kulaklıkla duran müzik ayar değişince de sürer', async () => {
  const { engine, music } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  engine.holdMusic();
  engine.setMusicVolume(0.15);
  assert.equal(music().length, 2);
});

test('isRunning bağlamın durumunu söyler', async () => {
  const { engine, context } = setup();
  assert.equal(engine.isRunning(), false, 'açılıştan önce bağlam yok');
  await engine.init();
  context.state = 'suspended';
  assert.equal(engine.isRunning(), false);
  await engine.resume();
  assert.equal(engine.isRunning(), true);
});

test('çözülemeyen müzik oyunu durdurmaz', async () => {
  const { engine, sources } = setup({ failDecode: ['music'] });
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  assert.equal(sources.length, 0);
  engine.playNote(0);
  assert.equal(sources.length, 1);
});

test('geçersiz ses düzeyi müziği kapatır', async () => {
  const { engine, decoded } = setup();
  await engine.init();
  engine.setMusicVolume(Number.NaN);
  await settle();
  assert.equal(decoded.includes('music'), false);
});
