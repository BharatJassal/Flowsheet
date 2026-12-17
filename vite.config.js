import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The production build goes to build/, where the old Create React App setup put it,
// so the existing Vercel project keeps finding it.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'build',
    chunkSizeWarningLimit: 1500,
  },
});
