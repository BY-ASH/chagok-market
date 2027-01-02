// 게임에 있는 한국어 문장을 모아요. 번역이 빠졌는지 검사할 때 써요. ${…} 자리는 {} 로 바꿔요.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HANGUL = /[가-힣]/;

export function koreanStrings() {
  const out = new Set();
  const add = (s) => { if (HANGUL.test(s)) out.add(s.replace(/\s+/g, ' ').trim()); };
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'lang') walk(p); } else if (p.endsWith('.js') && e.name !== 'i18n.js') scan(fs.readFileSync(p, 'utf8'));
    }
  };
  const scan = (src) => {
    let i = 0;
    const string = (q) => { // 여는 따옴표 다음부터 읽어요
      let s = '';
      for (; i < src.length && src[i] !== q; i++) {
        if (src[i] === '\\') { s += src[i + 1] === 'n' ? '\n' : src[i + 1]; i++; continue; }
        if (q === '`' && src[i] === '$' && src[i + 1] === '{') { i += 2; code('}'); s += '{}'; continue; }
        s += src[i];
      }
      for (const part of s.split(/<[^>]*>/)) add(part); // 태그로 나뉜 글은 따로
    };
    const code = (end) => {
      let depth = 0;
      for (; i < src.length; i++) {
        const c = src[i];
        if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
        if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 1; continue; }
        if (c === '\'' || c === '"' || c === '`') { i++; string(c); continue; }
        if (c === '{') depth++;
        if (c === '}') { if (!depth && end) return; depth--; }
      }
    };
    code();
  };
  walk(path.join(ROOT, 'src'));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->|<(script|style)[\s\S]*?<\/\1>/g, '');
  for (const m of html.matchAll(/>([^<>]+)<|(?:aria-label|title|alt|placeholder)="([^"]*)"/g)) add(m[1] ?? m[2]);
  return [...out];
}
