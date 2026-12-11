import { bindings, defineConfig, triggers } from '@cloudflare/config/public';

export default defineConfig({
  worker: {
    name: 'eclipsia-manifest',
    entrypoint: './src/worker.ts',
    compatibilityDate: '2026-04-01',
    compatibilityFlags: ['nodejs_compat'],
    observability: { enabled: true },
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*', '/m/*'],
    },
    env: {
      DB: bindings.d1({ name: 'eclipsia-configs' }),
      UPSTREAM_KV: bindings.kv({}),
      UPSTREAM_MANIFEST_URL: bindings.text(
        'https://codeberg.org/eclipsia/nuvio-plugin/raw/branch/pages/manifest.json',
      ),
    },
    triggers: [triggers.scheduled({ schedule: '*/10 * * * *' })],
  },
});
