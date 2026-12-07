# Music

`meadow.mp3` is synthesized by [scripts/make-music.py](../../scripts/make-music.py); no recordings or third-party tracks are used. It is a 16-bar loop, about 58 seconds, in F major at 66 BPM: a cello-like bowed melody over a fingerpicked nylon guitar and quiet distant strings. The melody stays below C5, notes start softly and the high frequencies are gently filtered, so the tune stays calm over long play. The reverb tail is folded back to the start, so the loop has no audible seam.

The app plays it at the music level chosen in Settings, in the menu and in the game; it follows the phone's silent switch and mixes with whatever the player is already listening to.

To regenerate: `python scripts/make-music.py` (needs numpy, scipy and ffmpeg). The script is seeded, so it writes the same files every time.
