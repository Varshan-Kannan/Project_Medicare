import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// ZAP FIX: security headers added to EVERY response from the dev server
// (the HTML page, JS files and CSS files), so no file is missed.
const securityHeaders = {
  'X-Frame-Options': 'DENY', // fixes "Missing Anti-clickjacking Header"
  'X-Content-Type-Options': 'nosniff', // fixes "X-Content-Type-Options Header Missing"
  'Referrer-Policy': 'no-referrer',
  // fixes "CSP Header Not Set"
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'", // dev mode only: Vite/React add one inline script
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self' ws://localhost:5173",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
};

function securityHeadersPlugin() {
  return {
    name: 'security-headers',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        for (const [name, value] of Object.entries(securityHeaders)) {
          res.setHeader(name, value);
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), securityHeadersPlugin()],
  server: {
    port: 5173,
    // send /api calls to the Express server (5001: macOS uses 5000 for AirPlay)
    proxy: { '/api': 'http://localhost:5001' },
  },
});
