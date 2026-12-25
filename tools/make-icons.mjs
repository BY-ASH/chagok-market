// 생선 그림 아이콘을 코드로 만든다: node tools/make-icons.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

function color(x, y) {
  const inEllipse = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  if (inEllipse(0.68, 0.46, 0.035, 0.035)) return [40, 30, 20];
  if (inEllipse(0.56, 0.5, 0.27, 0.17)) return Math.abs(x - 0.5) < 0.02 || Math.abs(x - 0.4) < 0.02 ? [110, 55, 20] : [224, 135, 45];
  if (x > 0.14 && x < 0.33 && Math.abs(y - 0.5) < (0.33 - x) * 0.85) return [224, 135, 45];
  if (inEllipse(0.5, 0.5, 0.43, 0.43)) return [255, 255, 255];
  return [96, 168, 224];
}

mkdirSync('assets', { recursive: true });
for (const size of [192, 512]) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) raw.set(color((x + 0.5) / size, (y + 0.5) / size), y * (size * 3 + 1) + 1 + x * 3);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2], 8);
  writeFileSync(`assets/icon-${size}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
