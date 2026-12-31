# Bhavesh

[Open the web app](https://editsbyb.github.io/bhavesh-os/) · [Download Bhavesh v31 for Android](https://editsbyb.github.io/bhavesh-os/v31.html)

Bhavesh is a personal workspace for tasks, notes, income and expenses, daily challenges, focus sessions, home workouts, reading and sleep.

## Focus and motivation

Open Focus → Deep work to see each logged round and the daily total. The session log is the source of the total. A finished round belongs to the local date when it ends, including when the timer expires with the app closed. Use Log after the first full minute to finish early. Changing the duration of a partly completed round offers Log & switch, Discard & switch or Cancel. Meditation and breathing stay separate.

Settings → Motivation controls foreground messages and the scheduled Android thoughts. The master switch leaves countdowns, daily reminders and forest warnings unchanged. Reading prompts appear on leaving a PDF after 30 seconds of visible reading. Completion messages run locally, follow the motion preference and use the existing XP ledger for rewarded activities. Disabling them keeps ordinary save and XP feedback available.

## Challenge

Tap the trophy card on Home or the Challenge tab between To-Do and Money. Create a challenge, pick a duration and enter one daily task per line. The date strip shows calendar dates and All days shows numbered challenge days. The progress card follows the selected day. Completing the final task locks that day. Open Manage to view history or delete one or all challenges. Confirming deletion permanently removes the selected challenge logs. Earned forest XP and the activity records used for tree history remain.

## My Life Forest

Tap the tree beside Money to explore from any tab. Tap **Preview** above the canvas to see a moonlit Day 365 version of your island. The preview returns to your current forest and camera in ten seconds. Tap Back now or use Android Back to return early. You can drag and pinch in either view. The preview leaves the saved log, XP, health, streak and island unlocks untouched.

**Growth follows 365 productive days.** The first XP-earning activity on each distinct local date advances growth once. Additional completions still earn XP. Earlier saved days count and previously unlocked scenery and islands are retained. Each 24 hours without completed work reduces growth by one day to a minimum of zero, when the tree dries out. Complete work on consecutive dates to restore a temporary deduction. Planned rest and vacations pause decay. History records the reasons and recovery dates. Completed gaps before the update are protected. The current gap counts.

**Kitaabein** includes an illustrated offline Bhagavad Gita. Sanskrit and Roman readings are adapted from [gita/gita verse.json](https://github.com/gita/gita/blob/main/data/verse.json) ([Unlicense](reader/gita-LICENSE.txt)). Chapter 13 presents the opening question separately and numbers the remaining 34 verses from 1. Each of the 700 verses has a concise original Hinglish explanation. Illustrations are shared per chapter and examples per passage. This is a reading aid, not a critical edition. Search with 2.47 or a phrase, then scroll to Padh liya. Rewards persist in the Forest ledger. The old sample guides have been retired. Imported PDFs stay on the device. Run node tests/gita.test.cjs and python tests/guides_mobile.py.


| Productive day | Growth |
| --- | --- |
| 0 | Golden seed |
| 1 | Green shoot |
| 14 | First tree |
| 30 | Wildflower meadow |
| 60 | Butterfly grove |
| 100 | River and bridge |
| 160 | Peaks and waterfall |
| 240 | Wildlife and dense forest |
| 365 | Magical ecosystem |

Only the tree shortcut opens the full-screen Three.js island. Drag to orbit, pinch to zoom and use two fingers to pan. Tap a tree to see its origin or use Timelapse to replay growth. Open the journal for tree counts, XP history and growth milestones. After day 365 the next island estimate uses up to seven days of XP history, including idle days.

- Tap the speaker to enable offline ambience. Your choice is remembered. Closing the island stops playback. The sound changes as you reach the green shoot, first tree, grove, river and wildlife stages, progressing from space to leaves, a grove, water with birds and wildlife.
- A completed task or challenge step earns 20 XP, a skill or workout 40, client work 60 and an upload 80. Pick the task type before checking it off. Focus sessions of at least 15 minutes earn one XP per full minute. Completing today's scheduled tasks and challenge steps adds 100 once. Each seven-day streak milestone adds 300 and turns a tree gold. The first activity in a new week reveals a crystal.
- Adding or rechecking an item never earns XP. The first launch imports available completed activities. Older entries without a time use local noon, capped at import time. The activity log, island seed, graphics preferences and breaks are included in app data backups.
- Health drops after 24 and 48 inactive hours, then at 3, 5, 7 and 15 days. Each new productive event restores up to 12 health points. A planned rest day or vacation pauses decay and protects streaks. Forest settings control these breaks, graphics, battery saver and Android care reminders. Allow notifications for the two inactivity warnings.
- After day 365, every 10,000 XP above 50,000 opens a new layout cycling through cherry blossom, tropical, autumn, snow and bamboo. Moonlight, sunset, moving clouds, mist and foliage follow the device clock. Weather is simulated locally.
- The Android bundle includes the renderer, Three.js and audio. Use a current Android System WebView with WebGL 2. Graphics default to Medium. Battery saver reduces scene detail and idle rendering to 10 fps. Rendering pauses when the forest is off screen or the app is hidden.

Run `node tests/daily.test.cjs` and `node tests/forest.test.cjs` for the daily rules and productivity model. For an offline upgrade and touch test, install Python Playwright and Chromium, then run `python tests/forest_mobile.py`, `python tests/home_controls.py`, `python tests/forest_sounds.py`, `python tests/controls_mobile.py`, `python tests/forest_year.py` and `python tests/focus_daily.py`. Set `CHROMIUM_PATH` to use a system Chromium executable. The test loads assets directly from the two signed APKs and simulates the Android bridge. Check notification delivery and the system share sheet separately on Android.

The renderer lives in `island/world.mjs` and uses the local Three.js r180 bundle under the included MIT license.

## Android

The signed v31 APK supports ARM phones running Android 7 or later. To update a compatible installation, keep the app installed, export a backup in Settings and open the [APK](downloads/Bhavesh-v31.apk) on your phone. Choose **Update**.

- **Anti-To-Do** sits below the tasks on Home and To-Do. Use Add to save one rule at a time or set three together. Edit the list to change or remove rules. Tick them at night and review them in daily history. Rules are included in JSON backups.
- **Retro glass** starts fading after 48 hours away or without completing tasks, rules, exercises, challenge steps or focus sessions. Returning or finishing something starts a two-day recovery. In Settings, preview the effect, turn it off or use Reset look without erasing progress. This clock stays on your device.
- **Android notifications** include live countdowns for Focus, Meditation, Breathing, Workout and Sleep. Allow notifications and enable precise timers in Settings for timely alerts. Pending tasks, rules and challenges get one evening reminder. The 500 offline prompts combine 50 thoughts with 10 actions per topic. Choose daily, every three days, weekly or off.
- **Workout** saves each completed session by date. Attach photos and tap a past workout to review them.
- **Books** opens the original PDF. Tap the page number to jump, then use Hinglish to translate that page. On single-column prose pages the translation wraps within equal margins. Use − and + to adjust the saved reading size or zoom the original PDF. Tap the size to reset. Tap Hinglish again to see the original. Hindi text can be romanized directly. Android supports scans and a one-time language download for English and Marathi translation. Layout and translation quality can vary, especially on scans.
- **Sleep** and **Focus → Meditation** include nature sounds and optional binaural beats. Use stereo headphones at low volume.

Data stays in the current app or browser profile. The web and Android versions use separate storage. JSON backups exclude workout photos, PDFs and reader data. The gallery PIN controls access in the app.

## Web development

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root. Open [localhost](http://127.0.0.1:8000/). GitHub Pages serves the root of `main`. Update the service worker cache version and asset URLs when publishing changed web assets.

## Building Android

Use JDK 17 or 21, Android SDK platform 36 and the included Gradle 8.9 wrapper. Set `ANDROID_HOME` or configure `android/local.properties`.

```sh
cd android
./gradlew assembleDebug
```

The Gradle task `syncWebAssets` copies the web app, icons, PDF reader and audio from the repository root. Debug builds install separately from the signed app. APKs are generated under `android/build/outputs/apk/`.

For a release, run `./gradlew assembleRelease`. Without signing credentials this produces an unsigned APK. To update existing installations, use the original signing key and set `BHAVESH_KEYSTORE` to its private file path and `BHAVESH_STORE_PASSWORD` to the store password. The optional `BHAVESH_KEY_ALIAS` and `BHAVESH_KEY_PASSWORD` default to `studio` and the store password. Keep signing files and credentials outside the repository.

For future updates, increment the Android version code and name, build and verify the signed APK, and update the versioned file in `downloads/` and its download links. Pushing a web change updates GitHub Pages. Installed Android apps need a new signed APK.
