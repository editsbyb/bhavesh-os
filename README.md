# Bhavesh

[Open the web app](https://editsbyb.github.io/bhavesh-os/) · [Download the public Android app](https://editsbyb.github.io/bhavesh-os/downloads/Bhavesh.apk)

**Work on the root of the main branch.** This is the current source for both the website and Android. The Gradle version is in [android/build.gradle](android/build.gradle). The public APK supports PDF imports. The owner's personal PDF library stays private.

## Start here in Antigravity

Open this folder as a project. A shallow clone avoids downloading the historical APK files.

```sh
git clone --depth 1 https://github.com/editsbyb/bhavesh-os.git
cd bhavesh-os
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:3000/). Make changes directly to the source files below. There is no npm build. For a new change, describe what should happen, which screen it affects and how to check it.

| Area | Files |
| --- | --- |
| App shell, navigation, state, notes and money | `index.html`, `creator.js`, `creator.css`, `glass.css` |
| To-do, daily rules, challenges and celebrations | `daily.js`, `challenge.js`, `motion.js`, `moments.js` |
| Focus, meditation, sleep and workouts | `plus.js`, `waves.js`, `studio15.css` |
| PDF library, reading and Hinglish | `books.js`, `page-layout.js`, `books.css`, `studio15.css` |
| Challenge forest and 3D scene | `forest-model.js`, `forest.js`, `forest.css`, `island/world.mjs` |
| Native WebView, ML Kit and notifications | `android/src/main/java/com/bhavesh/studio/` |
| Offline web cache | `sw.js` and asset URLs in `index.html` and `forest.js` |

## Reading and data

PDF jodo imports the selected file locally. The reader opens the original page. **Aa** reflows the original text into a readable column. **Hinglish** processes the selected page. Use PDF to return to the original layout. Scans may need OCR. Android uses ML Kit and may need to download language files on first use.

Preserve the WebView origin `https://bhavesh.app`, localStorage key `bhavesh_os_v3`, IndexedDB database `bhavesh-media`, file IDs and page notes. The browser and Android app have separate storage. JSON backups exclude PDFs, reading data and workout photos. A completed challenge day adds at most one forest day per local date.

## Build and test

Use JDK 17, Android SDK platform 36 and the included Gradle wrapper. Set ANDROID_HOME or configure android/local.properties.

```sh
node --test tests/*.test.cjs
cd android
./gradlew assembleDebug
```

Debug builds install separately. Gradle copies the root assets into the Android project and inlines the shell scripts and styles. Run the Python checks from the repository root with Playwright and Chromium installed. Set CHROMIUM_PATH if needed. Set APP_APK to the new build to test local changes. It defaults to downloads/Bhavesh.apk.

```sh
export APP_APK="$PWD/android/build/outputs/apk/debug/android-debug.apk"
python3 tests/controls_mobile.py
python3 tests/focus_daily.py
python3 tests/home_controls.py
python3 tests/forest_mobile.py
```

PREVIOUS_APK optionally tests upgrades. BOOKS_APK selects a private build for tests/books_mobile.py. Browser tests simulate the Android bridge. Check ML Kit, notifications and actual device performance on Android.

## Updates

- Keep one public APK at `downloads/Bhavesh.apk`. Replace it in place. Avoid versioned copies of the project, download pages or APKs.
- Increment versionCode and versionName in android/build.gradle for a new Android release. Update the service worker cache and asset query strings together for web changes.
- Keep the application ID `com.bhavesh.studio` and sign updates with the existing key. Set BHAVESH_KEYSTORE and BHAVESH_STORE_PASSWORD in the owner's secure build environment. BHAVESH_KEY_ALIAS defaults to studio and BHAVESH_KEY_PASSWORD defaults to the store password. Run `./gradlew assembleRelease` under android. Without credentials the output is unsigned.
- For the public build, leave BHAVESH_PRIVATE_LIBRARY unset. Verify the APK signature and check that it contains no assets/personal directory before replacing the public download.
- For the owner's private build, set BHAVESH_PRIVATE_LIBRARY to an external folder containing shelf.json, the numbered PDF and JPG files, gita-layout.json and back-cover.json. The owner can recover that folder from assets/personal inside their existing private APK on a trusted machine. Check the signed private APK still contains the books. Keep it outside Git. Installing the public build over the private build removes access to the bundled library until a private build is installed again.
- GitHub Pages serves the root of main. Android updates require installing a freshly signed APK.
