const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, pixelFn) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter: None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inDist = Math.min(Math.max(qx, qy), 0);
  return outDist + inDist - r;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function renderLogoPixel(x, y, w, h) {
  const nx = (x + 0.5) / w * 2 - 1;
  const ny = (y + 0.5) / h * 2 - 1;
  const aa = 2.5 / w;

  // Rounded square background (#0F2B46 -> #0A1F33 subtle gradient)
  const boxDist = sdRoundedBox(nx, ny, 0.88, 0.88, 0.22);
  if (boxDist > aa) return [0, 0, 0, 0];

  const bgAlpha = boxDist < -aa ? 1 : (aa - boxDist) / (2 * aa);
  const grad = (ny + 1) * 0.5;
  let r = Math.round(18 * (1 - grad) + 11 * grad);
  let g = Math.round(48 * (1 - grad) + 33 * grad);
  let b = Math.round(78 * (1 - grad) + 56 * grad);

  // Classic geometric chevron + translation nodes mark in crisp white & cyan
  const stroke = 0.105;
  const d1 = distToSegment(nx, ny, -0.36, -0.34, 0.10, 0.0);
  const d2 = distToSegment(nx, ny, 0.10, 0.0, -0.36, 0.34);
  const chevronDist = Math.min(d1, d2) - stroke;

  const d3 = distToSegment(nx, ny, 0.04, -0.26, 0.40, 0.0);
  const d4 = distToSegment(nx, ny, 0.40, 0.0, 0.04, 0.26);
  const accentDist = Math.min(d3, d4) - stroke * 0.82;

  if (accentDist < aa) {
    const t = accentDist < -aa ? 1 : (aa - accentDist) / (2 * aa);
    // Cyan accent (#00B4D8)
    r = Math.round(r * (1 - t) + 28 * t);
    g = Math.round(g * (1 - t) + 190 * t);
    b = Math.round(b * (1 - t) + 228 * t);
  }

  if (chevronDist < aa) {
    const t = chevronDist < -aa ? 1 : (aa - chevronDist) / (2 * aa);
    r = Math.round(r * (1 - t) + 255 * t);
    g = Math.round(g * (1 - t) + 255 * t);
    b = Math.round(b * (1 - t) + 255 * t);
  }

  return [r, g, b, Math.round(bgAlpha * 255)];
}

const assetsDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

fs.writeFileSync(path.join(assetsDir, 'icon.png'), encodePng(256, 256, renderLogoPixel));
fs.writeFileSync(path.join(assetsDir, 'tray.png'), encodePng(32, 32, renderLogoPixel));
console.log('Generated assets/icon.png (256x256) and assets/tray.png (32x32).');
