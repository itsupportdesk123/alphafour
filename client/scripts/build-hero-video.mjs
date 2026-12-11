/**
 * Builds the home hero's video from the film named by SETTINGS.video (source-media/videos/):
 *
 *   1. web encodes for desktops (1080p) and phones (720p): H.264, no audio track, index at the front
 *      (faststart) so playback starts after the first few hundred KB instead of the whole file,
 *   2. a poster per device, taken from the encode's own first frame so poster and video match exactly,
 *      plus a tiny blurred placeholder shown while the poster loads,
 *   3. rewrites the generated block of src/features/hero/heroConfig.js and the poster preload in index.html.
 *
 * Every URL carries ?v=<hash of the film and these settings>: Vercel caches /videos for a week, so a
 * new film must not be served from the old one's cache. Run with `npm run hero:video`.
 * Uses ffmpeg from PATH when available, otherwise the ffmpeg-static binary.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require('sharp');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'videos');
const CACHE = path.join(ROOT, '.cache', 'hero');
const CONFIG = path.join(ROOT, 'src', 'features', 'hero', 'heroConfig.js');
const INDEX_HTML = path.join(ROOT, 'index.html');

const SETTINGS = {
  video: /^FinalHeroAlpha\.\w+$/i,
  /**
   * Where the headlines hand over (seconds into the film): the cut from the finished facade at dusk
   * into the Alphafour lobby, the whip into the model gallery, the black dip before the rooftop.
   */
  cutTimes: [13.12, 23.65, 33.58],
  /**
   * The film is soft (motion blur, depth of field), so CRF 27 looks the same as the 10 Mbit/s source.
   * maxrate caps the busy aerial shots so they don't stall on an average connection.
   */
  desktop: { file: 'hero-1080.mp4', height: 1080, crf: 27, maxrate: '4M', poster: { file: 'hero-poster.webp', width: 1920, quality: 80 } },
  mobile: { file: 'hero-720.mp4', height: 720, crf: 27, maxrate: '2.5M', poster: { file: 'hero-poster-mobile.webp', width: 1280, quality: 78 } },
};

const MB = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

function resolveFfmpeg() {
  const probe = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  if (probe.status === 0) return 'ffmpeg';
  const bundled = require('ffmpeg-static');
  if (bundled && existsSync(bundled)) return bundled;
  throw new Error('ffmpeg not found: install it or run `npm i -D ffmpeg-static`.');
}
const FFMPEG = resolveFfmpeg();

function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG, ['-hide_banner', ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(stderr) : reject(new Error(`ffmpeg exited ${code}\n${stderr.slice(-2000)}`))));
  });
}

async function findVideo() {
  const dir = path.join(ROOT, 'source-media', 'videos');
  const file = (await readdir(dir)).find((name) => SETTINGS.video.test(name));
  if (!file) throw new Error(`No ${SETTINGS.video} found in ${dir}`);
  return path.join(dir, file);
}

function probe(file) {
  // `ffmpeg -i` without an output exits non-zero but prints the stream info we need.
  const { stderr } = spawnSync(FFMPEG, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const duration = stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const video = stderr.match(/Video: .*?, (\d{2,5})x(\d{2,5})[^\n]*?, ([\d.]+) fps/);
  if (!duration || !video) throw new Error(`Could not probe ${file}`);
  return {
    duration: Number(duration[1]) * 3600 + Number(duration[2]) * 60 + Number(duration[3]),
    width: Number(video[1]),
    height: Number(video[2]),
    fps: Number(video[3]),
  };
}

/** Short hash of the film and everything that decides what the outputs look like. */
function version(file) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha1');
    hash.update(JSON.stringify([SETTINGS.desktop, SETTINGS.mobile]));
    createReadStream(file)
      .on('data', (chunk) => hash.update(chunk))
      .on('error', reject)
      .on('end', () => resolve(hash.digest('hex').slice(0, 8)));
  });
}

async function encode(source, info, spec) {
  const target = path.join(OUT, spec.file);
  const height = Math.min(spec.height, info.height); // never upscale
  await ffmpeg([
    '-y', '-i', source, '-an',
    '-vf', `scale=-2:${height}:flags=lanczos`,
    '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-crf', String(spec.crf), '-maxrate', spec.maxrate, '-bufsize', `${parseFloat(spec.maxrate) * 2}M`,
    '-movflags', '+faststart',
    target,
  ]);
  return { target, bytes: (await stat(target)).size, height };
}

async function poster(encoded, spec) {
  await mkdir(CACHE, { recursive: true });
  const png = path.join(CACHE, `first-frame-${spec.height}.png`);
  await ffmpeg(['-y', '-i', encoded, '-frames:v', '1', png]);
  const target = path.join(OUT, spec.poster.file);
  const info = await sharp(png).resize(spec.poster.width).webp({ quality: spec.poster.quality, smartSubsample: true }).toFile(target);
  return { png, bytes: info.size, width: info.width, height: info.height };
}

const START = '// <generated by scripts/build-hero-video.mjs: do not edit by hand, run `npm run hero:video`>';
const END = '// </generated>';

async function writeConfig(media) {
  const block = [START, `export const HERO_MEDIA = ${JSON.stringify(media, null, 2)};`, END].join('\n');
  const current = await readFile(CONFIG, 'utf8');
  const start = current.indexOf(START);
  const end = current.indexOf(END);
  if (start === -1 || end === -1) throw new Error(`${CONFIG} is missing the generated block markers`);
  await writeFile(CONFIG, current.slice(0, start) + block + current.slice(end + END.length));
}

/** index.html preloads the poster (the page's largest paint) before the app loads: keep its URLs in step. */
async function writePreload(media) {
  const html = await readFile(INDEX_HTML, 'utf8');
  const pattern = /(poster\.href = matchMedia\('[^']*'\)\.matches \? ')[^']*(' : ')[^']*(';)/;
  if (!pattern.test(html)) throw new Error(`${INDEX_HTML}: poster preload line not found`);
  await writeFile(INDEX_HTML, html.replace(pattern, `$1${media.mobile.poster}$2${media.desktop.poster}$3`));
}

async function main() {
  const video = await findVideo();
  const info = probe(video);
  console.log(`video   ${path.relative(ROOT, video)}  ${info.width}x${info.height}  ${info.fps} fps  ${info.duration.toFixed(2)} s  (ffmpeg: ${FFMPEG})`);
  if (SETTINGS.cutTimes.some((t) => t <= 0 || t >= info.duration)) throw new Error('SETTINGS.cutTimes must fall inside the film');

  await mkdir(OUT, { recursive: true });
  const v = await version(video);
  const media = {};
  let placeholder = '';
  for (const device of ['desktop', 'mobile']) {
    const spec = SETTINGS[device];
    const film = await encode(video, info, spec);
    const still = await poster(film.target, spec);
    console.log(`${device.padEnd(7)} ${spec.file}  ${film.height}p crf ${spec.crf}  ${MB(film.bytes)}   ${spec.poster.file} ${still.width}x${still.height} ${(still.bytes / 1024).toFixed(0)} KB`);
    media[device] = {
      src: `/videos/${spec.file}?v=${v}`,
      poster: `/videos/${spec.poster.file}?v=${v}`,
      bytes: film.bytes,
    };
    if (device === 'desktop') {
      const tiny = await sharp(still.png).resize(32).blur(1.2).webp({ quality: 45 }).toBuffer();
      placeholder = `data:image/webp;base64,${tiny.toString('base64')}`;
    }
  }
  await rm(CACHE, { recursive: true, force: true });

  const generated = {
    ...media,
    placeholder,
    duration: Number(info.duration.toFixed(3)),
    cutTimes: SETTINGS.cutTimes,
  };
  await writeConfig(generated);
  await writePreload(generated);
  console.log(`config  ${path.relative(ROOT, CONFIG)} and ${path.relative(ROOT, INDEX_HTML)} updated (v=${v})`);
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
