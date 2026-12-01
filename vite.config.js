import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Renderer lives in src/renderer; build output goes to /dist
// so Electron's prod mode loads dist/index.html.
export default defineConfig({
  root: 'src/renderer',
  base: './', // relative paths — required for loadFile() in production
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
  },
});
