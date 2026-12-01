import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

/**
 * For a build served from a sub-folder (GitHub Pages serves this site from /alphafour/): paths to files in
 * public/ written in the source ('/assets/…', '/videos/…', '/og-image.jpg') get that folder in front at
 * build time, so data files and components keep plain '/assets/…' paths and new ones work without thought.
 * Covers the app's JavaScript and the inline scripts and styles in index.html. Off for a root build.
 */
function publicPathsUnderBase(base) {
  if (base === '/') return null;
  const escape = (name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const entries = readdirSync(fileURLToPath(new URL('./public', import.meta.url))).map(escape);
  // A '/' that opens a string, a url( ) or a srcset entry, followed by a top-level name in public/.
  const pattern = new RegExp(`(?<=[\`'"(\\s])/(?=(?:${entries.join('|')})(?:[/?#\`'")\\s]|$))`, 'g');
  const prefix = (code) => code.replace(pattern, base);
  return {
    name: 'alphafour-public-base',
    apply: 'build',
    transform(code, id) {
      if (id.includes('/node_modules/') || !/\/src\/[^?]*\.[jt]sx?$/.test(id)) return null;
      const out = prefix(code);
      return out === code ? null : { code: out, map: null };
    },
    // Before the CSP plugin, which fingerprints the final inline scripts.
    transformIndexHtml: { order: 'post', handler: prefix },
  };
}

/**
 * Production only: adds a Content-Security-Policy <meta> to index.html. The inline scripts in index.html
 * are allowed by their exact SHA-256 fingerprint (computed from the built file, so it never goes stale);
 * every other script must come from this site. Works on any host, with no server configuration.
 */
function contentSecurityPolicy(env) {
  const originOf = (value) => {
    try {
      return new URL(value.replace(/\{[a-z]\}/g, 'a')).origin;
    } catch {
      return null; // relative URL such as /api: same origin
    }
  };
  const api = originOf(env.VITE_API_URL || '');
  const tiles = originOf(env.VITE_MAP_TILE_URL || '') || 'https://tile.openstreetmap.org';
  return {
    name: 'alphafour-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
          ([, body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`,
        );
        const policy = [
          "default-src 'self'",
          `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          `img-src 'self' data: blob: https://images.unsplash.com ${tiles}`,
          "font-src 'self' data:",
          ['connect-src', "'self'", api, 'https://images.unsplash.com'].filter(Boolean).join(' '),
          "media-src 'self' blob:",
          "worker-src 'self' blob:",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ');
        return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.API_PROXY_TARGET || 'http://localhost:4083';
  // index.html reads these through %VITE_…% placeholders, so they must always be set.
  process.env.VITE_SITE_URL = (env.VITE_SITE_URL || (mode === 'production' ? 'https://alpha4infra.com' : 'http://localhost:5201')).trim().replace(/\/+$/, '');
  process.env.VITE_INTRO_MODE = env.VITE_INTRO_MODE || 'session';
  // '/' for a site at the root of its domain; the GitHub Pages workflow sets VITE_BASE_PATH=/alphafour/.
  const base = `/${(env.VITE_BASE_PATH || '').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');

  return {
    base,
    plugins: [react(), publicPathsUnderBase(base), contentSecurityPolicy(env)],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      host:"0.0.0.0",
      port: 5201,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
      },
    },
    preview: { port: 4173 },
    optimizeDeps: {
      // Lazy-loaded features: pre-bundle so the dev server never reloads mid-session.
      include: [
        'yet-another-react-lightbox',
        'yet-another-react-lightbox/plugins/zoom',
        'yet-another-react-lightbox/plugins/thumbnails',
        'yet-another-react-lightbox/plugins/captions',
        'yet-another-react-lightbox/plugins/fullscreen',
        'react-leaflet',
        'leaflet',
        '@photo-sphere-viewer/core',
        '@photo-sphere-viewer/markers-plugin',
        '@photo-sphere-viewer/virtual-tour-plugin',
        '@photo-sphere-viewer/autorotate-plugin',
        '@photo-sphere-viewer/gyroscope-plugin',
        'react-zoom-pan-pinch',
        '@react-three/fiber',
        '@react-three/drei',
        '@react-three/postprocessing',
        'postprocessing',
        'three',
      ],
    },
    build: {
      target: 'es2020',
      // Hashed build files live apart from /assets (your own images), so only they get the one-year cache.
      assetsDir: 'static',
      sourcemap: false,
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id) {
            // Shared with the app shell: otherwise Rollup hoists these into the lazy 'three' chunk and every page preloads three.js.
            if (id.includes('vite/preload-helper') || /[\\/](zustand|use-sync-external-store|@babel[\\/]runtime)[\\/]/.test(id)) return 'react';
            if (!id.includes('node_modules')) return undefined;
            if (/[\\/](three|@react-three|postprocessing|three-stdlib|maath|n8ao|camera-controls|troika|@monogrid)[\\/]/.test(id)) {
              return 'three';
            }
            if (id.includes('@photo-sphere-viewer')) return 'panorama';
            if (/[\\/](leaflet|react-leaflet|@react-leaflet)[\\/]/.test(id)) return 'map';
            if (/[\\/](gsap|lenis)[\\/]/.test(id)) return 'scroll';
            if (id.includes('framer-motion')) return 'motion';
            if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'react';
            return undefined;
          },
        },
      },
    },
  };
});
