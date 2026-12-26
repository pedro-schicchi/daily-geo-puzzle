import { defineConfig } from 'vite';

/**
 * Checks src/scoring-config.js when the dev server starts and whenever the file changes (errors
 * in red in the terminal), and stops a build that would ship a broken one.
 */
function checkScoring() {
  const report = (problems) => problems.map((p) => `src/scoring-config.js: ${p}`).join('\n');
  return {
    name: 'check-scoring',
    async buildStart() {
      if (this.meta.watchMode) return; // the dev server checks below
      const { configProblems } = await import('./src/scoring.js');
      const problems = configProblems();
      if (problems.length) this.error(report(problems));
    },
    configureServer(server) {
      const check = async () => {
        const { configProblems } = await server.ssrLoadModule('/src/scoring.js');
        const problems = configProblems();
        if (problems.length) server.config.logger.error(`\x1b[31m${report(problems)}\x1b[0m`);
        else server.config.logger.info('src/scoring-config.js: OK');
      };
      check();
      server.watcher.on('change', (file) => { if (file.replaceAll('\\', '/').endsWith('src/scoring-config.js')) check(); });
    },
  };
}

export default defineConfig({
  // Relative paths so the build works from any folder: a sub-path on a host, or inside a Capacitor app.
  base: './',
  plugins: [checkScoring()],
  server: { open: true },
  test: { environment: 'node', setupFiles: ['tests/setup.js'] },
});
