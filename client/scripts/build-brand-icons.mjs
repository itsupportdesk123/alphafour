/**
 * Site icons and the link-preview image: `npm run brand:icons`.
 *
 * Icons (browser tab, phone home screen, installed app): the Alphafour logo centred on an ivory tile.
 * Link preview (WhatsApp, Teams, LinkedIn…): the intro film's closing frame, logo and name over the
 * skyline, as og-image.jpg (1200 × 630). Email logo: the logo in an ivory seal, embedded at the top of
 * every email the server sends (server/src/assets/mail-logo.png). Then updates the `?v=` on every
 * reference so browsers and link previews fetch the new files.
 *
 * The logo source is small (80 px), so the large icons are soft: for sharper ones, point SETTINGS.logo
 * at a bigger transparent PNG or an SVG of the logo and run this again.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';

const SETTINGS = {
  logo: 'public/assets/alphalogo-removebg-preview.png',
  film: 'public/videos/alphafour-intro-1080.mp4',
  tile: '#F7F2E8',
  /** Logo size as a share of the icon. Maskable icons keep it inside Android's safe circle. */
  icons: [
    { file: 'public/icons/favicon-32.png', size: 32, logo: 0.84, radius: 0.2 },
    { file: 'public/apple-touch-icon.png', size: 180, logo: 0.7 },
    { file: 'public/icons/icon-192.png', size: 192, logo: 0.7 },
    { file: 'public/icons/icon-512.png', size: 512, logo: 0.7 },
    { file: 'public/icons/icon-512-maskable.png', size: 512, logo: 0.55 },
  ],
  preview: { file: 'public/og-image.jpg', width: 1200, height: 630, quality: 84 },
  /** Shown at 72 px in the email header; drawn at twice that for sharp phone and Retina screens. */
  mailLogo: { file: '../server/src/assets/mail-logo.png', size: 144, logo: 0.62, ring: '#C9A24B' },
  references: ['index.html', 'public/site.webmanifest', 'src/components/common/Seo.jsx', 'src/lib/seo.js', 'src/pages/BlogArticlePage.jsx'],
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (p) => path.join(root, p);
const versions = {};
const save = (file, buffer) => {
  writeFileSync(at(file), buffer);
  versions[path.basename(file)] = createHash('sha1').update(buffer).digest('hex').slice(0, 8);
  console.log(`${file.padEnd(36)} ${(buffer.length / 1024).toFixed(0)} KB`);
};

// Icons: the logo, trimmed to its own edges, centred on the tile.
const logo = await sharp(at(SETTINGS.logo)).trim().toBuffer();
for (const icon of SETTINGS.icons) {
  const box = Math.round(icon.size * icon.logo);
  const mark = await sharp(logo).resize(box, box, { fit: 'inside', kernel: 'lanczos3' }).sharpen({ sigma: 0.5 }).toBuffer();
  const r = Math.round(icon.size * (icon.radius ?? 0));
  const tile = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${icon.size}" height="${icon.size}"><rect width="100%" height="100%" rx="${r}" fill="${SETTINGS.tile}"/></svg>`,
  );
  const png = await sharp(tile).composite([{ input: mark, gravity: 'center' }]).png({ compressionLevel: 9 }).toBuffer();
  save(icon.file, png);
}

// Email logo: the logo on a round ivory seal with a thin gold ring (corners transparent), as on the site's loading badge.
{
  const { size, ring } = SETTINGS.mailLogo;
  const box = Math.round(size * SETTINGS.mailLogo.logo);
  const mark = await sharp(logo).resize(box, box, { fit: 'inside', kernel: 'lanczos3' }).sharpen({ sigma: 0.5 }).toBuffer();
  const seal = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 2}" fill="${SETTINGS.tile}" stroke="${ring}" stroke-opacity="0.7" stroke-width="2"/></svg>`,
  );
  mkdirSync(path.dirname(at(SETTINGS.mailLogo.file)), { recursive: true });
  save(SETTINGS.mailLogo.file, await sharp(seal).composite([{ input: mark, gravity: 'center' }]).png({ compressionLevel: 9 }).toBuffer());
}

// Link preview: the film's last frame, scaled to cover 1200 × 630.
const tmp = mkdtempSync(path.join(os.tmpdir(), 'brand-'));
const frame = path.join(tmp, 'last.png');
const run = spawnSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-sseof', '-0.1', '-i', at(SETTINGS.film), '-frames:v', '1', frame]);
if (run.status !== 0) throw new Error(`ffmpeg failed: ${run.stderr}`);
const { width, height, quality } = SETTINGS.preview;
save(SETTINGS.preview.file, await sharp(frame).resize(width, height, { fit: 'cover' }).jpeg({ quality, mozjpeg: true }).toBuffer());
rmSync(tmp, { recursive: true, force: true });

// Point every reference at the new files.
const names = Object.keys(versions).map((n) => n.replace(/[.-]/g, '\\$&'));
const pattern = new RegExp(`(${names.join('|')})(\\?v=[0-9a-f]+)?`, 'g');
for (const file of SETTINGS.references) {
  const text = readFileSync(at(file), 'utf8');
  writeFileSync(at(file), text.replace(pattern, (_, name) => `${name}?v=${versions[name]}`));
}
