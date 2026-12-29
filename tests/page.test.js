import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');

test('링크를 보낼 때 제목·설명·그림이 보인다', () => {
  for (const p of ['og:title', 'og:description', 'og:image']) assert.ok(html.includes(`property="${p}"`), p);
});

test('index.html이 부르는 파일이 모두 있다', () => {
  const paths = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]);
  assert.ok(paths.length > 2);
  for (const p of paths) assert.ok(existsSync(new URL(p, root)), p);
});
