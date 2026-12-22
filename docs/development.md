# Development

## Build the Android app

Needs JDK 21 and the Android SDK. In PowerShell, if they are in `%USERPROFILE%\Android`:

```
$env:JAVA_HOME = "$env:USERPROFILE\Android\jdk-21"
$env:ANDROID_HOME = "$env:USERPROFILE\Android\Sdk"
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

The APK ends up in `android/app/build/outputs/apk/debug/`. The debug build is called **VibeFit Dev**
(`se.albin.vibefit.debug`) and installs next to the real app, with its own database.

## Test on a phone

`npm run dev:phone` installs **VibeFit Dev** over wifi and loads it from the dev server, so edits show up live.

1. On the phone, turn on Developer options, then Wireless debugging > *Pair device with pairing code*.
2. On the computer, run `adb pair IP:port` and enter the code.
3. Run `adb connect IP:port` with the address at the top of the Wireless debugging page. The port is not the one used
   for pairing.
4. Run `npm run dev:phone`.

`adb` is in `platform-tools` in the Android SDK.

Live reload temporarily allows unencrypted http in the Android project. `npx cap sync android` reverts that. Don't
commit those changes.

## Signing

GitHub Actions signs the release APK with a key that is never stored in the repository.

1. Run `bash scripts/make-keystore.sh`. It needs openssl, which comes with Git for Windows, and writes the key file to
   your home folder.
2. Add two repository secrets under Settings > Secrets and variables > Actions:
   - `ANDROID_KEYSTORE_B64`: the base64 text from the script
   - `KEYSTORE_PASSWORD`: the password you chose

Without the secrets, pushes to `main` are still checked and built, but no APK is uploaded and release tags fail.

> **Keep the key file and password in a password manager.** If either is lost, the installed app can never be updated.
> It has to be uninstalled, which deletes its data.

## Release

1. Set the version: `npm version 0.2.0 --no-git-tag-version`
2. Commit and push.
3. Tag it: `git tag v0.2.0`, then `git push origin v0.2.0`

The tag must be `v` followed by the version in `package.json`, or the build stops. The signed APK is published on the
Releases page.
