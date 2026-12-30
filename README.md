# Bhavesh

[Open the web app](https://editsbyb.github.io/bhavesh-os/) · [Download Bhavesh v22 for Android](https://editsbyb.github.io/bhavesh-os/v22.html)

Bhavesh is a personal workspace for tasks, notes, income and expenses, daily challenges, focus sessions, home workouts, reading and sleep.

## Android

The signed v22 APK supports ARM phones running Android 7 or later. To update a compatible installation, keep the app installed, export a backup in Settings and open the [APK](downloads/Bhavesh-v22.apk) on your phone. Choose **Update**.

- **Anti-To-Do** sits below the tasks on Home and To-Do. Set three rules per date, tick them at night and review them in daily history. Rules are included in JSON backups.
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
