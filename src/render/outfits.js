// 손님과 직원의 차림
// 손님 다섯 가지 모습
export const LOOKS = [
  { coat: 0x4f9be0, trim: 0xffd35a, pants: 0x3b4a63, hair: 0x3a2a20, style: 'short', hat: 'beanie', extra: ['buttons'] },
  { coat: 0x6fbf7a, trim: 0xff8a6b, hair: 0xa85a2a, style: 'tails', extra: ['scarf'] },
  { coat: 0xa983d9, trim: 0x7fe0d0, hair: 0x26201e, style: 'bob', extra: ['ribbon'] },
  { coat: 0xf29ac0, trim: 0x6bb8ff, hair: 0xd9a34a, style: 'bob', hat: 'hood', extra: ['buttons'] },
  { coat: 0x8f9cad, trim: 0xf2874a, pants: 0x4a4038, hair: 0x6b6460, style: 'short', hat: 'cap', extra: ['belt', 'mustache'] },
];
export const VIP = { coat: 0xf2b632, trim: 0xc0392b, pants: 0x4a2f55, hair: 0x6b4128, style: 'bob', hat: 'crown', extra: ['scarf', 'buttons'] };
// 직원 옷 색
export const COATS = { fisher: 0x34b3a0, porter: 0xf2a03d, lumber: 0x7ea84a, clerk: 0x9d6fd1, clerk2: 0x5a86d8, cashier: 0x3d9e63 };
// 직원은 맡은 일에 따라 모자와 차림이 다르다
export const OUTFITS = {
  fisher: { trim: 0x2f6f66, hat: 'straw', extra: ['overalls'], pants: 0x2f6f66 },
  porter: { trim: 0x3f7fc0, hat: 'cap', extra: ['backpack', 'belt'] },
  lumber: { trim: 0xc0502f, hat: 'beanie', extra: ['belt', 'buttons'], pants: 0x5a4a32 },
  clerk: { trim: 0xf2c14e, hat: 'bandana', hair: 0x3a2a20, style: 'bob', extra: ['apron'] },
  clerk2: { trim: 0xff8a6b, hat: 'bandana', hair: 0xa85a2a, style: 'tails', extra: ['apron'] },
  cashier: { trim: 0xf2c14e, hat: 'tophat', extra: ['bowtie', 'belt'] },
};
