// Genera el asset del hero de la home (vidriera nocturna): master 1800×1800
// con 3 decants in-stock recortados sobre #121414, glow dorado sutil abajo
// y mucho negativo arriba/izquierda. Los bordes del lienzo son bg plano
// (sin viñeta ni glow que lleguen al borde) para fusionar con el CSS.
//
// Outputs en public/images/perfumes/ (contrato con el lane del hero):
//   hero-atomiza-585.avif   (585×675,  crop 780×900 reducido)
//   hero-atomiza-780.avif   (780×900,  crop inferior-derecho del master)
//   hero-atomiza-1400.avif  (1400×1000, crop inferior-derecho del master)
//   hero-atomiza-1800.avif  (1800×1050, crop inferior del master)
//   + .webp de cada uno.
//
// Uso: node scripts/generate-hero-image.mjs [--glow 0.07] [--bg #121414]
// Requiere los originales sobre blanco (respaldo de recompose-perfumes.mjs
// en <tmp>/atomiza-recompose-originals o, si no, el archivo en public que
// todavía no haya sido recompuesto).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ensureOriginal, loadCutout, hexToRgb } from './recompose-perfumes.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public/images/perfumes');
const PREVIEW_DIR = path.join(os.tmpdir(), 'opencode', 'recompose-preview');
const GOLD = '#c5a059';

const MASTER = 1800;

// Composición: orden back -> front. x = centro, bottom = base de la botella.
// Escala 1.5x máx sobre la fuente (~470 px de alto -> ~705 px).
const LAYOUT = [
  { slug: 'luminous-sahara', scale: 1.44, cx: 836, bottom: 1718 },
  { slug: 'hercules', scale: 1.5, cx: 1233, bottom: 1752 },
  { slug: 'your-touch', scale: 1.5, cx: 1552, bottom: 1744 },
];

// Cortes del master: [nombre, ancho, alto, x, y] anclados abajo-derecha.
const CROPS = [
  { name: 'hero-atomiza-780.avif', w: 780, h: 900, x: MASTER - 780, y: MASTER - 900 },
  { name: 'hero-atomiza-585.avif', w: 585, h: 675, x: MASTER - 780, y: MASTER - 900, resizeFrom: [780, 900] },
  { name: 'hero-atomiza-1400.avif', w: 1400, h: 1000, x: MASTER - 1400, y: MASTER - 1000 },
  { name: 'hero-atomiza-1800.avif', w: 1800, h: 1050, x: 0, y: MASTER - 1050 },
];

const AVIF_Q = { 'hero-atomiza-585.avif': 62, 'hero-atomiza-780.avif': 64, 'hero-atomiza-1400.avif': 62, 'hero-atomiza-1800.avif': 62 };
const WEBP_Q = { 'hero-atomiza-585.avif': 76, 'hero-atomiza-780.avif': 78, 'hero-atomiza-1400.avif': 78, 'hero-atomiza-1800.avif': 78 };

function parseArgs(argv) {
  const args = { glow: 0.08, bg: '#121414' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--glow') args.glow = Number(argv[++i]);
    else if (argv[i] === '--bg') args.bg = argv[++i];
    else throw new Error(`Flag desconocida: ${argv[i]}`);
  }
  return args;
}

function masterPlateSvg(size, bg, glow) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <radialGradient id="glow" cx="71%" cy="95%" r="34%">
      <stop offset="0%" stop-color="${GOLD}" stop-opacity="${glow}"/>
      <stop offset="45%" stop-color="${GOLD}" stop-opacity="${(glow * 0.45).toFixed(4)}"/>
      <stop offset="100%" stop-color="${GOLD}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="floor" cx="72%" cy="97%" r="55%">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.22"/>
      <stop offset="60%" stop-color="#000000" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="${bg}"/>
  <rect width="100%" height="100%" fill="url(#floor)"/>
  <rect width="100%" height="100%" fill="url(#glow)"/>
</svg>`,
  );
}

async function loadSourceCutout(slug) {
  const file = `${slug}.avif`;
  const backup = await ensureOriginal('perfumes', file);
  if (backup) return loadCutout(backup);
  const pub = path.join(OUT_DIR, file);
  if (!fs.existsSync(pub)) throw new Error(`No existe ${file} (ni original ni en public)`);
  // Si no hay respaldo, el archivo en public debe seguir siendo el original
  // sobre blanco; si ya está recompuesto (oscuro), avisar.
  const { data, info } = await sharp(pub).raw().toBuffer({ resolveWithObject: true });
  const o = (info.width + 1) * info.channels; // esquina inferior izquierda
  const corner = Math.max(data[o], data[o + 1], data[o + 2]);
  if (corner < 120)
    throw new Error(
      `${file} ya está recompuesto y no hay respaldo en ${path.join(os.tmpdir(), 'atomiza-recompose-originals')}; restaurá el original (git checkout) antes de generar el hero`,
    );
  return loadCutout(pub);
}

async function main() {
  parseArgs(process.argv.slice(2));

  // 1) Master: plataforma + botellas recortadas.
  const layers = [];
  for (const item of LAYOUT) {
    const cut = await loadSourceCutout(item.slug);
    const w = Math.round(cut.width * item.scale);
    const h = Math.round(cut.height * item.scale);
    const { data, info } = await sharp(cut.rgba, { raw: { width: cut.width, height: cut.height, channels: 4 } })
      .resize({ width: w, height: h, kernel: 'lanczos3' })
      .raw()
      .toBuffer({ resolveWithObject: true });
    layers.push({
      input: data,
      raw: { width: info.width, height: info.height, channels: 4 },
      left: Math.round(item.cx - info.width / 2),
      top: Math.round(item.bottom - info.height),
    });
    console.log(`  ${item.slug}: ${info.width}x${info.height} @ (${Math.round(item.cx - info.width / 2)}, ${item.bottom - info.height})`);
  }

  const masterPng = await sharp(masterPlateSvg(MASTER, args.bg, args.glow))
    .composite(layers)
    .png()
    .toBuffer();

  // 2) Outputs.
  if (!fs.existsSync(PREVIEW_DIR)) fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  fs.writeFileSync(path.join(PREVIEW_DIR, 'hero-master.png'), masterPng);

  const previewTiles = [];
  for (const c of CROPS) {
    const [ew, eh] = c.resizeFrom ?? [c.w, c.h];
    let base = sharp(masterPng).extract({ left: c.x, top: c.y, width: ew, height: eh });
    if (c.resizeFrom) base = base.resize({ width: c.w, height: c.h, kernel: 'lanczos3' });
    const resized = await base.clone().png().toBuffer();
    previewTiles.push({ name: c.name.replace('.avif', ''), buf: resized, w: c.w, h: c.h });

    const avif = await sharp(resized)
      .avif({ quality: AVIF_Q[c.name] ?? 55, effort: 5, chromaSubsampling: '4:2:0' })
      .toBuffer();
    fs.writeFileSync(path.join(OUT_DIR, c.name), avif);

    const webpName = c.name.replace(/\.avif$/, '.webp');
    const webp = await sharp(resized).webp({ quality: WEBP_Q[c.name] ?? 74, effort: 5 }).toBuffer();
    fs.writeFileSync(path.join(OUT_DIR, webpName), webp);

    console.log(`  ${c.name}: ${c.w}x${c.h} avif ${(avif.length / 1024).toFixed(1)} KB · webp ${(webp.length / 1024).toFixed(1)} KB`);
  }

  // 3) Preview de crops (solo temp, no se commitea).
  const TH = 420;
  const tiles = [];
  let x = 12;
  let maxH = 0;
  for (const t of previewTiles) {
    const h = t.h <= TH ? t.h : TH;
    const w = Math.round((t.w * h) / t.h);
    const buf = await sharp(t.buf).resize({ width: w, height: h }).png().toBuffer();
    const label = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20"><text x="2" y="14" font-family="Arial" font-size="13" fill="#ddd">${t.name} (${t.w}x${t.h})</text></svg>`,
    );
    tiles.push({ input: label, left: x, top: 8 });
    tiles.push({ input: buf, left: x, top: 30 });
    x += w + 12;
    maxH = Math.max(maxH, h);
  }
  const sheet = path.join(PREVIEW_DIR, 'hero-crops.png');
  await sharp({ create: { width: x, height: maxH + 42, channels: 3, background: { r: 40, g: 42, b: 44 } } })
    .composite(tiles)
    .png()
    .toFile(sheet);
  console.log(`Preview: ${path.join(PREVIEW_DIR, 'hero-master.png')} y ${sheet}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
