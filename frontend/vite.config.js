import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import crypto from 'node:crypto';

// ZAP FIX: security headers on EVERY response (dev server AND production preview).
// Production build: strict CSP with no 'unsafe-inline' at all.
let inlineScriptHashes = []; // hash of the one inline script Vite/React adds in dev mode
let devMode = false;

function buildHeaders() {
  return {
    'X-Frame-Options': 'DENY', // fixes "Missing Anti-clickjacking Header"
    'X-Content-Type-Options': 'nosniff', // fixes "X-Content-Type-Options Header Missing"
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': [
      "default-src 'self'",
      ["script-src 'self'", ...inlineScriptHashes].join(' '),
      devMode ? "style-src 'self' 'unsafe-inline'" : "style-src 'self'",
      "img-src 'self' data:",
      "font-src 'self' data:",
      devMode ? "connect-src 'self' ws://localhost:5173" : "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
  };
}

function addHeaders(server) {
  server.middlewares.use((req, res, next) => {
    const originalWriteHead = res.writeHead;
    res.writeHead = function (...args) {
      for (const [name, value] of Object.entries(buildHeaders())) res.setHeader(name, value);
      return originalWriteHead.apply(this, args);
    };
    next();
  });
}

function securityHeadersPlugin() {
  return {
    name: 'security-headers',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        inlineScriptHashes = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
          .map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
        return html;
      },
    },
    configureServer(server) { devMode = true; addHeaders(server); },
    configurePreviewServer(server) { devMode = false; inlineScriptHashes = []; addHeaders(server); },
  };
}

export default defineConfig({
  plugins: [react(), securityHeadersPlugin()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:5001' } },
  preview: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:5001' } },
});
