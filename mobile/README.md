# Student Hub for Android

Android application identity:
- Display name: Student Hub
- Application ID: `com.twarvis.studenthub`

## Architecture

This first release is a lightweight Capacitor Android WebView wrapper around the existing Student Hub website at `https://twarvis.cc.cd/`. It deliberately reuses the current Django application, Supabase authentication/data, and Cloudflare R2 storage rather than creating a second frontend or database. Website login, profiles, uploads, community, and other existing pages remain served by the production web application.

The bundled startup page redirects to the HTTPS website. An internet connection is required. The app does not contain a copy of the website or its user data.

## Build locally

Requirements: Node.js 22+, Java 21, Android Studio with Android SDK.

From this directory:

```bash
npm install
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

The debug APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Automated build

Pushes to `feat/capacitor-android` run the Android GitHub Actions workflow. The generated debug APK is uploaded as a workflow artifact. A successful CI build confirms compilation; install and test the APK on a physical Android device before distributing it.

## Important limitations of this first wrapper

- It requires an internet connection.
- Existing website Web Push is not the same as native Android push notifications. FCM/Capacitor push support needs a separate implementation and Firebase configuration.
- The app currently uses the website's responsive interface; it does not yet provide a separate native screen design.
