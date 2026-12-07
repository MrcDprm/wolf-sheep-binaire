**English** | [Türkçe](README.tr.md)

# Sheep & Wolf

A calm logic puzzle for your phone in the takuzu, or binairo, family: fill the pasture with sheep and wolves so that no three of the same animal stand side by side and every row and column holds as many sheep as wolves. 300 hand-checked levels on a 6×6 board, a new daily puzzle every day and endless numbered free play levels on 6×6 and 8×8 boards, all playable offline.

**[Download on the App Store](https://apps.apple.com/app/koyun-kurt-sheep-wolf/id6829908940)**

## Features

- **300 fixed levels** across 6 difficulties with 50 levels each: Easiest, Easy, Medium, Hard, Very Hard and Impossible. Every puzzle has exactly one solution.
- **Difficulty by starting pieces:** Easiest starts with 24 of 36 cells filled, Impossible with only 7.
- **Start at any difficulty:** the first level of every difficulty is open; inside a difficulty, finishing a level unlocks the next one. Continue picks up the difficulty you played last, and the level picker shows your stars.
- **A daily puzzle and a streak:** a new puzzle every day, generated on the phone from the date, so everyone gets the same one without a server. The week starts with Easy on Monday and ends with Impossible on Sunday. Solve it every day to grow your streak; every solved day puts a sheep on the streak calendar.
- **Statistics:** current and longest streak, a five-week calendar, progress towards the next title, and for each difficulty the levels finished, stars, best time and average time.
- **Optional daily reminder:** a local notification at the hour you pick, only on days you haven't solved the daily puzzle yet. Permission is asked only when you turn it on, and nothing goes through a server.
- **A clock for every level:** each difficulty has a fixed time limit, from 30 seconds on Easiest to 7 minutes on Impossible; the first 5 Easiest levels are untimed so new players can learn the rules first. If time runs out, the level is lost and you try again. Tap the clock to pause; the game also pauses when the app goes to the background. The limit can be turned off in Settings.
- **Hints that explain:** a hint shows the next logical step and the reason behind it, for example that column 2 has two wolves side by side so a sheep goes next to them, and it highlights the pieces behind that reason. If you placed a wrong piece, it removes that first. All 300 levels can be finished with hints alone. Fewer hints mean more stars, and you get 5 new hints every day.
- **Undo:** take back your moves one by one, Reset included.
- **Mistakes show when the board is full:** red marks and one short sound appear only once every cell is filled, so tapping at random can't solve a puzzle. A clear message says what is wrong.
- **Best times:** every level keeps your fastest time and shows a new record when you beat it.
- **Pick up where you left off:** leave a level or close the app, and the board, the hints and the clock are waiting when you come back.
- **Free play:** numbered levels that never end. Level 412 is the same puzzle on every phone, generated from its number and solvable by reasoning alone. The first levels are small and easy; later ones mix 6×6 and 8×8 boards in Easy, Medium and Hard, and harder ones get more common up to level 200. There is no time limit, and your best time for each board size and difficulty is saved.
- **Monthly badges:** solve the daily puzzle on 10 days of a month for bronze, 20 days for silver and every day for gold. Every month has its own drawing, and Statistics keeps a badge shelf year by year. Days solved before the update count too.
- **Wool and the meadow:** stars on levels, solved daily puzzles and passed free play levels earn wool. Spend it on 18 meadow items in four stages, from a fence to a windmill, and watch the sheep and lambs wander around.
- **Collection:** sheep and wolf looks that open as you play, such as the Merino at 100 stars or the Night wolf after 50 free play levels, and a seasonal hat that follows the date. Sheep stay round and wolves stay angular in every look.
- **Game Center leaderboards:** a daily leaderboard for the daily puzzle time and an all-time leaderboard for the highest free play level. The Leaderboard screen inside the game shows the top 25 players and your own rank. Sign-in is asked only when you choose it there, and times solved with hints are not sent.
- **Solve moment and music:** when a board is solved, the rows bounce one after another and wool rises from the felt. A looping meadow tune for guitar and cello plays, and each piece you place plays a rising note. Music has four levels, from off to high, and sound effects have their own switch.
- **Sky that follows the clock:** morning, afternoon, evening and night colors. The board and pieces stay the same.
- **Drawn pieces and sounds:** the round sheep and the angular wolf can be told apart by shape alone. All sounds and the music are synthesized in the project to match the drawings.
- **Turkish and English**, a tutorial on first launch, music, sound effects, haptics and time limit settings, and sharing your results as an image, or for the daily puzzle as text too.
- **Offline and private:** no account, no ads. The game works without internet. The only data that leaves the phone is your leaderboard scores, sent to Apple's Game Center after you sign in.

## Screenshots

| Menu | Game | Statistics |
|---|---|---|
| ![Main menu with the daily puzzle card](docs/menu.png) | ![A hint explaining the next step](docs/game.png) | ![Statistics with the streak calendar](docs/stats.png) |

| Daily puzzle solved | Levels | Turkish, night |
|---|---|---|
| ![Daily puzzle solved with a new longest streak](docs/daily.png) | ![Level picker at night](docs/levels-night.png) | ![Turkish menu at night](docs/menu-tr-night.png) |

| Meadow | Free play | Collection |
|---|---|---|
| ![Meadow at stage 4 with the kaval ready to buy](docs/meadow.png) | ![A free play level on an 8×8 board with winter hats](docs/free-play.png) | ![Collection with the Merino and the Red wolf selected](docs/collection.png) |

## Tech Stack

- React Native, Expo and Expo Router
- TypeScript
- Zustand with AsyncStorage, so progress stays on the device
- React Native Reanimated, react-native-svg, react-native-audio-api, expo-haptics, expo-sharing
- expo-notifications for the daily reminder, using local notifications only
- A local Expo module in Swift for GameKit: Game Center sign-in, scores and leaderboards
- GitHub Actions: lint, types and tests on every pull request, and a macOS runner that compiles the Swift code and an iOS simulator build
- Node.js test runner with tsx
- EAS Build and EAS Submit for the App Store build

## Installation

### iPhone

Install **Koyun & Kurt** from the [App Store](https://apps.apple.com/app/koyun-kurt-sheep-wolf/id6829908940). It is free, with no ads and no in-app purchases.

### Run from source

Requires Node.js 20 or newer.

```bash
npm ci
npx expo start
```

Press `w` to open the web version in a browser; Game Center and reminders are not available there. The app does not open in Expo Go: the audio library and the Game Center module are native code, so a phone needs a real build.

### Tests and tools

```bash
npm test                    # levels, rule engine, hints, daily puzzle, free play, streaks, badges, wool, collection, leaderboards, reminders and saves
npm run lint
npm run generate-levels     # rebuilds src/constants/levelData.ts, same result every time
python scripts/make-sounds.py   # synthesizes the sounds with numpy, scipy and ffmpeg
python scripts/make-music.py    # synthesizes the meadow tune and the piece notes the same way
python scripts/make-icons.py    # renders the icons with Playwright and Edge
```

### Build for the App Store

```bash
npx eas-cli build -p ios --profile production --auto-submit
```

## What I Learned

- Generating puzzles with a single solution: I fill a valid board with backtracking, then remove cells one by one and put a cell back whenever the puzzle stops having exactly one answer.
- Making generated content reproducible: a seeded random number generator writes the same 300 levels every time, and tests check each one.
- Building a daily puzzle without a server: the date is the seed, so every phone generates the same puzzle. I only keep puzzles that the hint engine can solve without revealing an answer, so each day can be solved by reasoning alone.
- Writing a hint engine that explains itself: it looks for the simplest rule that decides a cell, such as two of a kind side by side, a single gap between two of a kind or a row that already holds three of one animal, and if none applies it reasons about a whole row or column. A test solves all 300 levels with hints alone.
- Showing mistakes only when the board is full, so the game rewards reasoning instead of trial and error.
- Keeping the game logic out of the screens. The rule engine is plain TypeScript, so I can test it with Node without a phone; the level and daily screens share one play area component.
- Not storing state that can go stale: the red error marks lived on each cell, and Reset forgot to recompute them for the given pieces. Now every board change goes through one function that recomputes them, and a test plays 18,000 random moves across all 300 levels to check that the marks always match the board.
- Computing streaks and statistics from the saved results instead of keeping separate counters, so they can never disagree with the data.
- Scheduling local notifications one by one for the next 7 days instead of one repeating notification, so a day whose puzzle is solved can be skipped, and asking for permission only when the player turns reminders on.
- Saving an unfinished level safely: the board and the clock are written to the phone when the player leaves or the app goes to the background, and everything read back is validated, so a broken or outdated save simply starts the level fresh.
- Making storage survive corrupt files: zustand's JSON storage never finished loading a broken file, so I wrapped it, and every field read back is checked without deleting the player's progress.
- Pausing the game with React Native's AppState, so time only runs while the game is on screen.
- Managing state with Zustand and saving it with AsyncStorage, including a version number and a migration when the level format changed.
- Expo Go only runs packages that ship inside it, so I moved from native Firebase to the JavaScript SDK first, and later removed online features to keep the game offline.
- Drawing the pieces with SVG and designing them so shape, not color, tells them apart.
- Synthesizing the sounds myself in Python instead of using recordings and matching their loudness. Every short sound is decoded into memory once at launch, so a tap plays its note right away and fast taps can overlap without losing notes.
- Respecting the system reduce motion setting and labeling every cell for screen readers.
- Writing a small native module of my own: Game Center sign-in, scores and leaderboards in Swift as a local Expo module. I develop on Windows and EAS builds are limited each month, so a GitHub Actions macOS runner compiles the Swift code and an iOS simulator build on every change.
- Matching a worldwide daily leaderboard to a puzzle that changes at local midnight: the app reads the leaderboard period from GameKit instead of trusting the phone's clock, and sends a time only when the period and the puzzle fall on the same day in Turkish time.
- Generating endless puzzles on the phone with a retry limit: if no puzzle that can be solved by reasoning appears in 50 tries, one more starting piece is revealed, so generation always ends. Each free play level gets its seed from its number, so every player meets the same level 412, and a test pins the first 50 levels, so a generator change that moves them fails the test.
- Computing the wool balance, badges and unlocks from saved results instead of storing them, the same rule as streaks, so the update could show badges for days solved before it existed.
- Making a tune that loops without a seam: the script adds the echo tail of the end to the start, so the loop point cannot be heard.
- Synthesizing a plucked guitar string with the Karplus-Strong method, and making music less shrill: I wrote the melody in a lower range, gave the notes a soft attack and filtered the high frequencies. The script prints how much energy is left above 2 kHz, so the result can be checked.
- Treating leaderboard rows from GameKit as untrusted data: the Swift module returns plain values, and the JavaScript side checks every field, drops broken rows and removes invisible characters from nicknames before showing them as plain text.
- Handling a tap when the finger touches the cell instead of when it lifts, keeping the double tap for VoiceOver, and turning off the full-screen swipe-back on board screens so a swipe cannot place a piece.
- Keeping side effects testable: the leaderboard flow takes Game Center, the score upload and the timer as arguments, so tests check the order, the busy lock and the timeout with fakes.
- Building an Android APK in the cloud with EAS Build.
- Shipping to the App Store from Windows: cloud iOS builds with EAS, a privacy manifest and privacy policy page, store screenshots in the required sizes, and a second submission with review notes and a screen recording after App Review asked for more information.

## License

[MIT](LICENSE)
