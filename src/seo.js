// 검색엔진용 주소: 해시(#/saju) 화면을 실제 주소(/saju)로도 열 수 있게 하고,
// 주소마다 제목·설명·대표 주소(canonical)·JSON-LD·SSR 본문(H1/H2/목록/관련글/푸터 5곳 링크)을 index.html 에 끼워 넣는다.
// 일주 60개·타로 카드 78장 데이터는 build.mjs 가 만든 seo.gen.js (요약본) 를 쓴다.
import gen from './seo.gen.js';

export const ORIGIN = 'https://insang.pinda.kr';
const BRAND = '인생핀다 사주';
const UPDATED = '2026-12-15';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const jsonScript = o => JSON.stringify(o).replace(/</g, '\\u003c');
const clampDesc = s => {
  const t = String(s || '').trim();
  if (t.length > 150) return t.slice(0, 147) + '...';
  return t;
};

// 핀다 사주·운세 패밀리 5곳 상호 링크
export const FAMILY = [
  ['saju', 'https://saju.pinda.kr/', '사주핀다AI', 'AI 사주 선생님 1:1 상담·심화 풀이'],
  ['palja', 'https://palja.pinda.kr/', '팔자핀다', '사주×MBTI 무료 풀이·2027 신년운세'],
  ['taro', 'https://taro.pinda.kr/', '타로핀다', '고민을 떠올리며 고르는 타로'],
  ['insang', 'https://insang.pinda.kr/', '인생핀다', '만세력·관상·대운표·오늘의 운세 앱'],
  ['fortune', 'https://fortune.pinda.kr/', '운세핀다', '어디서 볼지 고르는 운세 모음'],
];

// 오행별 관상·인상 연결 포인트 (인생핀다만의 차별화 관점: 일주 60개 → 관상·표정·삼정 연결)
const FACE_BY_EL = {
  목: {
    aura: '곧고 산뜻한 선이 살아 있어 첫인상이 맑고 단정한 편이에요.',
    parts: '이마(상정)가 시원하게 트여 보이거나 눈썹 결이 고르고 눈빛에 호기심이 담겨 있을 때 목 기운이 좋게 드러나요.',
    habit: '생각이 많아지면 미간에 힘이 들어가기 쉬우니, 아침에 거울을 보며 눈썹 사이를 풀어 주는 습관이 인상을 부드럽게 지켜 줘요.',
  },
  화: {
    aura: '표정 변화가 풍부하고 눈빛이 또렷해 주변 시선을 자연스럽게 모으는 인상이에요.',
    parts: '눈(중정)에 생기가 돌고 말할 때 입꼬리가 살아 있으면 화 기운의 밝은 복이 잘 열려요.',
    habit: '열정이 과해지면 말투와 표정이 급해 보일 수 있어, 한 박자 쉬고 웃는 여유가 신뢰감 있는 관상을 만들어요.',
  },
  토: {
    aura: '차분하고 무게감이 있어 처음 만나도 편안하게 기대고 싶어지는 인상이에요.',
    parts: '코와 광대(중정)가 안정적으로 자리 잡고 턱선(하정)이 둥글고 든든할수록 토 기운의 재물·신뢰 복이 잘 쌓여요.',
    habit: '고민을 속으로 삼킬 때 입매가 굳기 쉬우니, 가벼운 미소와 밝은 톤의 옷차림이 운의 순환을 도와줘요.',
  },
  금: {
    aura: '윤곽이 또렷하고 깔끔해 절제미와 신뢰감이 돋보이는 인상이에요.',
    parts: '콧날과 턱선이 단정하고 눈매가 맑고 흔들림 없을 때 금 기운의 결단력과 기준이 좋은 인상으로 이어져요.',
    habit: '집중할 때 무표정이 차갑게 비칠 수 있어, 대화 첫머리에 눈웃음을 살짝 더해 주면 대인운이 한결 부드러워져요.',
  },
  수: {
    aura: '부드럽고 깊은 눈빛을 지녀 상대의 마음을 편안하게 여는 인상이에요.',
    parts: '눈동자가 맑고 촉촉하며 입매와 하정(턱)이 유연할수록 수 기운의 지혜와 인복이 자연스럽게 따라와요.',
    habit: '피로가 쌓이면 안색이 어두워지기 쉬우므로, 충분한 수면과 밝은 시선 유지가 관상의 생기를 지키는 핵심이에요.',
  },
};

const HOME_FAQ = [
  ['인생핀다 사주는 회원가입 없이 무료로 볼 수 있나요?', '네. 생년월일만 입력하면 만세력, 60일주 캐릭터, 대운표, 오늘의 운세, 띠별 운세, 2027 토정비결, 오늘의 타로까지 가입 없이 무료로 바로 볼 수 있어요.'],
  ['사주 일주와 관상은 어떤 관계가 있나요?', '사주 일주는 태어난 날의 기질과 오행을, 관상은 그 기운이 얼굴 표정과 인상으로 드러난 흐름을 읽어요. 두 가지를 함께 보면 내 강점과 인상 관리 포인트를 입체적으로 알 수 있어요.'],
  ['태어난 시간을 몰라도 만세력을 볼 수 있나요?', '네. 태어난 시간을 몰라도 연주·월주·일주 세 기둥과 일간·일주 캐릭터, 오늘의 운세, 토정비결을 모두 무료로 확인할 수 있어요.'],
];

// 정적 화면: [주소, 제목(≤60자), 설명(80~150자), 본문 소개, 우선순위]
const STATIC = [
  ['/', '인생핀다 사주 | 무료 만세력·관상·60일주·오늘의 운세', '생일만 넣으면 내 일주 캐릭터와 만세력, 대운표가 무료로 나와요. 관상·손금 보는 법, 오늘의 운세, 띠별 운세, 2027 토정비결과 타로까지 한곳에서 보세요.', '생일 하나로 일주 캐릭터, 만세력, 대운표를 무료로 보고 관상·손금 가이드와 오늘의 운세, 타로, 2027 토정비결까지 한곳에서 확인하는 인생핀다 사주예요.', 1.0],
  ['/saju', '무료 사주 만세력·대운표 | 생일로 보는 일주 - 인생핀다', '양력 생년월일과 태어난 시간을 넣으면 사주 여덟 글자, 오행 분포, 10년 대운표와 60일주 캐릭터 풀이가 가입 없이 무료로 나와요. 시간을 몰라도 볼 수 있어요.', '양력 생일과 태어난 시간을 넣으면 연주·월주·일주·시주 네 기둥과 오행 분포, 10년 단위 대운표, 그리고 60일주 중 나를 닮은 캐릭터 풀이를 무료로 보여 줘요. 시간을 몰라도 세 기둥으로 볼 수 있어요.', 0.9],
  ['/saju/love', '사주 연애 스타일 무료 | 일주로 보는 연애·결혼 - 인생핀다', '내 일주로 연애할 때의 버릇, 끌리는 사람, 결혼과 배우자 자리를 무료로 읽어 봐요. 타고난 연애 성향과 오래가는 관계의 힌트를 생년월일만으로 확인해 보세요.', '일주(태어난 날의 간지)를 바탕으로 연애할 때 드러나는 성향, 잘 맞는 사람, 결혼과 배우자 자리를 풀어 줘요.', 0.8],
  ['/saju/job', '사주 직업 적성 무료 | 나에게 맞는 일 찾기 - 인생핀다', '내 일주와 오행 균형으로 어떤 일에서 힘이 나는지, 일하는 방식과 이직을 생각할 때 챙길 점을 무료로 알아보세요. 가입 없이 생일만으로 바로 결과를 확인해요.', '타고난 일주와 오행의 균형으로 어떤 일에서 힘이 나는지, 일하는 방식과 조심할 점을 정리해 줘요.', 0.8],
  ['/saju/money', '사주 재물운 무료 | 일주로 보는 돈 그릇과 흐름 - 인생핀다', '내 일주로 돈을 모으는 방식, 돈이 새기 쉬운 습관, 재물이 들어오는 흐름을 무료로 확인하세요. 타고난 재물 성향과 지키는 방법을 알기 쉽게 정리했어요.', '일주로 읽는 돈 그릇의 모양, 돈이 새기 쉬운 습관, 모으는 방법을 풀어 줘요.', 0.8],
  ['/saju/y2027', '2027년 정미년 사주 운세 무료 | 내 일주 흐름 - 인생핀다', '2027년 정미년(丁未年)의 기운이 내 일주와 만나면 어떤 한 해가 되는지 무료로 미리 살펴보세요. 생년월일만으로 새해 핵심 흐름과 조심할 점을 확인해요.', '2027년은 정미년(丁未年)이에요. 한 해의 간지가 내 일주와 만나 생기는 흐름을 무료로 미리 살펴봐요.', 0.8],
  ['/ohaeng', '오행 보완 무료 | 목·화·토·금·수 채우는 법 - 인생핀다', '사주 여덟 글자의 목·화·토·금·수 분포로 넘치는 기운과 모자란 기운, 일상에서 오행을 자연스럽게 채우는 습관과 인상 관리 팁까지 무료로 알려 드려요.', '사주 여덟 글자 속 목·화·토·금·수가 얼마나 있는지 세어 보고, 모자란 기운을 생활 속에서 채우는 방법을 알려 줘요.', 0.7],
  ['/today', '오늘의 운세 무료 | 오늘 일진과 내 일간 풀이 - 인생핀다', '매일 바뀌는 오늘의 일진(간지)과 내 일간이 만나 생기는 기운을 십신으로 읽고, 오늘 하면 좋은 일과 조심할 일을 회원가입 없이 매일 무료로 확인해 보세요.', '매일 바뀌는 오늘의 일진과 내 일간이 만나 만드는 기운을 십신으로 읽고, 오늘 하면 좋은 일과 조심할 일을 알려 줘요.', 0.9],
  ['/ddi', '띠별 오늘의 운세 무료 | 12띠 재물·애정·일 - 인생핀다', '쥐띠부터 돼지띠까지 열두 띠의 오늘 운세를 재물운, 애정운, 일운으로 나눠 매일 무료로 보여 드려요. 생일 입력 없이 내 띠만 눌러 하루 흐름을 확인하세요.', '쥐띠, 소띠, 호랑이띠, 토끼띠, 용띠, 뱀띠, 말띠, 양띠, 원숭이띠, 닭띠, 개띠, 돼지띠의 오늘 운세를 재물·애정·일로 나눠 보여 줘요.', 0.9],
  ['/tojeong', '2027 토정비결 무료 | 나의 괘와 열두 달 흐름 - 인생핀다', '생년월일로 2027년 정미년 토정비결 144괘를 뽑고 새해 총운과 열두 달의 흐름을 무료로 미리 보세요. 전통 신수 풀이로 한 해 계획을 차분히 세워 보세요.', '토정비결은 생년월일로 한 해의 괘를 뽑아 열두 달의 흐름을 읽는 전통 신수 풀이예요. 2027년 나의 괘를 무료로 뽑아 보세요.', 0.9],
  ['/match', '사주 궁합 무료 | 두 사람의 합과 충, 오행 어울림 - 인생핀다', '두 사람의 생년월일로 일주 궁합, 천간·지지 합과 충, 오행의 어울림을 무료로 보고 끌림과 갈등 지점, 서로 맞춰 갈 대화 방법까지 확인해 보세요.', '두 사람의 생일을 넣으면 일주끼리의 합과 충, 오행의 어울림으로 끌림과 갈등의 지점을 읽고 맞춰 갈 방법을 알려 줘요.', 0.8],
  ['/chars', '60갑자 일주 캐릭터·관상 인상 | 갑자~계해 - 인생핀다', '갑자일주부터 계해일주까지 60일주를 캐릭터 그림과 함께 타고난 성격, 관상·인상 특징, 강점과 조심할 점으로 알기 쉽게 정리했어요. 내 일주를 찾아보세요.', '사주의 일주 60가지를 캐릭터와 관상·인상 관점으로 정리했어요. 갑자일주부터 계해일주까지 성격, 인상 특징, 강점과 조심할 점을 읽어 보세요.', 0.8],
  ['/stems', '일간 10가지 성격과 인상 | 갑목부터 계수까지 - 인생핀다', '사주에서 나를 뜻하는 일간 10가지(갑을병정무기경신임계)의 성격, 오행 기운, 관상·인상 분위기를 한눈에 비교할 수 있게 알기 쉽게 정리했어요.', '일간은 사주에서 나 자신을 뜻해요. 갑목, 을목, 병화, 정화, 무토, 기토, 경금, 신금, 임수, 계수 열 가지의 성격과 인상 결을 정리했어요.', 0.7],
  ['/tarot', '무료 타로 | 연애·재회·재물·직업 고민 타로 - 인생핀다', '지금 고민을 고르고 78장 타로 카드를 뽑아 보세요. 오늘의 타로와 예/아니오 타로는 상세 풀이까지 무료이며 연애·재회·재물·이직 고민도 바로 볼 수 있어요.', '연애, 재회, 궁합, 재물, 직업, 시험, 인간관계 고민에 맞는 배열로 카드를 뽑아요. 오늘의 타로와 예/아니오 타로는 상세 풀이까지 무료예요.', 0.9],
  ['/tarot/today', '오늘의 타로 무료 | 하루 한 장 메시지 - 인생핀다', '카드를 섞고 한 장을 뒤집어 오늘의 메시지와 일상 운세 조언을 받아 보세요. 회원가입 없이 하루 한 장 오늘의 타로 상세 풀이까지 무료로 확인할 수 있어요.', '하루 한 장, 오늘의 타로 카드를 뽑아 오늘의 흐름과 조언을 읽어요. 상세 풀이까지 무료예요.', 0.8],
  ['/tarot/yesno', '예/아니오 타로 무료 | 한 장으로 보는 답 - 인생핀다', '결정이 망설여질 때 질문을 떠올리고 카드 한 장을 뽑아 보세요. 예와 아니오 중 어느 쪽으로 기우는지 이유와 조언까지 무료로 바로 알려 드려요.', '질문을 하나 떠올리고 카드 한 장을 뽑으면 예와 아니오 중 어느 쪽으로 기우는지, 그 이유와 함께 알려 줘요.', 0.8],
  ['/tarot/love', '연애 타로 | 새 인연의 시기와 조건 3장 - 인생핀다', '과거·현재·미래 세 장으로 연애 흐름과 새 인연이 다가오는 시기, 조건을 읽어 봐요. 회원가입 없이 한 줄 풀이는 무료로 바로 확인할 수 있어요.', '과거, 현재, 미래 세 장으로 연애의 흐름과 새 인연이 오는 시기, 조건을 읽어요.', 0.7],
  ['/tarot/reunion', '재회 타로 | 그 사람 속마음과 연락 타이밍 5장 - 인생핀다', '그 사람의 마음, 내 마음, 걸림돌, 다가올 흐름, 조언 다섯 장으로 재회 가능성과 다시 연락할 때, 놓아야 할 때의 기준을 차분히 읽어 봐요.', '그 사람의 마음과 내 마음, 걸림돌, 다가올 흐름, 조언 다섯 장으로 다시 연락할 때와 놓아야 할 때의 기준을 찾아요.', 0.7],
  ['/tarot/gunghap', '궁합 타로 | 나와 상대, 관계의 흐름 5장 - 인생핀다', '나, 상대, 두 사람을 잇는 연결, 관계의 흐름, 조언 다섯 장으로 우리 사이를 입체적으로 읽어 봐요. 썸·연인·배우자 관계 고민에 잘 맞아요.', '나와 상대, 두 사람을 잇는 것, 관계의 흐름, 조언 다섯 장으로 우리 사이를 읽어요.', 0.7],
  ['/tarot/money', '재물 타로 | 돈 흐름, 새는 곳, 기회 3장 - 인생핀다', '지금의 돈 흐름, 돈이 새는 곳, 다가올 기회 세 장으로 재물 고민을 무료로 점검해 봐요. 소비 습관과 금전 기회를 가볍게 돌아보는 데 도움이 돼요.', '지금의 돈 흐름과 새는 곳, 다가올 기회 세 장으로 재물 고민을 풀어요.', 0.7],
  ['/tarot/career', '직업·이직 타로 | 떠날 때와 남을 때 3장 - 인생핀다', '지금 자리, 떠났을 때, 남았을 때 세 장을 나란히 놓고 이직과 진로 고민을 비교해 봐요. 선택 앞에서 놓치기 쉬운 변수를 미리 점검할 수 있어요.', '지금 자리와 떠났을 때, 남았을 때 세 장을 나란히 놓고 이직 고민을 비교해요.', 0.7],
  ['/tarot/exam', '시험·합격 타로 | 준비 상태·변수·결과 3장 - 인생핀다', '준비 상태, 예상 변수, 결과 세 장으로 시험과 면접, 자격증 준비의 흐름을 읽어 봐요. 남은 기간에 집중해야 할 포인트를 정리하는 데 좋아요.', '준비 상태와 변수, 결과 세 장으로 시험과 면접의 흐름을 읽어요.', 0.6],
  ['/tarot/relation', '인간관계 타로 | 나·상대·조언 3장 - 인생핀다', '친구, 직장 동료, 가족 사이의 관계 고민을 나, 상대, 조언 세 장으로 풀어 봐요. 불편한 거리감을 줄이고 마음을 지키는 힌트를 얻어 보세요.', '친구, 직장, 가족과의 관계 고민을 나와 상대, 조언 세 장으로 풀어요.', 0.6],
  ['/tarot/mind', '내 마음 타로 | 지금 감정·걸림돌·조언 3장 - 인생핀다', '요즘 마음이 유독 지치거나 복잡할 때, 지금의 마음과 걸림돌, 조언 세 장으로 내 안의 감정을 차분히 들여다보고 정리해 보세요. 가입 없이 무료예요.', '지금의 마음과 걸림돌, 조언 세 장으로 요즘의 나를 들여다봐요.', 0.6],
  ['/tarot/life', '켈틱 크로스 타로 | 인생 고민 종합 10장 - 인생핀다', '열 장으로 펼치는 정통 켈틱 크로스 배열로 현재 상황, 걸림돌, 뿌리, 가까운 미래, 바람과 결과까지 인생의 큰 고민을 무료로 종합해서 읽어 봐요.', '켈틱 크로스 열 장 배열로 현재, 걸림돌, 뿌리, 가까운 미래, 바람과 결과까지 인생 고민을 종합해서 읽어요.', 0.6],
  ['/cards', '타로 카드 뜻 78장 | 정방향·역방향 풀이 사전 - 인생핀다', '메이저 22장과 마이너 56장, 타로 카드 78장의 정방향·역방향 뜻과 일상 운세·기운 흐름 연결 풀이까지 카드 이름으로 한곳에서 무료로 찾아보세요.', '메이저 아르카나 22장과 완드·컵·소드·펜타클 마이너 56장, 타로 카드 78장의 정방향·역방향 열쇠말과 풀이를 모았어요.', 0.8],
  ['/ziwei', '자미두수 무료 | 열두 궁에 펼친 내 명반 - 인생핀다', '생년월일과 태어난 시간으로 자미두수 명반을 세우고 열두 궁에 자리한 주성과 보조성, 재물·관계·일 같은 삶의 영역별 흐름을 회원가입 없이 무료로 확인해 보세요.', '자미두수는 태어난 때로 열두 궁에 별을 배치해 삶의 영역을 읽는 동양 점성술이에요. 내 명반을 무료로 세워 보세요.', 0.7],
  ['/thai', '태국 점성술 무료 | 태어난 요일의 별과 행운색 - 인생핀다', '태어난 요일로 보는 태국 점성술로 나를 지키는 수호 별과 타고난 성향, 일상에 힘을 더해 주는 행운의 색을 회원가입 없이 무료로 바로 확인해 보세요.', '태국 점성술은 태어난 요일의 별로 성향과 힘이 되는 색을 읽어요. 내 요일의 별을 무료로 확인해 보세요.', 0.6],
  ['/ask', '사주 상담 | 신통 도사에게 내 고민 묻기 - 인생핀다', '내 사주 여덟 글자를 바탕으로 연애, 재물, 직업, 시험 고민을 신통 도사에게 물어보세요. 회원가입 없이 처음 두 번은 무료로 답변을 받을 수 있어요.', '내 사주 여덟 글자를 바탕으로 연애, 재회, 재물, 직업, 시험 고민을 신통 도사에게 물어볼 수 있어요. 처음 두 번은 무료예요.', 0.7],
  ['/masters', '인생핀다 선생님들 | 사주·타로·토정비결 - 인생핀다', '사주, 타로, 토정비결, 자미두수 등 고민마다 맞는 인생핀다 풀이 선생님들을 소개해요. 말투와 잘 보는 분야를 비교하고 내 질문에 어울리는 선생님을 찾아보세요.', '고민마다 맞는 선생님이 풀어 줘요. 사주, 타로, 토정비결, 자미두수 선생님을 소개해요.', 0.5],
  ['/free', '무료 운세 모음 | 사주·관상·타로·토정비결 - 인생핀다', '인생핀다에서 회원가입 없이 무료로 볼 수 있는 만세력, 60일주 캐릭터, 관상·손금 가이드, 오늘의 운세, 띠별 운세, 토정비결, 타로를 한곳에 모았어요.', '만세력, 일주 캐릭터, 관상·손금 가이드, 오늘의 운세, 띠별 운세, 토정비결, 오늘의 타로까지 무료로 볼 수 있는 것을 모았어요.', 0.6],
  ['/terms', '이용약관 | 인생핀다 사주', '인생핀다 사주 서비스 이용약관입니다. 무료 사주·타로·운세 및 유료 이용권 사용 조건과 이용자 권리·의무를 안내합니다.', '인생핀다 사주 서비스 이용약관이에요.', 0.1],
  ['/privacy', '개인정보처리방침 | 인생핀다 사주', '인생핀다 사주 개인정보처리방침입니다. 무료 결과 비저장 원칙과 이용권 결제·로그인 시 처리되는 개인정보 항목 및 보관 기간을 안내합니다.', '인생핀다 사주 개인정보처리방침이에요.', 0.1],
  ['/refund', '환불 안내 | 인생핀다 사주', '인생핀다 사주 유료 이용권(부적) 환불 규정과 신청 방법 안내입니다. 미사용 이용권 청약철회 및 오류 환불 기준을 확인하세요.', '인생핀다 사주 이용권 환불 안내예요.', 0.1],
];

const NOINDEX_PAGES = new Set(['/me', '/shop', '/pay/done']);

// 화면별 함께 보면 좋은 곳
const LINKS = [
  ['/saju', '무료 만세력·대운표'], ['/guide/face', '관상 보는 법'], ['/guide/palm', '손금 보는 법'],
  ['/today', '오늘의 운세'], ['/ddi', '띠별 오늘의 운세'], ['/tojeong', '2027 토정비결'],
  ['/match', '사주 궁합'], ['/chars', '60일주·관상 캐릭터'], ['/tarot', '무료 타로'],
  ['/cards', '타로 카드 뜻 78장'], ['/ziwei', '자미두수'], ['/thai', '태국 점성술'],
];

const pageOf = new Map(STATIC.map(([path, title, desc, body, pri]) => [path, { path, title, desc, body, pri }]));

function homeBodyHtml() {
  const sampleChars = gen.chars.slice(0, 12);
  return `<p>생일 하나로 만세력·대운표·60일주 캐릭터를 무료로 보고, 관상·손금 가이드와 오늘의 운세, 띠별 운세, 2027 토정비결, 무료 타로까지 한곳에서 확인하는 <b>인생핀다 사주</b>예요.</p>
<h2>무료 사주 · 만세력 · 대운표</h2>
<p>양력 생년월일만으로 연주·월주·일주·시주 네 기둥과 오행 분포, 10년 대운표를 무료로 볼 수 있어요.</p>
<ul>
  <li><a href="/saju">무료 사주 만세력·대운표</a> · <a href="/ohaeng">오행 보완법</a> · <a href="/match">사주 궁합</a></li>
  <li><a href="/saju/love">사주 연애 스타일</a> · <a href="/saju/job">직업 적성</a> · <a href="/saju/money">재물운</a> · <a href="/saju/y2027">2027년 정미년 사주</a></li>
</ul>
<h2>관상·손금과 60갑자 일주 인상 연결</h2>
<p>타고난 일주의 오행 기운이 얼굴 인상(상정·중정·하정)과 표정에 어떻게 드러나는지 함께 읽어 보세요.</p>
<ul>
  <li><a href="/guide/face">관상 보는 법 (이마·눈·코·입 삼정)</a> · <a href="/guide/palm">손금 보는 법 (생명선·감정선·재물선)</a></li>
  <li><a href="/chars">60갑자 일주 캐릭터 전체 보기</a> · <a href="/stems">일간 10가지 성격과 인상</a></li>
  <li>대표 일주: ${sampleChars.map(c => `<a href="/ilju/${c.id}">${esc(c.ko)}일주</a>`).join(' · ')}</li>
</ul>
<h2>오늘의 운세 · 띠별 운세 · 2027 토정비결</h2>
<ul>
  <li><a href="/today">오늘의 운세 (일진 풀이)</a> · <a href="/ddi">12띠 오늘의 운세</a> · <a href="/tojeong">2027 토정비결 무료</a></li>
  <li><a href="/ziwei">자미두수 명반</a> · <a href="/thai">태국 점성술</a> · <a href="/ask">신통 도사 사주 상담</a></li>
</ul>
<h2>무료 타로 · 78장 카드 사전</h2>
<ul>
  <li><a href="/tarot">무료 타로 홈</a> · <a href="/tarot/today">오늘의 타로</a> · <a href="/tarot/yesno">예/아니오 타로</a> · <a href="/tarot/love">연애 타로</a></li>
  <li><a href="/cards">타로 카드 78장 뜻 사전</a> · <a href="/free">무료 운세 모아보기</a></li>
</ul>
<h2>자주 묻는 질문</h2>
${HOME_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`;
}

function charsBodyHtml() {
  return `<p>갑자일주부터 계해일주까지 60갑자 일주를 캐릭터와 관상·인상 관점으로 정리했어요. 내 일주를 눌러 성격, 오행 관상 특징, 강점과 조심할 점을 읽어 보세요.</p>
<h2>60갑자 일주 전체 목록</h2>
<p>${gen.chars.map(c => `<a href="/ilju/${c.id}">${esc(c.ko)}일주(${esc(c.ganji)})</a>`).join(' · ')}</p>
<h2>관상·손금과 함께 보기</h2>
<p><a href="/guide/face">관상 보는 법(삼정)</a> · <a href="/guide/palm">손금 보는 법(다섯 선)</a> · <a href="/stems">일간 10가지</a></p>`;
}

function cardsBodyHtml() {
  return `<p>메이저 아르카나 22장과 마이너 아르카나 56장, 타로 카드 78장의 정방향·역방향 뜻과 일상 운세 연결 풀이를 모았어요.</p>
<h2>타로 카드 78장 전체 목록</h2>
<p>${gen.cards.map(c => `<a href="/card/${c.id}">${esc(c.ko)}(${esc(c.en)})</a>`).join(' · ')}</p>`;
}

function iljuPage(slug) {
  const idx = gen.chars.findIndex(x => x.id === slug);
  if (idx < 0) return null;
  const c = gen.chars[idx];
  const face = FACE_BY_EL[c.element] || FACE_BY_EL['토'];
  const sameEl = gen.chars.filter(x => x.element === c.element && x.id !== c.id);
  const related = [
    gen.chars[(idx + 59) % gen.chars.length],
    gen.chars[(idx + 1) % gen.chars.length],
    ...sameEl.slice(0, 3),
  ].filter((x, i, a) => x && x.id !== c.id && a.findIndex(y => y.id === x.id) === i).slice(0, 5);

  const title = `${c.ko}일주(${c.ganji}) 성격과 관상 인상 | 인생핀다`;
  const desc = clampDesc(`${c.ko}일주(${c.ganji})는 ${c.element} 기운의 ${c.animal} 일주예요. ${c.oneLiner} 타고난 성격과 오행 관상·인상 특징, 강점과 조심할 점을 함께 정리했어요.`);
  const body = `<p><b>${esc(c.name)}</b> · ${esc(c.nickname)} (${esc(c.element)} 오행 · ${esc(c.animal)})</p>
<p>“${esc(c.oneLiner)}”</p>
<h2>관상으로 보는 ${esc(c.ko)}일주의 인상과 분위기</h2>
<p>${esc(c.ko)}일주는 <b>${esc(c.element)} 기운</b>이 중심에 놓여 있어, ${esc(face.aura)}</p>
<p>${esc(face.parts)} ${esc(face.habit)}</p>
<p>내 얼굴의 이마·눈·코·입 균형은 <a href="/guide/face">관상 보는 법(삼정)</a>에서, 손바닥 흐름은 <a href="/guide/palm">손금 보는 법</a>에서 함께 살펴볼 수 있어요.</p>
<h2>강점</h2><ul>${c.strengths.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
${c.cautions?.length ? `<h2>조심하면 좋은 점</h2><ul>${c.cautions.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
<h2>함께 보면 좋은 일주</h2>
<ul>${related.map(r => `<li><a href="/ilju/${r.id}">${esc(r.ko)}일주(${esc(r.ganji)}) · ${esc(r.name)}</a></li>`).join('')}</ul>
<p>사주 원국·MBTI 관점의 풀이는 <a href="https://palja.pinda.kr/ilju/${c.id}/" data-family="palja">팔자핀다 ${esc(c.ko)}일주 × MBTI</a>에서, AI 사주 상담은 <a href="https://saju.pinda.kr/ilju" data-family="saju">사주핀다AI 일주 도감</a>에서 비교해 볼 수 있어요.</p>`;
  return {
    path: `/ilju/${c.id}`, title, desc, h1: `${c.ko}일주 (${c.ganji}) 성격과 관상 인상`,
    html: body, pri: 0.7, image: `/img/t/${c.id}.webp`, kind: 'article',
    crumbs: [['/', '인생핀다 사주'], ['/chars', '60일주 캐릭터'], [`/ilju/${c.id}`, `${c.ko}일주`]],
  };
}

function cardPage(id) {
  const idx = gen.cards.findIndex(x => x.id === id);
  if (idx < 0) return null;
  const c = gen.cards[idx];
  const related = [1, 2, 3, 4].map(k => gen.cards[(idx + k) % gen.cards.length]);
  const side = (s, label) => s ? `<h2>${label} 뜻</h2><p>열쇠말: ${s.keywords.map(esc).join(', ')}</p><p>${esc(s.line)}</p>${(s.detail || []).map(p => `<p>${esc(p)}</p>`).join('')}${s.advice ? `<p>조언: ${esc(s.advice)}</p>` : ''}` : '';
  const title = `타로 ${c.ko} 카드(${c.en}) 뜻과 오늘의 흐름 | 인생핀다`;
  const desc = clampDesc(`${c.ko}(${c.en}) 타로 카드 정방향(${c.up.keywords.join('·')})${c.rev ? `·역방향(${c.rev.keywords.join('·')})` : ''} 뜻과 오늘의 운세·인상 기운 적용법을 정리했어요.`);
  const angle = `<h2>일상 운세·인상 기운으로 읽는 ${esc(c.ko)} 카드</h2>
<p>인생핀다에서는 ${esc(c.ko)} 카드를 단순한 길흉보다 오늘의 태도와 표정, 기운의 흐름으로 연결해 읽어요. 이 카드가 나왔다면 <a href="/today">오늘의 운세(일진)</a>와 <a href="/guide/face">관상 보는 법</a>을 함께 보며 오늘 챙길 마음가짐을 정리해 보세요.</p>`;
  const relHtml = `<h2>함께 보면 좋은 타로 카드</h2><ul>${related.map(r => `<li><a href="/card/${r.id}">${esc(r.ko)} 카드 (${esc(r.en)}) 뜻 보기</a></li>`).join('')}</ul>`;
  return {
    path: `/card/${c.id}`, title, desc, h1: `${c.ko} 카드 뜻 (${c.en})`,
    html: side(c.up, '정방향') + side(c.rev, '역방향') + angle + relHtml + `<p>이 카드로 고민을 직접 물어보고 싶다면 <a href="https://taro.pinda.kr/cards/${c.id}/" data-family="taro">타로핀다 ${esc(c.ko)} 카드 사전</a>이나 <a href="https://taro.pinda.kr/" data-family="taro">타로핀다</a>에서 카드를 뽑아 보세요.</p>`,
    pri: 0.6, image: `/deck/${c.id}.webp`, kind: 'article',
    crumbs: [['/', '인생핀다 사주'], ['/cards', '타로 카드 78장'], [`/card/${c.id}`, `${c.ko} 카드`]],
  };
}

export function pageFor(pathname) {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (NOINDEX_PAGES.has(p)) {
    return {
      path: p, title: `${p === '/me' ? '내 결과' : '이용권'} | ${BRAND}`,
      desc: '인생핀다 사주 내 결과 및 이용권 관리 화면입니다.',
      h1: p === '/me' ? '내 결과' : '이용권', html: '<p>로그인 또는 기기 저장 내역을 확인하는 화면이에요.</p>',
      pri: 0, noindex: true,
    };
  }
  if (pageOf.has(p)) {
    const s = pageOf.get(p);
    if (p === '/') return { ...s, h1: '인생핀다 — 무료 사주 만세력·관상·오늘의 운세', html: homeBodyHtml(), kind: 'home' };
    if (p === '/chars') return { ...s, h1: '60갑자 일주 캐릭터와 관상 인상', html: charsBodyHtml(), kind: 'collection', crumbs: [['/', '인생핀다 사주'], ['/chars', '60일주 캐릭터']] };
    if (p === '/cards') return { ...s, h1: '타로 카드 78장 뜻 사전', html: cardsBodyHtml(), kind: 'collection', crumbs: [['/', '인생핀다 사주'], ['/cards', '타로 카드 78장']] };
    const h1 = s.title.split(/ [|-] /)[0];
    const rel = LINKS.filter(([lp]) => lp !== p).slice(0, 5);
    const html = `<p>${esc(s.body)}</p><h2>함께 보면 좋은 무료 운세</h2><ul>${rel.map(([lp, l]) => `<li><a href="${lp}">${esc(l)}</a></li>`).join('')}</ul>`;
    return { ...s, h1, html, kind: 'article', crumbs: [['/', '인생핀다 사주'], [p, h1]] };
  }
  let m;
  if ((m = p.match(/^\/ilju\/([a-z]+)$/))) return iljuPage(m[1]);
  if ((m = p.match(/^\/card\/([a-z0-9-]+)$/))) return cardPage(m[1]);
  return null;
}

export function allPaths() {
  return [...STATIC.map(s => [s[0], s[4]]), ['/guide/palm', 0.7], ['/guide/face', 0.7], ...gen.chars.map(c => [`/ilju/${c.id}`, 0.7]), ...gen.cards.map(c => [`/card/${c.id}`, 0.6])];
}

export function sitemapXml(lastmod) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allPaths().filter(([, pri]) => pri > 0.1).map(([p, pri]) => `<url><loc>${ORIGIN}${p}</loc><lastmod>${typeof lastmod === 'function' ? lastmod(p) : lastmod}</lastmod><priority>${pri.toFixed(1)}</priority></url>`).join('\n')}\n</urlset>\n`;
}

const familyHtml = () => `<footer class="seo-fam" aria-label="핀다 사주 패밀리 5곳"><b>핀다 사주·운세 패밀리</b><ul>${FAMILY.map(([id, url, name, d]) =>
  id === 'insang'
    ? `<li><a href="${url}" aria-current="page">${name}</a> · ${d}</li>`
    : `<li><a href="${url}" data-family="${id}">${name}</a> · ${d}</li>`
).join('')}</ul></footer>`;

function ldFor(page, url, img) {
  if (page.noindex) return '';
  if (page.kind === 'home') {
    const graph = [
      {
        '@type': 'Organization', '@id': `${ORIGIN}/#org`, name: BRAND, url: `${ORIGIN}/`,
        logo: `${ORIGIN}/icons/icon.svg`,
        sameAs: ['https://saju.pinda.kr/', 'https://palja.pinda.kr/', 'https://taro.pinda.kr/', 'https://fortune.pinda.kr/', 'https://pinda.kr/'],
      },
      {
        '@type': 'WebSite', '@id': `${ORIGIN}/#site`, name: BRAND, alternateName: '핀다인생',
        url: `${ORIGIN}/`, inLanguage: 'ko-KR', description: page.desc, publisher: { '@id': `${ORIGIN}/#org` },
      },
      {
        '@type': 'WebApplication', '@id': `${ORIGIN}/#app`, name: BRAND, url: `${ORIGIN}/`,
        applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', inLanguage: 'ko',
        description: page.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
        publisher: { '@id': `${ORIGIN}/#org` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: HOME_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ];
    return `<script type="application/ld+json">${jsonScript({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
  }
  const graph = [
    {
      '@type': 'Article', headline: page.h1, description: page.desc, inLanguage: 'ko-KR',
      image: img, mainEntityOfPage: url, dateModified: gen.lastmod?.[url.slice(ORIGIN.length)] || UPDATED,
      author: { '@type': 'Organization', name: BRAND, url: `${ORIGIN}/` },
      publisher: { '@type': 'Organization', name: BRAND, url: `${ORIGIN}/` },
    },
  ];
  if (page.crumbs?.length) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: page.crumbs.map(([cp, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGIN + cp })),
    });
  }
  return `<script type="application/ld+json">${jsonScript({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
}

// index.html 에 끼워 넣기. 앱이 뜨면 #view 안의 소개 글은 화면으로 바뀐다.
export function inject(html, page) {
  const url = ORIGIN + page.path;
  const img = page.image ? ORIGIN + page.image : `${ORIGIN}/og.jpg`;
  const t = esc(page.title), d = esc(page.desc);
  const robots = page.noindex ? '<meta name="robots" content="noindex,follow">' : `<meta name="robots" content="index,follow">\n<link rel="canonical" href="${url}">`;
  const ld = ldFor(page, url, img);
  const head = `<title>${t}</title>\n<meta name="description" content="${d}">\n${robots}\n<meta property="og:type" content="${page.kind === 'article' ? 'article' : 'website'}">\n<meta property="og:site_name" content="${BRAND}">\n<meta property="og:title" content="${t}">\n<meta property="og:description" content="${d}">\n<meta property="og:url" content="${url}">\n<meta property="og:image" content="${img}">\n<meta name="twitter:card" content="summary_large_image">${ld ? '\n' + ld : ''}`;
  const intro = `<article class="seo-intro"><h1>${esc(page.h1)}</h1>${page.html}<p>${LINKS.filter(([p]) => p !== page.path).map(([p, l]) => `<a href="${p}">${l}</a>`).join(' · ')}</p>${familyHtml()}</article>`;
  return html
    .replace(/<!--SEO:HEAD-->[\s\S]*?<!--\/SEO:HEAD-->/, `<!--SEO:HEAD-->\n${head}\n<!--/SEO:HEAD-->`)
    .replace(/<!--SEO:BODY-->[\s\S]*?<!--\/SEO:BODY-->/, `<!--SEO:BODY-->${intro}<!--/SEO:BODY-->`);
}
