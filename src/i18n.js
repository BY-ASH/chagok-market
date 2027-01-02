// 언어(한국어·영어·중국어). '한국어 문장을 그대로 열쇠'로 써요.
// 화면(HTML)의 글은 translatePage 가 알아서 바꾸고, 3D 간판처럼 캔버스에 쓰는 글만 t() 를 불러요.
import en from './lang/en.js';
import zh from './lang/zh.js';

export const LANGS = [
  { id: 'ko', label: '한국어', table: null },
  { id: 'en', label: 'English', table: en },
  { id: 'zh', label: '中文', table: zh },
];
const KEY = 'chagok.lang';
const HANGUL = /[가-힣]/;

// 처음에는 휴대폰 언어를 따라요. 고른 적이 있으면 그 언어
export function pickLang(saved, device) {
  if (LANGS.some((l) => l.id === saved)) return saved;
  const d = String(device || 'ko').slice(0, 2).toLowerCase();
  return d === 'ko' || d === 'zh' ? d : 'en';
}

function saved() {
  try { return globalThis.localStorage?.getItem(KEY); } catch { return null; }
}

// 브라우저가 아니면(자동 검사) 한국어로 시작해요
const device = globalThis.location ? globalThis.navigator?.language : 'ko';
let current = LANGS.find((l) => l.id === pickLang(saved(), device));
const cache = new Map();
const patterns = new Map();

export const getLang = () => current.id;

export function setLang(id) {
  const l = LANGS.find((x) => x.id === id);
  if (!l) return;
  current = l;
  cache.clear();
  try { globalThis.localStorage?.setItem(KEY, id); } catch { /* 저장을 못 해도 이번엔 적용돼요 */ }
}

function fill(out, values) {
  let next = 0;
  return out.replace(/\{(\d?)\}/g, (m, n) => values[n ? n - 1 : next++] ?? m);
}

function patternsOf(table) {
  let list = patterns.get(table);
  if (list) return list;
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  list = Object.keys(table)
    .map((key) => ({ key, parts: key.split('{}') }))
    .filter(({ parts }) => parts.length > 1 && HANGUL.test(parts.join('')))
    .sort((a, b) => b.parts.join('').length - a.parts.join('').length)
    .map(({ key, parts }) => ({ key, re: new RegExp(`^${parts.map(escape).join('([\\s\\S]*?)')}$`) }));
  patterns.set(table, list);
  return list;
}

// 완성된 문장을 번역해요. 숫자·이름이 끼어 있으면 '{}' 문장에 맞춰 보고, 그래도 없으면 조각으로 나눠요
function find(str, table) {
  if (!HANGUL.test(str)) return str;
  const [, head, body, tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(str);
  if (head || tail) return head + find(body, table) + tail;
  const one = str.replace(/\s+/g, ' ');
  if (table[one] !== undefined) return table[one];
  for (const { key, re } of patternsOf(table)) {
    const m = re.exec(one);
    if (m) return fill(table[key], m.slice(1).map((v) => find(v, table)));
  }
  for (const cut of [/(\s*[·→—]\s*)/, /(\s{2,})/]) {
    const pieces = str.split(cut);
    if (pieces.length > 1) return pieces.map((p) => (p ? find(p, table) : p)).join('');
  }
  const mark = /^(\d+\.\s+|[^가-힣A-Za-z0-9[(]+\s)([\s\S]+)$/.exec(str); // '🐟 구이'처럼 앞에 붙은 그림 글자
  if (mark) return mark[1] + find(mark[2], table);
  const count = /^([\s\S]*?\S)(\s+\$?\d[\d/,]*)$/.exec(str); // '낚시꾼 $50'처럼 뒤에 붙은 숫자
  if (count) return find(count[1], table) + count[2];
  return str;
}

export function t(str) {
  if (!current.table || typeof str !== 'string') return str;
  let out = cache.get(str);
  if (out === undefined) {
    if (cache.size > 2000) cache.clear();
    cache.set(str, (out = find(str, current.table)));
  }
  return out;
}

const ATTRS = ['aria-label', 'title', 'alt', 'placeholder'];

function translate(node) {
  if (node.nodeType === 3) {
    const out = t(node.nodeValue);
    if (out !== node.nodeValue) node.nodeValue = out;
  } else if (node.nodeType === 1) {
    for (const a of ATTRS) {
      const v = node.getAttribute(a);
      if (v && t(v) !== v) node.setAttribute(a, t(v));
    }
    node.childNodes.forEach(translate);
  }
}

// 화면의 글을 바꾸고, 게임이 글을 새로 쓸 때마다 따라서 바꿔요
export function translatePage() {
  document.documentElement.lang = current.id;
  if (!current.table) return;
  document.title = t(document.title);
  translate(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(translate);
      else translate(m.target);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
