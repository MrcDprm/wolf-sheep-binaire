/**
 * Dokunuş notalarının sırası
 *
 * Taş konunca pentatonik dizide sıradaki nota çalar; hızlı konan taşlarda notalar yükselir.
 * Oyuncu bir süre dokunmazsa sıra başa döner, dizinin tepesinden sonra da baştan başlar.
 */

/** Nota sayısı: assets/sounds/note-1.mp3 … note-8.mp3 */
export const NOTE_COUNT = 8;

/** Bu kadar ms dokunulmazsa sıra ilk notaya döner */
export const NOTE_RESET_MS = 1500;

export interface NoteState {
  /** Son çalan notanın sırası, 0'dan başlar; henüz çalmadıysa -1 */
  index: number;
  /** Son notanın çaldığı an (ms) */
  at: number;
}

export const INITIAL_NOTE_STATE: NoteState = { index: -1, at: 0 };

/** Şimdi çalacak notanın durumu: ara uzunsa ilk nota, değilse bir üstteki */
export function nextNote(previous: NoteState, now: number): NoteState {
  const fresh = previous.index < 0 || now - previous.at >= NOTE_RESET_MS || now < previous.at;
  return { index: fresh ? 0 : (previous.index + 1) % NOTE_COUNT, at: now };
}

/** Bir dokunuşun nota çalıp çalmayacağına karar vermek için gerekenler */
export interface TapOutcome {
  /** Hücrenin dokunuştan önceki ve sonraki değeri: 0 boş, 1 kurt, 2 koyun */
  before: number | undefined;
  after: number | undefined;
  soundEnabled: boolean;
  /** Dokunuş tahtayı çözdüyse tamamlama sesi çalar, nota onun önüne geçmez */
  solved: boolean;
}

/** Nota yalnızca dokunuş hücreye taş koyduysa çalar; kaldırmak ya da değişmeyen hücre sessizdir */
export function shouldPlayNote({ before, after, soundEnabled, solved }: TapOutcome): boolean {
  return soundEnabled && !solved && after !== undefined && after !== 0 && after !== before;
}
