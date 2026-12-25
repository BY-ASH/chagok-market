// 꾸미기 색. 첫 번째가 기본
export const STYLES = {
  floor: { name: '바닥', colors: [0xffffff, 0xffd9c2, 0xcfe0ff, 0xd8f0cf] },
  fence: { name: '울타리', colors: [0xa7744c, 0xd9584c, 0x4f86c6, 0x5d9b68] },
  coat: { name: '내 옷', colors: [0xe8504a, 0x3f8fe0, 0x8a5ac8, 0x2faa7a] },
  sign: { name: '간판', colors: [0x8a5a35, 0xb4433a, 0x2f6aa8, 0x3d7a4a] },
};

export const readStyle = (saved) => Object.fromEntries(Object.entries(STYLES).map(([key, { colors }]) =>
  [key, Number.isInteger(saved?.[key]) && saved[key] >= 0 && saved[key] < colors.length ? saved[key] : 0]));
