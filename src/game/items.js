// 물건 이름의 규칙. 'grill-r'은 빨간 grill, 'hotgrill'은 갓 구운 grill
export const baseOf = (item) => item.split('-')[0];
export const colorOf = (item) => item.split('-')[1];
// 'topgrill'은 특제(섞기·숙성). 갓 구움과 달리 식지 않는다
export const plain = (base) => base.replace('hot', '').replace('top', ''); // 보통 이름
export const isTop = (item) => item.startsWith('top');
export const isHot = (item) => item.startsWith('hot');
export const cool = (item) => item.replace('hot', '');
// 손님이 시키는 종류이자 짐 두 종류 제한의 묶음. 색과 갓 구움은 따지지 않는다
export const groupOf = (item) => { const base = plain(baseOf(item)); return base.startsWith('sea') && base !== 'sea' ? base.slice(3) : base; };
export const matches = (item, customer) => groupOf(item) === customer.want && (!customer.color || colorOf(item) === customer.color);
export const tint = (base, color) => (color ? `${base}-${color}` : base);
export const tinted = (stage, bases) => bases.flatMap((base) => (stage.colors ? stage.colors.map((c) => tint(base, c)) : [base]));
const ONE_SOURCE = [{ id: 'fishing', item: 'fish' }];
export const sourcesOf = (stage) => stage.sources ?? ONE_SOURCE;
export const COLOR_CAP = 40; // 색이 있는 판매대는 한 색이 이만큼까지
