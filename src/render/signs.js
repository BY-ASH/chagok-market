// 글자와 그림을 그려 만드는 바닥 칸, 말풍선, 숫자 표
import { t } from '../i18n.js';
import * as THREE from '../../vendor/three/three.module.js';

let theme = null;
export function setTheme(next) { theme = next; cache.clear(); }
import { styleOf, GEM } from './models.js';

const css = (color) => `#${color.toString(16).padStart(6, '0')}`;

// 물건 그림은 테마의 모양과 색을 따른다. money, trash는 공통
function drawIcon(c, type, x, y, s) {
  const style = ['money', 'trash', 'cart'].includes(type) ? { shape: type } : styleOf(theme, type);
  const body = style.body === undefined ? null : css(style.body);
  const belly = style.belly === undefined ? null : css(style.belly);
  c.save();
  c.translate(x, y);
  c.setLineDash([]);
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(70,40,20,.75)';
  c.lineWidth = s * 0.055;
  const shape = (color, path) => { c.beginPath(); path(); c.fillStyle = color; c.fill(); c.stroke(); };
  const color = type.split('-')[1];
  if (style.shape === 'cart') {
    shape('#8b929e', () => { c.moveTo(-s * 0.45, -s * 0.2); c.lineTo(s * 0.45, -s * 0.2); c.lineTo(s * 0.3, s * 0.18); c.lineTo(-s * 0.3, s * 0.18); c.closePath(); });
    for (const x of [-0.2, 0.2]) shape('#39434f', () => c.arc(s * x, s * 0.3, s * 0.12, 0, 7));
  } else if (color && ['ore', 'rough', 'gem', 'ring', 'box'].includes(style.shape)) {
    // 빨강 동그라미, 파랑 마름모, 초록 세모
    const gem = css(GEM[color]);
    if (color === 'r') shape(gem, () => c.arc(0, 0, s * 0.38, 0, 7));
    else if (color === 'b') shape(gem, () => { c.moveTo(0, -s * 0.46); c.lineTo(s * 0.4, 0); c.lineTo(0, s * 0.46); c.lineTo(-s * 0.4, 0); c.closePath(); });
    else shape(gem, () => { c.moveTo(0, -s * 0.44); c.lineTo(s * 0.44, s * 0.34); c.lineTo(-s * 0.44, s * 0.34); c.closePath(); });
    if (style.shape === 'ring') { c.strokeStyle = '#f2c14e'; c.lineWidth = s * 0.1; c.beginPath(); c.arc(0, s * 0.3, s * 0.2, 0, 7); c.stroke(); }
    if (style.shape === 'box') { c.fillStyle = '#fff6df'; c.fillRect(-s * 0.06, -s * 0.3, s * 0.12, s * 0.6); }
  } else if (style.shape === 'ore') {
    shape(body, () => { c.moveTo(-s * 0.45, s * 0.3); c.lineTo(-s * 0.3, -s * 0.12); c.lineTo(s * 0.05, -s * 0.22); c.lineTo(s * 0.45, s * 0.05); c.lineTo(s * 0.35, s * 0.32); c.closePath(); });
    for (const x of [-0.18, 0.16]) shape(belly, () => { c.moveTo(s * (x - 0.11), s * 0.02); c.lineTo(s * x, -s * 0.4); c.lineTo(s * (x + 0.11), s * 0.02); c.closePath(); });
  } else if (style.shape === 'rough' || style.shape === 'gem') {
    shape(body, () => { c.moveTo(-s * 0.4, -s * 0.08); c.lineTo(-s * 0.2, -s * 0.32); c.lineTo(s * 0.2, -s * 0.32); c.lineTo(s * 0.4, -s * 0.08); c.lineTo(0, s * 0.38); c.closePath(); });
    c.strokeStyle = style.shape === 'gem' ? '#3f86e8' : '#8d8a94';
    c.lineWidth = s * 0.05;
    c.beginPath(); c.moveTo(-s * 0.4, -s * 0.08); c.lineTo(s * 0.4, -s * 0.08); c.stroke();
  } else if (style.shape === 'ring') {
    c.strokeStyle = '#e8a915'; c.lineWidth = s * 0.13;
    c.beginPath(); c.arc(0, s * 0.12, s * 0.26, 0, 7); c.stroke();
    shape('#e8434f', () => { c.moveTo(0, -s * 0.42); c.lineTo(s * 0.17, -s * 0.22); c.lineTo(0, -s * 0.04); c.lineTo(-s * 0.17, -s * 0.22); c.closePath(); });
  } else if (style.shape === 'wheat') {
    c.strokeStyle = body; c.lineWidth = s * 0.08;
    for (const x of [-0.22, 0, 0.22]) { c.beginPath(); c.moveTo(s * x * 0.3, s * 0.45); c.lineTo(s * x, -s * 0.2); c.stroke(); shape(belly, () => c.ellipse(s * x, -s * 0.28, s * 0.1, s * 0.18, x, 0, 7)); }
  } else if (style.shape === 'sack' || style.shape === 'dough') {
    shape(body, () => c.ellipse(0, s * 0.1, s * 0.42, s * 0.3, 0, 0, 7));
    shape(belly, () => c.ellipse(0, -s * 0.24, s * 0.14, s * 0.09, 0, 0, 7));
  } else if (style.shape === 'bread') {
    shape(body, () => { c.moveTo(-s * 0.45, s * 0.28); c.lineTo(-s * 0.45, -s * 0.05); c.bezierCurveTo(-s * 0.45, -s * 0.42, s * 0.45, -s * 0.42, s * 0.45, -s * 0.05); c.lineTo(s * 0.45, s * 0.28); c.closePath(); });
    c.strokeStyle = belly;
    for (const x of [-0.2, 0, 0.2]) { c.beginPath(); c.moveTo(s * (x - 0.05), -s * 0.16); c.lineTo(s * (x + 0.07), 0); c.stroke(); }
  } else if (style.shape === 'cake') {
    shape(body, () => c.rect(-s * 0.42, -s * 0.05, s * 0.84, s * 0.38));
    shape(belly, () => c.rect(-s * 0.42, -s * 0.1, s * 0.84, s * 0.12));
    shape(body, () => c.rect(-s * 0.25, -s * 0.32, s * 0.5, s * 0.22));
    shape('#e8434f', () => c.arc(0, -s * 0.38, s * 0.09, 0, 7));
  } else if (style.shape === 'meat') {
    c.lineWidth = s * 0.055;
    shape(body, () => c.ellipse(0, 0, s * 0.48, s * 0.36, -0.25, 0, 7));
    // 마블링과 가운데 뼈
    c.strokeStyle = belly;
    c.lineWidth = s * 0.07;
    c.beginPath();
    c.ellipse(0, 0, s * 0.3, s * 0.2, -0.25, 0.3, 2.6);
    c.stroke();
    c.strokeStyle = 'rgba(70,40,20,.75)';
    c.lineWidth = s * 0.055;
    shape(belly, () => c.arc(-s * 0.08, -s * 0.06, s * 0.13, 0, 7));
  } else if (style.shape === 'steak') {
    shape(body, () => c.ellipse(0, 0, s * 0.48, s * 0.3, -0.1, 0, 7));
    c.strokeStyle = '#3a1c10';
    for (const dx of [-0.2, 0, 0.2]) { c.beginPath(); c.moveTo(s * (dx - 0.06), -s * 0.18); c.lineTo(s * (dx + 0.08), s * 0.18); c.stroke(); }
    shape(belly, () => c.arc(-s * 0.3, 0, s * 0.08, 0, 7));
  } else if (style.shape === 'tray') {
    shape(body, () => c.rect(-s / 2, -s * 0.34, s, s * 0.68));
    shape('#9a5530', () => c.ellipse(-s * 0.16, 0, s * 0.22, s * 0.18, 0, 0, 7));
    for (const dy of [-0.14, 0.14]) shape(belly, () => c.arc(s * 0.25, s * dy, s * 0.11, 0, 7));
  } else if (style.shape === 'log') {
    for (const dy of [-s * 0.18, s * 0.18]) {
      shape(body, () => c.rect(-s / 2, dy - s * 0.15, s, s * 0.3));
      shape(belly, () => c.ellipse(s / 2, dy, s * 0.09, s * 0.15, 0, 0, 7));
    }
  } else if (style.shape === 'box') {
    shape(body, () => c.rect(-s / 2, -s * 0.28, s, s * 0.6));
    shape(belly, () => c.rect(-s * 0.1, -s * 0.28, s * 0.2, s * 0.6));
    shape(belly, () => c.ellipse(0, -s * 0.34, s * 0.2, s * 0.09, 0, 0, 7));
  } else if (style.shape === 'fruit') {
    shape(body, () => c.arc(0, s * 0.06, s * 0.36, 0, 7));
    shape(belly, () => c.ellipse(s * 0.14, -s * 0.34, s * 0.17, s * 0.09, -0.4, 0, 7));
  } else if (style.shape === 'slice' || style.shape === 'cookie' || style.shape === 'wheel') {
    shape(body, () => c.arc(0, 0, s * 0.42, 0, 7));
    shape(belly, () => c.arc(0, 0, s * 0.17, 0, 7));
  } else if (style.shape === 'pail') {
    shape(body, () => { c.moveTo(-s * 0.38, -s * 0.22); c.lineTo(s * 0.38, -s * 0.22); c.lineTo(s * 0.28, s * 0.4); c.lineTo(-s * 0.28, s * 0.4); c.closePath(); });
    shape(belly, () => c.ellipse(0, -s * 0.22, s * 0.38, s * 0.11, 0, 0, 7));
  } else if (style.shape === 'bottle') {
    shape(body, () => c.rect(-s * 0.22, -s * 0.14, s * 0.44, s * 0.56));
    shape(body, () => c.rect(-s * 0.09, -s * 0.36, s * 0.18, s * 0.22));
    shape(belly, () => c.rect(-s * 0.12, -s * 0.46, s * 0.24, s * 0.1));
  } else if (style.shape === 'jar') {
    shape(body, () => c.ellipse(0, s * 0.1, s * 0.36, s * 0.32, 0, 0, 7));
    shape(belly, () => c.rect(-s * 0.22, -s * 0.38, s * 0.44, s * 0.17));
  } else if (style.shape === 'curd') {
    for (const [dx, dy] of [[-0.26, 0.08], [0.02, 0.08], [-0.12, -0.24]]) shape(body, () => c.rect(s * dx, s * dy, s * 0.26, s * 0.26));
    shape(belly, () => c.arc(s * 0.24, -s * 0.18, s * 0.11, 0, 7));
  } else if (style.shape === 'cheese') {
    shape(body, () => { c.moveTo(-s * 0.46, s * 0.3); c.lineTo(s * 0.44, -s * 0.28); c.lineTo(s * 0.44, s * 0.3); c.closePath(); });
    for (const [dx, dy] of [[0.24, 0.12], [-0.04, 0.17], [0.26, -0.08]]) shape(belly, () => c.arc(s * dx, s * dy, s * 0.07, 0, 7));
  } else if (style.shape === 'comb') {
    for (const [dx, dy] of [[-0.2, -0.12], [0.2, -0.12], [0, 0.2]]) shape(body, () => { for (let i = 0; i < 6; i++) c.lineTo(s * dx + Math.cos(i * 1.047) * s * 0.22, s * dy + Math.sin(i * 1.047) * s * 0.22); c.closePath(); });
  } else if (style.shape === 'plank') {
    for (const dy of [-0.24, 0.06]) shape(body, () => c.rect(-s * 0.46, s * dy, s * 0.92, s * 0.2));
  } else if (style.shape === 'chair') {
    shape(belly, () => c.rect(-s * 0.3, -s * 0.44, s * 0.14, s * 0.86));
    shape(body, () => c.rect(-s * 0.3, -s * 0.02, s * 0.62, s * 0.16));
    shape(belly, () => c.rect(s * 0.18, s * 0.14, s * 0.12, s * 0.28));
  } else if (style.shape === 'leaf') {
    shape(body, () => c.ellipse(0, 0, s * 0.46, s * 0.24, -0.5, 0, 7));
    c.strokeStyle = belly; c.beginPath(); c.moveTo(-s * 0.32, s * 0.18); c.lineTo(s * 0.32, -s * 0.18); c.stroke();
  } else if (style.shape === 'cup') {
    shape(body, () => { c.moveTo(-s * 0.34, -s * 0.18); c.lineTo(s * 0.34, -s * 0.18); c.lineTo(s * 0.22, s * 0.34); c.lineTo(-s * 0.22, s * 0.34); c.closePath(); });
    shape(belly, () => c.ellipse(0, -s * 0.18, s * 0.34, s * 0.1, 0, 0, 7));
  } else if (style.shape === 'skewer') {
    c.strokeStyle = '#a87848'; c.beginPath(); c.moveTo(-s * 0.46, s * 0.3); c.lineTo(s * 0.46, -s * 0.3); c.stroke();
    for (const [i, col] of [[-1, body], [0, belly], [1, body]]) shape(col, () => c.arc(s * i * 0.24, -s * i * 0.16, s * 0.16, 0, 7));
  } else if (style.shape === 'money') {
    shape('#3fbf55', () => c.rect(-s / 2, -s * 0.3, s, s * 0.6));
    shape('#e3ffd9', () => c.arc(0, 0, s * 0.19, 0, 7));
    c.fillStyle = '#1d7a30';
    c.font = `900 ${s * 0.3}px system-ui`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('$', 0, 1);
  } else if (style.shape === 'trash') {
    shape('#8ea6bf', () => c.rect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.62));
    shape('#8ea6bf', () => c.rect(-s * 0.4, -s * 0.36, s * 0.8, s * 0.14));
  } else if (style.shape === 'fillet') {
    shape(body, () => c.ellipse(0, 0, s * 0.48, s * 0.27, -0.15, 0, 7));
    c.strokeStyle = belly;
    for (const dx of [-0.2, 0, 0.2]) { c.beginPath(); c.moveTo(s * dx, -s * 0.19); c.lineTo(s * (dx + 0.09), s * 0.16); c.stroke(); }
  } else {
    shape(body, () => { c.moveTo(-s * 0.24, 0); c.lineTo(-s * 0.56, -s * 0.24); c.lineTo(-s * 0.47, 0); c.lineTo(-s * 0.56, s * 0.24); c.closePath(); });
    shape(body, () => c.ellipse(s * 0.08, 0, s * 0.42, s * 0.26, 0, 0, 7));
    c.fillStyle = belly;
    c.beginPath();
    c.ellipse(s * 0.08, s * 0.09, s * 0.3, s * 0.11, 0, 0, 7);
    c.fill();
    shape('#fff', () => c.arc(s * 0.3, -s * 0.06, s * 0.08, 0, 7));
    c.fillStyle = '#222';
    c.beginPath();
    c.arc(s * 0.32, -s * 0.06, s * 0.045, 0, 7);
    c.fill();
  }
  c.restore();
}

function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const result = new THREE.CanvasTexture(canvas);
  result.colorSpace = THREE.SRGBColorSpace;
  return result;
}

function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function text(c, value, x, y, size, color, width) {
  c.fillStyle = color;
  c.font = `bold ${size}px system-ui`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(t(value), x, y, width);
}

function flat(map, size) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function card(c, x, y, w, h, r, fill, stroke, line) {
  c.fillStyle = 'rgba(60,35,20,.22)';
  rounded(c, x + 2, y + 9, w, h, r);
  c.fill();
  c.fillStyle = fill;
  rounded(c, x, y, w, h, r);
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = line;
  c.stroke();
}

export function floorMark(icon, word, size) {
  return flat(texture(256, 256, (c) => {
    card(c, 12, 10, 232, 226, 54, 'rgba(255,250,240,.93)', '#ffffff', 10);
    c.setLineDash([2, 20]);
    c.lineCap = 'round';
    c.strokeStyle = '#e09a55';
    c.lineWidth = 9;
    rounded(c, 30, 28, 196, 190, 40);
    c.stroke();
    drawIcon(c, icon, 128, 100, 126);
    text(c, word, 128, 190, 52, '#5a3a24', 200);
  }), size);
}

export function shopMark(name, price, size) {
  return flat(texture(256, 256, (c) => {
    const green = c.createLinearGradient(0, 0, 0, 256);
    green.addColorStop(0, '#4cc96b');
    green.addColorStop(1, '#1f8a4c');
    card(c, 12, 10, 232, 226, 54, green, '#eaffe0', 11);
    text(c, name, 128, 82, 44, '#fff', 210);
    c.fillStyle = '#fff7dc';
    rounded(c, 40, 126, 176, 78, 38);
    c.fill();
    text(c, price, 128, 167, 54, '#1f7a3f', 160);
  }), size);
}

const cache = new Map();
function sprite(key, width, height, scale, draw) {
  if (!cache.has(key)) {
    cache.set(key, new THREE.SpriteMaterial({ map: texture(width, height, draw), depthTest: false, transparent: true }));
    if (cache.size > 250) { // 오래된 것부터 버린다
      const [oldest, material] = cache.entries().next().value;
      material.map.dispose();
      material.dispose();
      cache.delete(oldest);
    }
  }
  const result = new THREE.Sprite(cache.get(key));
  result.scale.set((width / 100) * scale, (height / 100) * scale, 1);
  result.renderOrder = 10;
  return result;
}

// tag: '급해요' '단골'
export const bubble = (want, qty, vip, finale, tag = '') => sprite(`b${theme.title}${want}${qty}${vip}${finale}${tag}`, 200, 120, 0.72, (c) => {
  c.fillStyle = vip ? '#ffe27a' : tag === '급해요' ? '#ffd2cc' : tag === '단골' ? '#d9f5d2' : '#fff';
  c.strokeStyle = vip ? '#a66a00' : tag === '급해요' ? '#d93a2b' : '#33404f';
  c.lineWidth = 6;
  rounded(c, 4, 4, 192, 92, 30);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(84, 95);
  c.lineTo(100, 117);
  c.lineTo(116, 95);
  c.fill();
  drawIcon(c, want, 58, 50, 66);
  text(c, `x${qty}`, 138, 52, 46, '#223', 100);
  if (vip) text(c, finale ? '단체' : 'VIP', 56, 18, 22, '#a66a00');
  if (tag) text(c, tag === '급해요' ? '⏰ 급해요' : '♥ 단골', 140, 18, 22, tag === '급해요' ? '#d93a2b' : '#2a7a3a', 90);
});

// 색마다 몇 개 있는지
export const colorLabel = (want, counts) => sprite(`l${want}${counts}`, 270, 76, 0.66, (c) => {
  c.fillStyle = 'rgba(30,40,55,.82)';
  rounded(c, 2, 2, 266, 72, 36);
  c.fill();
  counts.forEach((n, i) => {
    drawIcon(c, `${want === 'box' ? 'box' : 'grill'}-${['r', 'b', 'g'][i]}`, 36 + i * 88, 36, 34);
    text(c, String(n), 70 + i * 88, 40, 32, '#fff', 36);
  });
});

// 치울 식탁 위에 뜨는 표
export const note = (words) => sprite(`n${words}`, 180, 70, 0.66, (c) => {
  c.fillStyle = '#3f8fe0';
  rounded(c, 3, 3, 174, 64, 32);
  c.fill();
  text(c, words, 90, 37, 34, '#fff', 150);
});

export const countLabel = (count, full) => sprite(`c${count}${full}`, 130, 64, 0.62, (c) => {
  c.fillStyle = full ? '#e0453a' : 'rgba(30,40,55,.82)';
  rounded(c, 2, 2, 126, 60, 30);
  c.fill();
  text(c, full ? '가득' : String(count), 65, 34, 38, '#fff', 110);
});

export const stockLabel = (want, count) => sprite(`s${theme.title}${want}${count}`, 160, 76, 0.7, (c) => {
  c.fillStyle = 'rgba(30,40,55,.82)';
  rounded(c, 2, 2, 156, 72, 36);
  c.fill();
  drawIcon(c, want, 52, 38, 52);
  text(c, String(count), 112, 40, 40, '#fff', 60);
});

// 떠오르는 글자 (+$40, 빨라요! 등). 쓰고 나면 버리므로 모아 두지 않는다
export function popup(value, color) {
  const material = new THREE.SpriteMaterial({ map: texture(384, 96, (c) => {
    c.font = '900 56px system-ui';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 14;
    c.strokeStyle = '#4a2a14';
    c.strokeText(t(value), 192, 50, 360);
    c.fillStyle = color;
    c.fillText(t(value), 192, 50, 360);
  }), depthTest: false, transparent: true });
  const result = new THREE.Sprite(material);
  result.scale.set(2.8, 0.7, 1);
  result.renderOrder = 12;
  return result;
}
