// Recomposición nocturna de las fotos de producto (fondo blanco -> #121414
// con viñeta radial y glow dorado sutil) SIN cambiar las dimensiones.
//
// Uso:
//   node scripts/recompose-perfumes.mjs                 # lote completo, in-place
//   node scripts/recompose-perfumes.mjs --dry-run       # lista sin escribir
//   node scripts/recompose-perfumes.mjs --only a,b --out <dir>   # muestras
//   node scripts/recompose-perfumes.mjs --originales    # también public/images/originales
//   node scripts/recompose-perfumes.mjs --preview       # contact sheet en temp
// Flags: --bg #121414  --vignette 0.55  --glow 0.05  --quality 70
//
// Los fuentes originales se respaldan en <tmp>/atomiza-recompose-originals
// la primera vez, así el script es idempotente (re-correrlo parte del
// original, no de la salida ya oscura). Los previews van a
// <tmp>/recompose-preview y NO se commitean.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GROUPS = {
  perfumes: path.join(ROOT, 'public/images/perfumes'),
  originales: path.join(ROOT, 'public/images/originales'),
};
const BACKUP_ROOT = path.join(os.tmpdir(), 'atomiza-recompose-originals');
const PREVIEW_DIR = path.join(os.tmpdir(), 'opencode', 'recompose-preview');
const GOLD = '#c5a059';
const HERO_PREFIX = 'hero-atomiza-';

// ---------------------------------------------------------------- CLI
function parseArgs(argv) {
  const args = {
    dryRun: false,
    originales: false,
    preview: false,
    out: null,
    bg: '#121414',
    vignette: 0.55,
    glow: 0.05,
    quality: 70,
    only: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--originales') args.originales = true;
    else if (a === '--preview') args.preview = true;
    else if (a === '--out') args.out = path.resolve(next());
    else if (a === '--bg') args.bg = next();
    else if (a === '--vignette') args.vignette = Number(next());
    else if (a === '--glow') args.glow = Number(next());
    else if (a === '--quality') args.quality = Number(next());
    else if (a === '--only') args.only = next().split(',').map((s) => s.trim()).filter(Boolean);
    else throw new Error(`Flag desconocida: ${a}`);
  }
  return args;
}

// ---------------------------------------------------------------- color
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

// ---------------------------------------------------------------- background removal
const WHITE_T = 242; // min(r,g,b) >= WHITE_T cuenta como fondo blanco
const RING = 2; // px de borde donde se aplica color-to-alpha (anti-halo)

/**
 * Elimina el fondo blanco conectado a los bordes (flood fill, así no come
 * blancos interiores del producto: etiquetas, vidrio claro) y descompone el
 * halo del borde con color-to-alpha contra blanco (GIMP-style), devolviendo
 * un buffer RGBA "straight" listo para componer sobre el lienzo oscuro.
 */
export function removeWhiteBackground(data, width, height) {
  const n = width * height;
  const bg = new Uint8Array(n);
  const isWhite = (i) => {
    const o = i * 4;
    return Math.min(data[o], data[o + 1], data[o + 2]) >= WHITE_T;
  };
  // Semillas: píxeles blancos del borde.
  const queue = new Int32Array(n);
  let qh = 0;
  let qt = 0;
  const seed = (i) => {
    if (!bg[i] && isWhite(i)) {
      bg[i] = 1;
      queue[qt++] = i;
    }
  };
  for (let x = 0; x < width; x++) {
    seed(x);
    seed((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    seed(y * width);
    seed(y * width + width - 1);
  }
  while (qh < qt) {
    const i = queue[qh++];
    const x = i % width;
    const y = (i - x) / width;
    if (x > 0) seed(i - 1);
    if (x < width - 1) seed(i + 1);
    if (y > 0) seed(i - width);
    if (y < height - 1) seed(i + width);
  }

  // Distancia (en px, hasta RING) de cada píxel de producto al fondo.
  const dist = new Uint8Array(n).fill(RING + 1);
  for (let i = 0; i < n; i++) if (bg[i]) dist[i] = 0;
  // BFS multi-fuente desde el fondo hacia el producto (solo RING pasos).
  qh = 0;
  qt = 0;
  for (let i = 0; i < n; i++) if (bg[i]) queue[qt++] = i;
  while (qh < qt) {
    const i = queue[qh++];
    const d = dist[i];
    if (d >= RING) continue;
    const x = i % width;
    const y = (i - x) / width;
    const push = (j) => {
      if (dist[j] > d + 1) {
        dist[j] = d + 1;
        queue[qt++] = j;
      }
    };
    if (x > 0) push(i - 1);
    if (x < width - 1) push(i + 1);
    if (y > 0) push(i - width);
    if (y < height - 1) push(i + width);
  }

  const out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (bg[i]) continue; // alpha 0
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    if (dist[i] > RING) {
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
      continue;
    }
    // Borde: color-to-alpha contra blanco. alpha = max((255-c)/255).
    const a = Math.max(255 - r, 255 - g, 255 - b) / 255;
    if (a <= 0.004) continue;
    const un = (c) => Math.max(0, Math.min(255, Math.round((c - (1 - a) * 255) / a)));
    out[o] = un(r);
    out[o + 1] = un(g);
    out[o + 2] = un(b);
    out[o + 3] = Math.round(a * 255);
  }
  return out;
}

// ---------------------------------------------------------------- plate (bg + glow + viñeta)
export function buildPlateSvg(width, height, { bg = '#121414', vignette = 0.55, glow = 0.05 } = {}) {
  const glowStop = Math.max(0, Math.min(1, glow));
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="glow" cx="50%" cy="92%" r="62%" fx="50%" fy="92%">
      <stop offset="0%" stop-color="${GOLD}" stop-opacity="${glowStop}"/>
      <stop offset="55%" stop-color="${GOLD}" stop-opacity="${(glowStop * 0.35).toFixed(4)}"/>
      <stop offset="100%" stop-color="${GOLD}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vig" cx="50%" cy="44%" r="78%">
      <stop offset="30%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="70%" stop-color="#000000" stop-opacity="${(vignette * 0.55).toFixed(4)}"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="${vignette}"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="${bg}"/>
  <rect width="100%" height="100%" fill="url(#glow)"/>
  <rect width="100%" height="100%" fill="url(#vig)"/>
</svg>`,
  );
}

export async function loadCutout(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = removeWhiteBackground(data, info.width, info.height);
  return { rgba, width: info.width, height: info.height };
}

/** Plataforma oscura (bg + glow + viñeta) como buffer PNG, del tamaño pedido. */
export async function renderPlate(width, height, { bg, vignette, glow }) {
  return sharp(buildPlateSvg(width, height, { bg, vignette, glow })).png().toBuffer();
}

/** Compone un cutout (RGBA) sobre la plataforma y devuelve el buffer AVIF.
 *  Si la imagen supera el objetivo (~20 KB), reintenta con menos calidad
 *  (hasta -16 del valor pedido) para cuidar el peso total del catálogo. */
export async function composeNight(cutout, opts) {
  const { width, height, rgba } = cutout;
  const plate = await renderPlate(width, height, opts);
  const baseQ = opts.quality ?? 70;
  const target = 20 * 1024;
  let out;
  let q = baseQ;
  for (const step of [0, 8, 16]) {
    q = Math.max(50, baseQ - step);
    out = await sharp(plate)
      .composite([{ input: rgba, raw: { width, height, channels: 4 } }])
      .avif({ quality: q, effort: 4, chromaSubsampling: '4:2:0' })
      .toBuffer();
    if (out.length <= target) break;
    if (q <= 50) break;
  }
  return { out, plate, quality: q };
}

// ---------------------------------------------------------------- originals backup
function looksUnprocessed(file) {
  return sharp(file)
    .metadata()
    .then(async (m) => {
      const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
      // 4 esquinas: si son claras, sigue siendo la foto sobre fondo blanco.
      const corners = [
        [0, 0],
        [info.width - 1, 0],
        [0, info.height - 1],
        [info.width - 1, info.height - 1],
      ];
      let sum = 0;
      for (const [x, y] of corners) {
        const o = (y * info.width + x) * info.channels;
        sum += Math.max(data[o], data[o + 1], data[o + 2]);
      }
      void m;
      return sum / 4 >= 200;
    });
}

export async function ensureOriginal(group, name) {
  const cacheDir = path.join(BACKUP_ROOT, group);
  const backup = path.join(cacheDir, name);
  if (fs.existsSync(backup)) return backup;
  const src = path.join(GROUPS[group], name);
  if (await looksUnprocessed(src)) {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.copyFileSync(src, backup);
    return backup;
  }
  return null;
}

// ---------------------------------------------------------------- contact sheet
async function makeContactSheet(entries, outFile) {
  // entries: [{ label, beforePath }] -> "antes" en blanco, "después" en nocturno.
  const CELL_H = 300;
  const GAP = 12;
  const LABEL_H = 20;
  const pairs = [];
  for (const e of entries) {
    const meta = await sharp(e.afterPath).metadata();
    const before = await sharp(e.beforePath)
      .resize({ height: CELL_H })
      .png()
      .toBuffer();
    const after = await sharp(e.afterPath).resize({ height: CELL_H }).png().toBuffer();
    const w = Math.round((meta.width * CELL_H) / meta.height);
    const labelSvg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2 + GAP}" height="${LABEL_H}">
        <text x="2" y="14" font-family="Arial, sans-serif" font-size="13" fill="#ddd">${e.label} · izq: antes / der: después</text>
      </svg>`,
    );
    pairs.push({ w, before, after, label: labelSvg, labelW: w * 2 + GAP });
  }
  const perRow = 3;
  const rowH = CELL_H + LABEL_H + GAP;
  const rows = Math.ceil(pairs.length / perRow);
  const maxPairW = Math.max(...pairs.map((p) => p.labelW));
  const cellW = maxPairW + GAP;
  const width = perRow * cellW + GAP;
  const height = rows * rowH + GAP;
  const composites = [];
  pairs.forEach((p, idx) => {
    const col = idx % perRow;
    const row = Math.floor(idx / perRow);
    const x = GAP + col * cellW;
    const y = GAP + row * rowH;
    composites.push({ input: p.label, left: x, top: y });
    // "antes" sobre blanco
    composites.push({ input: p.before, left: x, top: y + LABEL_H });
    // "después" ya tiene su propio fondo nocturno
    composites.push({ input: p.after, left: x + p.w + GAP, top: y + LABEL_H });
  });
  await sharp({
    create: { width, height, channels: 3, background: { r: 40, g: 42, b: 44 } },
  })
    .composite(composites)
    .png()
    .toFile(outFile);
  return { width, height };
}

// ---------------------------------------------------------------- main
const PREVIEW_SAMPLES = [
  '24-carat-white-gold',
  '9pm',
  'ajwad',
  'angham-second-song',
  'aquatica',
  'luminous-sahara',
  'hercules',
  'dark-door-sport',
  'ameer-al-oudh',
  'ameerat-al-arab-prive-rose',
  'jorge-di-profumo',
  'your-touch',
];

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const opts = { bg: args.bg, vignette: args.vignette, glow: args.glow, quality: args.quality };
  const groups = args.originales ? ['perfumes', 'originales'] : ['perfumes'];

  // Modo preview: procesa las muestras a un dir temporal y arma el contact sheet.
  const only = args.only;
  const filesPerGroup = {};
  for (const g of groups) {
    let files = fs.readdirSync(GROUPS[g]).filter((f) => f.endsWith('.avif') && !f.startsWith(HERO_PREFIX));
    if (only) {
      const want = new Set(only.map((s) => (s.endsWith('.avif') ? s : `${s}.avif`)));
      files = files.filter((f) => want.has(f));
    }
    filesPerGroup[g] = files.sort();
  }

  if (args.dryRun) {
    for (const [g, files] of Object.entries(filesPerGroup)) {
      const total = files.reduce((s, f) => s + fs.statSync(path.join(GROUPS[g], f)).size, 0);
      console.log(`[dry-run] ${g}: ${files.length} archivos, ${(total / 1024).toFixed(1)} KB`);
      for (const f of files) console.log(`  - ${g}/${f}`);
    }
    return;
  }

  const outDir = args.out ?? null; // null = in-place
  const beforeDir = path.join(PREVIEW_DIR, 'before');
  if (!fs.existsSync(PREVIEW_DIR)) fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  if (!fs.existsSync(beforeDir)) fs.mkdirSync(beforeDir, { recursive: true });

  let totalBefore = 0;
  let totalAfter = 0;
  let written = 0;
  let maxAfter = 0;
  let maxName = '';
  const failures = [];
  const sheetEntries = [];

  for (const [g, files] of Object.entries(filesPerGroup)) {
    for (const f of files) {
      const srcFile = await ensureOriginal(g, f);
      if (!srcFile) {
        failures.push(`${g}/${f}: ya está recompuesta y no hay respaldo en ${path.join(BACKUP_ROOT, g)}`);
        continue;
      }
      try {
        const cutout = await loadCutout(srcFile);
        const { out } = await composeNight(cutout, opts);
        const dest = outDir ? path.join(outDir, f) : path.join(GROUPS[g], f);
        if (outDir && !fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(dest, out);
        const beforeSize = fs.statSync(srcFile).size;
        const afterSize = out.length;
        totalBefore += beforeSize;
        totalAfter += afterSize;
        written++;
        if (afterSize > maxAfter) {
          maxAfter = afterSize;
          maxName = `${g}/${f}`;
        }
        if (afterSize > 20 * 1024)
          console.warn(`  ! ${g}/${f}: ${(afterSize / 1024).toFixed(1)} KB (> 20 KB)`);
        if (args.preview) {
          const beforePath = path.join(beforeDir, `${g}-${f}.png`);
          fs.writeFileSync(beforePath, await sharp(srcFile).png().toBuffer());
          sheetEntries.push({ label: f.replace('.avif', ''), beforePath, afterPath: dest });
        }
      } catch (err) {
        failures.push(`${g}/${f}: ${err.message}`);
      }
    }
  }

  if (args.preview && sheetEntries.length) {
    // Con --only, las muestras pedidas; en lote completo, la selección curada
    // (mezcla de claras y oscuras) para el contact sheet de revisión.
    let samples = sheetEntries;
    if (!args.only) {
      const byLabel = new Map(sheetEntries.map((e) => [e.label, e]));
      samples = PREVIEW_SAMPLES.map((s) => byLabel.get(s)).filter(Boolean);
    }
    const sheet = path.join(PREVIEW_DIR, 'contact-sheet.png');
    const dims = await makeContactSheet(samples, sheet);
    console.log(`Preview: ${sheet} (${dims.width}x${dims.height}, ${samples.length} muestras)`);
  }

  console.log(
    `OK: ${written} imágenes recompuestas · ${(totalBefore / 1024).toFixed(1)} KB -> ${(totalAfter / 1024).toFixed(1)} KB` +
      ` · origen: ${args.out ? args.out : 'in-place'} · bg ${args.bg} · viñeta ${args.vignette} · glow ${args.glow} · q ${args.quality}`,
  );
  if (maxName) console.log(`  mayor: ${maxName} (${(maxAfter / 1024).toFixed(1)} KB)`);
  if (failures.length) {
    console.error(`Fallas (${failures.length}):`);
    for (const f of failures) console.error('  - ' + f);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
