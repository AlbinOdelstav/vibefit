# VibeFit

A small, personal gym log for Android. Add your own exercises, log sets with individual reps and optional weight,
and see how you improve over time in a list and a graph. The **Pass** tab shows everything you did on each day, with a
body map of the muscles you trained and the ones you did not, per day and summed over a week or any period you choose.
The same map shows what a single exercise trains. Each day also suggests
exercises for the muscles that are left, based on the equipment you choose under **Mer > Redskap**. Runs are logged by distance and time, with the pace worked out
for you. The app itself is in Swedish.

All data stays on the phone: no account, no server, and Android's cloud backup is turned off. Export a backup now and
then under **Mer > Exportera säkerhetskopia**. Importing a backup replaces everything in the app.

Built with Svelte 5, TypeScript, Vite, Dexie (IndexedDB) and Capacitor.

## Run it

```
npm install
npm run dev      # http://localhost:5174
```

Other scripts:

```
npm run check    # type check
npm test         # unit tests
npm run build    # builds dist/
```

## Install it

Signed APKs are on the Releases page. Download one on the phone and allow the installation when Android asks.

See [docs/development.md](docs/development.md) for building the Android app, testing on a phone and making a release.
