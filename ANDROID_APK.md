# Homigo Care — Android APK

The Android app now **bundles the whole app** (built from this source) and works offline. All
prototype data, documents, photos and videos stay on the phone, exactly like the web version.
The dismissible Homigo Care badge still opens the website in the system browser.

## Build a debug APK locally

Requirements: Node.js 22+, Bun 1.4.4+, JDK 21, Android SDK Platform 36 and Build-Tools 36.0.0.

```sh
bun install --frozen-lockfile
bun run android:sync          # builds build/android-web and copies it into the Android project
cd android
./gradlew --no-daemon assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`.

`bun run build:android-web` runs `CAPACITOR_BUILD=1 vite build` (single-page mode) and writes the
offline bundle to `build/android-web`. Re-run `bun run android:sync` after any app change.

## GitHub Actions

**Actions → Build Android APK → Run workflow**, then download the `homigo-care-debug-apk` artifact.

The debug APK is for testing and sideloading (allow installs from unknown sources). Play Store
distribution needs a signed release build and a private keystore.
