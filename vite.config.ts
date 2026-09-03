import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    // Deliberately no `manualChunks`. Splitting Recharts into a named vendor chunk looks
    // like the obvious fix for the oversized dashboard chunk (finding L-07), and it makes
    // things worse: Rollup hoists a manual chunk to a static import of the entry, so every
    // visitor to the home page downloads the charting library that only administrators
    // need. Measured at the time: the home graph went from 115,770 to 233,069 gzip bytes
    // and blew its own budget. The split belongs inside the component instead — see the
    // lazy chart section in AdminDashboard.tsx.
    build: { manifest: true },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
