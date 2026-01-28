import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  // Tell Vite the frontend is in the 'client' folder
  root: path.resolve(__dirname, 'client'),
  plugins: [react()],
  resolve: {
    alias: {
      // Fix the @ shortcut to point to client/src
      "@": path.resolve(__dirname, "./client/src"),
      // Fix the @shared shortcut
      "@shared": path.resolve(__dirname, "./shared"),
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  // Ensure build output goes to the right place for the server to serve it
  build: {
    outDir: path.resolve(__dirname, './dist'),
    emptyOutDir: true,
  }
});