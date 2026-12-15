// 브랜드·주소·상품·가격은 이 파일에만 둔다.
export const ASK_LIMIT = 2;          // 한 사람당 무료(서비스) 질문 수. 날이 바뀌어도 다시 채워지지 않는다
export const BRAND = { name: '인생핀다 사주', host: 'insang.pinda.kr', origin: 'https://insang.pinda.kr', ticket: '부적', cookies: { session: 'ip_sess' } };

// 이용권(부적) 상품. 도사 질문 1회 = 부적 1장. days = 유효기간(일). firstOnly = 첫 구매 한 번만.
export const PLANS = [
  { id: 'b1', label: '부적 1장', tickets: 1, price: 680, days: 365 },
  { id: 'b3', label: '부적 3장', tickets: 3, price: 1980, days: 365 },
  { id: 'first', label: '부적 5장 + 3장', tickets: 8, price: 2980, days: 365, firstOnly: true, tag: '첫 구매 혜택' },
  { id: 'b10', label: '부적 10장', tickets: 10, price: 4980, days: 365 },
  { id: 'pass7', label: '7일 자유 이용권 (부적 20장)', tickets: 20, price: 5980, days: 7, tag: '7일 동안 사용' },
];
export const planById = (id) => PLANS.find(p => p.id === id);
export const UNIT_PRICE = PLANS[0].price;   // 정가(환불 차감 기준)

// 화면용: 장당 값과 정가 대비 할인율(계산값 그대로)
export const planView = (p) => {
  const per = Math.round(p.price / p.tickets);
  return { id: p.id, label: p.label, tickets: p.tickets, price: p.price, days: p.days, firstOnly: !!p.firstOnly, tag: p.tag || '', per, off: Math.round((1 - p.price / (UNIT_PRICE * p.tickets)) * 100) };
};
