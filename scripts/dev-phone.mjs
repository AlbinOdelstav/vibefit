// Live reload on a phone connected with adb (USB or wireless debugging).
// Builds and installs the test app "VibeFit Dev" (se.albin.vibefit.debug, next to the real app),
// forwards the phone's localhost:5174 to the Vite dev server here, and loads the app from it.
// Saving a file updates the phone at once. Ctrl+C stops the dev server.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PORT = 5174;
const DEBUG_ID = 'se.albin.vibefit.debug';
const base = join(homedir(), 'Android');
const env = { ...process.env };
env.JAVA_HOME ??= join(base, 'jdk-21');
env.ANDROID_HOME ??= join(base, 'Sdk');
// Windows names it "Path"; setting a second "PATH" key would hide the real one from child processes.
const pathKey = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
const sep = process.platform === 'win32' ? ';' : ':';
env[pathKey] = [join(env.JAVA_HOME, 'bin'), join(env.ANDROID_HOME, 'platform-tools'), env[pathKey]].join(sep);
const adb = join(env.ANDROID_HOME, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
if (!existsSync(adb)) {
  console.error(`adb not found at ${adb}. Install platform-tools (see README, "Testa på telefonen").`);
  process.exit(1);
}

const devices = execFileSync(adb, ['devices'], { env, encoding: 'utf8' })
  .split('\n')
  .slice(1)
  .map((l) => l.trim().split(/\s+/))
  .filter(([id, state]) => id && state === 'device')
  .map(([id]) => id);
if (devices.length === 0) {
  console.error('No phone connected. Pair/connect it first: adb pair <ip:port>, then adb connect <ip:port>.');
  process.exit(1);
}
const target = process.env.DEVICE ?? devices[0];
console.log(`Phone: ${target}`);

// Run the local CLIs with this node directly: no shell, no npx lookup.
const bin = (path) => join(process.cwd(), 'node_modules', path);
// adb reverse connects to 127.0.0.1; Vite's default "localhost" can end up on IPv6 ::1 only.
const vite = spawn(process.execPath, [bin('vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { env, stdio: 'inherit' });
const stop = (code = 0) => {
  vite.kill();
  process.exit(code);
};
process.on('SIGINT', () => stop());
vite.on('exit', (code) => {
  console.error(`\nVite stopped (${code}). Is something else already using port ${PORT}?`);
  process.exit(1);
});

// A failing adb call must not leave the dev server running.
const adbRun = (args, onFail) => {
  try {
    execFileSync(adb, ['-s', target, ...args], { env, stdio: 'inherit' });
  } catch (e) {
    console.error(`adb ${args[0]} failed: ${e.message}`);
    onFail?.();
    stop(1);
  }
};
adbRun(['reverse', `tcp:${PORT}`, `tcp:${PORT}`]);
// cap run stays running (it reverts the live-reload config on Ctrl+C) and starts the app by the
// config's appId, i.e. the real app. Watch its output and start the debug app once it is installed.
const run = spawn(
  process.execPath,
  [bin('@capacitor/cli/bin/capacitor'), 'run', 'android', '--target', target, '--url', `http://localhost:${PORT}`],
  { env, stdio: ['inherit', 'pipe', 'inherit'] },
);
let launched = false;
run.stdout.on('data', (chunk) => {
  process.stdout.write(chunk);
  if (!launched && /App running with live reload/.test(String(chunk))) {
    launched = true;
    adbRun(['shell', 'am', 'start', '-n', `${DEBUG_ID}/se.albin.vibefit.MainActivity`], () => {
      run.kill();
      console.error('Run "npx cap sync android" to undo the live reload settings.');
    });
    console.log('\nVibeFit Dev is running on the phone. Edits show up live. Ctrl+C to stop.');
  }
});
run.on('exit', (code) => {
  if (code !== 0) console.error(`cap run stopped (${code}).`);
  stop();
});
