/**
 * Phone version of the intro film: `npm run intro:portrait`.
 *
 * Source: a portrait cut of the film inside a 16:9 frame, with black bars left and right
 * (SETTINGS.source). This crops to the picture and makes it phone-shaped without cutting anything off:
 * the film stays whole and sharp in the middle, and the space above and below is a soft blur of its own
 * sky and ground, fading towards the site's navy at the very top and bottom, so phones show no black bars.
 *
 * Writes public/videos/alphafour-intro-portrait.mp4 and its first frame as the poster, then updates
 * their `?v=` in introConfig.js and index.html so browsers fetch the new files.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';

const SETTINGS = {
  source: 'source-media/videos/alphafourintroportrait.mp4',
  video: 'public/videos/alphafour-intro-portrait.mp4',
  poster: 'public/videos/alphafour-intro-poster-portrait.webp',
  /** Width ÷ height of the output: about a 20:9 phone, so even tall phones need no bars. */
  aspect: 0.45,
  /** Trimmed off each side of the detected picture, in case its edge is soft. */
  inset: 5,
  /** How the bands are made: rows of the film's top and bottom edge, averaged and blurred. */
  bands: { edgeRows: 140, blur: 60, shade: 0.6, color: '0x05070d', feather: 170 },
  encode: { crf: 25, maxrate: '3M', bufsize: '6M' },
  posterQuality: 80,
  references: ['src/features/intro/introConfig.js', 'index.html'],
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (p) => path.join(root, p);
const ffmpeg = (args) => {
  const run = spawnSync(ffmpegPath, ['-hide_banner', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(`ffmpeg failed:\n${run.stderr.slice(-2000)}`);
  return run.stderr;
};
const even = (n) => Math.round(n / 2) * 2;

const source = at(SETTINGS.source);
const info = ffmpeg(['-i', source, '-vf', 'cropdetect=limit=24:round=2:reset=0', '-f', 'null', '-']);
const [, hh, mm, ss] = info.match(/Duration: (\d+):(\d+):([\d.]+)/);
const duration = Number(hh) * 3600 + Number(mm) * 60 + Number(ss);
const fps = Number(info.match(/(\d+(?:\.\d+)?) fps/)?.[1] ?? 30);

// The picture inside the black bars: the crop cropdetect suggests most often.
const counts = new Map();
for (const [, crop] of info.matchAll(/crop=(\d+:\d+:\d+:\d+)/g)) counts.set(crop, (counts.get(crop) ?? 0) + 1);
const [best] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [];
if (!best) throw new Error('Could not find the picture inside the frame');
const [cw, ch, cx, cy] = best.split(':').map(Number);
const width = Math.floor((cw - SETTINGS.inset * 2) / 16) * 16;
const height = even(ch);
const left = even(cx + (cw - width) / 2);
const outHeight = Math.round(width / SETTINGS.aspect / 16) * 16;
const band = (outHeight - height) / 2;

const { edgeRows, blur, shade, color, feather } = SETTINGS.bands;
const filter = [
  `[0:v]crop=${width}:${height}:${left}:${cy},setsar=1,split=4[a][b][c][sharp]`,
  // Bands: the film's top and bottom rows averaged into soft colour, blurred together with the film so there is no seam.
  `[a]crop=${width}:${edgeRows}:0:0,scale=6:3:flags=area,scale=${width}:${band}:flags=bicubic,setsar=1[top]`,
  `[b]crop=${width}:${edgeRows}:0:${height - edgeRows},scale=6:3:flags=area,scale=${width}:${band}:flags=bicubic,setsar=1[bottom]`,
  `[top][c][bottom]vstack=inputs=3,gblur=sigma=${blur}[soft]`,
  // Darker towards the very top and bottom, into the site's navy.
  `color=c=${color}:s=${width}x${outHeight}:r=${fps}:d=${duration},format=yuva420p,` +
    `geq=lum='lum(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='255*${shade}*pow(min(1\\,max(0\\,abs(Y-H/2)-${height / 2})/${band})\\,1.4)'[shade]`,
  `[soft][shade]overlay=0:0:shortest=1[bg]`,
  // The film itself, sharp, its top and bottom edges feathered into the bands.
  `color=c=white:s=${width}x${height}:r=${fps}:d=${duration},format=gray,geq=lum='255*min(1\\,min(Y/${feather}\\,(H-1-Y)/${feather}))'[mask]`,
  `[sharp]format=yuva420p[sharpa]`,
  `[sharpa][mask]alphamerge[film]`,
  `[bg][film]overlay=0:${band}:shortest=1,setsar=1,format=yuv420p[v]`,
].join(';');

const cache = at('.cache/intro-portrait');
mkdirSync(cache, { recursive: true });
const encoded = path.join(cache, 'portrait.mp4');
const { crf, maxrate, bufsize } = SETTINGS.encode;
ffmpeg(['-y', '-i', source, '-filter_complex', filter, '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high',
  '-crf', String(crf), '-maxrate', maxrate, '-bufsize', bufsize, '-movflags', '+faststart', encoded]);
// The poster is the encode's own first frame, so poster and film line up exactly.
const firstFrame = path.join(cache, 'first.png');
ffmpeg(['-y', '-i', encoded, '-frames:v', '1', firstFrame]);

const video = readFileSync(encoded);
const poster = await sharp(firstFrame).webp({ quality: SETTINGS.posterQuality }).toBuffer();
writeFileSync(at(SETTINGS.video), video);
writeFileSync(at(SETTINGS.poster), poster);
rmSync(cache, { recursive: true, force: true });

const version = createHash('sha1').update(JSON.stringify(SETTINGS)).update(video).digest('hex').slice(0, 8);
const names = [SETTINGS.video, SETTINGS.poster].map((p) => path.basename(p).replace(/\./g, '\\.'));
const pattern = new RegExp(`(${names.join('|')})(\\?v=[0-9a-f]+)?`, 'g');
for (const file of SETTINGS.references) {
  const text = readFileSync(at(file), 'utf8');
  const next = text.replace(pattern, `$1?v=${version}`);
  if (next === text && !text.includes(`?v=${version}`)) console.warn(`! ${file} doesn't reference the portrait film or poster`);
  writeFileSync(at(file), next);
}

console.log(`picture ${cw}×${ch} at x=${cx} → film ${width}×${height} in a ${width}×${outHeight} frame (bands ${band}px)`);
console.log(`video ${(video.length / 1048576).toFixed(2)} MB, poster ${(poster.length / 1024).toFixed(0)} KB, v=${version}`);
