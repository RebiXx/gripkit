import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the build works from any static host or sub-folder.
  base: './',
  build: { chunkSizeWarningLimit: 900 },
});
