# Android Shell

This directory wraps the prototype UI in a native Android `WebView` host so the project can move from concept prototype to installable Android app.

## Current state

- The shell loads `file:///android_asset/app/index.html`.
- Java, Kotlin, and Gradle are available locally.
- The Android SDK is not yet visible in the current shell session, so builds are not verified here.

## What to do next

1. Install or expose the Android SDK.
2. Set `ANDROID_HOME` or `ANDROID_SDK_ROOT` if you want shell-wide Android commands.
3. This project now includes `local.properties` pointing to `/opt/android-sdk`.
4. Run:

```bash
cd /home/will/astro-journal-matrix/android
gradle assembleDebug
```

## Near-term native upgrades

- Replace `WebView` storage with SQLite or Room.
- Wire native notifications to the saved alarm rules.
- Add background work for periodic moon-event checks.
- Replace seeded chart payloads with a real ephemeris provider.
