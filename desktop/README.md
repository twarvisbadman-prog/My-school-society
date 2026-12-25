# Student Hub for Windows

- Product name: Student Hub
- Windows app ID: `com.twarvis.studenthub.desktop`
- Architecture: Electron desktop shell around the existing HTTPS Student Hub site.
- The desktop app reuses the production Django/Supabase/R2 backend; it does not create or migrate user data.

## Build on Windows

Install Node.js 22 LTS, then from this directory run:

```powershell
npm install
npm start
npm run dist:win
```

The NSIS installer and portable executable are written to `dist/`.

## Security and behavior

- Node integration is disabled; context isolation, sandboxing and web security are enabled.
- The app only keeps Student Hub and Google sign-in pages inside its windows. Other HTTP(S) links open in the default browser.
- HTTPS certificate checks are not bypassed.
- The app needs internet access. When the site cannot be reached, a local offline page offers a retry.
- The installer does not delete app data on uninstall.

## Release status

The CI build creates an unsigned test installer and a portable test executable. They are for testing, not a signed commercial release. Windows SmartScreen may show an unknown-publisher warning until a code-signing certificate is configured.
