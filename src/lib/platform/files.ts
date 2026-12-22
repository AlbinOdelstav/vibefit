import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/** 'unknown': the share sheet closed without telling whether anything received the file. */
export type ShareResult = 'shared' | 'cancelled' | 'unknown';

/** Writes a JSON file and hands it to the system share sheet (browser: plain download). */
export async function shareJsonFile(fileName: string, content: string): Promise<ShareResult> {
  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return 'shared';
  }
  await Filesystem.writeFile({ path: fileName, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 });
  const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
  try {
    // Android resolves with an empty activityType when the app was stopped (screen locked, Home) with
    // the share sheet open and nothing was chosen: that must not count as a saved file.
    const { activityType } = await Share.share({ title: 'VibeFit säkerhetskopia', dialogTitle: 'Spara säkerhetskopia', url: uri });
    return activityType ? 'shared' : 'unknown';
  } catch (e) {
    if (e instanceof Error && /cancel/i.test(e.message)) return 'cancelled';
    throw e;
  }
}

const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Opens the system file picker and returns the file's text. Resolves null if the user cancels. */
export function pickTextFile(accept = 'application/json,.json'): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    let settled = false;
    const done = (v: string | null, err?: unknown): void => {
      if (settled) return;
      settled = true;
      input.remove();
      if (err) reject(err);
      else resolve(v);
    };
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return done(null);
      if (file.size > MAX_FILE_BYTES) return done(null, Object.assign(new Error('file too large'), { name: 'FileTooLarge' }));
      file.text().then((t) => done(t), (e) => done(null, e));
    });
    input.addEventListener('cancel', () => done(null));
    document.body.append(input);
    input.click();
  });
}
