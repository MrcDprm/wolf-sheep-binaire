/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSIC_FADE_S,
  createAudioEngine,
  type AudioBufferLike,
  type AudioContextLike,
  type EffectName,
} from '../src/services/audioEngine';

/** Sahte ses düğümü: neye bağlandığını ve aldığı komutları kaydeder */
class FakeParam {
  value = 1;
  events: string[] = [];
  setValueAtTime(value: number, time: number) {
    this.events.push(`set ${value}@${time}`);
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.events.push(`ramp ${value}@${time}`);
    this.value = value;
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
  start(when?: number, offset?: number) {
    if (this.started) throw new Error('InvalidStateError: bir düğüm yalnızca bir kez çalar');
    this.started = [when, offset];
  }
  stop(when?: number) {
    this.stoppedAt = when;
  }
}

type Name = string;

function setup(options: { failDecode?: Name[]; failContext?: boolean } = {}) {
  const destination = { name: 'hoparlör' };
  const sources: FakeSource[] = [];
  const gains: FakeGain[] = [];
  const decoded: Name[] = [];
  const waiting: (() => void)[] = [];
  const calls: string[] = [];
  const context = {
    currentTime: 10,
    destination,
    createGain: () => {
      const gain = new FakeGain();
      gains.push(gain);
      return gain;
    },
    createBufferSource: () => {
      const source = new FakeSource();
      sources.push(source);
      return source;
    },
    resume: async () => void calls.push('resume'),
    suspend: async () => void calls.push('suspend'),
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
      if (options.failDecode?.includes(name)) throw new Error(`${name} çözülemedi`);
      return { duration: name === 'music' ? 48 : 0.5, name } as AudioBufferLike;
    },
    notes: ['note-1', 'note-2', 'note-3'],
    effects,
    music: 'music',
    later: (run) => waiting.push(run),
  });
  return { engine, context, destination, sources, gains, decoded, waiting, calls };
}

/** Müzik çözmesi gibi arkada süren işlerin bitmesini bekler */
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('açılışta kısa sesler bir kez çözülür, müzik çözülmez', async () => {
  const { engine, decoded } = setup();
  await Promise.all([engine.init(), engine.init()]);
  assert.deepEqual(
    [...decoded].sort(),
    ['complete', 'error', 'hint', 'note-1', 'note-2', 'note-3', 'sheep', 'timeup', 'wolf'],
  );
});

test('aynı nota art arda iki kez çalınca iki ayrı düğüm çalar', async () => {
  const { engine, sources, gains } = setup();
  await engine.init();
  engine.playNote(0);
  engine.playNote(0);
  assert.equal(sources.length, 2);
  assert.notEqual(sources[0], sources[1]);
  for (const source of sources) {
    assert.ok(source.started, 'her düğüm başlatılmalı');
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
  engine.resume();
  assert.equal(sources.length, 0);
});

test('efekt çalınca notalar susar, sonraki notalar yeni düğümden çıkar', async () => {
  const { engine, sources, gains, destination, waiting } = setup();
  await engine.init();
  const firstBus = gains[0]!;
  engine.playNote(0);
  engine.playEffect('error');

  assert.ok(firstBus.gain.events.includes('ramp 0@10.03'), 'eski nota düğümü kısa sürede susar');
  const effect = sources[1]!;
  assert.equal(effect.output, destination, 'efekt doğrudan hoparlöre gider');
  assert.ok(effect.started);

  engine.playNote(1);
  const newBus = sources[2]!.output as FakeGain;
  assert.notEqual(newBus, firstBus);
  assert.equal(newBus.gain.value, 1, 'yeni nota düğümü tam seste');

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

test('müzik açılınca bir kez çözülür ve döngüde baştan çalar', async () => {
  const { engine, sources, gains, decoded } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  engine.setMusicVolume(0.3);
  await settle();
  assert.equal(decoded.filter((name) => name === 'music').length, 1);
  const music = sources[0]!;
  assert.equal(music.loop, true);
  assert.deepEqual(music.started, [10, 0]);
  const musicGain = gains[1]!;
  assert.equal(music.output, musicGain);
  assert.ok(musicGain.gain.events.includes(`ramp 0.3@${10 + MUSIC_FADE_S}`), 'müzik yavaşça açılır');
});

test('ayarlar açılış bitmeden gelirse müzik açılış bitince başlar', async () => {
  const { engine, sources } = setup();
  engine.setMusicVolume(0.3);
  await engine.init();
  await settle();
  assert.equal(sources.length, 1);
  assert.equal(sources[0]!.loop, true);
});

test('ses düzeyi sıfırsa müzik hiç çözülmez', async () => {
  const { engine, decoded, sources } = setup();
  await engine.init();
  engine.setMusicVolume(0);
  await settle();
  assert.equal(decoded.includes('music'), false);
  assert.equal(sources.length, 0);
});

test('çalan müziğin sesi değişince yeni düğüm açılmaz, ses yavaşça değişir', async () => {
  const { engine, sources, gains } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  engine.setMusicVolume(0.15);
  assert.equal(sources.length, 1);
  assert.ok(gains[1]!.gain.events.includes(`ramp 0.15@${10 + MUSIC_FADE_S}`));
});

test('müzik kapanınca durur, açılınca kaldığı yerden sürer', async () => {
  const { engine, sources, context } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();

  context.currentTime = 30;
  engine.setMusicVolume(0);
  assert.equal(sources[0]!.stoppedAt, 30 + MUSIC_FADE_S, 'kısılarak durur');

  context.currentTime = 100;
  engine.setMusicVolume(0.3);
  const resumed = sources[1]!;
  // 10'da başladı, 30.4'te durdu: parçanın 20.4. saniyesinden sürer
  assert.ok(Math.abs(resumed.started![1]! - (20 + MUSIC_FADE_S)) < 1e-9);
});

test('kaldığı yer döngü başa sardıysa parçanın içine katlanır', async () => {
  const { engine, sources, context } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  context.currentTime = 10 + 48 * 2 + 5 - MUSIC_FADE_S;
  engine.setMusicVolume(0);
  engine.setMusicVolume(0.3);
  assert.ok(Math.abs(sources[1]!.started![1]! - 5) < 1e-9);
});

test('kulaklık çıkarılınca müzik durur, uygulamaya dönüşte sürer', async () => {
  const { engine, sources, calls } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  engine.holdMusic();
  assert.notEqual(sources[0]!.stoppedAt, null);

  engine.suspend();
  engine.resume();
  await settle();
  assert.deepEqual(calls, ['suspend', 'resume']);
  assert.equal(sources.length, 2, 'dönüşte müzik yeniden başlar');
  assert.equal(sources[1]!.stoppedAt, null);
});

test('kulaklıkla duran müzik ayar değişince de sürer', async () => {
  const { engine, sources } = setup();
  await engine.init();
  engine.setMusicVolume(0.3);
  await settle();
  engine.holdMusic();
  engine.setMusicVolume(0.15);
  assert.equal(sources.length, 2);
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
