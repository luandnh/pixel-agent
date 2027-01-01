#!/usr/bin/env node
/**
 * Build the static runtime bundle served by Vercel (or any static host).
 *
 * Only the files a visitor actually needs are copied — the studio (index.html,
 * studio/), the engine (src/) — so tests, legacy art, docs and screenshots stay
 * out of the public deployment. No bundling, no transpiling: the files are
 * shipped exactly as the browser loads them.
 */
import { cp, mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const COPY = ['index.html', 'studio', 'src'];

async function main() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  let files = 0;
  let bytes = 0;

  for (const entry of COPY) {
    await cp(join(root, entry), join(dist, entry), {
      recursive: true,
      filter: async (source) => {
        const info = await stat(source);
        if (info.isFile()) {
          files++;
          bytes += info.size;
        }
        return true;
      },
    });
  }

  await writeFile(
    join(dist, 'robots.txt'),
    'User-agent: *\nAllow: /\n',
    'utf8'
  );

  console.log(`dist/ ready — ${files} files, ${(bytes / 1024).toFixed(1)} KB (index.html, studio/, src/, robots.txt)`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
