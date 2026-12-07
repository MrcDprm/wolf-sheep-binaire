"""
Mera müziğini ve dokunuş notalarını sentezler (kayıt kullanılmaz). Karar kaydı 008.

Çalıştırma: python scripts/make-music.py  (numpy, scipy ve ffmpeg gerekir)

Müzik sakin ve akustik: viyolonsel benzeri yaylı bir melodi, altında parmakla çalınan
naylon telli gitar ve uzaktan yaylılar. Fa majör, dakikada 66 vuruş, 16 ölçü. Tizlik
olmasın diye melodi Do5'in altında kalır, sesler yumuşak girer ve karışımın üst
frekansları hafif bir süzgeçle kısılır. Parça kesintisiz döner: sondaki yankı kuyruğu
başa eklenir, son ölçü Fa'da çözülür, böylece döngü noktası duyulmaz.

- assets/music/meadow.mp3: menüde ve oyunda dönen mera müziği
- assets/sounds/note-1.mp3 … note-8.mp3: taş konunca çalan, pentatonik dizide yükselen
  kısa gitar notaları, müzikle aynı alçak aralıkta
"""
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 44100
ROOT = Path(__file__).resolve().parent.parent
MUSIC_OUT = ROOT / "assets" / "music"
SOUND_OUT = ROOT / "assets" / "sounds"
RNG = np.random.default_rng(20261207)  # tel, yankı ve vuruş farkları her seferinde aynı çıksın

BPM = 66
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 16
LOOP = BARS * BAR  # yaklaşık 58,2 saniye
MELODY_CEILING = 72  # Do5: melodi bunun altında kalır
PLUCK_AT = 0.3  # telin çekildiği yer, boyuna oranla


# ---------------------------------------------------------------------------
# Yardımcılar (make-sounds.py ile aynı dil)
# ---------------------------------------------------------------------------

def timeline(duration):
    return np.arange(int(duration * RATE)) / RATE


def midi(note):
    return 440.0 * 2 ** ((note - 69) / 12)


def fade(n, attack, release):
    """Tık sesi olmasın diye yumuşak giriş ve çıkış (saniye)."""
    env = np.ones(n)
    a = max(1, min(n, int(attack * RATE)))
    r = max(1, min(n, int(release * RATE)))
    env[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    env[n - r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return env


def lowpass(x, cutoff, order=4):
    return sosfilt(butter(order, cutoff, btype="low", fs=RATE, output="sos"), x)


def band(x, center, width):
    lo, hi = max(40, center - width / 2), center + width / 2
    return sosfilt(butter(2, [lo, hi], btype="band", fs=RATE, output="sos"), x)


def place(parts, duration):
    """(başlangıç saniyesi, ses) parçalarını tek kanala dizer; taşan kısım kesilir."""
    out = np.zeros(int(duration * RATE))
    for start, part in parts:
        i = max(0, int(start * RATE))
        end = min(len(out), i + len(part))
        if end > i:
            out[i:end] += part[: end - i]
    return out


def normalize(x, rms_db, peak_db=-1.5):
    """Duyulan seviyeyi eşitler: sesli kısmın ortalama gücü rms_db, tepe en fazla peak_db."""
    active = x[np.abs(x) > np.max(np.abs(x)) * 0.05]
    rms = np.sqrt(np.mean(active ** 2))
    x = x * (10 ** (rms_db / 20) / rms)
    peak = np.max(np.abs(x))
    ceiling = 10 ** (peak_db / 20)
    return x * (ceiling / peak) if peak > ceiling else x


# ---------------------------------------------------------------------------
# Çalgılar
# ---------------------------------------------------------------------------

def guitar(freq, duration, soft=0.6, sustain=0.996, tone=2600):
    """Naylon telli gitar: Karplus-Strong teli, her turda biraz enerji kaybeder.
    Tel, boyunun üçte biri civarından parmakla çekilmiş gibi üçgen biçimde başlar; üst
    harmonikler kabaca 1/k² ile azalır, böylece her perdede temel ses baskın kalır.
    Biraz süzülmüş gürültü parmağın dokusunu verir (soft büyüdükçe daha az ve daha tok)."""
    n = int(duration * RATE)
    period = max(2, int(round(RATE / freq - 0.5)))  # ortalama süzgeci yarım örnek geciktirir
    x = np.arange(period) / period
    shape = np.where(x < PLUCK_AT, x / PLUCK_AT, (1 - x) / (1 - PLUCK_AT))
    texture = lowpass(RNG.standard_normal(period), 4500 - 3300 * soft, order=2)
    pluck = shape + (0.25 - 0.2 * soft) * texture / np.max(np.abs(texture))
    pluck -= pluck.mean()
    pluck /= np.max(np.abs(pluck))
    blocks = n // period + 2
    out = np.zeros(blocks * period)
    out[:period] = pluck
    # y[i] = sustain * (y[i - p] + y[i - p - 1]) / 2, bir periyotluk bloklar hâlinde
    for k in range(1, blocks):
        prev = out[(k - 1) * period: k * period]
        before = out[(k - 1) * period - 1: k * period - 1] if k > 1 else np.concatenate(([0.0], prev[:-1]))
        out[k * period: (k + 1) * period] = sustain * 0.5 * (prev + before)
    wave = out[:n]
    return lowpass(wave * fade(n, 0.006, 0.12), tone)


def bowed(freq, duration):
    """Viyolonsel benzeri yay: yavaş giriş, notanın ortasında hafif kabarma, geç titreme."""
    tail = 0.35
    t = timeline(duration + tail)
    vibrato = 1 + 0.004 * np.sin(2 * np.pi * 5.0 * t) * np.clip((t - 0.3) / 0.5, 0, 1)
    phase = 2 * np.pi * np.cumsum(freq * vibrato) / RATE
    body = np.zeros_like(t)
    for k in range(1, 11):
        if k * freq > 3000:
            break
        body += np.sin(k * phase) / k ** 1.25
    bow = band(RNG.standard_normal(len(t)), freq * 3, freq * 2) * 0.04
    swell = 1 + 0.18 * np.sin(np.pi * np.clip(t / duration, 0, 1))
    env = fade(len(t), 0.28, tail + 0.12)
    return lowpass((body + bow) * swell * env, 2200)


def pad(freqs, duration):
    """Uzaktan yaylılar: hafif kaydırılmış sinüs çiftleri, yavaş giriş ve çıkış."""
    t = timeline(duration)
    wave = np.zeros_like(t)
    for f in freqs:
        wave += np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * (f * 1.003) * t + 1.0)
    breathe = 1 + 0.08 * np.sin(2 * np.pi * 0.2 * t)
    return lowpass(wave * breathe * fade(len(t), 1.2, 1.4), 1100)


def reverb(x, seconds=2.4, wet=0.24):
    """Basit yankı: üstel sönen gürültüyle evrişim (açık mera)."""
    t = timeline(seconds)
    ir = lowpass(RNG.standard_normal(len(t)), 3000) * np.exp(-t / 0.55)
    ir[: int(0.02 * RATE)] = 0  # kısa ön gecikme
    ir /= np.sqrt(np.sum(ir ** 2))
    return x + wet * fftconvolve(x, ir)[: len(x)]


# ---------------------------------------------------------------------------
# Beste
# ---------------------------------------------------------------------------

# Akorlar birer ölçü: bas kökü ve gitarın akor sesleri, hepsi Do4 civarının altında
F, DM, BB, C, AM = (41, [48, 53, 57]), (38, [50, 53, 57]), (46, [50, 53, 58]), (48, [52, 55, 60]), (45, [48, 52, 57])
CHORDS = [F, DM, BB, C, F, AM, BB, C, DM, BB, F, C, DM, BB, C, F]

# Melodi: (MIDI nota ya da None = sus, vuruş sayısı). Yalnızca Fa, Sol, La, Do, Re.
F3, G3, A3, C4, D4, F4, G4, A4 = 53, 55, 57, 60, 62, 65, 67, 69
MELODY = [
    # A cümlesi: Do'da asılı kalır
    (A3, 2), (C4, 2),
    (D4, 3), (C4, 1),
    (D4, 2), (F4, 2),
    (G4, 3), (None, 1),
    (A4, 2), (G4, 1), (F4, 1),
    (C4, 3), (A3, 1),
    (D4, 2), (C4, 1), (A3, 1),
    (G3, 4),
    # B cümlesi: alçaktan başlar, Fa'da çözülür
    (F3, 1), (A3, 1), (D4, 2),
    (F4, 3), (D4, 1),
    (C4, 2), (A3, 2),
    (G3, 3), (None, 1),
    (A3, 1), (C4, 1), (D4, 2),
    (F4, 2), (D4, 2),
    (G3, 2), (A3, 1), (G3, 1),
    (F3, 3), (None, 1),
]

# Arpej: her ölçüde sekizlikler; 0 bas kökü, 1-3 akor sesleri. Yukarı ve aşağı yuvarlanır.
ARP = [0, 1, 2, 3, 2, 1, 2, 3]


def melody_track(length):
    beats = sum(d for _, d in MELODY)
    assert abs(beats - BARS * 4) < 1e-9, f"melodi {beats} vuruş, {BARS * 4} olmalı"
    top = max(n for n, _ in MELODY if n is not None)
    assert top < MELODY_CEILING, f"melodinin en yüksek notası {top}, Do5'in altında olmalı"
    parts, at = [], 0.0
    for note, dur in MELODY:
        if note is not None:
            parts.append((at * BEAT + RNG.uniform(-0.008, 0.008), bowed(midi(note), dur * BEAT * 0.96)))
        at += dur
    return place(parts, length)


def guitar_track(length):
    parts = []
    for bar, (root, tones) in enumerate(CHORDS):
        voices = [root] + tones
        for step, idx in enumerate(ARP):
            start = bar * BAR + step * BEAT / 2 + RNG.uniform(-0.007, 0.007)  # elle çalınmış gibi
            thumb = step == 0  # başparmak yalnızca ölçü başında
            velocity = (0.85 if thumb else 0.5) * RNG.uniform(0.85, 1.0)
            parts.append((start, guitar(midi(voices[idx]), 2.2 if thumb else 1.6, soft=0.75) * velocity))
    return place(parts, length)


def strings_track(length):
    parts = []
    for bar in range(0, BARS, 2):
        _, tones = CHORDS[bar]
        parts.append((bar * BAR, pad([midi(n) for n in tones], 2 * BAR + 1.2)))
    return place(parts, length)


def meadow():
    """16 ölçü; yankı kuyruğu döngünün başına katlanır, dosya tam döngü uzunluğundadır."""
    length = LOOP + 3.0
    mix = (
        # Melodi eşlikten önde ama arka planda kalır, uzun dinlemede yormaz
        melody_track(length) * 0.36
        + guitar_track(length) * 0.30
        + strings_track(length) * 0.04
    )
    mix = reverb(mix)
    mix = lowpass(mix, 2800, order=2)  # tizliği alan hafif süzgeç
    n = int(LOOP * RATE)
    looped = mix[:n].copy()
    looped[: len(mix) - n] += mix[n:]
    return looped


# ---------------------------------------------------------------------------
# Dokunuş notaları
# ---------------------------------------------------------------------------

# Sol3'ten Do5'e Fa pentatonik: Sol La Do Re Fa Sol La Do, melodiyle aynı sesler.
# Mi yok, bu yüzden Si bemol akorunun ölçülerinde triton aralığı oluşmaz.
NOTE_SCALE = [55, 57, 60, 62, 65, 67, 69, 72]


def tap_note(note):
    """Kısa gitar notası; müzikteki gitarla aynı tel, biraz daha net."""
    return place([(0.0, guitar(midi(note), 0.6, soft=0.6, sustain=0.994, tone=2400))], 0.6)


def save(path, samples, rms_db):
    samples = normalize(samples, rms_db)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "s.wav"
        wavfile.write(wav, RATE, (samples * 32767).astype(np.int16))
        subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav),
             "-ar", str(RATE), "-ac", "1", "-c:a", "libmp3lame", "-b:a", "128k", str(path)],
            check=True,
        )
    peak = 20 * np.log10(np.max(np.abs(samples)))
    print(f"{path.name:13} {len(samples) / RATE:.2f} sn, tepe {peak:.1f} dBFS, 2 kHz üstü {treble_db(samples):.1f} dB")


def treble_db(samples):
    """2 kHz üstündeki enerjinin toplama oranı: tizliğin ölçüsü, karar kaydı 008."""
    power = np.abs(np.fft.rfft(samples)) ** 2
    freqs = np.fft.rfftfreq(len(samples), 1 / RATE)
    return 10 * np.log10(power[freqs > 2000].sum() / power.sum())


if __name__ == "__main__":
    MUSIC_OUT.mkdir(parents=True, exist_ok=True)
    # Müzik dosyası efektlerle aynı seviyede; uygulamada seçilen kademeyle kısık çalınır (008)
    save(MUSIC_OUT / "meadow.mp3", meadow(), -18)
    # Notalar ipucu parıltısı kadar kısık: her dokunuşta çaldıkları için öne çıkmasınlar
    for i, note in enumerate(NOTE_SCALE, start=1):
        save(SOUND_OUT / f"note-{i}.mp3", tap_note(note), -22)
