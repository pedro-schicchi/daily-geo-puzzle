import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the build works from any folder: a sub-path on a host, or inside a Capacitor app.
  base: './',
  server: { open: true },
  test: { environment: 'node' },
});
