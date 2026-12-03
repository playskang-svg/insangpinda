// 태국 점성술(마하탁사, มหาทักษา): 태어난 요일의 별에서 시작해 여덟 자리를 차례로 놓는다. 화면과 서버가 같이 쓴다.
// 순서(탁사 순환): 해(일) → 달(월) → 화성(화) → 수성(수 낮) → 토성(토) → 목성(목) → 라후(수 밤) → 금성(금)
// 태국 전통에서는 하루가 아침 6시에 시작하고, 수요일 저녁 6시부터 목요일 아침 6시 전까지는 라후의 시간으로 본다.
export const PLANETS = [
  { key: 'sun', ko: '해', day: '일요일', num: 1, color: '빨강', hex: '#d9412f', trait: '자존심이 분명하고 앞에 서는 일을 두려워하지 않아요. 솔직하고 화끈한 대신 급해지기 쉬워요.' },
  { key: 'moon', ko: '달', day: '월요일', num: 2, color: '노랑', hex: '#e2b22c', trait: '다정하고 섬세해서 사람의 마음을 잘 읽어요. 분위기를 많이 타서 기분의 오르내림이 있는 편이에요.' },
  { key: 'mars', ko: '화성', day: '화요일', num: 3, color: '분홍', hex: '#e2779a', trait: '용감하고 추진력이 좋아 먼저 움직이는 사람이에요. 승부욕이 강해 성급해질 때가 있어요.' },
  { key: 'mercury', ko: '수성', day: '수요일 낮', num: 4, color: '초록', hex: '#3f9a5c', trait: '말솜씨와 재치가 있고 사람을 잘 사귀어요. 관심사가 많아 마음이 자주 바뀔 수 있어요.' },
  { key: 'saturn', ko: '토성', day: '토요일', num: 7, color: '보라', hex: '#7a4fa3', trait: '참을성과 책임감이 강하고 한번 맡은 일은 끝까지 해요. 걱정을 혼자 오래 안고 가는 면이 있어요.' },
  { key: 'jupiter', ko: '목성', day: '목요일', num: 5, color: '주황', hex: '#e2832c', trait: '배우고 가르치는 일을 좋아하고 도리를 중요하게 여겨요. 신중해서 결정에 시간이 걸리는 편이에요.' },
  { key: 'rahu', ko: '라후', day: '수요일 밤', num: 8, color: '회색(검정)', hex: '#5b5f6b', trait: '대담하고 독립적이며 자기만의 방식이 뚜렷해요. 새롭고 자극적인 것에 끌려 모험을 즐기는 편이에요.' },
  { key: 'venus', ko: '금성', day: '금요일', num: 6, color: '파랑', hex: '#3b7fc4', trait: '아름다운 것과 사람을 좋아하고 분위기를 부드럽게 만들어요. 즐거움에 돈과 시간을 쓰기 쉬워요.' },
];
export const SEATS = [
  { key: 'boriwan', ko: '보리완', th: 'บริวาร', mean: '곁의 사람들', text: '가족, 배우자, 동료, 따르는 사람처럼 내 곁을 지키는 사람들의 자리예요.' },
  { key: 'ayu', ko: '아유', th: 'อายุ', mean: '건강과 생활', text: '몸의 기운과 하루하루의 생활 리듬을 보는 자리예요.' },
  { key: 'det', ko: '뎃', th: 'เดช', mean: '힘과 명예', text: '권위, 추진력, 이름이 알려지는 힘의 자리예요. 이 별의 요일과 색은 밀어붙여야 할 때 힘이 돼요.' },
  { key: 'sri', ko: '시', th: 'ศรี', mean: '복과 재물', text: '복, 돈, 사람을 끄는 매력의 자리예요. 이 별의 요일과 색은 좋은 일을 시작할 때 쓰기 좋아요.' },
  { key: 'mula', ko: '물라', th: 'มูละ', mean: '뿌리와 재산', text: '집, 터전, 물려받거나 쌓아 둔 재산의 자리예요.' },
  { key: 'utsaha', ko: '웃사하', th: 'อุตสาหะ', mean: '일과 노력', text: '일, 근면, 꾸준히 해내는 힘의 자리예요.' },
  { key: 'montri', ko: '몬뜨리', th: 'มนตรี', mean: '도와주는 사람', text: '윗사람, 후원자, 어려울 때 손을 내밀어 주는 귀인의 자리예요.' },
  { key: 'kalakini', ko: '깔라끼니', th: 'กาลกิณี', mean: '피할 것', text: '일이 꼬이기 쉬운 자리예요. 이 별의 요일에는 큰 결정을 피하고, 이 색은 중요한 날에 쓰지 않는 편이 좋다고 봐요.' },
];

/** 양력 날짜와 시각(없으면 null) → 탁사 순환에서의 내 별 번호(0~7)와 안내 */
export function thaiIndex({ y, mo, d, h = null }) {
  const hasTime = Number.isInteger(h);
  let wd = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();   // 0 일 … 6 토
  const notes = [];
  if (hasTime && h < 6) { wd = (wd + 6) % 7; notes.push('아침 6시 전에 태어나 태국 전통 방식대로 전날 요일로 봤어요.'); }
  let rahu = false;
  if (wd === 3) {
    if (hasTime) rahu = h >= 18 || h < 6;
    else notes.push('수요일에 태어났어요. 낮(아침 6시~저녁 6시) 기준인 수성으로 봤고, 저녁 6시 이후에 태어났다면 라후로 봐요.');
  } else if (!hasTime) notes.push('태어난 시간을 몰라 달력의 요일로 봤어요. 아침 6시 전에 태어났다면 전날 요일로 봐요.');
  // 요일 → 순환 자리: 일0 월1 화2 수(낮)3 토4 목5 라후6 금7
  const byWd = [0, 1, 2, rahu ? 6 : 3, 5, 7, 4];
  return { index: byWd[wd], notes };
}

/** 내 별 번호(0~7) → 여덟 자리 */
export function thaiChart(index) {
  const i = ((index | 0) % 8 + 8) % 8;
  const seats = SEATS.map((s, k) => ({ ...s, planet: PLANETS[(i + k) % 8] }));
  const by = Object.fromEntries(seats.map(s => [s.key, s.planet]));
  return { me: PLANETS[i], seats, lucky: [by.det, by.sri], helper: by.montri, avoid: by.kalakini };
}

/** AI 에 보내는 사실 줄 */
export function thaiLines(index) {
  const c = thaiChart(index);
  return [`태어난 요일의 별: ${c.me.ko}(${c.me.day}), 상징 색 ${c.me.color}`,
    ...c.seats.map(s => `${s.ko}(${s.mean}) 자리: ${s.planet.ko}(${s.planet.day}, ${s.planet.color})`)];
}
