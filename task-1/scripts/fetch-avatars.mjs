// Fetches 227 synthetic StyleGAN faces from thispersondoesnotexist.com,
// downscales each to 128x128 JPEG, writes manifest.json with SHA-256 checksums.
//
// Run once: node task-1/scripts/fetch-avatars.mjs
// Outputs: task-1/avatars/001.jpg .. 227.jpg + manifest.json

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '..', 'avatars');
const MANIFEST = resolve(OUT_DIR, 'manifest.json');
const COUNT = 227;
const URL = 'https://thispersondoesnotexist.com/';
const DELAY_MS = 2000;

function pad3(n) { return String(n).padStart(3, '0'); }
function sha256(buf) { return createHash('sha256').update(buf).digest('hex'); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });

const manifest = {};

for (let i = 1; i <= COUNT; i++) {
  const filename = `${pad3(i)}.jpg`;
  const out = resolve(OUT_DIR, filename);

  // Resume support: skip files that already exist; just record their checksum.
  if (existsSync(out)) {
    const buf = readFileSync(out);
    manifest[filename] = sha256(buf);
    console.log(`[${i}/${COUNT}] ${filename} (cached)`);
    continue;
  }

  let attempt = 0;
  let success = false;
  while (attempt < 3 && !success) {
    try {
      const res = await fetch(URL, { headers: { 'User-Agent': 'AI-Challenge-2-task-1/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const inBuf = Buffer.from(await res.arrayBuffer());
      const outBuf = await sharp(inBuf)
        .resize(128, 128, { fit: 'cover' })
        .jpeg({ quality: 80 })
        .toBuffer();
      writeFileSync(out, outBuf);
      manifest[filename] = sha256(outBuf);
      console.log(`[${i}/${COUNT}] ${filename} (${outBuf.length} bytes)`);
      success = true;
    } catch (err) {
      attempt++;
      console.error(`[${i}/${COUNT}] attempt ${attempt} failed: ${err.message}`);
      if (attempt < 3) await sleep(5000);
    }
  }

  if (!success) {
    throw new Error(`Failed to fetch avatar ${i} after 3 attempts. Re-run to resume — existing files are skipped, only the missing ones will be fetched.`);
  }

  if (i < COUNT) await sleep(DELAY_MS);
}

writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Wrote manifest with ${Object.keys(manifest).length} entries to ${MANIFEST}`);
