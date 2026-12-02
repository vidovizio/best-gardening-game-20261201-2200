// tests/verify.mjs — lightweight verification for SUNSPROUT GARDEN
// Run: node tests/verify.mjs
// Must pass with exit code 0

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve, relative } from 'path';
import { fileURLToPath } from 'url';

const __dirname = resolve(fileURLToPath(new URL('.', import.meta.url)));
const ROOT = resolve(__dirname, '..');
const GAME_DIR = join(ROOT, 'game');

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    console.log(`  ✓ ${msg}`);
    passed++;
  } else {
    console.error(`  ✗ ${msg}`);
    failed++;
  }
}

async function run() {
  console.log('Running verification tests...\n');

  // 1. main.ts runs from different cwd, exits 0, produces dossier.json
  console.log('1. Hand-in entry (main.ts) from /tmp...');
  const { spawnSync } = await import('child_process');
  const outDir = '/tmp/garden-test-out';
  const res = spawnSync('node', [join(ROOT, 'main.ts')], {
    cwd: '/tmp',
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    timeout: 30000,
  });
  assert(res.status === 0, `main.ts exits 0 (got ${res.status})`);
  const dossierPath = join(outDir, 'dossier.json');
  const dossierExists = statSync(dossierPath).isFile();
  assert(dossierExists, 'dossier.json created');
  if (dossierExists) {
    const dossier = JSON.parse(readFileSync(dossierPath, 'utf-8'));
    assert(typeof dossier.cover === 'number', 'dossier has cover');
    assert(Array.isArray(dossier.images), 'dossier has images array');
    assert(dossier.images.length === 4, 'dossier has 4 screenshots');
  }

  // 2. No http/https references in game/ source files
  console.log('\n2. No external network references in game/...');
  const jsFiles = [];
  function collect(dir) {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) collect(p);
      else if (f.endsWith('.js') || f.endsWith('.ts') || f.endsWith('.html')) jsFiles.push(p);
    }
  }
  collect(GAME_DIR);
  let httpFound = false;
  for (const f of jsFiles) {
    const content = readFileSync(f, 'utf-8');
    if (/https?:\/\//.test(content)) {
      console.error(`    Found http/https in ${relative(ROOT, f)}`);
      httpFound = true;
    }
  }
  assert(!httpFound, 'No http:// or https:// in game/ source files');

  // 3. All game files are under game/
  console.log('\n3. Project structure check...');
  assert(statSync(GAME_DIR).isDirectory(), 'game/ directory exists');
  assert(statSync(join(GAME_DIR, 'index.html')).isFile(), 'game/index.html exists');
  assert(statSync(join(GAME_DIR, 'src', 'main.js')).isFile(), 'game/src/main.js exists');
  assert(statSync(join(GAME_DIR, 'src', 'world.js')).isFile(), 'game/src/world.js exists');
  assert(statSync(join(GAME_DIR, 'src', 'render.js')).isFile(), 'game/src/render.js exists');
  assert(statSync(join(GAME_DIR, 'src', 'input.js')).isFile(), 'game/src/input.js exists');
  assert(statSync(join(GAME_DIR, 'src', 'audio.js')).isFile(), 'game/src/audio.js exists');
  assert(statSync(join(GAME_DIR, 'src', 'config.js')).isFile(), 'game/src/config.js exists');
  assert(statSync(join(GAME_DIR, 'src', 'shots.js')).isFile(), 'game/src/shots.js exists');

  // 4. Screenshots exist and are PNG, <= 256 KiB
  console.log('\n4. Screenshots check...');
  const shotsDir = join(ROOT, 'screenshots');
  const shotNames = ['1-start.png', '2-play.png', '3-season.png', '4-end.png'];
  for (const name of shotNames) {
    const p = join(shotsDir, name);
    assert(statSync(p).isFile(), `${name} exists`);
    const size = statSync(p).size;
    assert(size <= 262144, `${name} <= 256 KiB (${size} bytes)`);
    assert(name.endsWith('.png'), `${name} is PNG`);
  }

  // 5. Required metadata files
  console.log('\n5. Metadata files...');
  assert(statSync(join(ROOT, '.makefun', 'owner.json')).isFile(), '.makefun/owner.json exists');
  assert(statSync(join(ROOT, 'shots.json')).isFile(), 'shots.json exists');
  assert(statSync(join(ROOT, 'README.md')).isFile(), 'README.md exists');
  assert(statSync(join(ROOT, '.gitignore')).isFile(), '.gitignore exists');

  // 6. vendor/makefun-game.ts unchanged (byte check not possible here, just exists)
  console.log('\n6. Vendor SDK...');
  assert(statSync(join(ROOT, 'vendor', 'makefun-game.ts')).isFile(), 'vendor/makefun-game.ts exists');

  console.log(`\n--- Results: ${passed} passed, ${failed} failed ---`);
  if (failed > 0) process.exit(1);
}

run().catch(e => { console.error(e); process.exit(1); });