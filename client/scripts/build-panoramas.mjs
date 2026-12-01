/**
 * 360° tour images: `npm run tour:images`.
 *
 * Put each equirectangular panorama (2:1) in source-media/panoramas, named after its scene id in
 * src/data/tour.js (e.g. grand-lobby.png). For each one this writes public/panoramas/<id>.webp and a
 * thumbnail in public/panoramas/thumbs/, then updates the `?v=` in tour.js so browsers fetch the new file.
 *
 * Panoramas narrower than 4096 px are enlarged to 4096 × 2048. That adds no detail, but it looks smoother
 * than the 360° viewer stretching a small image, and power-of-two textures render best. Over 8192 px is reduced.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SETTINGS = {
  source: 'source-media/panoramas',
  out: 'public/panoramas',
  tour: 'src/data/tour.js',
  panorama: { minWidth: 4096, maxWidth: 8192, quality: 82 },
  thumb: { width: 640, quality: 72 },
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (p) => path.join(root, p);
const hashOf = (buffer) => createHash('sha1').update(buffer).digest('hex').slice(0, 8);

const files = readdirSync(at(SETTINGS.source)).filter((f) => /^[a-z0-9-]+\.(png|jpe?g|webp|tiff?)$/i.test(f));
if (!files.length) throw new Error(`No panoramas in ${SETTINGS.source} (name them <scene-id>.png/.jpg/.webp)`);
mkdirSync(at(`${SETTINGS.out}/thumbs`), { recursive: true });

let tour = readFileSync(at(SETTINGS.tour), 'utf8');
for (const file of files.sort()) {
  const id = path.parse(file).name.toLowerCase();
  const input = at(`${SETTINGS.source}/${file}`);
  const { width, height } = await sharp(input).metadata();
  if (Math.abs(width / height - 2) > 0.01) console.warn(`! ${file} is ${width}×${height}, not 2:1: it will look stretched in the 360° viewer`);

  const { minWidth, maxWidth, quality } = SETTINGS.panorama;
  const outWidth = Math.min(maxWidth, Math.max(minWidth, width));
  const panorama = await sharp(input)
    .resize(outWidth, outWidth / 2, { fit: 'fill', kernel: 'lanczos3' })
    .webp({ quality, effort: 6 })
    .toBuffer();
  const thumb = await sharp(input)
    .resize(SETTINGS.thumb.width, SETTINGS.thumb.width / 2, { fit: 'fill' })
    .webp({ quality: SETTINGS.thumb.quality, effort: 6 })
    .toBuffer();
  writeFileSync(at(`${SETTINGS.out}/${id}.webp`), panorama);
  writeFileSync(at(`${SETTINGS.out}/thumbs/${id}.webp`), thumb);

  let found = 0;
  for (const [kind, buffer] of [['', panorama], ['thumbs/', thumb]]) {
    const pattern = new RegExp(`'/panoramas/${kind}${id}\\.webp(\\?v=[0-9a-f]*)?'`, 'g');
    tour = tour.replace(pattern, () => {
      found += 1;
      return `'/panoramas/${kind}${id}.webp?v=${hashOf(buffer)}'`;
    });
  }
  const note = found ? '' : `   ! no scene "${id}" in ${SETTINGS.tour}: add one that uses /panoramas/${id}.webp`;
  console.log(`${id.padEnd(18)} ${width}×${height} → ${outWidth}×${outWidth / 2}  ${(panorama.length / 1024).toFixed(0)} KB, thumb ${(thumb.length / 1024).toFixed(0)} KB${note}`);
}
writeFileSync(at(SETTINGS.tour), tour);

// Files in public/panoramas that the tour no longer uses.
const unused = readdirSync(at(SETTINGS.out))
  .filter((f) => f.endsWith('.webp') && !tour.includes(`/panoramas/${f}`))
  .map((f) => `${SETTINGS.out}/${f}`);
if (unused.length) console.log(`\nNot used by the tour (safe to delete): ${unused.join(', ')}`);
