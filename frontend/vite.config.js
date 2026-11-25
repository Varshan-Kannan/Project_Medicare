import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import crypto from 'node:crypto';

// ZAP FIX: security headers on EVERY response from the dev server.
// CSP: instead of 'unsafe-inline' for scripts, we allow ONLY the exact
// inline script Vite/React adds, using its SHA-256 hash (worked out automatically).
let inlineScriptHashes = [];

function buildHeaders() {
  return {
    'X-Frame-Options': 'DENY', // fixes "Missing Anti-clickjacking Header"
    'X-Content-Type-Options': 'nosniff', // fixes "X-Content-Type-Options Header Missing"
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': [
      "default-src 'self'",
      ["script-src 'self'", ...inlineScriptHashes].join(' '), // no unsafe-inline for scripts
      "style-src 'self' 'unsafe-inline'", // dev mode: Vite injects CSS as inline styles
      "img-src 'self' data:",
      "font-src 'self' data:",
      "connect-src 'self' ws://localhost:5173",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
  };
}

function securityHeadersPlugin() {
  return {
    name: 'security-headers',
    // After index.html is built, hash every inline <script> in it
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        inlineScriptHashes = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
          .map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
        return html;
      },
    },
    // Add the headers to every response just before it is sent
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const originalWriteHead = res.writeHead;
        res.writeHead = function (...args) {
          for (const [name, value] of Object.entries(buildHeaders())) res.setHeader(name, value);
          return originalWriteHead.apply(this, args);
        };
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
