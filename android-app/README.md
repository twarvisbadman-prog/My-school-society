# StudentHub Android

The Android client uses a native Material app shell (header, bottom navigation, loading state, offline retry and swipe-to-refresh) around the StudentHub service at https://twarvis.cc.cd. It requires an internet connection for account, notes and community data.

## Build

From this directory:

```bash
gradle assembleDebug
gradle assembleRelease
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`.

## Google sign-in

Google sign-in must not run inside an embedded WebView. Production native Google sign-in needs both a Google OAuth Web client ID and Android OAuth client registration for the final application ID and signing-certificate SHA-1. The Web client ID must be supplied to the native Credential Manager integration, and the provider/client configuration must be enabled in Supabase Auth. Do not commit client secrets or a signing keystore.

Google brand verification and Google Play review are separate Google-controlled processes; an APK build cannot certify itself.
