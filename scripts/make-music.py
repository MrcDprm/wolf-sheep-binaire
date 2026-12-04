"""
Mera müziğini ve dokunuş notalarını sentezler (kayıt kullanılmaz).

Çalıştırma: python scripts/make-music.py  (numpy, scipy ve ffmpeg gerekir)

Müzik oyunun keçe çizimi gibi sade ve sıcak: kaval benzeri üflemeli bir melodi, altında
yumuşak tel arpeji, alçak bir bas ve geniş bir dolgu. Do majör pentatonik, dakikada 84
vuruş, 16 ölçü. Parça kesintisiz döner: sondaki yankı kuyruğu başa eklenir, son ölçü
Do'da çözülür, böylece döngü noktası duyulmaz.

- assets/music/meadow.mp3: menüde ve oyunda dönen mera müziği
- assets/sounds/note-1.mp3 … note-8.mp3: taş konunca çalan, pentatonik dizide yükselen
  kısa tel notaları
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
RNG = np.random.default_rng(20261204)  # nefes, yankı ve vuruş farkları her seferinde aynı çıksın

BPM = 84
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 16
LOOP = BARS * BAR  # yaklaşık 45,7 saniye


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


def lowpass(x, cutoff):
    return sosfilt(butter(4, cutoff, btype="low", fs=RATE, output="sos"), x)


def band(x, center, width):
    lo, hi = max(40, center - width / 2), center + width / 2
    return sosfilt(butter(2, [lo, hi], btype="band", fs=RATE, output="sos"), x)


def place(parts, duration):
    """(başlangıç saniyesi, ses) parçalarını tek kanala dizer; taşan kısım kesilir."""
    out = np.zeros(int(duration * RATE))
    for start, part in parts:
        i = int(start * RATE)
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

def kaval(freq, duration):
    """Kaval benzeri üflemeli ses: yumuşak gövde, az harmonik, nefes, geç başlayan titreme."""
    tail = 0.18
    t = timeline(duration + tail)
    scoop = 1 - 0.018 * np.exp(-t * 30)  # nota aşağıdan hafifçe kayarak oturur
    vibrato = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.3) / 0.4, 0, 1)
    phase = 2 * np.pi * np.cumsum(freq * scoop * vibrato) / RATE
    body = np.sin(phase) + 0.22 * np.sin(2 * phase) + 0.09 * np.sin(3 * phase) + 0.03 * np.sin(4 * phase)
    breath = band(RNG.standard_normal(len(t)), freq * 2.2, freq * 1.5) * 0.12
    breath *= 0.6 + 0.4 * np.exp(-t * 8)  # nefes notanın başında belirgin
    env = fade(len(t), 0.07, tail + 0.06)
    return lowpass((body + breath) * env, 4200)


def pluck(freq, duration, decay=4.0, bright=1.0):
    """Yumuşak tel: üst harmonikler temelden hızlı söner, vuruş anı kısa ve tok."""
    t = timeline(duration)
    wave = np.zeros_like(t)
    for k in range(1, 9):
        if k * freq > 9000:
            break
        wave += np.sin(2 * np.pi * k * freq * t) * np.exp(-t * decay * (1 + 0.55 * (k - 1) / bright)) / k ** 1.3
    return lowpass(wave * fade(len(t), 0.004, 0.08), 5200)


def bass(freq, duration):
    """Alçak, yuvarlak bas: temel ve biraz ikinci harmonik."""
    t = timeline(duration)
    wave = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(4 * np.pi * freq * t) * np.exp(-t * 3)
    return lowpass(wave * np.exp(-t * 1.6) * fade(len(t), 0.012, 0.25), 900)


def pad(freqs, duration):
    """Geniş dolgu: hafif kaydırılmış sinüs çiftleri, yavaş giriş ve çıkış."""
    t = timeline(duration)
    wave = np.zeros_like(t)
    for f in freqs:
        wave += np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * (f * 1.003) * t + 1.0)
    breathe = 1 + 0.08 * np.sin(2 * np.pi * 0.25 * t)
    return lowpass(wave * breathe * fade(len(t), 0.9, 1.1), 1400)


def reverb(x, seconds=2.2, wet=0.2):
    """Basit yankı: üstel sönen gürültüyle evrişim (keçe bir ağıl değil, açık mera)."""
    t = timeline(seconds)
    ir = lowpass(RNG.standard_normal(len(t)), 3800) * np.exp(-t / 0.5)
    ir[: int(0.02 * RATE)] = 0  # kısa ön gecikme
    ir /= np.sqrt(np.sum(ir ** 2))
    return x + wet * fftconvolve(x, ir)[: len(x)]


# ---------------------------------------------------------------------------
# Beste
# ---------------------------------------------------------------------------

# Akorlar ikişer ölçü: kök MIDI ve akor sesleri. İlk yarı Sol'da asılı kalır, ikinci yarı Do'da çözülür.
C, AM, F, G = (48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62])
CHORDS = [C, C, AM, AM, F, F, G, G, C, C, AM, AM, F, F, G, C]

# Melodi: (MIDI nota ya da None = sus, vuruş sayısı). Yalnızca Do, Re, Mi, Sol, La.
G4, A4, C5, D5, E5, G5, A5, C6 = 67, 69, 72, 74, 76, 79, 81, 84
MELODY = [
    # A cümlesi
    (E5, 1.5), (G5, 0.5), (A5, 1), (G5, 1),
    (E5, 2), (None, 2),
    (C5, 1), (D5, 0.5), (E5, 0.5), (A4, 2),
    (C5, 1.5), (None, 2.5),
    (A4, 1), (C5, 1), (D5, 1), (E5, 1),
    (G5, 1.5), (E5, 0.5), (D5, 2),
    (D5, 1), (E5, 0.5), (D5, 0.5), (C5, 1), (A4, 1),
    (G4, 3), (None, 1),
    # B cümlesi: daha yüksekten başlar, Do'da biter
    (G5, 1), (A5, 1), (C6, 1.5), (A5, 0.5),
    (G5, 2), (E5, 1), (None, 1),
    (A5, 1.5), (G5, 0.5), (E5, 1), (D5, 1),
    (E5, 2.5), (None, 1.5),
    (C5, 1), (D5, 1), (E5, 1), (G5, 1),
    (A5, 1.5), (G5, 0.5), (E5, 2),
    (D5, 1), (C5, 0.5), (D5, 0.5), (E5, 1), (D5, 1),
    (C5, 3), (None, 1),
]

# Arpej: her ölçüde sekizlik vuruşlar, akor seslerinden (0, 1, 2) ve oktavdan (3)
ARP = [0, 2, 3, 1, 3, 2, 1, 2]


def melody_track(length):
    beats = sum(d for _, d in MELODY)
    assert abs(beats - BARS * 4) < 1e-9, f"melodi {beats} vuruş, {BARS * 4} olmalı"
    parts, at = [], 0.0
    for note, dur in MELODY:
        if note is not None:
            # Nota bir sonrakine hafifçe bağlanır; uzun notalar biraz daha yumuşak
            parts.append((at * BEAT, kaval(midi(note), dur * BEAT * 0.94) * (0.9 if dur >= 2 else 1.0)))
        at += dur
    return place(parts, length)


def arp_track(length):
    parts = []
    for bar, (_, tones) in enumerate(CHORDS):
        voices = tones + [tones[0] + 12]
        for step, idx in enumerate(ARP):
            start = bar * BAR + step * BEAT / 2 + RNG.uniform(-0.006, 0.006)  # elle çalınmış gibi
            velocity = (0.75 if step % 2 else 1.0) * RNG.uniform(0.88, 1.0)
            parts.append((start, pluck(midi(voices[idx]), 1.1, decay=3.2) * velocity))
    return place(parts, length)


def bass_track(length):
    parts = []
    for bar, (root, _) in enumerate(CHORDS):
        parts.append((bar * BAR, bass(midi(root), BAR * 0.95)))
        parts.append((bar * BAR + 2 * BEAT, bass(midi(root + 7), BAR * 0.45) * 0.6))
    return place(parts, length)


def pad_track(length):
    parts = []
    for bar in range(0, BARS, 2):
        _, tones = CHORDS[bar]
        parts.append((bar * BAR, pad([midi(n - 12) for n in tones], 2 * BAR + 1.0)))
    return place(parts, length)


def meadow():
    """16 ölçü; yankı kuyruğu döngünün başına katlanır, dosya tam döngü uzunluğundadır."""
    length = LOOP + 3.0
    mix = (
        # Melodi eşlikten yaklaşık 5 dB önde: arka planda kalır, uzun dinlemede yormaz
        melody_track(length) * 0.34
        + arp_track(length) * 0.30
        + bass_track(length) * 0.42
        + pad_track(length) * 0.07
    )
    mix = reverb(mix)
    n = int(LOOP * RATE)
    looped = mix[:n].copy()
    looped[: len(mix) - n] += mix[n:]
    return looped


# ---------------------------------------------------------------------------
# Dokunuş notaları
# ---------------------------------------------------------------------------

# Do5'ten Mi6'ya pentatonik: Do Re Mi Sol La Do Re Mi
NOTE_SCALE = [72, 74, 76, 79, 81, 84, 86, 88]


def tap_note(note):
    """Kısa, parlak tel notası; arpejle aynı çalgı, daha kısa ve daha net."""
    return place([(0.0, pluck(midi(note), 0.45, decay=7.0, bright=1.4))], 0.5)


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
    print(f"{path.name:13} {len(samples) / RATE:.2f} sn, tepe {peak:.1f} dBFS")


if __name__ == "__main__":
    MUSIC_OUT.mkdir(parents=True, exist_ok=True)
    # Müzik dosyası efektlerle aynı seviyede; uygulamada düşük sesle çalınır (useMusic)
    save(MUSIC_OUT / "meadow.mp3", meadow(), -18)
    # Notalar ipucu parıltısı kadar kısık: her dokunuşta çaldıkları için öne çıkmasınlar
    for i, note in enumerate(NOTE_SCALE, start=1):
        save(SOUND_OUT / f"note-{i}.mp3", tap_note(note), -22)
