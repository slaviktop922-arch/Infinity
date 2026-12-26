# Infinity Android in-app updates

Android releases are published as signed APKs on GitHub Releases. The Android app shows its installed version and Android's last package-update time. It checks the repository's Android releases, displays the version and generated release notes, downloads the APK, verifies its SHA-256 digest, and opens Android's package installer. The Android Auto-update setting controls automatic checking and downloading; Android still requires confirmation before installation. Android always asks the user to confirm installation.

## One-time signing setup

The release signing key must be created once and kept private for the lifetime of this Android application. Never commit the keystore or its passwords.

Create a JKS keystore on a trusted computer:

```sh
keytool -genkeypair -v \
  -keystore infinity-release.jks \
  -alias infinity-release \
  -keyalg RSA -keysize 4096 \
  -validity 10000 -storetype JKS
base64 -w 0 infinity-release.jks > infinity-release.jks.base64
```

On macOS, use `base64 < infinity-release.jks | tr -d '\n' > infinity-release.jks.base64`.

In the Infinity GitHub repository, open **Settings → Secrets and variables → Actions** and create these repository secrets:

- `ANDROID_KEYSTORE_BASE64`: the complete one-line contents of `infinity-release.jks.base64`.
- `ANDROID_KEYSTORE_PASSWORD`: the keystore password chosen during key generation.
- `ANDROID_KEY_ALIAS`: `infinity-release`.
- `ANDROID_KEY_PASSWORD`: the key password chosen during key generation (it may be the same as the keystore password).

Do not paste the keystore, its base64, or either password into issues, pull requests, or chat. Keep a secure offline backup of `infinity-release.jks`; losing it means Android will reject future updates signed with a replacement key.

## Release flow

- Pull requests build a debug APK for CI only; they do not publish an update.
- The first stable release uses the version in `android/src-tauri/tauri.conf.json` (currently `1.0.2`); later successful pushes to `main` increment the patch version and build a release APK with the persistent signing key.
- The workflow increments the Android version and version code, creates an `android-vX.Y.Z` GitHub Release, and uploads the APK plus `latest.json`. It also refreshes the public `android-updates` branch with the manifest consumed by the app.
- The Android app checks for a newer Android release at startup, when it returns to the foreground, and every 30 minutes.
- Downloaded APKs are SHA-256 checked before Android's installer is opened.
- Android requires user confirmation. On first use, Android may also ask the user to allow Infinity to request package installations.

## First transition from existing debug builds

Older CI APKs were built with Android's runner-generated debug signing key. That key is not a stable release key and cannot be reused by the new release workflow. If the currently installed APK was signed with a different key, Android will not install a release APK over it. The one-time transition may therefore require uninstalling the old app before installing the first release-signed APK. Uninstalling can erase local app data; back up anything important before doing that. Once the first release-signed build is installed, later releases can be installed over it without uninstalling.
