<script lang="ts">
  import { onMount } from 'svelte';
  import Screen from '../components/shell/Screen.svelte';
  import SettingsGroup from '../components/SettingsGroup.svelte';
  import SettingsRows from '../components/SettingsRows.svelte';
  import EquipmentSheet from '../components/EquipmentSheet.svelte';
  import Sheet from '../components/ui/Sheet.svelte';
  import Button from '../components/ui/Button.svelte';
  import { navigate } from '../router.svelte';
  import { db } from '../lib/db/schema';
  import { getSettings, updateSettings } from '../lib/db/settings';
  import { EQUIPMENT, formatEquipment, type Equipment } from '../lib/muscles/equipment';
  import { exportBackup } from '../lib/backup/exportAction';
  import { parseBackup, type Backup } from '../lib/backup/format';
  import { replaceAll } from '../lib/backup/import';
  import { clearAllDrafts, hasDrafts } from '../lib/log/draft';
  import { pickTextFile } from '../lib/platform/files';
  import { onVisible } from '../lib/platform/visibility';
  import { formatFull, plural } from '../lib/i18n/sv';
  import { dayDiff, localDay, now } from '../lib/time/clock';
  import { toasts } from '../lib/state/toasts.svelte';

  let lastBackupAt = $state<string | undefined>();
  let equipment = $state.raw<readonly Equipment[]>(EQUIPMENT);
  let equipmentOpen = $state(false);
  let exporting = $state(false);
  let exportError = $state('');
  let importing = $state(false);
  let importError = $state('');
  let pending = $state.raw<{ backup: Backup; hasData: boolean; drafts: boolean } | undefined>();
  let confirmOpen = $state(false);
  let step = $state<'idle' | 'saving' | 'restoring'>('idle');
  let failSheet = $state(false);
  /** the backup waiting for the answer to "was the safety copy saved?" */
  let unsure = $state.raw<Backup | undefined>();
  let askOpen = $state(false);

  const working = $derived(exporting || importing || askOpen || step !== 'idle');

  /** state, so that the relative age is recomputed after the app has been away */
  let today = $state(localDay(now()));

  async function loadSettings(): Promise<void> {
    const settings = await getSettings();
    lastBackupAt = settings.lastBackupAt;
    equipment = settings.equipment ?? EQUIPMENT;
  }
  async function setEquipment(next: Equipment[]): Promise<void> {
    equipment = next;
    try {
      await updateSettings({ equipment: next });
    } catch (e) {
      console.error(e);
      toasts.show({ text: 'Kunde inte spara redskapen', tone: 'danger' });
    }
  }
  onMount(() => {
    void loadSettings().catch((e) => console.error(e));
    return onVisible(() => (today = localDay(now())));
  });

  const lastBackupText = $derived.by(() => {
    if (!lastBackupAt) return 'Aldrig';
    const at = new Date(lastBackupAt);
    const days = dayDiff(localDay(at), today);
    return `${formatFull(at)} (${days <= 0 ? 'i dag' : `${days} ${plural(days, 'dag', 'dagar')} sedan`})`;
  });

  async function doExport(): Promise<void> {
    if (working) return;
    exporting = true;
    exportError = '';
    try {
      const r = await exportBackup(now());
      const text = { shared: 'Säkerhetskopian är sparad', cancelled: 'Ingen säkerhetskopia sparades', unknown: 'Det gick inte att se om säkerhetskopian sparades' };
      toasts.show({ text: text[r] });
      await loadSettings();
    } catch (e) {
      console.error(e);
      exportError = 'Kunde inte skapa filen. Försök igen.';
    } finally {
      exporting = false;
    }
  }

  async function pickImport(): Promise<void> {
    if (working) return;
    importError = '';
    importing = true;
    try {
      const text = await pickTextFile();
      if (text === null) return;
      const res = parseBackup(text);
      if (!res.ok) {
        importError =
          (res.reason === 'notBackup'
            ? 'Filen är inte en VibeFit-säkerhetskopia.'
            : res.reason === 'newer'
              ? 'Filen kommer från en nyare version av appen.'
              : 'Filen är skadad och kunde inte läsas.') + ' Inget ändrades.';
        return;
      }
      pending = { backup: res.backup, hasData: await hasData(), drafts: hasDrafts() };
      confirmOpen = true;
    } catch (e) {
      console.error(e);
      importError =
        e instanceof Error && e.name === 'FileTooLarge'
          ? 'Filen är för stor (över 20 MB). Inget ändrades.'
          : 'Filen är skadad och kunde inte läsas. Inget ändrades.';
    } finally {
      importing = false;
    }
  }

  const hasData = async (): Promise<boolean> => (await db.exercises.count()) + (await db.runs.count()) > 0;
  const summary = ({ exercises, entries, runs }: Backup['counts']): string =>
    `${exercises} ${plural(exercises, 'övning', 'övningar')}, ${entries} pass och ${runs} ${plural(runs, 'löprunda', 'löprundor')}`;

  const ABORTED = 'Återställningen avbröts. Inget ändrades.';

  async function confirmRestore(): Promise<void> {
    const p = pending;
    if (!p || step !== 'idle') return;
    step = 'saving';
    confirmOpen = false;
    pending = undefined;
    try {
      // Checked again here: data may have been added while the question was open.
      if (await hasData()) {
        const r = await exportBackup(now(), 'vibefit-safety', false);
        if (r === 'cancelled') {
          importError = `Ingen säkerhetskopia av nuvarande data sparades. ${ABORTED}`;
          step = 'idle';
          return;
        }
        // Even 'shared' only says that an app was chosen, not that it saved the file: ask.
        unsure = p.backup;
        askOpen = true;
        step = 'idle';
        return;
      }
    } catch (e) {
      console.error(e);
      failSheet = true;
      step = 'idle';
      return;
    }
    await restore(p.backup);
  }

  async function restore(backup: Backup): Promise<void> {
    step = 'restoring';
    try {
      await replaceAll(backup);
      clearAllDrafts();
      toasts.show({ text: `Allt återställt. ${summary(backup.counts)}.` });
      navigate('/', { replace: true });
    } catch (e) {
      console.error(e);
      failSheet = true;
    } finally {
      step = 'idle';
    }
  }

  function continueRestore(): void {
    const backup = unsure;
    if (!backup || step !== 'idle') return;
    unsure = undefined;
    askOpen = false;
    void restore(backup);
  }

  function abortRestore(): void {
    askOpen = false;
    unsure = undefined;
    importError = ABORTED;
  }

  function cancelImport(): void {
    confirmOpen = false;
    pending = undefined;
  }
</script>

<Screen>
  <h1 class="screen-title" tabindex="-1">Mer</h1>

  <SettingsGroup title="Träning">
    <SettingsRows label="Redskap" description={formatEquipment(equipment)} onclick={() => (equipmentOpen = true)} />
  </SettingsGroup>

  <SettingsGroup title="Säkerhetskopia" help="Din träningsdata finns bara på den här telefonen. Exportera då och då så att du kan återställa den.">
    <SettingsRows label="Senaste säkerhetskopia" description={lastBackupText} />
    <SettingsRows
      label="Exportera säkerhetskopia"
      onclick={doExport}
      busy={exporting}
      disabled={working}
      error={exportError}
      description={exporting ? 'Skapar säkerhetskopia …' : undefined}
    />
    <SettingsRows
      label="Importera säkerhetskopia"
      onclick={pickImport}
      busy={importing || step !== 'idle'}
      disabled={working}
      error={importError}
      description={importing ? 'Läser filen …' : step === 'saving' ? 'Sparar nuvarande data …' : step === 'restoring' ? 'Återställer …' : undefined}
    />
  </SettingsGroup>

  <SettingsGroup title="Om">
    <SettingsRows label="Version {__APP_VERSION__}" />
  </SettingsGroup>
</Screen>

<EquipmentSheet bind:open={equipmentOpen} {equipment} onchange={setEquipment} />

<Sheet bind:open={confirmOpen} title="Ersätta all data?" onclose={() => (pending = undefined)}>
  {#if pending}
    <p>Filen innehåller {summary(pending.backup.counts)}. Exporterad {formatFull(new Date(pending.backup.exportedAt))}.</p>
    <p class="warn">
      Allt som finns i appen nu ersätts.{pending.hasData ? ' En säkerhetskopia av nuvarande data skapas först.' : ''}{pending.drafts ? ' Osparade pass försvinner.' : ''}
    </p>
  {/if}
  {#snippet actions()}
    <Button variant="secondary" data-autofocus onclick={cancelImport}>Avbryt</Button>
    <Button variant="danger-fill" onclick={confirmRestore}>Ersätt allt</Button>
  {/snippet}
</Sheet>

<Sheet bind:open={askOpen} title="Sparades säkerhetskopian?" onclose={abortRestore}>
  <p>Kontrollera att säkerhetskopian av din nuvarande data verkligen finns sparad innan du fortsätter.</p>
  <p class="warn">Fortsätter du utan en sparad fil går nuvarande data förlorad.</p>
  {#snippet actions()}
    <Button variant="secondary" data-autofocus onclick={abortRestore}>Avbryt återställningen</Button>
    <Button variant="danger-fill" onclick={continueRestore}>Den är sparad, ersätt allt</Button>
  {/snippet}
</Sheet>

<Sheet bind:open={failSheet} title="Återställningen misslyckades">
  <p>Din nuvarande data är oförändrad.</p>
  {#snippet actions()}<Button variant="secondary" onclick={() => (failSheet = false)}>Stäng</Button>{/snippet}
</Sheet>

<style>
  .warn {
    margin-top: var(--sp-3);
    color: var(--danger);
  }
</style>
