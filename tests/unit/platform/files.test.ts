import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Share } from '@capacitor/share';
import { pickTextFile, shareJsonFile } from '../../../src/lib/platform/files';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: { writeFile: vi.fn(), getUri: vi.fn(async () => ({ uri: 'file:///cache/a.json' })) },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: vi.fn() } }));

const share = vi.mocked(Share.share);
beforeEach(() => share.mockReset());

describe('shareJsonFile on Android', () => {
  it('is shared only when an app was chosen', async () => {
    share.mockResolvedValueOnce({ activityType: 'com.google.android.apps.docs' });
    expect(await shareJsonFile('a.json', '{}')).toBe('shared');
    expect(share.mock.calls[0][0]).toMatchObject({ url: 'file:///cache/a.json' });
  });
  it.each([[{ activityType: '' }], [{}]])('is unknown when the sheet resolves with %j', async (result) => {
    share.mockResolvedValueOnce(result);
    expect(await shareJsonFile('a.json', '{}')).toBe('unknown');
  });
  it('is cancelled when the plugin rejects with a cancel', async () => {
    share.mockRejectedValueOnce(new Error('Share canceled'));
    expect(await shareJsonFile('a.json', '{}')).toBe('cancelled');
  });
  it('passes other errors on', async () => {
    share.mockRejectedValueOnce(new Error("Can't share while sharing is in progress"));
    await expect(shareJsonFile('a.json', '{}')).rejects.toThrow('in progress');
  });
});

describe('pickTextFile', () => {
  it('names a too large file apart from a broken one', async () => {
    const picked = pickTextFile();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [{ size: 20 * 1024 * 1024 + 1 }] });
    input.dispatchEvent(new Event('change'));
    await expect(picked).rejects.toMatchObject({ name: 'FileTooLarge' });
  });
});
