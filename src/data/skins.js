// 내 캐릭터 스킨. look은 그리기(person)가 읽는다
export const SKINS = [
  { id: 'snow', name: '눈마을 주인', about: '방울 달린 빨간 후드', look: { coat: 0xe8504a, trim: 0x3fa7c9, pants: 0x5a4236, hair: 0x6b4128, style: 'bob', hat: 'hood', pom: 0xffffff, extra: ['belt', 'buttons'] } },
  { id: 'chef', name: '꼬마 요리사', about: '높은 모자와 앞치마', look: { coat: 0xfbf7ef, trim: 0xe0453a, pants: 0x3b4a63, hair: 0x3a2a20, style: 'short', hat: 'chef', extra: ['apron', 'buttons', 'scarf'] } },
  { id: 'sailor', name: '꼬마 선장', about: '줄무늬 옷과 선장 모자', look: { coat: 0x2f5fa8, trim: 0xffffff, pants: 0xf4efe4, hair: 0xd9a34a, style: 'short', hat: 'captain', extra: ['stripes', 'scarf'] } },
  { id: 'bear', name: '아기곰', about: '곰 귀 후드', look: { coat: 0xa5713f, trim: 0xf2d9ab, pants: 0x6b4a32, hair: 0x4a2f1e, style: 'bob', hat: 'bear', extra: ['belly'] } },
  { id: 'bunny', name: '눈토끼', about: '긴 귀가 쫑긋', look: { coat: 0xffd6e4, trim: 0xff7fa8, pants: 0xc86a8a, hair: 0x8a4a3a, style: 'tails', hat: 'bunny', extra: ['belly', 'ribbon'] } },
  { id: 'farmer', name: '밀짚 농부', about: '밀짚모자와 멜빵바지', look: { coat: 0xf2c14e, trim: 0x3f7fc0, pants: 0x3f6fa8, hair: 0xa85a2a, style: 'tails', hat: 'straw', extra: ['overalls'] } },
  { id: 'explorer', name: '탐험가', about: '고글과 큰 배낭', look: { coat: 0x5d8a4e, trim: 0xf2a03d, pants: 0x7a5a3a, hair: 0x2f2522, style: 'short', hat: 'goggles', extra: ['backpack', 'belt', 'buttons'] } },
  { id: 'boss', name: '멋쟁이 사장', about: '신사 모자와 나비넥타이', look: { coat: 0x4a3f6b, trim: 0xf2c14e, pants: 0x2f2a44, hair: 0x26201e, style: 'short', hat: 'tophat', extra: ['bowtie', 'buttons', 'mustache'] } },
];

export const readSkin = (id) => SKINS.find((skin) => skin.id === id) ?? SKINS[0];
