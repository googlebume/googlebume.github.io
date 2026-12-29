// Makes the two pictures of the pin portrait: the photo and its depth. Run: node scripts/portrait.mjs <depth.png>
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const root = fileURLToPath(new URL('../', import.meta.url)), depth = process.argv[2];
await sharp(`${root}assets/photo/portrait-wide.jpg`).webp({ quality: 84 }).toFile(`${root}public/field/portrait.webp`);
await sharp(`${root}assets/photo/portrait-wide.jpg`).resize({ width: 1100 }).webp({ quality: 82 }).toFile(`${root}public/field/portrait-s.webp`);
await sharp(depth).greyscale().normalise().resize({ width: 256 }).webp({ quality: 90 }).toFile(`${root}public/field/portrait-depth.webp`);
