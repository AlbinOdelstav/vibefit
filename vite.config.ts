import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  plugins: [svelte()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  // android/ holds build output (Gradle, cap sync): watching it reloads the app mid-test.
  server: { port: 5174, watch: { ignored: ['**/android/**'] } },
  build: { target: 'es2022', sourcemap: false },
});
