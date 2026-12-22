import type { CapacitorConfig } from '@capacitor/cli';

// appId and the default androidScheme/hostname are permanent: changing them orphans IndexedDB.
const config: CapacitorConfig = {
  appId: 'se.albin.vibefit',
  appName: 'VibeFit',
  webDir: 'dist',
  plugins: {
    CapacitorHttp: { enabled: false },
    // Edge-to-edge: expose the system bar sizes as --safe-area-inset-* CSS variables.
    SystemBars: { insetsHandling: 'css', style: 'DEFAULT', initialViewportFitValueHint: 'cover' },
  },
};

export default config;
