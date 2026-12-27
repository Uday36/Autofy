import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const extensionRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const loadedEnv = loadEnv(mode, extensionRoot, 'VITE_');
  const apiBaseUrl = (loadedEnv.VITE_API_BASE_URL || 'http://localhost:5000').trim();
  const googleClientId = (loadedEnv.VITE_GOOGLE_CLIENT_ID || '').trim();

  return {
    root: extensionRoot,
    envDir: extensionRoot,
    base: './',
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl),
      'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(googleClientId),
    },
    server: {
      port: 5173,
      strictPort: true,
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
    },
  };
});
