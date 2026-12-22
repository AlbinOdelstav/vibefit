# VibeFit

En liten personlig träningsdagbok för Android (och webbläsaren under utveckling). Lägg upp egna övningar, logga
pass med set, reps och valfri vikt, och följ utvecklingen i en lista och en graf.

All data ligger bara på telefonen (IndexedDB). Inget konto, ingen server, och Androids molnbackup är avstängd.
Gör därför säkerhetskopior ibland: **Mer > Exportera säkerhetskopia** skapar en fil som kan importeras igen.
Importen ersätter allt som finns i appen.

Stack: Vite + Svelte 5 + TypeScript, Capacitor 9, Dexie, valibot.

## Utveckling

```
npm install
npm run dev      # http://localhost:5174
npm run check    # svelte-check (typer)
npm test         # vitest
npm run build    # bygger dist/
```

## Bygga Android-appen lokalt

Kräver JDK 21 och Android SDK. Exempel i PowerShell, om de ligger i `%USERPROFILE%\Android`:

```
$env:JAVA_HOME = "$env:USERPROFILE\Android\jdk-21"
$env:ANDROID_HOME = "$env:USERPROFILE\Android\Sdk"
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

APK:n hamnar i `android/app/build/outputs/apk/debug/`. Debugbygget heter **VibeFit Dev** (`se.albin.vibefit.debug`)
och kan ligga bredvid den riktiga appen, med en egen databas.

## Testa på telefonen med live reload (wifi)

`npm run dev:phone` installerar **VibeFit Dev** på telefonen och laddar den från dev-servern på datorn.

1. Telefonen: slå på Utvecklaralternativ och sedan Trådlös felsökning > *Parkoppla enhet med parkopplingskod*.
2. Datorn: `& "$env:USERPROFILE\Android\Sdk\platform-tools\adb.exe" pair IP:port` och skriv in koden.
3. Anslut med den `IP:port` som står överst på sidan Trådlös felsökning (en annan port än vid parkopplingen):
   `& "$env:USERPROFILE\Android\Sdk\platform-tools\adb.exe" connect IP:port`.
4. Kör `npm run dev:phone`.

Medan skriptet körs tillåter Capacitor okrypterad http (för live reload). En vanlig `npx cap sync android` återställer
det. Committa inte de ändringarna.

## Signerad APK via GitHub Actions

1. Skapa en signeringsnyckel: `bash scripts/make-keystore.sh` (kräver openssl, följer med Git för Windows). Filen
   skrivs i hemkatalogen, aldrig i repot.
2. Lägg in två hemligheter under Settings > Secrets and variables > Actions:
   - `ANDROID_KEYSTORE_B64` (base64-texten som skriptet skriver ut)
   - `KEYSTORE_PASSWORD`
3. Pusha till `main`. Arbetsflödet kör check, test och build och laddar upp en signerad APK (artefakt i 14 dagar).
   Utan hemligheterna byggs allt, men ingen APK laddas upp.
4. Släpp en ny version:
   - Höj versionen: `npm version 0.2.0 --no-git-tag-version` (ändrar `package.json` och `package-lock.json`).
   - Committa och pusha.
   - `git tag v0.2.0` och `git push origin v0.2.0`. APK:n läggs på sidan Releases.

   Taggen måste vara `v` följt av versionen i `package.json`, annars stoppas bygget.
5. På telefonen: ladda ner APK:n från Releases och tillåt installation från okända källor när Android frågar.

> **Varning.** Spara nyckelfilen och lösenordet i en lösenordshanterare. Går de förlorade kan den installerade appen
> aldrig uppdateras: du måste avinstallera den, och då försvinner datan. Gör alltid en säkerhetskopia före en
> avinstallation eller ett telefonbyte.

`android/gradlew` ska vara körbar i repot (`git update-index --chmod=+x android/gradlew`).
