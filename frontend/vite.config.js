import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // During development, send /api calls to the Express server (5001: macOS uses 5000 for AirPlay)
    proxy: { '/api': 'http://localhost:5001' },
  },
});
