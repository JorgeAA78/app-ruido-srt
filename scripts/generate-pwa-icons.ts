import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

/**
 * Generador puro en Node.js de íconos PNG válidos para PWA (192x192, 512x512, 180x180, maskable)
 * sin dependencias nativas. Dibuja el isotipo acústico de App Ruido SRT sobre fondo slate-950 + acento cyan-500.
 */
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createIconPng(size: number, maskable: boolean): Buffer {
  const raw = Buffer.alloc((size * 4 + 1) * size);

  const cx = size / 2;
  const cy = size / 2;
  const pad = maskable ? size * 0.16 : size * 0.08;
  const inner = size - pad * 2;
  const cornerR = maskable ? 0 : size * 0.2;

  // Barras de onda sonora centradas (5 barras simétricas + barra de pico)
  const bars = [
    { xRel: -0.26, hRel: 0.24 },
    { xRel: -0.13, hRel: 0.44 },
    { xRel: 0.0, hRel: 0.64 },
    { xRel: 0.13, hRel: 0.38 },
    { xRel: 0.26, hRel: 0.22 },
  ];
  const barWidth = inner * 0.085;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type 0

    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;

      // Fondo redondeado (o cuadrado completo si es maskable)
      let insideBg = true;
      if (!maskable && cornerR > 0) {
        const dx = Math.max(cornerR - x, 0, x - (size - 1 - cornerR));
        const dy = Math.max(cornerR - y, 0, y - (size - 1 - cornerR));
        if (dx * dx + dy * dy > cornerR * cornerR) {
          insideBg = false;
        }
      }

      if (!insideBg) {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
        continue;
      }

      // Gradiente sutil slate-950 (#020617) -> slate-900 (#0f172a) -> cyan oscuro en el centro
      const distCenter = Math.hypot(x - cx, y - cy) / (size * 0.7);
      const t = Math.min(1, distCenter);
      let r = Math.round(14 * (1 - t) + 15 * t);
      let g = Math.round(52 * (1 - t) + 23 * t);
      let b = Math.round(78 * (1 - t) + 42 * t);

      // Anillo exterior sutil cyan
      const ringDist = Math.hypot(x - cx, y - cy);
      const ringR = inner * 0.44;
      if (Math.abs(ringDist - ringR) < size * 0.015) {
        r = 6;
        g = 182;
        b = 212;
      }

      // Barras de ecualizador / onda de decibeles
      for (let i = 0; i < bars.length; i++) {
        const bar = bars[i];
        const bx = cx + bar.xRel * inner;
        const halfH = (bar.hRel * inner) / 2;
        const halfW = barWidth / 2;
        const dx = Math.abs(x - bx);
        const dy = Math.abs(y - cy);

        const inRect = dx <= halfW && dy <= halfH - halfW;
        const inTopCap = Math.hypot(x - bx, y - (cy - halfH + halfW)) <= halfW;
        const inBotCap = Math.hypot(x - bx, y - (cy + halfH - halfW)) <= halfW;

        if (inRect || inTopCap || inBotCap) {
          if (i === 2) {
            // Barra central blanca brillante
            r = 255;
            g = 255;
            b = 255;
          } else if (i === 1 || i === 3) {
            // Cyan vibrante (#22d3ee)
            r = 34;
            g = 211;
            b = 238;
          } else {
            // Esmeralda (#34d399)
            r = 52;
            g = 211;
            b = 153;
          }
          break;
        }
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(path.join(outDir, "icon-192.png"), createIconPng(192, false));
fs.writeFileSync(path.join(outDir, "icon-512.png"), createIconPng(512, false));
fs.writeFileSync(path.join(outDir, "icon-maskable-512.png"), createIconPng(512, true));
fs.writeFileSync(path.join(outDir, "apple-touch-icon.png"), createIconPng(180, false));

console.log("✔ Íconos PWA generados en public/icons/");
