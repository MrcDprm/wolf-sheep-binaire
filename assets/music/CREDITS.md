# Music

`meadow.mp3` is synthesized by [scripts/make-music.py](../../scripts/make-music.py); no recordings or third-party tracks are used. It is a 16-bar loop, about 46 seconds, in C major pentatonic at 84 BPM: a kaval-like wind melody over a soft string arpeggio, a low bass and a wide pad. The reverb tail is folded back to the start, so the loop has no audible seam.

The app plays it quietly in the menu and in the game; it follows the phone's silent switch and mixes with whatever the player is already listening to.

To regenerate: `python scripts/make-music.py` (needs numpy, scipy and ffmpeg). The script is seeded, so it writes the same files every time.
