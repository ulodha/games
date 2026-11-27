import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve('public/icons');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(buf, width, height, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= width || y >= height || a <= 0) return;
  const idx = (y * width + x) * 4;
  if (a === 255) {
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = 255;
    return;
  }
  const alpha = a / 255;
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = 255;
}

function insideRoundRect(px, py, x, y, w, h, radius) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const rx = Math.max(0, Math.min(radius, w / 2, h / 2));
  const cx = px < x + rx ? x + rx : px > x + w - rx ? x + w - rx : px;
  const cy = py < y + rx ? y + rx : py > y + h - rx ? y + h - rx : py;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= rx * rx;
}

function drawRoundedCard(buf, size, x, y, w, h, radius, angleDeg, fill, border, borderWidth) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rad = (-angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = px + 0.5 - cx;
      const dy = py + 0.5 - cy;
      const lx = dx * cos - dy * sin + cx;
      const ly = dx * sin + dy * cos + cy;

      if (insideRoundRect(lx, ly, x, y, w, h, radius)) {
        const isInner = insideRoundRect(
          lx,
          ly,
          x + borderWidth,
          y + borderWidth,
          w - borderWidth * 2,
          h - borderWidth * 2,
          Math.max(1, radius - borderWidth),
        );
        const col = isInner ? fill : border;
        blendPixel(buf, size, size, px, py, col[0], col[1], col[2], 255);
      }
    }
  }
}

function drawCircle(buf, size, cx, cy, r, col) {
  const r2 = r * r;
  const minX = Math.max(0, Math.floor(cx - r - 1));
  const maxX = Math.min(size - 1, Math.ceil(cx + r + 1));
  const minY = Math.max(0, Math.floor(cy - r - 1));
  const maxY = Math.min(size - 1, Math.ceil(cy + r + 1));
  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const dx = px + 0.5 - cx;
      const dy = py + 0.5 - cy;
      if (dx * dx + dy * dy <= r2) {
        blendPixel(buf, size, size, px, py, col[0], col[1], col[2], 255);
      }
    }
  }
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size / 128;

  // Warm cream background
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      blendPixel(buf, size, size, x, y, 255, 253, 247, 255);
    }
  }

  const ink = [35, 33, 46];
  const amberBg = [254, 243, 199];
  const green = [22, 163, 74];
  const white = [255, 255, 255];
  const red = [225, 29, 72];
  const amber = [245, 158, 11];

  // Outer tabletop frame
  drawRoundedCard(
    buf,
    size,
    10 * s,
    10 * s,
    108 * s,
    108 * s,
    22 * s,
    0,
    amberBg,
    ink,
    5.5 * s,
  );

  // Back green card
  drawRoundedCard(
    buf,
    size,
    27 * s,
    24 * s,
    54 * s,
    74 * s,
    11 * s,
    -9,
    green,
    ink,
    5.5 * s,
  );

  // Front white dice-card
  drawRoundedCard(
    buf,
    size,
    43 * s,
    30 * s,
    56 * s,
    74 * s,
    11 * s,
    6,
    white,
    ink,
    5.5 * s,
  );

  // Pips on front card (rotated +6 deg around (71s, 67s))
  const cx = 71 * s;
  const cy = 67 * s;
  const rad = (6 * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const pips = [
    [-13, -18, red],
    [13, -18, red],
    [0, 0, amber],
    [-13, 18, ink],
    [13, 18, ink],
  ];
  for (const [ox, oy, col] of pips) {
    const px = cx + ox * s * cos - oy * s * sin;
    const py = cy + ox * s * sin + oy * s * cos;
    drawCircle(buf, size, px, py, 5.5 * s, col);
  }

  return encodePng(size, size, buf);
}

const specs = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'apple-touch-icon.png', size: 180 },
];

for (const spec of specs) {
  const png = renderIcon(spec.size);
  fs.writeFileSync(path.join(outDir, spec.file), png);
  console.log(`Generated ${spec.file} (${png.length} bytes)`);
}
