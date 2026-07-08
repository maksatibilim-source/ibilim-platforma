// Тәуелсіз PNG икон генераторы (зат: тек Node zlib).
// Жасыл фон + алтын дөңгелек (mortarboard символикасы).
import { deflateSync } from "zlib";
import { writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "public", "icons");
mkdirSync(outDir, { recursive: true });

const GREEN = [30, 122, 70]; // #1E7A46
const GOLD = [212, 160, 23]; // #D4A017
const GOLD_DARK = [184, 134, 11];

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function makePng(size, maskable) {
  const cx = size / 2;
  const cy = size / 2;
  // maskable — safe zone кішірек радиус
  const r = maskable ? size * 0.3 : size * 0.36;

  const raw = Buffer.alloc(size * (size * 3 + 1));
  let p = 0;
  for (let y = 0; y < size; y++) {
    raw[p++] = 0; // filter type
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      let col = GREEN;
      if (dist < r) col = GOLD;
      else if (dist < r + size * 0.02) col = GOLD_DARK;
      // жоғарғы төртбұрыш — mortarboard шляпасы имитациясы
      const inHat =
        y > cy - r * 0.55 &&
        y < cy - r * 0.15 &&
        x > cx - r * 0.85 &&
        x < cx + r * 0.85;
      if (inHat && dist < r) col = GOLD_DARK;
      raw[p++] = col[0];
      raw[p++] = col[1];
      raw[p++] = col[2];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

writeFileSync(join(outDir, "icon-192.png"), makePng(192, false));
writeFileSync(join(outDir, "icon-512.png"), makePng(512, false));
writeFileSync(join(outDir, "icon-maskable.png"), makePng(512, true));
console.log("✔ Икондар жасалды: public/icons/");
