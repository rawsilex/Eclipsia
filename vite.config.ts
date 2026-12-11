import path from 'node:path';
import { cloudflare } from '@cloudflare/vite-plugin';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    cloudflare(),
    react(),
    babel({
      presets: [reactCompilerPreset()],
    }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: {
            codeSplitting: {
              groups: [
                {
                  name: 'react-vendor',
                  test: /node_modules\/(react|react-dom|scheduler)\//,
                  priority: 30,
                },
                {
                  name: 'tanstack-vendor',
                  test: /node_modules\/@tanstack\//,
                  priority: 25,
                },
                {
                  name: 'icons-vendor',
                  test: /node_modules\/lucide-react\//,
                  priority: 20,
                },
                {
                  name: 'sheet-vendor',
                  test: /node_modules\/(@radix-ui|vaul)\//,
                  priority: 20,
                },
                {
                  name: 'zod-vendor',
                  test: /node_modules\/zod\//,
                  priority: 15,
                },
              ],
            },
          },
        },
      },
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
