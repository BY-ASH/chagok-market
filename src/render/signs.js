// 글자와 그림을 그려 만드는 바닥 칸, 말풍선, 숫자 표
import * as THREE from '../../vendor/three/three.module.js';

const FISH = { fish: '#4f8fd0', cut: '#f29088', sea: '#c8463c', grill: '#d9822b', seagrill: '#a8361f' };

function drawIcon(c, type, x, y, s) {
  c.save();
  c.translate(x, y);
  c.setLineDash([]);
  if (type === 'wood') {
    c.fillStyle = '#8a5a3b';
    for (const dy of [-s * 0.18, s * 0.18]) c.fillRect(-s / 2, dy - s * 0.15, s, s * 0.3);
    c.fillStyle = '#e0b98a';
    for (const dy of [-s * 0.18, s * 0.18]) { c.beginPath(); c.arc(s / 2, dy, s * 0.15, 0, 7); c.fill(); }
  } else if (type === 'box') {
    c.fillStyle = '#b9854a';
    c.fillRect(-s / 2, -s * 0.3, s, s * 0.6);
    c.fillStyle = '#fff3d6';
    c.fillRect(-s * 0.1, -s * 0.3, s * 0.2, s * 0.6);
  } else if (type === 'money') {
    c.fillStyle = '#35b846';
    c.fillRect(-s / 2, -s * 0.28, s, s * 0.56);
    c.fillStyle = '#fff';
    c.font = `bold ${s * 0.45}px system-ui`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('$', 0, 1);
  } else if (type === 'trash') {
    c.fillStyle = '#66788c';
    c.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.6);
    c.fillRect(-s * 0.4, -s * 0.36, s * 0.8, s * 0.12);
  } else {
    c.fillStyle = FISH[type];
    c.beginPath();
    c.ellipse(s * 0.08, 0, s * 0.42, s * 0.24, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(-s * 0.28, 0);
    c.lineTo(-s * 0.55, -s * 0.22);
    c.lineTo(-s * 0.55, s * 0.22);
    c.fill();
    c.fillStyle = '#222';
    c.beginPath();
    c.arc(s * 0.3, -s * 0.05, s * 0.045, 0, 7);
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
  c.fillText(value, x, y, width);
}

function flat(map, size) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function floorMark(icon, word, size) {
  return flat(texture(160, 160, (c) => {
    c.fillStyle = 'rgba(255,255,255,.42)';
    c.strokeStyle = '#fff';
    c.lineWidth = 7;
    c.setLineDash([22, 13]);
    rounded(c, 6, 6, 148, 148, 30);
    c.fill();
    c.stroke();
    drawIcon(c, icon, 80, 62, 84);
    text(c, word, 80, 124, 34, '#4a2f1c', 130);
  }), size);
}

export function shopMark(name, price, size) {
  return flat(texture(256, 256, (c) => {
    c.fillStyle = 'rgba(28, 82, 52, .86)';
    c.strokeStyle = '#8dff9a';
    c.lineWidth = 12;
    c.setLineDash([34, 18]);
    rounded(c, 8, 8, 240, 240, 44);
    c.fill();
    c.stroke();
    text(c, name, 128, 96, 44, '#fff', 220);
    text(c, price, 128, 176, 62, '#b4ffb4', 220);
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

export const bubble = (want, qty, vip) => sprite(`b${want}${qty}${vip}`, 200, 120, 0.72, (c) => {
  c.fillStyle = vip ? '#ffe27a' : '#fff';
  c.strokeStyle = vip ? '#a66a00' : '#33404f';
  c.lineWidth = 6;
  rounded(c, 4, 4, 192, 92, 30);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(84, 95);
  c.lineTo(100, 117);
  c.lineTo(116, 95);
  c.fill();
  drawIcon(c, want === 'box' ? 'box' : 'grill', 56, 50, 62);
  text(c, `x${qty}`, 138, 52, 46, '#223', 100);
  if (vip) text(c, 'VIP', 56, 18, 22, '#a66a00');
});

export const countLabel = (count, full) => sprite(`c${count}${full}`, 130, 64, 0.62, (c) => {
  c.fillStyle = full ? '#e0453a' : 'rgba(30,40,55,.82)';
  rounded(c, 2, 2, 126, 60, 30);
  c.fill();
  text(c, full ? '가득' : String(count), 65, 34, 38, '#fff', 110);
});

export const stockLabel = (grill, box) => sprite(`s${grill},${box}`, 300, 76, 0.7, (c) => {
  c.fillStyle = 'rgba(30,40,55,.82)';
  rounded(c, 2, 2, 296, 72, 36);
  c.fill();
  drawIcon(c, 'grill', 52, 38, 52);
  text(c, String(grill), 112, 40, 40, '#fff', 60);
  drawIcon(c, 'box', 190, 38, 52);
  text(c, String(box), 250, 40, 40, '#fff', 60);
});
