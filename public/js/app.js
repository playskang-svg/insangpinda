(() => {
const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'insang.v1';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  set(p) { localStorage.setItem(KEY, JSON.stringify({ ...store.get(), ...p })); },
};
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 1800); };
const loaded = {};
const loadJs = src => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }));
const saju = async () => { await loadJs('/js/saju.js'); return globalThis.InsangSaju; };
const tarot = async () => { await loadJs('/js/tarot.js'); return globalThis.InsangTarot; };
const kst = () => { const d = new Date(Date.now() + 9 * 3600e3); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
const dstr = ({ y, mo, d }) => `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const md = t => {
  const out = []; let buf = [];
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const flush = () => { if (buf.length) { out.push('<p>' + buf.map(inl).join('<br>') + '</p>'); buf = []; } };
  for (const line of String(t).split('\n')) {
    if (/^## /.test(line)) { flush(); out.push('<h3>' + inl(line.slice(3)) + '</h3>'); }
    else if (/^> /.test(line)) { flush(); out.push('<blockquote>' + inl(line.slice(2)) + '</blockquote>'); }
    else if (!line.trim()) flush(); else buf.push(line);
  }
  flush(); return out.join('');
};
// 읽기 좋게: 문장마다 줄을 바꾸고 두 문장마다 문단을 나눈다
const sentences = t => String(t).replace(/([.?!…])\s+/g, '$1\n').split('\n').map(s => s.trim()).filter(Boolean);
const paras = (list, per = 2) => list.map(p => { const s = sentences(p), out = []; for (let i = 0; i < s.length; i += per) out.push('<p>' + s.slice(i, i + per).map(esc).join('<br>') + '</p>'); return '<div class="pg">' + out.join('') + '</div>'; }).join('');
const acc = t => { const parts = String(t).split(/^## /m); const intro = parts.shift(); return '<div class="card prose" style="padding-bottom:6px">' + md(intro.replace(/\n+$/, '')) + '</div>' + parts.map((p, i) => { const [h, ...r] = p.split('\n'); return '<details class="acc"' + (i === 0 ? ' open' : '') + '><summary>' + esc(h) + '</summary><div class="in prose">' + md(r.join('\n')) + '</div></details>'; }).join(''); };
const grad = p => `linear-gradient(135deg,${p?.main || '#2d3a6b'},${p?.accent || '#51407e'})`;
const FAM = `<nav class="fam" aria-label="운세핀다 패밀리"><b>운세핀다 패밀리</b><ul><li><a href="https://palja.pinda.kr/" data-family="palja">팔자핀다</a> <small>사주×MBTI 무료 풀이·2027 신년운세</small></li><li><a href="https://saju.pinda.kr/" data-family="saju">사주핀다AI</a> <small>AI 사주 선생님 1:1 상담·심화 풀이</small></li><li><a href="https://taro.pinda.kr/" data-family="taro">타로핀다</a> <small>고민을 떠올리며 고르는 타로</small></li><li><a href="https://fortune.pinda.kr/" data-family="fortune">운세핀다</a> <small>어디서 볼지 고르는 운세 모음</small></li></ul></nav>`;
const xlink = (href, fam, place, title, sub) => `<a class="xlink" href="${href}" data-family="${fam}" data-place="${place}"><span><b>${title}</b>${sub}</span><i>›</i></a>`;
const DISC = '<p class="disc">사주와 타로는 지금의 흐름을 돌아보는 참고용 해석이에요. 의료·법률·투자 같은 중요한 결정은 꼭 전문가와 상의해 주세요. 입력한 생일은 서버로 보내지 않고 이 기기에만 저장돼요.</p>' + FAM;

/* ---------- 오늘의 운세 글 (내 일간 기준 십성) ---------- */
const SIP = {
  비견: ['나와 같은 결의 기운', '동료와 속도를 맞추기 좋은 날이에요. 고집이 세지기 쉬우니 한 번만 상대 의견을 먼저 들어 보세요.'],
  겁재: ['경쟁심이 올라오는 기운', '비교하는 마음에 지출이나 내기가 늘기 쉬워요. 오늘은 큰 결제를 하루 미뤄 보세요.'],
  식신: ['표현하고 즐기는 기운', '만들기, 말하기, 정리하기에 힘이 붙는 날이에요. 미뤄 둔 글이나 기획을 한 줄이라도 시작해 보세요.'],
  상관: ['재치가 앞서는 기운', '말이 빠르고 직설적으로 나가기 쉬워요. 윗사람이나 가까운 사람에게는 한 박자 늦춰 말해 보세요.'],
  편재: ['사람과 돈이 움직이는 기운', '활동량이 늘고 기회가 스치는 날이에요. 크게 벌이기보다 가볍게 시도해 보는 쪽이 맞아요.'],
  정재: ['정리하고 챙기는 기운', '가계부, 일정, 서류를 점검하기 좋은 날이에요. 꾸준히 하던 일을 하나 마무리해 보세요.'],
  편관: ['압박과 변수의 기운', '예상 밖의 일이 끼어들 수 있어요. 할 일을 많이 잡지 말고 우선순위 하나만 지키세요.'],
  정관: ['규칙과 신뢰의 기운', '약속, 서류, 공식적인 자리에 좋은 날이에요. 시간 약속을 지키는 것만으로 점수를 따요.'],
  편인: ['생각이 깊어지는 기운', '혼자 몰입해 공부하거나 연구하기 좋아요. 중요한 결정은 내일로 넘겨도 늦지 않아요.'],
  정인: ['배움과 돌봄을 받는 기운', '쉬면서 채우는 날이에요. 도움을 청하면 의외로 쉽게 풀리고, 읽고 배우는 시간이 힘이 돼요.'],
};
const EL_TIP = {
  목: ['초록과 나무', '산책하며 스트레칭을 하면 막힌 기분이 풀려요.'], 화: ['붉은빛과 따뜻함', '따뜻한 차 한 잔과 가벼운 대화가 잘 맞아요.'],
  토: ['노란빛과 흙색', '정리정돈과 든든한 식사로 중심을 잡아 보세요.'], 금: ['흰색과 은빛', '불필요한 물건이나 연락을 하나 정리해 보세요.'], 수: ['남색과 검정', '물을 충분히 마시고 일찍 쉬면 컨디션이 돌아와요.'],
};

/* ---------- 라우터 ---------- */
const routes = [];
const route = (re, fn, tab) => routes.push({ re, fn, tab });
function go() {
  // 해시(#/saju)가 없으면 실제 주소(/saju, /ilju/gapja)를 첫 화면으로 쓴다(검색엔진용 주소)
  const h = location.hash.replace(/^#/, '') || location.pathname.replace(/(.)\/+$/, '$1') || '/';
  for (const r of routes) { const m = h.match(r.re); if (m) { document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === r.tab)); window.scrollTo(0, 0); view.innerHTML = '<p class="muted" style="text-align:center;padding:40px 0">불러오는 중…</p>'; r.fn(m).catch(e => { console.error(e); view.innerHTML = '<div class="empty">화면을 불러오지 못했어요.<br>잠시 뒤 다시 열어 주세요.</div>'; }); return; }
  }
  location.hash = '#/';
}
window.addEventListener('hashchange', go);
// 패밀리 사이트로 나가는 클릭 기록(GA4)
document.addEventListener('click', e => { const l = e.target.closest && e.target.closest('a[data-family]'); if (l && window.gtag) gtag('event', 'family_click', { to: l.dataset.family, from: 'insang', placement: l.dataset.place || (l.closest('.fam,.seo-fam') ? 'footer' : 'body') }); });

/* ---------- 질문 보기: 눌러서 고르면 입력 칸에 들어간다. 직접 고쳐 써도 된다 ---------- */
const sampleHtml = (list, id) => `<div class="samples" id="${id}">${list.map((q, i) => `<button type="button" class="sample" data-i="${i}">${esc(q)}</button>`).join('')}</div>`;
function bindSamples(boxId, inputId, list, onPick) {
  const box = $('#' + boxId), inp = $('#' + inputId); if (!box || !inp) return;
  box.onclick = e => { const b = e.target.closest('.sample'); if (!b) return; inp.value = list[+b.dataset.i]; [...box.children].forEach(x => x.classList.toggle('on', x === b)); if (onPick) onPick(+b.dataset.i); };
  inp.addEventListener('input', () => { const on = box.querySelector('.sample.on'); if (on && inp.value !== list[+on.dataset.i]) on.classList.remove('on'); });
}
// 타로 배열별 질문 보기
const GENRE_Q = {
  yesno: ['이번 주에 먼저 연락해도 될까요?', '지금 지원한 곳에서 좋은 소식이 올까요?', '이 물건, 지금 사도 괜찮을까요?', '그 사람도 나에게 마음이 있을까요?', '이번 달 안에 결정을 내려도 될까요?'],
  love: ['새로운 인연은 언제쯤 올까요?', '썸 타는 그 사람과 사귀게 될까요?', '지금 만나는 사람과 오래 갈 수 있을까요?', '먼저 고백해도 괜찮은 때일까요?', '내 연애가 자꾸 같은 데서 끝나는 이유가 뭘까요?'],
  reunion: ['그 사람은 지금 나를 어떻게 생각할까요?', '헤어진 그 사람에게 다시 연락해도 될까요?', '그 사람도 나를 그리워하고 있을까요?', '다시 만난다면 이번엔 달라질 수 있을까요?', '이제 그만 놓아야 할까요?'],
  gunghap: ['우리 두 사람, 잘 맞는 사이일까요?', '자꾸 같은 일로 싸우는 이유가 뭘까요?', '이 사람과 결혼을 생각해도 괜찮을까요?', '서로에게 지금 필요한 게 무엇일까요?'],
  money: ['요즘 돈이 왜 이렇게 안 모일까요?', '올해 남은 기간 재물 흐름은 어떤가요?', '지금 큰돈을 써도 괜찮을까요?', '부업을 시작해도 될까요?', '빌려준 돈을 돌려받을 수 있을까요?'],
  career: ['지금 회사를 옮겨도 될까요?', '이 일을 계속하는 게 맞을까요?', '새로 시작하려는 일이 잘 풀릴까요?', '지금 자리에서 인정받으려면 무엇이 필요할까요?', '내 사업을 시작해도 될까요?'],
  exam: ['준비 중인 시험, 이번에 붙을 수 있을까요?', '면접 결과가 좋게 나올까요?', '지금 공부 방법을 바꿔야 할까요?', '한 번 더 도전해도 될까요?'],
  relation: ['그 친구와 다시 가까워질 수 있을까요?', '직장 상사와의 갈등, 어떻게 풀어야 할까요?', '가족과 자꾸 부딪히는데 어떻게 하면 좋을까요?', '이 사람을 믿어도 될까요?', '먼저 사과하는 게 맞을까요?'],
  mind: ['요즘 왜 이렇게 마음이 불안할까요?', '지금 내가 놓치고 있는 게 뭘까요?', '쉬어도 될까요, 더 달려야 할까요?', '자꾸 미루는 이 일, 어떻게 시작하면 좋을까요?'],
  life: ['앞으로 나는 어떤 방향으로 가야 할까요?', '지금 내 삶에서 가장 먼저 풀어야 할 것은 무엇일까요?', '올해 남은 시간, 무엇에 집중해야 할까요?', '오래 고민해 온 결정을 이제 내려도 될까요?'],
};
// 도사 상담 주제별 질문 보기
const ASK_Q = {
  love: ['나와 잘 맞는 사람은 어떤 사람일까요?', '연애할 때 제가 조심해야 할 버릇이 있을까요?', '좋아하는 사람에게 어떻게 다가가면 좋을까요?', '지금 대운에서 연애는 어떤 흐름인가요?'],
  reunion: ['헤어진 사람이 자꾸 떠오르는데 어떻게 해야 할까요?', '다시 연락하기 전에 제가 먼저 살펴야 할 것은 뭘까요?', '그 사람과 저는 왜 자꾸 어긋났을까요?', '마음을 정리하려면 무엇부터 하면 좋을까요?'],
  money: ['제 사주는 돈을 어떻게 모으는 편이 맞을까요?', '돈이 자꾸 새는 이유가 제 성향에 있을까요?', '지금 대운에서 재물 흐름은 어떤가요?', '부업을 시작해도 괜찮을까요?'],
  career: ['제 사주에 맞는 일은 어떤 쪽일까요?', '지금 이직을 생각해도 되는 흐름인가요?', '직장에서 사람 때문에 힘든데 어떻게 하면 좋을까요?', '제 사업을 해도 되는 성향일까요?'],
  exam: ['시험 준비를 계속해도 될까요?', '공부가 손에 안 잡힐 때 저에게 맞는 방법이 있을까요?', '합격을 위해 지금 가장 신경 써야 할 것은 뭘까요?', '면접에서 제 어떤 면을 살리면 좋을까요?'],
  life: ['요즘 왜 이렇게 지치는지 모르겠어요.', '제 타고난 강점을 어떻게 살리면 좋을까요?', '큰 결정을 앞두고 있는데 마음을 어떻게 정하면 좋을까요?', '올해 남은 한 달, 무엇에 집중하면 좋을까요?'],
};
// 자미두수·태국 점성술의 "함께 보고 싶은 이야기" 보기
const STORY_Q = {
  ziwei: ['내년에 이직을 생각하고 있어요. 지금 흐름이 어떤지 궁금해요.', '돈을 어떻게 모으고 써야 할지 알고 싶어요.', '연애와 결혼 쪽이 궁금해요.', '제 일을 직접 시작해도 될지 고민이에요.', '부모님, 가족과의 관계가 마음에 걸려요.', '앞으로 10년, 무엇에 힘써야 할까요?'],
  thai: ['중요한 계약 날을 고르고 있어요.', '면접이나 발표 날, 어떤 색 옷이 좋을까요?', '올해 돈 관리를 어떻게 하면 좋을까요?', '새로운 일을 시작하기 좋은 요일이 궁금해요.', '사람 사이에서 자꾸 꼬이는 일이 있어요.', '연애운을 살리려면 무엇을 하면 좋을까요?'],
};
// 사주: 무엇이 궁금한지 고르기, 그리고 내 사주로 도사에게 물어볼 질문 보기
const SAJU_WANT = [['', '타고난 성격'], ['#/saju/love', '연애 스타일'], ['#/saju/job', '직업과 적성'], ['#/saju/money', '재물운'], ['#/saju/y2027', '2027년 운세'], ['#/ohaeng', '오행 보완']];
const SAJU_ASK = [['career', '제 사주에 맞는 일은 어떤 쪽일까요?'], ['money', '제 사주는 돈을 어떻게 모으는 편이 맞을까요?'], ['love', '나와 잘 맞는 사람은 어떤 사람일까요?'], ['life', '제 타고난 강점을 어떻게 살리면 좋을까요?'], ['life', '지금 대운에서 가장 신경 써야 할 것은 뭘까요?'], ['life', '요즘 왜 이렇게 지치는지 모르겠어요.']];
const askWith = (topic, q) => { sessionStorage.setItem('insang.askq', JSON.stringify({ topic, q })); location.hash = '#/ask'; };

/* ---------- 홈 ---------- */
const TG = { today: ['☀️', '하루 한 장'], yesno: ['❔', '한 장으로 답 듣기'], love: ['💗', '과거·현재·미래'], reunion: ['🌙', '그 사람 마음'], gunghap: ['💞', '두 사람의 흐름'], money: ['🪙', '돈의 흐름과 기회'], career: ['💼', '떠날까 남을까'], exam: ['📖', '준비와 변수'], life: ['🔮', '켈틱 크로스 10장'], relation: ['🤝', '나·상대·조언'], mind: ['🫧', '지금 마음·걸림돌·조언'] };
/* ---------- 봐 주는 이들: 누가 어떤 방법으로 무엇을 보는지 ---------- */
const MASTERS = [
  { id: 'dosa', img: '/img/dosa.webp', bg: '#dfe8fb', name: '신통 도사', role: '고민 상담',
    method: '사주 여덟 글자와 오늘의 일진을 함께 놓고 지금 고민을 짚어요.',
    principle: '타고난 명식은 바탕이고 오늘의 기운은 날씨예요. 바탕과 날씨가 만나는 자리에서 지금 할 수 있는 일을 찾아요.',
    energy: '일간의 오행, 오행의 많고 적음, 지금 대운, 오늘의 일진', good: '어디서부터 풀어야 할지 모르겠는 고민',
    links: [['#/ask', '도사에게 고민 묻기']] },
  { id: 'myeong', img: '/img/m-myeong.webp', bg: '#d9efe9', name: '명 박사', role: '사주 명리학',
    method: '태어난 해·달·날·시를 네 기둥 여덟 글자로 세워 타고난 결을 읽어요.',
    principle: '여덟 글자를 음양과 오행(목·화·토·금·수)으로 나누고, 태어난 날의 천간인 일간을 ‘나’로 삼아요. 나머지 글자가 나를 돕는지, 내가 쓰는지, 나를 누르는지를 열 가지 관계(십성)로 읽어요.',
    energy: '오행의 균형과 치우침, 일주의 성격, 10년마다 바뀌는 대운, 해마다 들어오는 세운', good: '타고난 성향, 직업 적성, 재물과 연애 스타일',
    links: [['#/saju', '내 사주 보기'], ['#/saju/love', '연애 스타일'], ['#/saju/job', '직업 적성'], ['#/saju/money', '재물운'], ['#/saju/y2027', '2027년 운세'], ['#/ohaeng', '오행 보완'], ['#/chars', '일주 60캐릭터'], ['#/stems', '일간 10가지']] },
  { id: 'tojeong', img: '/img/m-tojeong.webp', bg: '#ece6d6', name: '토정 선생', role: '토정비결',
    method: '나이와 태어난 달·날의 수로 세 개의 괘를 지어 한 해 열두 달을 읽어요.',
    principle: '세는 나이에 그해의 태세수를, 태어난 달의 날수에 월건수를, 태어난 날에 일진수를 더해요. 이를 8, 6, 3으로 나눈 나머지가 상괘·중괘·하괘가 되고, 세 괘가 모여 144괘 가운데 하나가 정해져요.',
    energy: '상괘는 한 해의 큰 바탕, 중괘는 달의 흐름, 하괘는 날의 결', good: '새해 계획, 달마다 힘쓸 일과 조심할 일',
    links: [['#/tojeong', '토정비결 보기']] },
  { id: 'byeol', img: '/img/m-byeol.webp', bg: '#dcdcf5', name: '별님', role: '타로 점술가',
    method: '78장의 카드에서 고른 카드의 그림과 자리로 지금 마음과 흐름을 읽어요.',
    principle: '타로는 메이저 22장과 마이너 56장으로 이루어져요. 같은 카드라도 놓인 자리(과거·현재·미래, 걸림돌, 조언)와 방향(정·역)에 따라 뜻이 달라져요. 손이 고른 카드에 지금 마음이 비친다고 봐요.',
    energy: '지금 마음의 상태, 가까운 흐름, 선택의 갈림길', good: '연애와 속마음, 이직, 당장 정해야 하는 일',
    links: [['#/tarot', '타로 보기'], ['#/tarot/today', '오늘의 타로'], ['#/cards', '카드 뜻 사전']] },
  { id: 'jami', img: '/img/m-jami.webp', bg: '#ecdff5', name: '자미 아씨', role: '자미두수',
    method: '음력 생일과 태어난 시로 열두 궁을 세우고 별을 놓아 삶의 영역별로 읽어요.',
    principle: '명궁을 먼저 세우고 자미성을 비롯한 열네 주성을 열두 궁(명궁, 재백궁, 관록궁, 부처궁 등)에 놓아요. 어느 궁에 어떤 별이 얼마나 밝게 앉았는지, 태어난 해가 만든 네 가지 변화(사화)가 어디에 붙었는지를 봐요.',
    energy: '궁마다 앉은 별의 밝기, 화록·화권·화과·화기, 10년 단위 대한', good: '일·돈·배우자처럼 영역을 나눠 보고 싶을 때',
    links: [['#/ziwei', '자미두수 명반 보기']] },
  { id: 'taksa', img: '/img/m-taksa.webp', bg: '#f6ead0', name: '탁사 점성가', role: '태국 점성술',
    method: '태어난 요일의 별에서 시작해 여덟 자리를 놓는 태국 전통 마하탁사로 읽어요.',
    principle: '해·달·화성·수성·토성·목성·라후·금성 여덟 별이 정해진 순서로 돌아요. 내가 태어난 요일의 별을 첫 자리에 놓으면 힘(뎃), 복(시), 도와주는 사람(몬뜨리), 피할 것(깔라끼니) 자리의 별이 정해져요.',
    energy: '요일마다 흐르는 별의 기운, 나에게 힘이 되는 색과 요일, 피하면 좋은 색과 요일', good: '중요한 날을 고르거나 옷 색을 정할 때',
    links: [['#/thai', '태국 점성술 보기']] },
  { id: 'iljin', img: '/img/m-iljin.webp', bg: '#fde6d8', name: '일진 동자', role: '오늘의 운세',
    method: '오늘의 간지(일진)와 내 일간, 내 띠가 만나는 모양으로 하루를 읽어요.',
    principle: '날마다 간지가 하나씩 돌아와요. 오늘의 천간이 내 일간에게 어떤 십성인지, 오늘의 지지가 내 띠와 합하는지 부딪히는지(합·충)를 봐요.',
    energy: '오늘 하루의 기운, 띠와 일진의 합과 충, 오행의 상생과 상극', good: '오늘 하루의 컨디션과 조심할 일',
    links: [['#/today', '오늘의 운세'], ['#/ddi', '띠별 오늘의 운세']] },
  { id: 'wolha', img: '/img/m-wolha.webp', bg: '#f8dcdc', name: '월하 할멈', role: '궁합',
    method: '두 사람의 일주를 나란히 놓고 끌림과 부딪힘을 읽어요.',
    principle: '두 일간이 합하는지(천간합), 두 일지가 합하는지 부딪히는지(육합·충)를 보고, 일간의 오행이 서로 살리는지 다듬는지를 더해요. 좋고 나쁨을 가르지 않고 맞춰 갈 방법을 찾아요.',
    energy: '천간합과 지지합의 끌림, 충의 긴장, 오행의 상생과 상극', good: '연인, 부부, 가족, 동료와의 사이',
    links: [['#/match', '궁합 보기']] },
];
const masterById = id => MASTERS.find(m => m.id === id);
// 화면 맨 위의 "누가 봐 주는지" 띠
const masterBar = id => { const m = masterById(id); return `<a class="mbar" href="#/master/${m.id}" style="--mb:${m.bg}"><img src="${m.img}" alt=""><span><b>${m.name}</b><small>${m.role} · 어떻게 보는지 알아보기</small></span><i>›</i></a>`; };

/* ---------- 홈의 주제 카드 ---------- */
// m: 봐 주는 이(그림이 캐릭터), i: 그림 주소, pill: 값 표시(없으면 무료)
const TOPICS = [
  { c: ['인기', '운세'], t: '2027 토정비결', d: '나의 괘와 새해 열두 달의 흐름', h: '#/tojeong', m: 'tojeong' },
  { c: ['인기', '사주'], t: '내 일주 캐릭터', d: '생일로 찾는 타고난 기질과 만세력', h: '#/saju', i: '/img/ilju/gyeongjin.webp' },
  { c: ['인기', '사주', '연애'], t: '내 연애 스타일', d: '일주로 읽는 연애와 결혼, 배우자 자리', h: '#/saju/love', i: '/img/ilju/jeongmyo.webp' },
  { c: ['인기', '타로', '연애'], t: '재회·속마음', d: '다시 연락할 때와 놓아야 할 때의 기준', h: '#/tarot/reunion', i: '/deck/m18-moon.webp', pill: '부적 1장' },
  { c: ['인기', '운세'], t: '띠별 오늘의 운세', d: '열두 띠의 오늘 재물·애정·일', h: '#/ddi', m: 'iljin' },
  { c: ['인기', '사주', '돈/일'], t: '내 재물운', d: '일주로 보는 돈 그릇과 새는 곳', h: '#/saju/money', i: '/img/ilju/muo.webp' },
  { c: ['사주', '돈/일'], t: '직업과 적성', d: '어떤 일에서 힘이 나는 사람인지', h: '#/saju/job', i: '/img/ilju/gyeongo.webp' },
  { c: ['사주', '운세'], t: '2027년 운세', d: '정미년이 내 일주에 들어오는 모양', h: '#/saju/y2027', i: '/img/ilju/jeongmi.webp' },
  { c: ['사주'], t: '사주핀다 AI', d: 'AI 사주 선생님이 풀어 주는 더 깊은 사주 풀이', h: 'https://saju.pinda.kr/?utm_source=insang&utm_medium=referral&utm_campaign=saju_card', i: '/img/ilju/byeongin.webp', pill: '바로가기 ↗', ext: 1 },
  { c: ['사주'], t: '오행 보완', d: '많은 기운과 모자란 기운, 채우는 법', h: '#/ohaeng', m: 'myeong' },
  { c: ['사주'], t: '일주 60캐릭터', d: '갑자부터 계해까지 이름과 이야기', h: '#/chars', i: '/img/ilju/gapja.webp' },
  { c: ['사주'], t: '일간 10가지', d: '갑목부터 계수까지, 사주에서의 나', h: '#/stems', i: '/img/ilju/eulchuk.webp' },
  { c: ['운세'], t: '오늘의 운세', d: '오늘의 일진과 내 일간이 만나면', h: '#/today', i: '/img/ilju/gimyo.webp' },
  { c: ['운세'], t: '자미두수', d: '열두 궁에 펼친 내 별자리', h: '#/ziwei', m: 'jami' },
  { c: ['운세'], t: '태국 점성술', d: '태어난 요일의 별과 힘이 되는 색', h: '#/thai', m: 'taksa' },
  { c: ['연애'], t: '궁합', d: '두 사람의 끌림과 갈등, 맞춰 갈 방법', h: '#/match', m: 'wolha' },
  { c: ['타로', '연애'], t: '새 연애의 시작', d: '싱글인 지금, 만남의 시기와 인연의 조건', h: '#/tarot/love', i: '/deck/cups-02.webp', pill: '부적 1장' },
  { c: ['타로', '연애'], t: '우리 사이 타로', d: '나와 상대, 관계의 흐름 5장', h: '#/tarot/gunghap', i: '/deck/m06-lovers.webp', pill: '부적 1장' },
  { c: ['타로', '돈/일'], t: '직업·이직 타로', d: '떠날까 남을까, 지금 자리의 흐름', h: '#/tarot/career', i: '/deck/m07-chariot.webp', pill: '부적 1장' },
  { c: ['타로', '돈/일'], t: '재물 타로', d: '지금 돈의 흐름과 새는 곳, 들어올 기회', h: '#/tarot/money', i: '/deck/pentacles-01.webp', pill: '부적 1장' },
  { c: ['타로', '돈/일'], t: '시험·합격 타로', d: '준비 상태와 변수, 결과의 방향', h: '#/tarot/exam', i: '/deck/m09-hermit.webp', pill: '부적 1장' },
  { c: ['타로'], t: '내 마음 들여다보기', d: '지금 마음과 걸림돌, 조언 3장', h: '#/tarot/mind', i: '/deck/m02-high-priestess.webp', pill: '부적 1장' },
  { c: ['타로'], t: '인간관계 타로', d: '나와 상대, 풀어 갈 조언 3장', h: '#/tarot/relation', i: '/deck/cups-03.webp', pill: '부적 1장' },
  { c: ['타로'], t: '오늘의 타로 한 장', d: '하루 한 번 별님이 건네는 말', h: '#/tarot/today', m: 'byeol' },
  { c: ['타로'], t: '예 / 아니오', d: '한 장으로 가볍게 답 듣기', h: '#/tarot/yesno', i: '/deck/m00-fool.webp' },
  { c: ['타로'], t: '인생 고민 종합', d: '켈틱 크로스 10장으로 길게 보기', h: '#/tarot/life', i: '/deck/m21-world.webp', pill: '부적 1장' },
];
const TCATS = ['인기', '사주', '운세', '타로', '연애', '돈/일'];
const topicCard = x => { const m = x.m && masterById(x.m); return `<a class="tcard" href="${x.h}"${x.ext ? ' target="_blank" rel="noopener"' : ''}><div class="ti ${m ? 'tm' : ''}" ${m ? `style="background:${m.bg}"` : ''}><img src="${m ? m.img : x.i}" alt="" loading="lazy"><span class="pill">${x.pill || '무료'}</span></div><b>${x.t}</b><p>${x.d}</p></a>`; };
const topicBox = cat => `<div class="tchips">${TCATS.map(c => `<button class="tchip ${c === cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div><div class="tgrid">${TOPICS.filter(x => x.c.includes(cat)).slice(0, 6).map(topicCard).join('')}</div>`;
const bindTopics = box => { box.onclick = e => { const b = e.target.closest('.tchip'); if (!b) return; box.innerHTML = topicBox(b.dataset.c); }; };
const sec = (t, more) => `<div class="sec"><h2>${t}</h2>${more ? `<a href="${more[0]}">${more[1]} ›</a>` : ''}</div>`;
const FREE = [
  ['도사에게 고민 묻기', '고민을 적고 주제를 고르면 타로로 짚어 드려요', '#/ask'],
  ['내 일주는 어떤 캐릭터일까?', '생일로 60캐릭터 중 나를 닮은 이야기를 찾아봐요', '#/saju'],
  ['오늘의 타로 한 장', '하루 한 번 무료로 뒤집어 봐요', '#/tarot/today'],
  ['오늘의 운세', '오늘의 일진과 내 일간으로 보는 하루 흐름', '#/today'],
  ['내 명식과 대운표', '생일로 여덟 글자와 10년 흐름표를 확인해요', '#/saju'],
  ['우리 궁합', '두 사람의 일주로 합과 충을 읽어요', '#/match'],
  ['타로 78장 카드 뜻', '정방향과 역방향 열쇠말을 한눈에 봐요', '#/cards'],
  ['2027 토정비결', '나의 괘와 총운 앞부분을 무료로 봐요', '#/tojeong'],
  ['띠별 오늘의 운세', '열두 띠의 오늘 재물·애정·일', '#/ddi'],
  ['내 연애 스타일', '일주로 읽는 연애와 배우자 자리', '#/saju/love'],
  ['자미두수 명반', '태어난 시간으로 열두 궁의 별을 펼쳐 봐요', '#/ziwei'],
  ['태국 점성술', '태어난 요일의 별과 힘이 되는 요일·색', '#/thai'],
];
const GUIDE = [
  ['생년월일로 내 일주 찾기', '#/saju'], ['갑목부터 계수까지 일간 10가지', '#/stems'], ['두 일주의 궁합 찾아보기', '#/match'],
  ['일주 60캐릭터 모아 보기', '#/chars'], ['오늘의 일진과 띠 확인하기', '#/today'], ['내 대운표로 10년 흐름 보기', '#/saju'],
  ['타로 78장 카드 뜻 사전', '#/cards'], ['예/아니오 타로 한 장 뽑기', '#/tarot/yesno'], ['켈틱 크로스 10장으로 길게 보기', '#/tarot/life'],
  ['고민 적고 도사에게 묻기', '#/ask'], ['2027 토정비결 괘 뽑기', '#/tojeong'], ['띠별 오늘의 운세 보기', '#/ddi'], ['사주로 보는 직업과 적성', '#/saju/job'], ['모자란 오행 채우는 법', '#/ohaeng'], ['자미두수 명반 세워 보기', '#/ziwei'], ['태국 점성술로 내 요일의 별 보기', '#/thai'],
];
const FOOT = `<footer class="foot"><b>인생핀다 사주</b><p>사주와 타로는 지금의 흐름을 돌아보는 참고용 해석이에요. 의료·법률·투자 같은 중요한 결정은 꼭 전문가와 상의해 주세요.</p><p>입력한 생일과 타로 기록은 서버로 보내지 않고 이 기기에만 저장돼요.</p><nav><a href="#/saju">내 사주</a><a href="#/today">오늘의 운세</a><a href="#/tarot">타로</a><a href="#/match">궁합</a><a href="#/shop">이용권</a></nav><nav><a href="#/terms">이용약관</a><a href="#/privacy">개인정보처리방침</a><a href="#/refund">환불 안내</a></nav><p>상호 애드블스 · 대표 박서희 · 사업자등록번호 479-93-02093<br>문의 카카오톡 newtr · playskang@gmail.com</p><p>© 2026 인생핀다 사주</p></footer>${FAM}`;

route(/^\/$/, async () => {
  const me = store.get().me; const S = await saju(); const t = kst(); const info = S.todayInfo(t.y, t.mo, t.d);
  const all = S.allChars();
  let my = null, sip = null;
  if (me?.res) { const r = S.readSaju(me); my = all[r.charIndex]; sip = S.sipsinOf(r.char.ganji[0], info.ganji[0]); }
  const dayIdx = Math.max(0, all.findIndex(c => c.ganji === info.ganji));
  let quotes = Array.from({ length: 8 }, (_, k) => all[(dayIdx + k * 7) % 60]);
  if (my) quotes = [my, ...quotes.filter(c => c.index !== my.index)].slice(0, 8);
  view.innerHTML = `
  <div class="car"><div class="hero-row" id="car">
    <a class="hero light tj" href="#/tojeong"><div class="tg">2027 신년</div><div><h2>2027 토정비결</h2><p>나의 괘와 새해 열두 달,<br>미리 펼쳐 보세요.</p></div><span class="go">내 괘 뽑기 <i>→</i></span><img class="hd" src="/img/m-tojeong.webp" alt="토정 선생"></a>
    <a class="hero light" href="#/saju"><div class="tg">무료</div><div><h2>${my ? '내 일주 이야기' : '내 일주 캐릭터'}</h2><p>${my ? '만세력과 대운표,<br>상세 풀이를 다시 봐요.' : '성향부터 연애, 재물, 직업까지<br>생일 하나로 알아봐요.'}</p></div><span class="go">${my ? '내 결과 다시 보기' : '무료 명식 확인하기'} <i>→</i></span><img class="hd" src="/img/dosa.webp" alt="신통 도사"></a>
    <a class="hero" href="#/tarot/today" style="--bg:url(/deck/m17-star.webp)"><div class="tg">오늘의 타로</div><div><h2>하루 한 장,<br>별이 건네는 말</h2><p>카드를 섞고 한 장을 뒤집어 보세요.</p></div><span class="go">카드 뽑기 <i>→</i></span></a>
    <a class="hero" href="#/match" style="--bg:url(/img/ilju/byeongja.webp)"><div class="tg">궁합</div><div><h2>우리,<br>잘 맞을까?</h2><p>합과 충, 오행으로 읽는<br>두 사람의 케미.</p></div><span class="go">궁합 보기 <i>→</i></span></a>
    <a class="hero" href="#/tarot/reunion" style="--bg:url(/deck/m18-moon.webp)"><div class="tg">재회·속마음</div><div><h2>그 사람 마음,<br>지금 어디쯤일까?</h2><p>다섯 장으로 읽는 속마음과 조언.</p></div><span class="go">5장 뽑기 <i>→</i></span></a>
    <a class="hero" href="#/today" style="--bg:url(/img/ilju/gapja.webp)"><div class="tg">오늘의 운세</div><div><h2>${info.ko}일,<br>${info.animal}의 날</h2><p>오늘의 일진과 내 일간이<br>만나면 어떤 하루일까요?</p></div><span class="go">오늘 보기 <i>→</i></span></a>
  </div><button class="arw l" aria-label="이전 추천">‹</button><button class="arw r" aria-label="다음 추천">›</button><div class="dots" id="dots"></div></div>

  <a class="promo" href="#/saju"><img src="/img/t/${my ? my.id : 'gyeongjin'}.webp" alt=""><div><b>${my ? esc(my.name) : '내 일주 캐릭터, 그림부터 볼래?'}</b><span>${my ? my.ko + '일주 · ' + esc(my.oneLiner) : '생일만 넣으면 60캐릭터 중 나를 닮은 그림을 찾아 줘요'}</span></div><em class="ybtn">${my ? '다시 보기' : '일주 보기'}</em></a>

  <div class="promo two"><img src="/img/t/${all[dayIdx].id}.webp" alt=""><div><b>오늘 하루, 어떻게 흐를까?</b><span>${info.ko}일${sip ? ' · 내 일간에겐 ‘' + sip + '’' : ' · 무료 운세와 타로'}</span></div><a class="rbtn" href="#/today">운세</a><a class="rbtn" href="#/tarot/today">타로</a></div>

  <div class="duo">
    <a class="duo-l" href="#/chars"><div class="th"><img src="/img/t/gapja.webp" alt=""><img src="/img/t/jeongmyo.webp" alt=""><span class="pill">60가지</span></div><b>일주 캐릭터</b><small>갑자부터 계해까지 ›</small></a>
    <div class="duo-r"><a href="#/tojeong">2027 토정비결 <i>›</i></a><a href="#/ddi">띠별 오늘의 운세 <i>›</i></a><a class="fr" href="#/match"><div class="th"><img src="/img/t/byeongin.webp" alt=""><img src="/img/t/eulchuk.webp" alt=""><img src="/img/t/imsin.webp" alt=""><span class="pill">무료</span></div><b>궁합 무료로 보기 <i>›</i></b></a></div>
  </div>

  <a class="askrow" href="#/ask"><img src="/img/dosa.webp" alt=""><b>도사에게 내 고민 묻기</b><span class="pill">무료 2회</span></a>

  <a class="firstrow" href="#/shop"><em>첫 구매</em><b>부적 5장 + 3장</b><span>2,980원</span></a>

  ${sec('누구에게 물어볼까?', ['#/masters', '모두 보기'])}
  <div class="hs">${MASTERS.map(x => `<a class="mchip" href="#/master/${x.id}"><span style="background:${x.bg}"><img src="${x.img}" alt="" loading="lazy"></span><b>${x.name}</b><small>${x.role}</small></a>`).join('')}</div>

  ${sec('요즘 제일 궁금한 건 뭐야?', ['#/all', '모두 보기'])}
  <div id="topicbox">${topicBox('인기')}</div>

  ${sec('신통 도사와 무료로 알아보기', ['#/free', '모두 보기'])}
  <div class="hs">${FREE.map(([a, b, h]) => `<a class="fcard" href="${h}"><b>${a}</b><span class="pill">무료</span><p>${b}</p></a>`).join('')}</div>

  ${sec('도사가 일주에게 남긴 한마디')}
  <div class="hs">${quotes.map(c => `<a class="qcard" href="#/char/${c.index}"><p>${esc(c.oneLiner)}<br>${esc(c.name)}, ${esc(c.nickname)}. 강점은 ${esc(c.strengths.join(', '))}.</p><span class="more">더 읽기</span><small>${c.ko}일주에게</small></a>`).join('')}</div>

  ${sec('무료 계산기와 사주 가이드')}
  <div class="glist">${GUIDE.map(([a, h]) => `<a href="${h}"><span>${a}</span><i>→</i></a>`).join('')}</div>
  ${FOOT}`;
  bindTopics($('#topicbox'));
  const car = $('#car'), n = car.children.length, dots = $('#dots');
  dots.innerHTML = Array.from({ length: n }, (_, i) => `<button aria-label="${i + 1}번째 추천"></button>`).join('');
  const cur = () => Math.round(car.scrollLeft / car.clientWidth);
  const mark = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i === cur()));
  const to = i => car.scrollTo({ left: ((i % n) + n) % n * car.clientWidth, behavior: 'smooth' });
  car.addEventListener('scroll', mark, { passive: true }); mark();
  [...dots.children].forEach((d, i) => d.onclick = () => to(i));
  document.querySelector('.arw.l').onclick = () => to(cur() - 1); document.querySelector('.arw.r').onclick = () => to(cur() + 1);
  clearInterval(window.__car); window.__car = setInterval(() => { if (document.getElementById('car') === car) to(cur() + 1); else clearInterval(window.__car); }, 5500);
}, 'home');

/* ---------- 사주 입력/결과 ---------- */
let formState = { gender: '', noTime: false };
function birthForm(prefix, init = {}) {
  return `
  <label class="f">생년월일 (양력)</label>
  <input type="date" id="${prefix}date" value="${init.date || ''}" max="${dstr(kst())}" min="1920-01-01">
  <label class="f">태어난 시간</label>
  <input type="time" id="${prefix}time" value="${init.time || ''}" ${init.noTime ? 'disabled' : ''}>
  <label class="chk"><input type="checkbox" id="${prefix}notime" ${init.noTime ? 'checked' : ''}> 태어난 시간을 몰라요</label>
  <label class="f">성별 <span class="muted" style="font-weight:400">(대운표에 필요해요)</span></label>
  <div class="seg" id="${prefix}gender"><button type="button" data-g="남성" class="${init.gender === '남성' ? 'on' : ''}">남성</button><button type="button" data-g="여성" class="${init.gender === '여성' ? 'on' : ''}">여성</button></div>`;
}
function bindForm(prefix) {
  const nt = $('#' + prefix + 'notime'), tm = $('#' + prefix + 'time');
  nt.onchange = () => { tm.disabled = nt.checked; if (nt.checked) tm.value = ''; };
  const seg = $('#' + prefix + 'gender');
  seg.onclick = e => { const b = e.target.closest('button'); if (!b) return; [...seg.children].forEach(x => x.classList.toggle('on', x === b)); };
}
function readForm(prefix) {
  const date = $('#' + prefix + 'date').value; if (!date) return null;
  const [y, mo, d] = date.split('-').map(Number);
  const noTime = $('#' + prefix + 'notime').checked, t = $('#' + prefix + 'time').value;
  const g = $('#' + prefix + 'gender .on')?.dataset.g || '';
  let h = null, mi = 0; if (!noTime && t) { [h, mi] = t.split(':').map(Number); }
  return { y, mo, d, h, mi, gender: g, date, time: noTime ? '' : t, noTime };
}

route(/^\/saju$/, async () => {
  const me = store.get().me;
  if (me?.res) return showSaju(me, true);
  view.innerHTML = `${masterBar('myeong')}<h1>내 사주 보기</h1><p class="muted">생일을 넣으면 일주 캐릭터와 만세력, 오행, 대운표가 나와요. 모두 무료예요.</p>
  <div class="card"><label class="f" style="margin-top:0">무엇이 가장 궁금해요?</label><div class="wantchips" id="want">${SAJU_WANT.map(([h, l]) => `<button type="button" class="chip ${(sessionStorage.getItem('insang.after') || '') === h ? 'on' : ''}" data-w="${h}">${l}</button>`).join('')}</div>${birthForm('b', me || {})}<button class="btn" id="go" style="margin-top:22px">내 사주 보기</button></div>
  <p class="note">음력 생일은 양력으로 바꿔서 넣어 주세요. 태어난 시간을 모르면 연·월·일 세 기둥(6글자)으로 봐요.</p>${DISC}`;
  bindForm('b');
  $('#want').onclick = e => { const b = e.target.closest('button'); if (!b) return; [...$('#want').children].forEach(x => x.classList.toggle('on', x === b)); if (b.dataset.w) sessionStorage.setItem('insang.after', b.dataset.w); else sessionStorage.removeItem('insang.after'); };
  $('#go').onclick = async () => {
    const f = readForm('b'); if (!f) return toast('생년월일을 넣어 주세요');
    const S = await saju(); const res = S.readSaju(f);
    store.set({ me: { ...f, res: { charIndex: res.charIndex } } });
    const af = sessionStorage.getItem('insang.after'); if (af) { sessionStorage.removeItem('insang.after'); location.hash = af; return; }
    showSaju(store.get().me, true);
  };
}, 'saju');

async function showSaju(me, mine) {
  const S = await saju();
  const r = S.readSaju(me);
  const c = r.char, page = S.charPage(r.charIndex);
  const nowY = kst().y;
  const sipAll = r.pillars.map(p => `<div class="pillar ${p.label === '일주' ? 'me' : ''}"><div class="lb">${p.label}</div><div class="sip">${p.stemSip}</div><div class="hj">${p.hanja[0]}<br>${p.hanja[1]}</div><div class="ko">${p.ko} · ${p.animal}</div></div>`).join('');
  view.innerHTML = `
  <div class="char-hero" style="background:${grad(c.palette)}">
    <img class="cimg" src="/img/ilju/${c.id}.webp" alt="${esc(c.name)}">
    <div class="ganji">${c.ganji}</div><h1>${esc(c.name)}</h1><div class="nick">${esc(c.nickname)}</div>
    <div class="one">“${esc(c.oneLiner)}”</div>
    <div class="badges"><span>${c.ko}일주</span><span>${c.element}(${c.yinyang})</span><span>${c.animal}</span><span>${esc(c.season || '')}</span></div>
  </div>
  <div class="wantbox"><b>무엇이 더 궁금해요?</b><div class="wantchips">${SAJU_WANT.filter(([h]) => h).map(([h, l]) => `<a class="chip" href="${h}">${l}</a>`).join('')}</div></div>
  <div class="anchors"><a data-a="s-chart">만세력</a><a data-a="s-el">오행</a><a data-a="s-dae">대운</a><a data-a="s-trait">타고난 결</a><a data-a="s-detail">상세 풀이</a></div>
  <h2 id="s-chart" style="margin-top:8px">내 만세력</h2>
  <div class="pillars">${sipAll}</div>
  ${r.hasTime ? '' : '<p class="note">태어난 시간을 몰라 시주는 세우지 않았어요. 밤 11시 이후 출생이면 일주가 달라질 수 있어요.</p>'}
  ${r.boundary ? `<p class="note">태어난 날에 절기가 바뀌어서 시간에 따라 월주가 ${r.boundary.map(b => b.month).join(' 또는 ')}일 수 있어요. 정오 기준으로 계산했어요.</p>` : ''}
  <h2 id="s-el">오행 분포</h2>
  <div class="card">${r.elements.map(e => `<div class="bar"><b style="color:${e.color}">${e.hanja}</b><div class="t"><i style="width:${Math.max(4, e.n / r.total * 100 * 2.2)}%;background:${e.color}"></i></div><span>${e.n}</span></div>`).join('')}
  <p class="muted" style="margin:6px 0 0">글자 ${r.total}개 중 가장 많은 기운은 ${r.elements.slice().sort((a, b) => b.n - a.n)[0].el}, 겉으로 드러나지 않은 기운은 ${r.elements.filter(e => !e.n).map(e => e.el).join('·') || '없음'}이에요.</p></div>
  ${r.daeun ? `<h2 id="s-dae">대운표 <span class="muted" style="font-size:14px;font-family:var(--sans)">${r.daeun.startAge}세부터 10년씩</span></h2><div class="daeun">${r.daeun.list.map(e => `<div class="${nowY >= e.startYear && nowY < e.startYear + 10 ? 'now' : ''}"><div class="a">${e.age}세</div><div class="g">${e.ganzhi}</div><div class="a">${e.ko}·${e.sip}</div></div>`).join('')}</div>` : '<p class="note">성별을 넣으면 대운표도 볼 수 있어요.</p>'}
  <h2 id="s-trait">타고난 결</h2>
  <div class="card"><h3>강점</h3><ul class="dots">${c.strengths.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  <div class="card"><h3>조심하면 좋은 점</h3><ul class="dots warn">${c.cautions.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  <div class="card"><h3>케미</h3><p style="margin:8px 0 0;font-size:15px">${esc(c.chemistry.why)}</p></div>
  <h2 id="s-detail">상세 풀이</h2>
  ${acc(page)}
  <h2>내 사주로 도사에게 물어보기</h2><p class="smlabel" style="margin-top:0">눌러서 고르면 질문이 채워져요. 무료 질문은 2번이에요.</p><div class="samples" id="sask">${SAJU_ASK.map(([t, q], i) => `<button type="button" class="sample" data-i="${i}">${esc(q)}</button>`).join('')}</div>
  ${xlink('https://saju.pinda.kr/t', 'saju', 'saju_result', 'AI 사주 선생님에게 1:1로 더 깊게 묻기', '사주핀다AI · 연애·재물·직업 선생님을 골라 심화 풀이')}
  ${xlink(`https://palja.pinda.kr/ilju/${c.id}/`, 'palja', 'saju_result', `내 ${c.ko}일주를 MBTI와 함께 읽기`, '팔자핀다 · 사주×MBTI 무료 사용설명서')}
  <div class="grid2" style="margin-top:18px"><a class="btn gold" href="#/today">오늘의 운세</a><a class="btn ghost" href="#/match">궁합 보기</a></div>
  ${mine ? '<button class="btn ghost" id="redo" style="margin-top:12px">다른 생일로 다시 보기</button>' : ''}
  ${DISC}`;
  document.querySelectorAll('.anchors a').forEach(a => a.onclick = () => document.getElementById(a.dataset.a)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  const sk = $('#sask'); if (sk) sk.onclick = e => { const b = e.target.closest('.sample'); if (!b) return; const [t, q] = SAJU_ASK[+b.dataset.i]; askWith(t, q); };
  const rd = $('#redo'); if (rd) rd.onclick = () => { store.set({ me: { ...me, res: null } }); location.hash = '#/saju'; go(); };
}

/* ---------- 오늘의 운세 ---------- */
route(/^\/today$/, async () => {
  const S = await saju(); const t = kst(); const info = S.todayInfo(t.y, t.mo, t.d);
  const me = store.get().me; let sip = null, mychar = null;
  if (me?.res) { const r = S.readSaju(me); mychar = r.char; sip = S.sipsinOf(r.char.ganji[0], info.ganji[0]); }
  const wd = '일월화수목금토'[new Date(Date.UTC(t.y, t.mo - 1, t.d)).getUTCDay()];
  const tip = EL_TIP[info.stemEl];
  view.innerHTML = `${masterBar('iljin')}
  <p class="muted" style="margin:0">${t.y}년 ${t.mo}월 ${t.d}일 ${wd}요일</p>
  <h1 style="margin-top:4px">오늘은 ${info.ko}일(${info.ganji}), ${info.animal}의 날</h1>
  <div class="card" style="margin-top:16px"><div class="grid2"><div><div class="muted">오늘의 기운</div><b style="font-family:var(--serif);font-size:20px">${info.stemEl}(천간) · ${info.brEl}(지지)</b></div><div><div class="muted">행운의 색</div><b style="font-family:var(--serif);font-size:20px">${tip[0]}</b></div></div></div>
  ${sip ? `<div class="sipbox"><span class="kw">${sip}</span><h3>${SIP[sip][0]}</h3><p style="margin:8px 0 0">내 일주 <b>${mychar.ko}</b>에게 오늘은 ${SIP[sip][1]}</p></div>` : `<div class="sipbox"><h3>내 일주로 보면 더 정확해요</h3><p style="margin:8px 0 14px">생일을 한 번만 넣어 두면 매일 내 일간에 맞춰 오늘의 흐름을 읽어 드려요.</p><a class="btn" href="#/saju">내 사주 등록하기</a></div>`}
  <div class="card" style="margin-top:14px"><h3>오늘 한 가지</h3><p style="margin:6px 0 0">${tip[1]}</p></div>
  <a class="btn gold" href="#/tarot/today">오늘의 타로 한 장 뽑기</a>
  <p class="disc">일진(그날의 간지)과 내 일간의 관계만으로 읽는 가벼운 참고용이에요. 월·연의 흐름까지 본 풀이가 아니에요.</p>`;
}, 'today');

/* ---------- 일주 60 ---------- */
route(/^\/chars$/, async () => {
  const S = await saju(); const all = S.allChars();
  view.innerHTML = `<h1>일주 60캐릭터</h1><p class="muted">눌러서 이야기를 읽어 보세요.</p><div class="cgal" style="margin-top:14px">${all.map(c => `<a class="cg" href="/ilju/${c.id}" style="background:${grad(c.palette)}"><img src="/img/t/${c.id}.webp" alt="" loading="lazy"><div><b>${c.ko}</b><span>${c.ganji}</span></div></a>`).join('')}</div>`;
}, 'saju');
route(/^\/char\/(\d+)$/, async m => {
  const S = await saju(); const i = +m[1]; if (!(i >= 0 && i < 60)) return (location.hash = '#/chars');
  const c = S.charAt(i);
  view.innerHTML = `<div class="char-hero" style="background:${grad(c.palette)}"><div class="ganji">${c.ganji}</div><h1>${esc(c.name)}</h1><div class="nick">${esc(c.nickname)}</div><div class="one">“${esc(c.oneLiner)}”</div></div>
  <div class="card"><h3>강점</h3><ul class="dots">${c.strengths.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  <div class="card"><h3>조심하면 좋은 점</h3><ul class="dots warn">${c.cautions.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  ${acc(S.charPage(i))}${xlink(`https://palja.pinda.kr/ilju/${c.id}/`, 'palja', 'char_page', `${c.ko}일주 × MBTI 16유형`, '팔자핀다에서 같은 일주를 MBTI와 함께 읽어 보세요')}<a class="btn" href="#/saju">내 일주는 뭘까?</a>${DISC}`;
}, 'saju');

// 검색엔진용 주소 /ilju/gapja → 같은 일주 화면
route(/^\/ilju\/([a-z]+)$/, async m => {
  const S = await saju(); const c = S.allChars().find(x => x.id === m[1]);
  if (!c) return (location.hash = '#/chars');
  const r = routes.find(x => String(x.re) === String(/^\/char\/(\d+)$/));
  return r.fn([null, String(c.index)]);
}, 'saju');

/* ---------- 궁합 ---------- */
route(/^\/match$/, async () => {
  const me = store.get().me;
  view.innerHTML = `${masterBar('wolha')}<h1>궁합 보기</h1><p class="muted">두 사람의 일주로 합·충·오행 관계를 읽어요.</p>
  <div class="card"><h3>나</h3>${birthForm('m', me || {})}</div>
  <div class="card"><h3>상대</h3>${birthForm('p', {})}</div>
  <button class="btn" id="go">궁합 확인하기</button><div id="out"></div>${DISC}`;
  bindForm('m'); bindForm('p');
  $('#go').onclick = async () => {
    const a = readForm('m'), b = readForm('p'); if (!a || !b) return toast('두 사람의 생일을 모두 넣어 주세요');
    const S = await saju(); const ra = S.readSaju(a), rb = S.readSaju(b); const x = S.matchOf(ra.charIndex, rb.charIndex);
    $('#out').innerHTML = `<div class="card match" style="margin-top:16px"><div class="vs"><div><b>${x.a.ko}</b>${esc(x.a.name)}</div><span>×</span><div><b>${x.b.ko}</b>${esc(x.b.name)}</div></div>
    <h2 style="margin:0 0 8px">${x.title}</h2><p>${x.text}</p><ul class="dots" style="text-align:left;margin:14px 0">${x.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="note" style="text-align:left">💡 ${x.tip}</div></div>`;
    $('#out').scrollIntoView({ behavior: 'smooth' });
  };
}, 'saju');

/* ---------- 타로 ---------- */
const deck = id => `/deck/${id}.webp`;
// 타로 길잡이: 신경 쓰이는 것 고르기 → 질문 적기(안 떠오르면 목록에서 고르기) → 카드 고르기
const WORRY = [
  { id: 'love', label: '연애', icon: '💗', genre: 'love', samples: [
    ['그 사람은 나를 어떻게 생각할까요?', 'reunion'], ['새로운 인연은 언제쯤 올까요?', 'love'], ['지금 만나는 사람과 잘 될까요?', 'love'],
    ['헤어진 그 사람에게 다시 연락해도 될까요?', 'reunion'], ['우리 두 사람, 잘 맞는 사이일까요?', 'gunghap']] },
  { id: 'work', label: '일', icon: '💼', genre: 'career', samples: [
    ['지금 회사를 옮겨도 될까요?', 'career'], ['이 일을 계속하는 게 맞을까요?', 'career'], ['새로 시작하려는 일이 잘 풀릴까요?', 'career'],
    ['준비 중인 시험, 이번에 붙을 수 있을까요?', 'exam'], ['면접 결과가 좋게 나올까요?', 'exam']] },
  { id: 'money', label: '돈', icon: '🪙', genre: 'money', samples: [
    ['요즘 돈이 왜 이렇게 안 모일까요?', 'money'], ['올해 남은 기간 재물 흐름은 어떤가요?', 'money'], ['지금 큰돈을 써도 괜찮을까요?', 'money'], ['부업을 시작해도 될까요?', 'money']] },
  { id: 'people', label: '인간관계', icon: '🤝', genre: 'relation', samples: [
    ['그 친구와 다시 가까워질 수 있을까요?', 'relation'], ['직장 상사와의 갈등, 어떻게 풀어야 할까요?', 'relation'], ['가족과 자꾸 부딪히는데 어떻게 하면 좋을까요?', 'relation'], ['이 사람을 믿어도 될까요?', 'relation']] },
  { id: 'mind', label: '내 마음', icon: '🫧', genre: 'mind', samples: [
    ['요즘 왜 이렇게 마음이 불안할까요?', 'mind'], ['지금 내가 놓치고 있는 게 뭘까요?', 'mind'], ['쉬어도 될까요, 더 달려야 할까요?', 'mind'], ['앞으로 나는 어떤 방향으로 가야 할까요?', 'life']] },
];

route(/^\/tarot$/, async () => {
  const T = await tarot();
  let cat = null, genre = null;
  view.innerHTML = `${masterBar('byeol')}<h1>타로</h1>
  <div class="guide">
    <div class="dosa-say" style="margin-bottom:10px"><img src="/img/m-byeol.webp" alt="별님" style="width:92px"><div class="bub" style="margin-bottom:14px">지금 가장 신경 쓰이는 게 뭐야?</div></div>
    <div class="wchips" id="wc">${WORRY.map(w => `<button class="wchip" data-w="${w.id}"><i>${w.icon}</i>${w.label}</button>`).join('')}</div>
    <div id="wq"></div>
  </div>
  <h2 style="margin-top:28px">배열을 직접 고르기</h2>
  <div class="rows">${T.GENRES.map(g => `<a class="row" href="#/tarot/${g.id}"><span class="ic">${TG[g.id][0]}</span><span class="tx"><b>${g.label}</b><small>${TG[g.id][1]} · ${g.spread.length}장</small></span>${g.planId ? '<span class="tag paid">부적 1장</span>' : '<span class="tag">무료</span>'}<i>›</i></a>`).join('')}</div>
  ${xlink('https://taro.pinda.kr/', 'taro', 'tarot_home', '선생님이 풀어 주는 타로가 궁금하면', '타로핀다 · 주제별 선생님이 고민에 맞춰 카드를 풀어 줘요')}
  <p class="note" style="margin-top:12px">카드 고르기와 한 줄 풀이는 모두 무료예요. 오늘의 타로와 예/아니오는 상세 풀이까지 무료이고, 나머지는 상세 풀이를 부적 1장으로 열 수 있어요.</p>
  <h2 style="margin-top:24px">운세</h2>
  <div class="rows"><a class="row" href="#/tojeong"><span class="ic">📜</span><span class="tx"><b>2027 토정비결</b><small>나의 괘와 새해 열두 달</small></span><span class="tag">무료</span><i>›</i></a><a class="row" href="#/today"><span class="ic">☀️</span><span class="tx"><b>오늘의 운세</b><small>오늘의 일진과 내 일간 흐름</small></span><span class="tag">무료</span><i>›</i></a><a class="row" href="#/ddi"><span class="ic">🐯</span><span class="tx"><b>띠별 오늘의 운세</b><small>열두 띠의 오늘 재물·애정·일</small></span><span class="tag">무료</span><i>›</i></a><a class="row" href="#/saju"><span class="ic">🧭</span><span class="tx"><b>내 명식과 대운표</b><small>만세력으로 보는 타고난 결</small></span><span class="tag">무료</span><i>›</i></a><a class="row" href="#/ziwei"><span class="ic">🌌</span><span class="tx"><b>자미두수</b><small>열두 궁에 펼친 내 별자리</small></span><span class="tag">무료</span><i>›</i></a><a class="row" href="#/thai"><span class="ic">🪷</span><span class="tx"><b>태국 점성술</b><small>태어난 요일의 별과 힘이 되는 색</small></span><span class="tag">무료</span><i>›</i></a><a class="row" href="#/cards"><span class="ic">🃏</span><span class="tx"><b>타로 78장 카드 뜻</b><small>정방향과 역방향 열쇠말</small></span><span class="tag">무료</span><i>›</i></a></div>${DISC}`;
  const wq = $('#wq');
  const hint = () => { const g = T.genreById(genre); $('#ghint').textContent = `${g.label} 타로 · ${g.spread.length}장을 골라요`; };
  $('#wc').onclick = e => {
    const b = e.target.closest('.wchip'); if (!b) return;
    cat = WORRY.find(w => w.id === b.dataset.w); genre = cat.genre;
    [...$('#wc').children].forEach(x => x.classList.toggle('on', x === b));
    wq.innerHTML = `<p class="smlabel">이런 게 궁금한가요? 눌러서 골라 보세요</p>
    <div class="samples">${cat.samples.map(([q, g], i) => `<button class="sample" data-i="${i}">${esc(q)}</button>`).join('')}</div>
    <label class="f">직접 적어도 좋아요</label><textarea id="gq" maxlength="300" placeholder="떠오르는 대로 편하게 적어 주세요"></textarea>
    <p class="muted" id="ghint" style="margin:14px 0 8px;text-align:center"></p>
    <button class="btn gold" id="gpick">카드 고르기</button>`;
    hint();
    wq.querySelector('.samples').onclick = ev => { const s = ev.target.closest('.sample'); if (!s) return; const [q, g] = cat.samples[+s.dataset.i]; $('#gq').value = q; genre = g; [...wq.querySelectorAll('.sample')].forEach(x => x.classList.toggle('on', x === s)); hint(); };
    $('#gq').oninput = () => { if (!wq.querySelector('.sample.on')) return; const on = wq.querySelector('.sample.on'); if ($('#gq').value !== cat.samples[+on.dataset.i][0]) { on.classList.remove('on'); genre = cat.genre; hint(); } };
    $('#gpick').onclick = () => { sessionStorage.setItem('insang.q', $('#gq').value.trim()); sessionStorage.setItem('insang.auto', '1'); location.hash = '#/tarot/' + genre; };
    wq.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
}, 'tarot');

route(/^\/tarot\/([a-z]+)$/, async m => {
  const T = await tarot(); const g = T.genreById(m[1]); if (!g) return (location.hash = '#/tarot');
  const needQ = !['today'].includes(g.id);
  view.innerHTML = `<a class="muted" href="#/tarot">← 타로</a><h1 style="margin-top:6px">${g.label}</h1><p class="muted">${g.spread.length}장을 골라요. ${g.planId ? '카드 고르기와 한 줄 풀이는 무료이고, 상세 풀이는 부적 1장으로 열 수 있어요.' : '상세 풀이까지 무료예요.'}</p>
  ${needQ ? `${GENRE_Q[g.id] ? `<p class="smlabel">이런 게 궁금한가요? 눌러서 골라 보세요</p>${sampleHtml(GENRE_Q[g.id], 'gqs')}` : ''}<label class="f">직접 적어도 좋아요 <span class="muted" style="font-weight:400">(선택)</span></label><textarea id="q" maxlength="300" placeholder="${g.id === 'yesno' ? '예 또는 아니오로 답할 수 있게 적어 보세요' : '궁금한 상황을 편하게 적어 주세요'}"></textarea>` : '<p class="note">질문 없이 오늘 하루를 비춰 봐요. 마음을 가라앉히고 시작해 보세요.</p>'}
  <button class="btn gold" id="shuf" style="margin-top:20px">카드 섞기</button><div id="stage"></div>`;
  if (GENRE_Q[g.id]) bindSamples('gqs', 'q', GENRE_Q[g.id]);
  const pq = sessionStorage.getItem('insang.q'); if (pq !== null && $('#q')) $('#q').value = pq;
  sessionStorage.removeItem('insang.q');
  $('#shuf').onclick = () => startReading(T, g, ($('#q')?.value || '').trim());
  if (sessionStorage.getItem('insang.auto')) { sessionStorage.removeItem('insang.auto'); startReading(T, g, ($('#q')?.value || '').trim()); }
}, 'tarot');

// 섞기 → 78장을 펼쳐 N장 고르기 → 한 장씩 뒤집기
async function startReading(T, g, q) {
  $('#shuf').style.display = 'none'; const ta = $('#q'); if (ta) ta.disabled = true;
  const stage = $('#stage'), back = deck('back'), N = g.spread.length;
  stage.innerHTML = `<div class="stack shuf">${Array.from({ length: 7 }, () => `<img src="${back}" alt="">`).join('')}</div><p class="muted" style="text-align:center">카드를 섞는 중…</p>`;
  const d = T.makeDraw();
  await new Promise(r => setTimeout(r, 1700));
  if (!document.body.contains(stage)) return;
  const ROWS = [20, 20, 20, 18]; let idx = 0;
  stage.innerHTML = `<p class="pickmsg" id="pmsg">마음이 가는 카드를 <b>${N}장</b> 골라 주세요.</p>
  <div class="fan" id="fan">${ROWS.map(n => `<div class="fanrow">${Array.from({ length: n }, (_, k) => `<button class="pickc" data-i="${idx++}" style="left:calc(${k} * (100% - 46px) / ${n - 1})" aria-label="카드 ${idx}"><img src="${back}" alt=""></button>`).join('')}</div>`).join('')}</div>
  <button class="btn ghost" id="auto">도사에게 맡기기</button>`;
  const chosen = [];
  const reveal = async idxs => {
    const picks = idxs.map(i => d.order[i]);
    const readP = T.read(g.id, picks, q);
    const cols = N > 5 ? 5 : N; const w = cols >= 5 ? 56 : cols === 3 ? 96 : 130;
    const roles = (await readP).free.cards;
    if (!document.body.contains(stage)) return;
    stage.innerHTML = `<p class="muted" style="text-align:center;margin:20px 0 0">카드를 하나씩 눌러 뒤집어 보세요.</p>
    <div class="deal" style="grid-template-columns:repeat(${cols},${w}px)">${picks.map((p, i) => `<div class="slot"><div class="lbl">${roles[i].roleLabel}</div><div class="flip ${p.reversed ? 'rev' : ''}" data-i="${i}"><div class="fc"><img src="${back}" alt="뒤집기 전 카드"></div><div class="fc front"><img src="${deck(p.id)}" alt="${esc(roles[i].ko)}"></div></div></div>`).join('')}</div>
    <button class="btn ghost" id="all">모두 뒤집기</button><div id="res"></div>`;
    let shown = false;
    const check = async () => {
      if (shown || document.querySelectorAll('.flip.open').length < picks.length) return; shown = true;
      const out = await readP; setTimeout(() => showResult(T, g, q, picks, out), 900);
    };
    stage.onclick = e => { const f = e.target.closest('.flip'); if (f) { f.classList.add('open'); check(); } };
    $('#all').onclick = () => { document.querySelectorAll('.flip').forEach((f, i) => setTimeout(() => f.classList.add('open'), i * 200)); setTimeout(check, picks.length * 200 + 300); $('#all').style.display = 'none'; };
    stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  let done = false;
  const paintPick = () => {
    document.querySelectorAll('.pickc').forEach(b => { const k = chosen.indexOf(+b.dataset.i); b.classList.toggle('on', k >= 0); b.dataset.n = k >= 0 ? k + 1 : ''; });
    $('#pmsg').innerHTML = chosen.length < N ? `마음이 가는 카드를 <b>${N}장</b> 골라 주세요. <span>${chosen.length} / ${N}</span>` : '다 골랐어요. 카드를 펼칠게요.';
  };
  $('#fan').onclick = e => {
    const b = e.target.closest('.pickc'); if (!b || done) return;
    const i = +b.dataset.i, k = chosen.indexOf(i);
    if (k >= 0) chosen.splice(k, 1); else if (chosen.length < N) chosen.push(i);
    paintPick();
    if (chosen.length === N) { done = true; setTimeout(() => reveal([...chosen]), 800); }
  };
  $('#auto').onclick = () => { if (done) return; done = true; const pool = Array.from({ length: 78 }, (_, i) => i).filter(i => !chosen.includes(i)); while (chosen.length < N) chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); paintPick(); setTimeout(() => reveal([...chosen]), 700); };
  stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// 무료로 보이는 부분: 한 줄 풀이, 예/아니오 기울기, 뽑힌 카드와 열쇠말
function freeHtml(T, q, f) {
  return `${q ? `<p class="note">질문: ${esc(q)}</p>` : ''}
  <div class="sipbox">${f.care ? '' : '<span class="kw">한 줄 풀이</span>'}<p style="margin:6px 0 0;font-family:var(--serif);font-size:17px">${esc(f.summary)}</p></div>
  ${f.yesno ? `<div class="yes"><b>${{ yes: '예', no: '아니오', wait: '기다려요', maybe: '반반' }[f.yesno.lean] || '흐름을 봐요'}</b><span>${esc(f.yesno.line)}</span></div>` : ''}
  <h2>뽑힌 카드</h2><div class="card">${f.cards.map(c => `<div class="cardrow"><img class="${c.reversed ? 'rev' : ''}" src="${deck(c.id)}" alt="${esc(c.ko)}"><div><div class="r">${c.roleLabel} · ${c.reversed ? '역방향' : '정방향'}</div><b>${esc(c.ko)}</b><div class="ckw">${(c.keywords || []).map(k => '#' + esc(k)).join(' ')}</div><p>${esc(c.line)}</p></div></div>`).join('')}</div>`;
}
const chaptersHtml = ch => ch.map((c, i) => `<details class="acc" ${i === 0 ? 'open' : ''}><summary>${esc(c.title)}</summary><div class="in">${paras(c.paragraphs)}</div></details>`).join('');
const LOCK_TITLES = ['카드별 풀이', '전체 흐름', '언제, 무엇을', '조심할 점', '별님 총평'];
const saveHist = h => { const list = (store.get().tarot || []).filter(x => x.t !== h.t); list.unshift(h); list.sort((a, b) => b.t - a.t); store.set({ tarot: list.slice(0, 30) }); };
const tarotOpen = h => fetch('/api/tarot/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ genre: h.g, picks: h.picks, question: h.q || '' }) });

// 상세 풀이 칸(#detail): 오늘의 타로·예/아니오는 바로 열리고, 나머지는 부적 1장으로 연다. 한 번 연 풀이는 다시 볼 때 부적을 쓰지 않는다.
async function openDetail(T, g, h) {
  const box = $('#detail'); if (!box) return;
  const wait = msg => { box.innerHTML = `<div class="card" style="text-align:center"><p class="dots3" style="justify-content:center"><i></i><i></i><i></i></p><p class="muted" style="margin:6px 0 0">${msg}</p></div>`; };
  const fail = () => { box.innerHTML = '<div class="card"><p class="muted" style="margin:0">상세 풀이를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p></div>'; };
  if (h.rid) {
    wait('풀이를 불러오는 중…');
    try { const r = await fetch(`/api/tarot/reading?id=${h.rid}&k=${h.rk}`); if (r.ok) { box.innerHTML = chaptersHtml((await r.json()).chapters); return; } } catch { return fail(); }
  }
  if (!g.planId) {
    wait('풀이를 불러오는 중…');
    try { const r = await (await tarotOpen(h)).json(); box.innerHTML = r.chapters ? chaptersHtml(r.chapters) : r.care ? `<div class="card"><p style="margin:0">${esc(r.message)}</p></div>` : ''; if (!r.chapters && !r.care) fail(); } catch { fail(); }
    return;
  }
  let w = null; try { w = await (await fetch('/api/wallet')).json(); } catch {}
  const has = w?.tickets || 0, tester = !!w?.tester;
  box.innerHTML = `<div class="lock"><ul>${LOCK_TITLES.map(t => `<li>${t}</li>`).join('')}</ul>
    <p class="muted">${tester ? '테스터 인증됨: 부적 없이 열 수 있어요.' : has > 0 ? `내 부적 ${has}장 · 상세 풀이에 1장을 써요.` : '상세 풀이는 부적 1장으로 열 수 있어요. 한 번 열면 다시 볼 때는 부적을 쓰지 않아요.'}</p>
    <button class="btn gold" id="unlock">${tester ? '상세 풀이 열기' : has > 0 ? '부적 1장으로 상세 풀이 열기' : '부적 구매하고 상세 풀이 열기'}</button></div>`;
  $('#unlock').onclick = async () => {
    if (!tester && has <= 0) { sessionStorage.setItem('insang.back', '#/reading/' + h.t); location.hash = '#/shop'; return; }
    wait('별님이 카드를 읽고 있어요. 조금만 기다려 주세요…');
    let res = null, r = null; try { res = await tarotOpen(h); r = await res.json(); } catch {}
    if (r?.chapters) { if (r.id) { h.rid = r.id; h.rk = r.key; saveHist(h); } box.innerHTML = chaptersHtml(r.chapters); loadWallet(); return; }
    if (r?.care) { box.innerHTML = `<div class="card"><p style="margin:0">${esc(r.message)}</p></div>`; return; }
    if (res?.status === 402) { toast('부적이 필요해요'); sessionStorage.setItem('insang.back', '#/reading/' + h.t); location.hash = '#/shop'; return; }
    toast(r?.error && r.error.length > 6 ? r.error : '풀이를 열지 못했어요. 부적은 쓰이지 않았어요.'); openDetail(T, g, h);
  };
}

async function showResult(T, g, q, picks, out) {
  const box = $('#res'); if (!box) return;
  const h = { t: Date.now(), g: g.id, q, picks }; saveHist(h);
  box.innerHTML = freeHtml(T, q, out.free) + `<h2>자세히 읽기</h2><div id="detail"></div><p class="disc">${esc(T.DISCLAIMER)}</p><a class="btn ghost" href="#/tarot/${g.id}" style="margin-top:14px">한 번 더 뽑기</a>`;
  box.scrollIntoView({ behavior: 'smooth' });
  openDetail(T, g, h);
}

route(/^\/reading\/(\d+)$/, async m => {
  const T = await tarot(); const h = (store.get().tarot || []).find(x => String(x.t) === m[1]); if (!h) return (location.hash = '#/me');
  const g = T.genreById(h.g); const out = await T.read(h.g, h.picks, h.q);
  view.innerHTML = `<a class="muted" href="#/me">← 내 결과</a><h1 style="margin:6px 0 14px">${g.label}</h1>${freeHtml(T, h.q, out.free)}<h2>자세히 읽기</h2><div id="detail"></div><p class="disc">${esc(T.DISCLAIMER)}</p>`;
  openDetail(T, g, h);
}, 'me');

/* ---------- 내 결과 ---------- */
route(/^\/me$/, async () => {
  const s = store.get(); const T = await tarot();
  const when = t => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
  view.innerHTML = `<h1>내 결과</h1><p class="muted">이 기기에만 저장돼요. 브라우저 기록을 지우면 사라져요.</p>
  <h2>내 사주</h2>${s.me?.res ? `<a class="card" href="#/saju" style="display:block"><b style="font-family:var(--serif)">${esc(s.me.date)} 생${s.me.noTime || !s.me.time ? '' : ' ' + esc(s.me.time)}</b><p class="muted" style="margin:4px 0 0">눌러서 일주 풀이 다시 보기</p></a><button class="btn ghost" id="delme">내 생일 정보 지우기</button>` : '<div class="empty">아직 저장된 사주가 없어요.<br><a class="btn" href="#/saju" style="margin-top:14px">내 사주 보기</a></div>'}
  <h2>타로 기록</h2>${(s.tarot || []).length ? `<div class="list">${s.tarot.map(h => { const g = T.genreById(h.g); return `<a class="item" href="#/reading/${h.t}"><span><b>${g?.label || h.g}</b><br><span class="muted">${h.picks.map(p => T.cardById(p.id)?.ko).slice(0, 3).join(', ')}${h.picks.length > 3 ? ' 외' : ''}</span></span><span class="muted">${when(h.t)}</span></a>`; }).join('')}</div>` : '<div class="empty">아직 뽑은 카드가 없어요.<br><a class="btn gold" href="#/tarot/today" style="margin-top:14px">오늘의 타로</a></div>'}`;
  if ((s.asks || []).length) view.insertAdjacentHTML('beforeend', '<h2>상담 기록</h2>' + s.asks.map(h => `<details class="acc"><summary>${esc(h.q.slice(0, 26))}${h.q.length > 26 ? '…' : ''}</summary><div class="in">${paras(h.a)}<p class="muted">${when(h.t)} · 신통 도사</p></div></details>`).join(''));
  if ((s.fort || []).length) view.insertAdjacentHTML('beforeend', '<h2>자미두수·태국 점성술 풀이</h2>' + s.fort.map(h => `<details class="acc"><summary>${esc(h.title)} · ${when(h.t)}</summary><div class="in">${h.story ? `<p class="note">함께 보고 싶은 이야기: ${esc(h.story)}</p>` : ''}${paras(h.a)}</div></details>`).join(''));
  const d = $('#delme'); if (d) d.onclick = () => { if (confirm('저장된 생일 정보를 지울까요?')) { store.set({ me: null }); go(); } };
}, 'me');

route(/^\/all$/, async () => {
  view.innerHTML = '<a class="muted" href="#/">← 홈</a><h1 style="margin:6px 0 14px">요즘 제일 궁금한 건 뭐야?</h1>' + TCATS.slice(1).map(c => `<h2 style="margin:22px 0 10px;font-size:18px">${c}</h2><div class="tgrid">${TOPICS.filter(x => x.c.includes(c)).map(topicCard).join('')}</div>`).join('');
}, 'home');

/* ---------- 무료 모음 / 일간 10 / 카드 사전 ---------- */
route(/^\/free$/, async () => {
  view.innerHTML = `<a class="muted" href="#/">← 홈</a><h1 style="margin:6px 0 14px">신통 도사와 무료로 알아보기</h1><div class="glist">${FREE.map(([a, b, h]) => `<a href="${h}"><span><b>${a}</b><small>${b}</small></span><i>→</i></a>`).join('')}</div>${FOOT}`;
}, 'home');

route(/^\/stems$/, async () => {
  const S = await saju(); const all = S.allChars();
  view.innerHTML = `<a class="muted" href="#/">← 홈</a><h1 style="margin:6px 0 4px">일간 10가지</h1><p class="muted" style="margin:0 0 14px">일간은 사주에서 ‘나’를 뜻하는 글자예요. 갑목부터 계수까지 눌러서 읽어 보세요.</p>`
    + S.stemList().map((s, i) => `<details class="acc" ${i === 0 ? 'open' : ''}><summary><span><b>${s.hanja} ${s.stem}${s.element}</b> · ${esc(s.title)}</span></summary><div class="in prose"><img class="simg" src="/img/stem/${s.id}.webp" alt="${esc(s.title)}" loading="lazy"><p class="muted">${s.element}(${s.yinyang}) · ${esc(s.motif)}</p>${s.samples.map(q => `<blockquote>${esc(q)}</blockquote>`).join('')}<p class="muted" style="margin-bottom:8px">${s.stem}${s.element} 일간의 일주</p><div class="chips">${all.filter(c => c.ganji[0] === s.hanja).map(c => `<a class="chip" href="#/char/${c.index}">${c.ko}</a>`).join('')}</div></div></details>`).join('')
    + `<a class="btn" href="#/saju" style="margin-top:14px">내 일간 찾기</a>${FOOT}`;
}, 'saju');

route(/^\/cards$/, async () => {
  const T = await tarot();
  const SU = [['all', '전체'], ['major', '메이저'], ['wands', '완드'], ['cups', '컵'], ['swords', '소드'], ['pentacles', '펜타클']];
  const draw = k => T.CARDS.filter(c => k === 'all' || (c.suit || 'major') === k).map(c => `<a class="dc" href="/card/${c.id}"><img src="${deck(c.id)}" alt="${esc(c.ko)}" loading="lazy"><span>${esc(c.ko)}</span></a>`).join('');
  view.innerHTML = `<a class="muted" href="#/tarot">← 타로와 운세</a><h1 style="margin:6px 0 4px">타로 78장 카드 뜻</h1><p class="muted" style="margin:0 0 12px">카드를 누르면 정방향과 역방향 풀이가 나와요.</p><div class="tchips" id="su">${SU.map(([k, l], i) => `<button class="tchip ${i ? '' : 'on'}" data-k="${k}">${l}</button>`).join('')}</div><div class="dgrid" id="dg">${draw('all')}</div>`;
  $('#su').onclick = e => { const b = e.target.closest('button'); if (!b) return; [...$('#su').children].forEach(x => x.classList.toggle('on', x === b)); $('#dg').innerHTML = draw(b.dataset.k); };
}, 'tarot');

route(/^\/card\/([a-z0-9-]+)$/, async m => {
  const T = await tarot(); const c = T.cardById(m[1]); if (!c) return (location.hash = '#/cards');
  const lib = await T.load(); const d = lib.cards[c.id] || {};
  const side = (s, label) => { const x = d[s]; if (!x) return ''; const g = x.general || {};
    return `<details class="acc" ${s === 'upright' ? 'open' : ''}><summary>${label}</summary><div class="in"><p class="ckw" style="margin-bottom:10px">${(x.keywords || []).map(k => '#' + esc(k)).join(' ')}</p><p>${esc(g.line || '')}</p>${(g.detail || []).map(p => `<p>${esc(p)}</p>`).join('')}${g.advice ? `<p class="note">💡 ${esc(g.advice)}</p>` : ''}${[['love', '연애'], ['money', '재물'], ['career', '직업']].map(([k, l]) => x[k]?.line ? `<p><b>${l}</b> · ${esc(x[k].line)}</p>` : '').join('')}</div></details>`; };
  view.innerHTML = `<a class="muted" href="#/cards">← 카드 사전</a><div class="cardtop"><img src="${deck(c.id)}" alt="${esc(c.ko)}"><div><h1>${esc(c.ko)}</h1><p class="muted">${esc(c.en || '')}</p><a class="chip" href="#/tarot/today" style="display:inline-block;margin-top:10px">오늘의 타로 뽑기</a></div></div>${side('upright', '정방향')}${side('reversed', '역방향')}<p class="disc">${esc(T.DISCLAIMER)}</p>${xlink('https://taro.pinda.kr/', 'taro', 'card_page', `${esc(c.ko)} 카드가 내 고민에 나온다면?`, '타로핀다 · 고민을 떠올리며 카드를 고르면 선생님이 풀어 줘요')}${FAM}`;
}, 'tarot');

/* ---------- 이용권(부적)과 결제 ---------- */
const won = n => Number(n).toLocaleString('ko-KR') + '원';
let WALLET = null;
async function loadWallet() {
  try { WALLET = await (await fetch('/api/wallet')).json(); } catch { WALLET = null; }
  const b = $('#tkbtn'); if (b && WALLET && typeof WALLET.tickets === 'number') b.innerHTML = WALLET.tickets > 0 ? `부적 ${WALLET.tickets}장 <i>›</i>` : '이용권 <i>›</i>';
  return WALLET;
}

// PayApp 결제창: 타로핀다 public/js/taro/pay-client.js 를 옮김.
// 휴대폰은 탭한 그 순간이 아니면 새 창을 막는다: 주문을 기다리기 전에 빈 결제창(PAY_WIN)을 먼저 열고, PayApp 이 그 창에 뜬다.
const PAY_WIN = 'PayAppWindow', PAYAPP_SRC = 'https://lite.payapp.kr/public/api/v2/payapp-lite.js';
let payLoading = null;
function loadPayAppScript() {
  if (window.PayApp) return Promise.resolve();
  payLoading ||= new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = PAYAPP_SRC; s.async = true;
    s.onload = () => (window.PayApp ? ok() : fail(new Error('payapp')));
    s.onerror = () => { payLoading = null; fail(new Error('payapp')); };
    document.head.appendChild(s);
  });
  return payLoading;
}
function openPayAppWindow(p) {
  const P = window.PayApp;
  P.setDefault('userid', p.userid); P.setDefault('shopname', p.shopname);
  for (const k of Object.keys(p)) if (k !== 'userid' && k !== 'shopname') P.setParam(k, p[k]);
  P.payrequest();
}
function preopenPay() {
  try {
    const w = window.open('', PAY_WIN, 'width=480,height=760,resizable=1,scrollbars=yes');
    try { w?.document?.write('<meta name="viewport" content="width=device-width,initial-scale=1"><p style="font:16px sans-serif;padding:24px">결제창을 여는 중이에요…</p>'); } catch {}
    return w || null;
  } catch { return null; }
}
function rememberOrder(j) {
  try { const list = JSON.parse(localStorage.getItem('insang_orders') || '[]').filter(o => o.id !== j.id); list.unshift({ id: j.id, key: j.key, at: Date.now() }); localStorage.setItem('insang_orders', JSON.stringify(list.slice(0, 20))); } catch {}
}
// getOrder(): 주문 응답을 주는 함수(새 주문 또는 결제창 다시 열기). 탭한 클릭 안에서 바로 불러야 한다.
async function payFor(getOrder, { tester = false } = {}) {
  const pre = tester ? null : preopenPay();   // await 보다 먼저: 여기가 탭한 순간이다
  const closePre = () => { try { pre?.close(); } catch {} };
  try {
    const j = await getOrder();
    rememberOrder(j);
    const done = () => { location.hash = `#/pay/done?id=${j.id}&k=${j.key}`; };
    if (j.paid) { closePre(); return done(); }
    if (j.test) { closePre(); await fetch(`/api/order/${j.id}/mockpay?k=${j.key}`, { method: 'POST' }); return done(); }
    if (!j.pay) throw new Error('결제창을 열 수 없어요.');
    await loadPayAppScript();
    openPayAppWindow(j.pay);
    setTimeout(done, 900);
  } catch (e) { closePre(); throw e; }
}
const newOrder = plan => async () => {
  const t = new URLSearchParams(location.search).get('test');
  const res = await fetch('/api/order' + (t ? '?test=' + encodeURIComponent(t) : ''), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ plan }) });
  const j = await res.json(); if (!res.ok) throw new Error(j.error || '주문을 만들지 못했어요.'); return j;
};

route(/^\/shop$/, async () => {
  const w = await loadWallet();
  if (!w || !w.plans) { view.innerHTML = '<div class="empty">이용권 정보를 불러오지 못했어요.<br>잠시 뒤 다시 열어 주세요.</div>'; return; }
  const plans = w.plans.filter(p => !p.firstOnly || w.first);
  let sel = w.first ? 'first' : 'b3';
  const canBuy = w.payOn || w.tester;
  const draw = () => {
    const p = plans.find(x => x.id === sel);
    view.innerHTML = `<h1>이용권</h1>
    <div class="tk-have"><img src="/img/dosa.webp" alt=""><div><small>내 부적</small><b>${w.tickets}장</b></div><span>도사 질문·타로 상세·토정비결 열두 달<br>자미두수·태국 점성술 풀이 = 각 1장</span></div>
    <div class="plans">${plans.map(x => `<button class="plan ${x.id === sel ? 'on' : ''}" data-p="${x.id}"><span class="pl"><b>${x.label}</b>${x.tag ? `<em>${x.tag}</em>` : ''}<small>장당 ${won(x.per)}</small></span><span class="pr">${x.off > 0 ? `<i>-${x.off}%</i>` : ''}<b>${won(x.price)}</b></span></button>`).join('')}</div>
    <label class="chk" style="margin:14px 2px"><input type="checkbox" id="agree"> <span><a href="#/terms" style="text-decoration:underline">이용약관</a>과 <a href="#/refund" style="text-decoration:underline">환불 안내</a>를 확인했어요</span></label>
    <button class="btn gold" id="buy" ${canBuy ? '' : 'disabled'}>${canBuy ? `${p.label} 구매하기 (${won(p.price)})` : '결제를 준비하고 있어요'}</button>
    ${w.tester ? '<p class="note">테스터 인증됨: 실제 결제 없이 부적이 바로 들어와요.</p>' : ''}
    <ul class="dots" style="margin-top:18px">
      <li>부적은 도사 질문(무료 2번을 다 쓴 뒤), 타로 상세 풀이, 토정비결 열두 달 풀이, 자미두수·태국 점성술의 맞춤 풀이에 1장씩 쓰여요. 한 번 연 타로 풀이는 다시 볼 때 부적을 쓰지 않아요.</li><li>사주, 오늘의 운세, 궁합, 타로 카드 고르기와 한 줄 풀이, 오늘의 타로, 예/아니오, 자미두수 명반과 태국 점성술의 기본 풀이는 계속 무료예요.</li>
      <li>부적은 구매일로부터 1년 동안 쓸 수 있어요. 7일 자유 이용권은 구매 후 7일 동안 쓸 수 있어요.</li>
      <li>한 번도 쓰지 않은 부적은 구매 후 7일 안에 전액 환불돼요. 일부를 썼다면 쓴 만큼(1장 680원 기준)을 빼고 환불돼요.</li>
      <li>로그인하면 부적이 계정에 저장돼 다른 기기에서도 쓸 수 있어요. 로그인하지 않으면 구매한 기기의 브라우저에만 연결돼요.</li>
    </ul>
    <p class="disc"><a href="#/terms">이용약관</a> · <a href="#/refund">환불 안내</a> · <a href="#/privacy">개인정보처리방침</a></p>`;
    view.querySelector('.plans').onclick = e => { const b = e.target.closest('.plan'); if (!b) return; const ag = $('#agree').checked; sel = b.dataset.p; draw(); $('#agree').checked = ag; };
    $('#buy').onclick = async () => {
      if (!$('#agree').checked) return toast('이용약관과 환불 안내를 확인해 주세요');
      const btn = $('#buy'); btn.disabled = true;
      try { await payFor(newOrder(sel), { tester: w.tester }); } catch (e) { toast(e.message === 'payapp' ? '결제창을 불러오지 못했어요' : e.message); btn.disabled = false; }
    };
  };
  draw();
}, 'me');

route(/^\/pay\/done(?:\?(.*))?$/, async m => {
  const q = new URLSearchParams(m[1] || ''), id = q.get('id') || '', k = q.get('k') || '', here = location.hash;
  const st = async () => { try { const r = await fetch(`/api/order/status?id=${encodeURIComponent(id)}&k=${encodeURIComponent(k)}`); return r.ok ? await r.json() : { state: 'none' }; } catch { return null; } };
  const show = s => {
    if (s?.state === 'paid') { view.innerHTML = `<div class="paydone"><img src="/img/dosa.webp" alt=""><h1>부적 ${s.got}장이 들어왔어요</h1><p class="muted">지금 내 부적은 ${s.tickets}장이에요.</p>${sessionStorage.getItem('insang.back') ? `<a class="btn gold" href="${esc(sessionStorage.getItem('insang.back'))}">보던 타로 풀이로 돌아가기</a><a class="btn ghost" href="#/ask" style="margin-top:10px">도사에게 묻기</a>` : '<a class="btn gold" href="#/ask">도사에게 묻기</a>'}<a class="btn ghost" href="#/" style="margin-top:10px">홈으로</a></div>`; sessionStorage.removeItem('insang.back'); loadWallet(); return true; }
    if (s?.state === 'canceled') { view.innerHTML = '<div class="paydone"><h1>환불된 주문이에요</h1><a class="btn" href="#/shop">이용권으로 돌아가기</a></div>'; return true; }
    if (s?.state === 'none') { view.innerHTML = '<div class="paydone"><h1>주문을 찾지 못했어요</h1><a class="btn" href="#/shop">이용권으로 돌아가기</a></div>'; return true; }
    return false;
  };
  view.innerHTML = `<div class="paydone"><img src="/img/dosa.webp" alt=""><h1>결제를 확인하고 있어요</h1><p class="muted">결제창에서 결제를 마치면 이 화면이 자동으로 바뀌어요.</p><p class="dots3" style="justify-content:center;margin:18px 0"><i></i><i></i><i></i></p><button class="btn ghost" id="reopen">결제창 다시 열기</button><a class="btn ghost" href="#/shop" style="margin-top:10px">이용권으로 돌아가기</a></div>`;
  $('#reopen').onclick = async () => { try { await payFor(async () => { const r = await fetch(`/api/order/pay?id=${encodeURIComponent(id)}&k=${encodeURIComponent(k)}`); const j = await r.json(); if (!r.ok) throw new Error(j.error || '결제창을 열 수 없어요.'); return j; }); } catch (e) { toast(e.message); } };
  for (let i = 0; i < 200 && location.hash === here; i++) { if (show(await st())) return; await new Promise(r => setTimeout(r, i < 30 ? 2000 : 5000)); }
}, 'me');

/* ---------- 약관·환불·개인정보 ---------- */
const SELLER = '상호 애드블스 · 대표 박서희 · 사업자등록번호 479-93-02093';
const CONTACT = '카카오톡 ID newtr 또는 playskang@gmail.com';
const legal = (title, date, html) => `<a class="muted" href="#/">← 홈</a><h1 style="margin:6px 0 4px">${title}</h1><p class="muted" style="margin:0 0 14px">시행일: ${date}</p><div class="card prose legal">${html}</div><p class="disc">${SELLER}<br>문의 ${CONTACT}</p>`;
const REFUND_HTML = `<p>부적(이용권)의 환불은 「전자상거래 등에서의 소비자보호에 관한 법률」에 따라 다음과 같이 처리합니다.</p>
<p><strong>한 번도 쓰지 않은 경우</strong><br>구매일로부터 7일 이내 전액 환불</p>
<p><strong>일부를 쓴 경우</strong><br>쓴 장수를 정가(1장 680원) 기준으로 뺀 뒤 남은 금액 환불</p>
<p><strong>회사의 사정으로 서비스를 이용하지 못한 경우</strong><br>이용하지 못한 만큼에 해당하는 금액 환불</p>
<p>환불 요청은 ${CONTACT}으로 접수하며, 접수일로부터 3영업일 이내에 처리합니다. 결제가 취소되면 해당 주문으로 받은 부적은 회수됩니다.</p>`;
route(/^\/refund$/, async () => { view.innerHTML = legal('환불 안내', '2026년 12월 3일', REFUND_HTML); }, 'me');
route(/^\/terms$/, async () => {
  view.innerHTML = legal('이용약관', '2026년 12월 3일', `
<h3>제1조 (목적)</h3><p>이 약관은 애드블스(이하 "회사")가 제공하는 인생핀다 사주 서비스(https://insang.pinda.kr, 이하 "서비스")의 이용 조건과 절차, 회사와 이용자의 권리·의무 및 책임 사항을 정하는 것을 목적으로 합니다.</p>
<h3>제2조 (정의)</h3><p><strong>서비스</strong>: 회사가 제공하는 사주·타로·운세 콘텐츠와 상담 서비스를 말합니다.<br><strong>이용자</strong>: 이 약관에 따라 서비스를 이용하는 회원과 비회원을 말합니다. 서비스는 로그인 없이도 이용할 수 있습니다.<br><strong>회원</strong>: 카카오 또는 구글 계정으로 로그인해 서비스를 이용하는 사람을 말합니다.<br><strong>신통 도사</strong>: 이용자의 고민에 답하는 상담 캐릭터입니다. AI로 만든 캐릭터이며 실제 인물이 아니고, 답변은 AI가 사주 계산값을 바탕으로 작성합니다.<br><strong>부적(이용권)</strong>: 신통 도사에게 추가로 질문하거나 타로 상세 풀이, 자미두수·태국 점성술의 도사 풀이를 여는 데 쓰는 유료 이용권을 말합니다.<br><strong>타로 상세 풀이</strong>: 이용자가 뽑은 카드를 바탕으로 회사가 미리 작성한 글을 조합하고 도사 총평을 더해 제공하는 유료 디지털 콘텐츠를 말합니다.</p>
<h3>제3조 (약관의 효력과 변경)</h3><p>이 약관은 서비스 화면에 게시함으로써 효력이 발생합니다. 회사는 관련 법령을 위반하지 않는 범위에서 약관을 변경할 수 있으며, 변경 시 적용일과 변경 사유를 적용일 7일 전부터 서비스 화면에 공지합니다. 이용자에게 불리한 변경은 30일 전에 공지합니다.</p>
<h3>제4조 (서비스의 제공)</h3><p>회사는 만세력과 일주 풀이, 오늘의 운세와 띠별 운세, 토정비결, 자미두수, 태국 점성술, 타로, 궁합, 신통 도사 상담을 제공합니다. 화면에 나오는 도사, 박사, 점술가 등은 풀이를 안내하는 캐릭터이며 실제 인물이 아닙니다. 서비스는 연중무휴 24시간 제공함을 원칙으로 하되, 시스템 점검, 설비 장애, 통신 두절, 천재지변 등 불가피한 사유가 있으면 일시 중단될 수 있습니다.</p>
<h3>제5조 (무료 이용과 부적)</h3><p>만세력과 일주 풀이, 오늘의 운세, 궁합, 타로 카드 뽑기와 한 줄 풀이, 오늘의 타로와 예/아니오 상세 풀이는 무료입니다. 신통 도사 상담은 한 사람(기기)당 2회까지 무료이며, 무료 범위는 회사 정책에 따라 바뀔 수 있습니다.</p><p>자미두수 명반과 태국 점성술의 기본 풀이는 무료입니다. 무료 횟수를 모두 쓴 뒤의 도사 질문 1회, 타로 상세 풀이 1회, 토정비결 열두 달 풀이 1회, 자미두수 또는 태국 점성술의 맞춤 풀이 1회를 여는 데 각각 부적 1장을 씁니다. 토정비결의 괘와 총운 앞부분, 띠별 오늘의 운세는 무료입니다. 답변이나 풀이를 받지 못한 경우에는 부적이 쓰이지 않습니다. 한 번 연 타로 상세 풀이는 연 기기에서 다시 볼 때 부적을 쓰지 않습니다.</p><p>부적은 구매일로부터 1년 동안, 7일 자유 이용권으로 받은 부적은 구매 후 7일 동안 유효하며, 유효기간이 지난 부적은 소멸합니다. 유효기간이 먼저 끝나는 부적부터 쓰입니다.</p><p>로그인하지 않고 산 부적은 구매한 기기의 브라우저에 연결됩니다. 로그인하면 그 기기의 부적과 연 풀이가 계정으로 옮겨져 다른 기기에서도 쓸 수 있습니다. 브라우저 기록을 지우거나 기기를 바꿔 부적이 보이지 않으면 문의처로 요청해 주세요. 결제 내역을 확인한 뒤 다시 연결해 드립니다.</p>
<h3>제6조 (결제와 환불)</h3><p>부적의 결제는 페이앱(PayApp)을 통한 신용카드, 계좌이체, 휴대폰 결제 등으로 이루어집니다.</p>${REFUND_HTML}
<h3>제7조 (이용자의 의무)</h3><p>이용자는 서비스를 자동화된 수단으로 과도하게 호출하거나 시스템에 부하를 주는 행위, 서비스의 콘텐츠를 무단으로 복제·배포하거나 상업적으로 이용하는 행위, 타인의 명예를 훼손하거나 불법적인 목적으로 서비스를 이용하는 행위, 회사의 사전 동의 없이 서비스를 영리 목적으로 재판매하는 행위를 해서는 안 됩니다.</p>
<h3>제8조 (서비스 내용의 성격과 책임의 한계)</h3><p>서비스가 제공하는 모든 해석과 조언은 전통 이론에 기반한 참고 정보이며, 미래를 확정적으로 예측하거나 보증하지 않습니다. 서비스는 의료·법률·세무·투자 등 전문 자격을 요하는 조언을 제공하지 않으며, 이를 대체할 수 없습니다.</p><p>이용자가 서비스의 해석을 근거로 내린 결정과 그 결과에 대한 책임은 이용자 본인에게 있습니다. 회사는 천재지변, 불가항력, 이용자의 귀책 사유로 발생한 손해에 대해 책임을 지지 않습니다.</p>
<h3>제9조 (저작권)</h3><p>서비스에 게시된 글, 이미지, 디자인 등 회사가 제작한 콘텐츠의 저작권은 회사에 있습니다. 이용자는 개인적·비상업적 목적으로 열람하고 출처를 밝혀 공유할 수 있으나, 회사의 사전 동의 없이 복제·전송·배포·2차 저작물 작성을 할 수 없습니다. 신통 도사의 답변은 이용자가 자유롭게 활용할 수 있습니다.</p>
<h3>제10조 (회원 탈퇴와 이용 제한)</h3><p>회원은 언제든지 문의처로 탈퇴를 요청할 수 있으며, 회사는 지체 없이 처리합니다. 회사는 이용자가 제7조의 의무를 위반한 경우 사전 통지 후 서비스 이용을 제한할 수 있습니다. 다만 긴급한 경우 사후에 통지할 수 있습니다.</p>
<h3>제11조 (개인정보 보호)</h3><p>회사는 이용자의 개인정보를 관련 법령에 따라 보호하며, 자세한 내용은 <a href="#/privacy" style="text-decoration:underline">개인정보처리방침</a>에서 정합니다.</p>
<h3>제12조 (분쟁 해결)</h3><p>서비스 이용과 관련해 분쟁이 발생한 경우 회사와 이용자는 성실히 협의해 해결합니다. 협의가 이루어지지 않을 경우 관할 법원은 민사소송법에 따릅니다. 이 약관은 대한민국 법령에 따라 해석됩니다.</p>`);
}, 'me');
route(/^\/privacy$/, async () => {
  view.innerHTML = legal('개인정보처리방침', '2026년 12월 3일', `
<p>애드블스(이하 "회사")는 인생핀다 사주 서비스(https://insang.pinda.kr)를 운영하며, 이용자의 개인정보를 소중히 다루고 관련 법령을 지킵니다. 서비스는 로그인 없이도 이용할 수 있습니다.</p>
<h3>1. 처리하는 정보와 목적</h3>
<p><strong>카카오 로그인: 카카오 회원번호(고유 식별값), 닉네임 / 구글 로그인: 구글 계정의 고유 식별값, 이름, 이메일</strong><br>회원 식별과 로그인, 부적과 연 풀이를 계정에 연결하는 데 씁니다. 로그인은 선택입니다.</p>
<p><strong>생년월일, 태어난 시간, 성별</strong><br>만세력과 일주 풀이, 오늘의 운세, 궁합 계산에 씁니다. 계산은 이용자의 기기에서 이루어지고, 입력값은 이용자 기기의 브라우저에만 저장되며 회사 서버로 전송하지 않습니다.</p>
<p><strong>토정비결의 괘 번호</strong><br>괘는 이용자의 기기에서 계산하고, 풀이 글을 불러오기 위해 괘 번호와 볼 해만 서버로 전송합니다. 생년월일은 전송하지 않습니다.</p>
<p><strong>자미두수 명반(별의 배치)과 태국 점성술의 태어난 요일 별, 함께 보고 싶은 이야기</strong><br>도사 풀이를 열 때 답변을 만들기 위해 서버를 거쳐 AI 서비스로 전송합니다. 생년월일은 전송하지 않으며, 풀이는 회사 서버에 저장하지 않고 이용자 기기에만 기록됩니다.</p>
<p><strong>신통 도사 상담 질문과 사주 여덟 글자(간지), 성별</strong><br>답변을 만들기 위해 서버를 거쳐 AI 서비스로 전송합니다. 이름과 생년월일은 전송하지 않으며, 질문과 답변은 회사 서버에 저장하지 않고 이용자 기기에만 기록됩니다.</p>
<p><strong>부적으로 연 타로 상세 풀이(뽑은 카드, 적은 질문, 도사 총평)</strong><br>다시 볼 수 있도록 서버에 저장합니다. 도사 총평을 만들기 위해 뽑은 카드와 질문이 AI 서비스로 전송됩니다.</p>
<p><strong>결제 내역(상품, 금액, 일시, 결제사 거래번호)과 이용권 지갑 식별값</strong><br>결제 처리, 부적 적립과 사용, 환불·문의 응대에 씁니다. 결제할 때 결제사에 입력한 휴대폰 번호나 카드 정보는 회사가 저장하지 않습니다.</p>
<p><strong>쿠키</strong><br>무료 질문 사용 횟수와 이용권 지갑을 이 기기에 연결하기 위해 씁니다.</p>
<p><strong>접속 IP 주소</strong><br>과도한 호출을 막기 위해 알아볼 수 없게 바꾼 값으로 하루 사용 횟수만 셉니다.</p>
<h3>2. 보유 및 이용 기간</h3>
<p>회원 정보: 회원 탈퇴 시까지. 탈퇴를 요청하면 지체 없이 파기합니다.<br>결제 기록: 「전자상거래 등에서의 소비자보호에 관한 법률」에 따라 5년 보관합니다.<br>이용권 지갑과 부적 사용 기록: 부적의 유효기간이 끝난 뒤 결제 기록과 같은 기간 보관합니다.<br>부적으로 연 타로 상세 풀이: 연 날로부터 365일 보관한 뒤 삭제합니다.<br>IP 기반 하루 사용 횟수: 2일 뒤 자동 삭제합니다.<br>기기에 저장된 생일, 타로 기록, 상담 기록: 메뉴의 "저장된 생년정보 삭제" 또는 브라우저 기록 삭제로 이용자가 직접 지울 수 있습니다.</p>
<h3>3. 처리 위탁 및 국외 이전</h3>
<p>Cloudflare, Inc. (미국): 서비스 서버 운영, 결제·이용권 데이터 저장<br>(주)유디아이디 페이앱: 부적 결제 처리(상품명, 결제 금액 전달)<br>(주)카카오, Google LLC: 소셜 로그인 인증<br>Anthropic, PBC (미국): 신통 도사 답변과 타로 상세 풀이의 도사 총평 생성. 질문 내용과 사주 여덟 글자, 성별, 뽑은 카드가 전송되며 이름과 생년월일은 전송하지 않습니다.</p>
<h3>4. 제3자 제공</h3><p>회사는 위 처리 위탁 외에 이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만 법령에 따라 요구되는 경우는 예외입니다.</p>
<h3>5. 이용자의 권리</h3><p>이용자는 언제든지 자신의 정보 열람, 정정, 삭제, 처리 정지를 요청할 수 있습니다. 아래 문의처로 요청하시면 지체 없이 처리합니다.</p>
<h3>6. 파기 방법</h3><p>보유 기간이 끝나거나 목적이 달성된 정보는 복구할 수 없는 방법으로 지체 없이 삭제합니다.</p>
<h3>7. 안전성 확보 조치</h3><p>전송 구간 암호화(HTTPS), 쿠키 서명, 접근 권한 최소화 등의 조치를 하고 있습니다.</p>
<h3>8. 문의처</h3><p>애드블스 · ${CONTACT}</p>
<h3>9. 변경</h3><p>이 방침이 바뀌면 시행 전에 서비스 화면을 통해 알립니다.</p>`);
}, 'me');

/* ---------- 봐 주는 이들 소개 ---------- */
route(/^\/masters$/, async () => {
  view.innerHTML = `<a class="muted" href="#/">← 홈</a><h1 style="margin:6px 0 4px">누구에게 물어볼까?</h1><p class="lead">저마다 보는 방법이 달라요. 무엇을 근거로 어떤 기운을 읽는지 살펴보고 골라 보세요.</p>
  <div class="mlist">${MASTERS.map(m => `<a class="mcard" href="#/master/${m.id}"><div class="mp" style="background:${m.bg}"><img src="${m.img}" alt="${m.name}" loading="lazy"></div><div class="mt"><small>${m.role}</small><b>${m.name}</b><p>${m.method}</p></div></a>`).join('')}</div>${FOOT}`;
}, 'home');
route(/^\/master\/([a-z]+)$/, async mm => {
  const m = masterById(mm[1]); if (!m) return (location.hash = '#/masters');
  view.innerHTML = `<a class="muted" href="#/masters">← 모두 보기</a>
  <div class="mhero" style="background:${m.bg}"><img src="${m.img}" alt="${m.name}"><div><small>${m.role}</small><h1>${m.name}</h1></div></div>
  <div class="card reading"><p class="leadline">${m.method}</p></div>
  <h2>어떤 원리로 보나요</h2><div class="card reading">${paras([m.principle])}</div>
  <h2>무엇을 읽나요</h2><div class="card reading"><p>${m.energy}</p></div>
  <h2>이럴 때 물어보세요</h2><div class="card reading"><p>${m.good}</p></div>
  <h2>${m.name}에게 보기</h2><div class="glist">${m.links.map(([h, t]) => `<a href="${h}"><span>${t}</span><i>→</i></a>`).join('')}</div>
  <h2>다른 이들</h2><div class="hs">${MASTERS.filter(x => x.id !== m.id).map(x => `<a class="mchip" href="#/master/${x.id}"><span style="background:${x.bg}"><img src="${x.img}" alt="" loading="lazy"></span><b>${x.name}</b><small>${x.role}</small></a>`).join('')}</div>`;
}, 'home');

/* ---------- 토정비결 ---------- */
const TJ_UP = ['', '상괘', '중괘', '하괘'];
function tojeongFull(r) {
  return `<div class="card reading">${paras(r.total)}</div>
  <h2>열두 달 풀이</h2>${r.months.map((t, i) => t ? `<details class="acc" ${i === 0 ? 'open' : ''}><summary>음력 ${i + 1}월</summary><div class="in">${paras([t])}</div></details>` : '').join('')}
  ${r.good.length ? `<h2>힘쓰면 좋은 일</h2><div class="card"><ul class="dots">${r.good.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
  ${r.care.length ? `<h2>조심할 일</h2><div class="card"><ul class="dots warn">${r.care.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}`;
}
route(/^\/tojeong$/, async () => {
  const S = await saju(); const me = store.get().me || {};
  let year = 2027;
  view.innerHTML = `${masterBar('tojeong')}<h1>토정비결</h1><p class="lead">태어난 해와 달, 날의 수로 세 괘를 지어 한 해 열두 달의 흐름을 읽어요.</p>
  <div class="card"><label class="f" style="margin-top:0">볼 해</label><div class="seg" id="tyear"><button type="button" data-y="2027" class="on">2027 정미년</button><button type="button" data-y="2026">2026 병오년</button></div>
  <label class="f">생년월일 (양력)</label><input type="date" id="tdate" value="${me.date || ''}" min="1930-01-01" max="${dstr(kst())}">
  <button class="btn" id="tcast" style="margin-top:20px">내 괘 뽑기</button></div>
  <p class="note">음력 생일은 양력으로 바꿔서 넣어 주세요. 생일은 이 기기에서만 계산하고 서버로 보내지 않아요.</p>`;
  $('#tyear').onclick = e => { const b = e.target.closest('button'); if (!b) return; year = +b.dataset.y; [...$('#tyear').children].forEach(x => x.classList.toggle('on', x === b)); };
  $('#tcast').onclick = async () => {
    const v = $('#tdate').value; if (!v) return toast('생년월일을 넣어 주세요');
    const [y, mo, d] = v.split('-').map(Number);
    let c = null, f = null;
    try { c = S.tojeongCast({ y, mo, d }, year); f = await (await fetch('/api/tojeong/free?code=' + c.code)).json(); } catch (e) { console.error(e); }
    if (!c || !f?.name) return toast('괘를 짓지 못했어요. 생일을 다시 확인해 주세요');
    const P = f.parts;
    view.innerHTML = `<a class="muted" href="#/tojeong">← 다시 입력</a><h1 style="margin:6px 0 14px">${year}년 토정비결</h1>
    <div class="gwae"><img src="/img/m-tojeong.webp" alt=""><small>${c.code}괘</small><b>${esc(f.name)}</b><p>${esc(f.summary)}</p><div class="badges">${f.keywords.map(k => `<span>${esc(k)}</span>`).join('')}</div></div>
    <h2>괘를 지은 근거</h2>
    <div class="facts three"><div><small>상괘 ${P.upper.n}</small><b>${esc(P.upper.name)}</b><span>${esc(P.upper.image)}</span></div><div><small>중괘 ${P.middle.n}</small><b>${esc(P.middle.name)}</b></div><div><small>하괘 ${P.lower.n}</small><b>${esc(P.lower.name)}</b></div></div>
    <p class="note">세는 나이 ${c.age}세, 음력 생일 ${c.lunar.lunarMonth}월 ${c.lunar.lunarDay}일${c.lunar.leap ? '(윤달)' : ''}, ${year}년 태세 ${esc(c.taese)}로 지었어요. 상괘는 한 해의 큰 바탕, 중괘는 달의 흐름, 하괘는 날의 결을 뜻해요.</p>
    <h2>총운</h2><div id="tjbody"><div class="card reading">${paras([f.head])}<p class="muted" style="margin:0">이어지는 총운과 열두 달 풀이는 아래에서 열 수 있어요.</p></div>
    <h2>열두 달 풀이</h2><div id="tjlock"></div></div>
    <p class="disc">토정비결은 전통 해석에 바탕을 둔 참고용 풀이예요. 달은 음력 기준이에요.</p>`;
    window.scrollTo(0, 0);
    const saved = (store.get().tj || []).find(x => x.code === c.code && x.year === year);
    if (saved) { $('#tjbody').innerHTML = tojeongFull(saved); return; }
    let w = null; try { w = await (await fetch('/api/wallet')).json(); } catch {}
    const has = w?.tickets || 0, tester = !!w?.tester, box = $('#tjlock');
    box.innerHTML = `<div class="lock"><ul><li>총운 전체</li><li>음력 1월부터 12월까지 달마다 풀이</li><li>힘쓰면 좋은 일과 조심할 일</li></ul>
      <p class="muted">${tester ? '테스터 인증됨: 부적 없이 열 수 있어요.' : has > 0 ? `내 부적 ${has}장 · 열두 달 풀이에 1장을 써요.` : '열두 달 풀이는 부적 1장으로 열 수 있어요. 한 번 열면 이 기기에서 다시 볼 때는 부적을 쓰지 않아요.'}</p>
      <button class="btn gold" id="tjopen">${tester ? '열두 달 풀이 열기' : has > 0 ? '부적 1장으로 열두 달 풀이 열기' : '부적 구매하고 열두 달 풀이 열기'}</button></div>`;
    $('#tjopen').onclick = async () => {
      if (!tester && has <= 0) { sessionStorage.setItem('insang.back', '#/tojeong'); location.hash = '#/shop'; return; }
      $('#tjopen').disabled = true;
      let res = null, r = null; try { res = await fetch('/api/tojeong/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: c.code, year }) }); r = await res.json(); } catch {}
      if (r?.months) { store.set({ tj: [{ t: Date.now(), code: c.code, year, name: r.name, total: r.total, months: r.months, good: r.good, care: r.care }, ...(store.get().tj || [])].slice(0, 6) }); $('#tjbody').innerHTML = tojeongFull(r); loadWallet(); $('#tjbody').scrollIntoView({ behavior: 'smooth' }); return; }
      if (res?.status === 402) { toast('부적이 필요해요'); sessionStorage.setItem('insang.back', '#/tojeong'); location.hash = '#/shop'; return; }
      toast('풀이를 열지 못했어요. 부적은 쓰이지 않았어요.'); $('#tjopen').disabled = false;
    };
  };
}, 'tarot');

/* ---------- 띠별 오늘의 운세 ---------- */
route(/^\/ddi$/, async () => {
  const S = await saju(); const f = S.ddiFortune(new Date()); const me = store.get().me;
  const mine = me?.y ? S.ddiOfYear(me.y).id : null;
  const items = [...f.items].sort((a, b) => (b.id === mine) - (a.id === mine));
  view.innerHTML = `${masterBar('iljin')}<h1>띠별 오늘의 운세</h1><p class="lead">${f.day.y}년 ${f.day.m}월 ${f.day.d}일 ${f.day.week}요일, ${f.day.ko}일이에요. 내 띠를 눌러 보세요.</p>
  ${items.map(x => `<details class="acc" ${x.id === mine ? 'open' : ''}><summary><span>${x.emoji} <b>${x.name}</b>${x.id === mine ? ' <em class="mine">내 띠</em>' : ''}</span><span class="lv lv${x.score}">${x.label}</span></summary><div class="in">
    <p class="leadline">${esc(x.head)}</p><p><b>재물</b> · ${esc(x.money)}</p><p><b>애정</b> · ${esc(x.love)}</p><p><b>일</b> · ${esc(x.work)}</p><p class="note">💡 ${esc(x.tip)}</p>
    <p class="muted" style="font-size:13px">${esc(x.evidence)}<br>${x.years.slice(-6).join(', ')}년생</p></div></details>`).join('')}
  <p class="disc">띠와 오늘 일진의 합·충, 오행의 상생·상극으로 읽는 가벼운 참고용이에요. 띠는 양력 연도로 나눴어요. 1~2월에 태어났다면 설이나 입춘 전이면 앞의 띠로 보기도 해요.</p>
  <a class="btn gold" href="#/today" style="margin-top:14px">내 일간으로 오늘의 운세 보기</a>`;
}, 'today');

/* ---------- 사주로 보는 주제별 풀이 (일주 풀이에서 해당 대목만) ---------- */
const SAJU_PARTS = { love: ['연애', '내 연애 스타일'], job: ['직업', '직업과 적성'], money: ['재물', '내 재물운'], y2027: ['2027', '2027년 운세'] };
route(/^\/saju\/(love|job|money|y2027)$/, async m => {
  const me = store.get().me, key = m[1], [word, title] = SAJU_PARTS[key];
  if (!me?.res) { sessionStorage.setItem('insang.after', '#/saju/' + key); location.hash = '#/saju'; setTimeout(() => toast('생일을 먼저 넣어 주세요'), 400); return; }
  const S = await saju(); const r = S.readSaju(me), c = r.char;
  const secs = S.charPage(r.charIndex).split(/^## /m).slice(1).map(p => { const [h, ...b] = p.split('\n'); return { h, body: b.join('\n') }; });
  let hit = secs.filter(s => s.h.includes(word));
  if (key === 'love') { const g = me.gender === '여성' ? '여자' : me.gender === '남성' ? '남자' : null; if (g) hit = [...hit, ...secs.filter(s => s.h.includes(g))]; }
  view.innerHTML = `${masterBar('myeong')}
  <a class="minihero" href="#/saju" style="background:${grad(c.palette)}"><img src="/img/t/${c.id}.webp" alt=""><div><small>${c.ko}일주</small><b>${esc(c.name)}</b></div><i>›</i></a>
  <h1 style="margin:16px 0 12px">${title}</h1>
  ${hit.length ? hit.map(s => `<div class="card prose reading"><h3>${esc(s.h)}</h3>${md(s.body)}</div>`).join('') : '<div class="card"><p class="muted" style="margin:0">이 일주의 해당 풀이를 준비하고 있어요.</p></div>'}
  <h2>다른 풀이도 보기</h2><div class="glist">${Object.entries(SAJU_PARTS).filter(([k]) => k !== key).map(([k, v]) => `<a href="#/saju/${k}"><span>${v[1]}</span><i>→</i></a>`).join('')}<a href="#/ohaeng"><span>오행 보완</span><i>→</i></a><a href="#/saju"><span>내 사주 전체 보기</span><i>→</i></a></div>${DISC}`;
}, 'saju');

/* ---------- 오행 보완 ---------- */
const OHAENG = {
  목: { mean: '자라고 뻗는 기운이에요. 시작하는 힘과 추진력을 뜻해요.', color: '초록, 청록', dir: '동쪽', season: '봄', act: '아침 산책, 화분 가꾸기, 새로운 것 배우기' },
  화: { mean: '퍼지고 드러나는 기운이에요. 열정과 표현력을 뜻해요.', color: '빨강, 분홍', dir: '남쪽', season: '여름', act: '햇볕 쬐기, 사람 만나기, 생각을 말과 글로 표현하기' },
  토: { mean: '받치고 모으는 기운이에요. 믿음과 꾸준함을 뜻해요.', color: '노랑, 황토색', dir: '가운데', season: '환절기', act: '규칙적인 식사, 정리정돈, 작은 약속 지키기' },
  금: { mean: '맺고 끊는 기운이에요. 결단과 원칙을 뜻해요.', color: '흰색, 은색', dir: '서쪽', season: '가을', act: '필요 없는 것 버리기, 마감 정하기, 몸을 단련하기' },
  수: { mean: '흐르고 스미는 기운이에요. 지혜와 유연함을 뜻해요.', color: '검정, 남색', dir: '북쪽', season: '겨울', act: '충분한 잠, 물 자주 마시기, 혼자 생각을 정리하는 시간' },
};
route(/^\/ohaeng$/, async () => {
  const me = store.get().me;
  if (!me?.res) { sessionStorage.setItem('insang.after', '#/ohaeng'); location.hash = '#/saju'; setTimeout(() => toast('생일을 먼저 넣어 주세요'), 400); return; }
  const S = await saju(); const r = S.readSaju(me);
  const max = Math.max(...r.elements.map(e => e.n)), min = Math.min(...r.elements.map(e => e.n));
  const many = r.elements.filter(e => e.n === max), few = r.elements.filter(e => e.n === min);
  const card = (e, kind) => { const o = OHAENG[e.el]; return `<div class="card reading" style="border-left:5px solid ${e.color}"><p class="leadline"><b style="color:${e.color}">${e.hanja} ${e.el}</b> · ${e.n}개</p><p>${o.mean}</p>${kind === 'few' ? `<p><b>채우는 색</b> · ${o.color}<br><b>방향과 계절</b> · ${o.dir}, ${o.season}<br><b>해 보면 좋은 일</b> · ${o.act}</p>` : '<p>넘치는 기운은 쓰는 쪽으로 풀어 주면 좋아요. 이 기운이 향하는 일을 하나 정해 꾸준히 써 보세요.</p>'}</div>`; };
  view.innerHTML = `${masterBar('myeong')}<h1>오행 보완</h1><p class="lead">내 사주 ${r.total}글자를 목·화·토·금·수로 나눠 많은 기운과 모자란 기운을 봐요.</p>
  <div class="card">${r.elements.map(e => `<div class="bar"><b style="color:${e.color}">${e.hanja}</b><div class="t"><i style="width:${Math.max(4, e.n / r.total * 100 * 2.2)}%;background:${e.color}"></i></div><span>${e.n}</span></div>`).join('')}</div>
  <h2>${min === 0 ? '드러나지 않은 기운' : '가장 적은 기운'}</h2>${few.map(e => card(e, 'few')).join('')}
  <h2>가장 많은 기운</h2>${many.map(e => card(e, 'many')).join('')}
  <p class="note">글자 수만 센 간단한 보기예요. 명리에서는 태어난 계절과 글자 사이의 힘까지 따져서 나에게 필요한 기운을 정해요. 색과 방향은 전통적으로 짝지어 온 것으로, 가볍게 참고해 주세요.</p>
  <h2>이어서 보기</h2><div class="glist">${Object.entries(SAJU_PARTS).map(([k, v]) => `<a href="#/saju/${k}"><span>${v[1]}</span><i>→</i></a>`).join('')}</div>${DISC}`;
}, 'saju');

/* ---------- 자미두수 · 태국 점성술 ---------- */
const ziweiLib = async () => { await loadJs('/js/ziwei.js'); return globalThis.InsangZiwei; };
const ZW_STAR = {
  자미: '가운데에 서는 임금의 별이에요. 품위와 책임감이 있고 스스로 중심을 잡으려 해요.', 천기: '머리가 빠르고 계획을 잘 세우는 별이에요. 생각이 많고 변화에 민감해요.',
  태양: '밝게 드러나고 베푸는 별이에요. 바깥 활동과 명예를 중요하게 여겨요.', 무곡: '재물과 결단의 별이에요. 실행이 빠르고 맺고 끊음이 분명해요.',
  천동: '복과 여유의 별이에요. 온화하고 즐거움을 아는 대신 느긋해지기 쉬워요.', 염정: '열정과 원칙이 함께 있는 별이에요. 매력과 승부욕이 강해요.',
  천부: '곳간을 지키는 별이에요. 안정과 관리에 능하고 신중해요.', 태음: '섬세하고 차분한 달의 별이에요. 감성이 깊고 차곡차곡 모으는 힘이 있어요.',
  탐랑: '다재다능하고 사람을 끄는 별이에요. 하고 싶은 것이 많고 사교적이에요.', 거문: '말과 분석의 별이에요. 깊이 파고드는 대신 말로 인한 오해를 조심해야 해요.',
  천상: '돕고 균형을 잡는 별이에요. 믿음직하고 중재를 잘해요.', 천량: '어른스럽게 보살피는 별이에요. 원칙을 지키고 남을 챙겨요.',
  칠살: '혼자 길을 뚫는 장수의 별이에요. 독립심과 결단력이 강하고 굴곡을 겪으며 커요.', 파군: '낡은 것을 허물고 새로 여는 별이에요. 변화를 두려워하지 않아요.',
};
// 생일 입력 + 함께 보고 싶은 이야기. needTime: 시간이 꼭 필요한 풀이
function fortuneForm({ title, lead, needTime, needGender, cta, master, samples }) {
  const me = store.get().me || {};
  return `${masterBar(master)}<h1>${title}</h1><p class="lead">${lead}</p>
  <div class="card">${birthForm('f', me)}
    <label class="f">함께 보고 싶은 이야기 <span class="muted" style="font-weight:400">(선택)</span></label>
    <p class="smlabel" style="margin-top:0">눌러서 고르거나 아래에 직접 적어 주세요</p>${sampleHtml(samples, 'fss')}
    <textarea id="fstory" maxlength="300" placeholder="떠오르는 대로 편하게 적어 주세요" style="margin-top:10px"></textarea>
    <button class="btn" id="fgo" style="margin-top:20px">${cta}</button></div>
  <p class="note">${needTime ? '태어난 시간이 꼭 필요한 풀이예요. ' : ''}${needGender ? '성별도 골라 주세요. ' : ''}음력 생일은 양력으로 바꿔서 넣어 주세요. 생일은 이 기기에서만 계산하고 서버로 보내지 않아요.</p>`;
}
// 도사 풀이 칸: 부적 1장(테스터는 없이). 받은 풀이는 이 기기의 내 결과에 남는다.
async function fortuneAi(kind, payload, story, title, backHash) {
  const box = $('#fai'); if (!box) return;
  let w = null; try { w = await (await fetch('/api/wallet')).json(); } catch {}
  const has = w?.tickets || 0, tester = !!w?.tester;
  box.innerHTML = `<div class="lock"><ul><li>타고난 결</li><li>일과 재물, 관계</li>${story ? '<li>함께 보고 싶은 이야기 풀이</li>' : ''}<li>이번 주에 해 볼 일</li></ul>
    ${story ? `<p class="note" style="text-align:left">함께 보고 싶은 이야기: ${esc(story)}</p>` : ''}
    <p class="muted">${tester ? '테스터 인증됨: 부적 없이 열 수 있어요.' : has > 0 ? `내 부적 ${has}장 · 풀이에 1장을 써요.` : '이야기에 맞춘 풀이는 부적 1장으로 열 수 있어요.'}</p>
    <button class="btn gold" id="fopen">${tester ? '풀이 열기' : has > 0 ? '부적 1장으로 풀이 열기' : '부적 구매하고 풀이 열기'}</button></div>`;
  $('#fopen').onclick = async () => {
    if (!tester && has <= 0) { sessionStorage.setItem('insang.back', backHash); location.hash = '#/shop'; return; }
    box.innerHTML = '<div class="card" style="text-align:center"><p class="dots3" style="justify-content:center"><i></i><i></i><i></i></p><p class="muted" style="margin:6px 0 0">꼼꼼히 살펴보고 있어요. 조금만 기다려 주세요…</p></div>';
    let res = null, r = null; try { res = await fetch('/api/fortune/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, ...payload, story }) }); r = await res.json(); } catch {}
    if (r?.paragraphs) { box.innerHTML = `<div class="card reading">${paras(r.paragraphs)}</div>`; store.set({ fort: [{ t: Date.now(), kind, title, story, a: r.paragraphs }, ...(store.get().fort || [])].slice(0, 20) }); loadWallet(); return; }
    if (r?.care) { box.innerHTML = `<div class="card"><p style="margin:0">${esc(r.message)}</p></div>`; return; }
    if (res?.status === 402) { toast('부적이 필요해요'); sessionStorage.setItem('insang.back', backHash); location.hash = '#/shop'; return; }
    toast(r?.error && r.error.length > 8 ? r.error : '풀이를 받지 못했어요. 부적은 쓰이지 않았어요.'); fortuneAi(kind, payload, story, title, backHash);
  };
}

route(/^\/ziwei$/, async () => {
  view.innerHTML = fortuneForm({ title: '자미두수', lead: '태어난 순간의 별자리를 열두 궁에 펼쳐 타고난 결과 흐름을 읽는 동양의 별점이에요.', needTime: true, needGender: true, cta: '내 명반 보기', master: 'jami', samples: STORY_Q.ziwei });
  bindForm('f'); bindSamples('fss', 'fstory', STORY_Q.ziwei);
  $('#fgo').onclick = async () => {
    const f = readForm('f'); if (!f) return toast('생년월일을 넣어 주세요');
    if (!Number.isInteger(f.h)) return toast('자미두수는 태어난 시간이 필요해요');
    if (!f.gender) return toast('성별을 골라 주세요');
    const story = $('#fstory').value.trim();
    $('#fgo').disabled = true; $('#fgo').textContent = '명반을 세우는 중…';
    let c = null; try { c = (await ziweiLib()).build(f, f.gender); } catch (e) { console.error(e); }
    if (!c?.ok) { $('#fgo').disabled = false; $('#fgo').textContent = '내 명반 보기'; return toast('명반을 세우지 못했어요. 생일과 시간을 다시 확인해 주세요'); }
    const ming = c.palaces.find(p => p.isMing);
    const mingStars = ming.major.length ? ming.major.map(s => s.ko) : ming.borrowed;
    view.innerHTML = `<a class="muted" href="#/ziwei">← 다시 입력</a><h1 style="margin:6px 0 4px">내 자미두수 명반</h1><p class="muted" style="margin:0 0 14px">${esc(c.lunar)} · ${esc(c.hour)} · ${esc(f.gender)}</p>
    <div class="facts"><div><small>오행국</small><b>${esc(c.five)}</b></div><div><small>명주</small><b>${esc(c.mingZhu)}</b></div><div><small>신주</small><b>${esc(c.shenZhu)}</b></div><div><small>신궁</small><b>${esc(c.shenPalace)}궁</b></div></div>
    <h2>명궁, 타고난 결</h2>
    <div class="card reading"><p class="leadline">명궁(${esc(ming.ko)})${ming.major.length ? `의 주성은 <b>${ming.major.map(s => esc(s.ko) + (s.bright ? `(${s.bright})` : '')).join(', ')}</b>이에요.` : '에는 주성이 없어요.'}</p>
      ${ming.major.length ? '' : `<p>이럴 때는 맞은편 천이궁의 별을 빌려 봐요. 빌려 보는 별은 <b>${ming.borrowed.map(esc).join(', ') || '없음'}</b>이에요.</p>`}
      ${mingStars.filter(s => ZW_STAR[s]).map(s => `<p><b>${esc(s)}</b> · ${ZW_STAR[s]}</p>`).join('')}</div>
    ${c.hua.length ? `<h2>사화, 타고난 네 가지 변화</h2><div class="facts four">${c.hua.map(h => `<div><small>화${h.k}</small><b>${esc(h.star)}</b><span>${esc(h.palace)}궁</span></div>`).join('')}</div><p class="note">화록은 복과 재물, 화권은 힘과 주도권, 화과는 이름과 평판, 화기는 마음이 걸리고 애쓰게 되는 자리로 읽어요.</p>` : ''}
    ${c.dae ? `<h2>지금 대한</h2><div class="card reading"><p class="leadline"><b>${c.dae.from}~${c.dae.to}세</b>는 <b>${esc(c.dae.palace)}궁</b>(${esc(c.dae.ko)})의 10년이에요.</p><p>대한은 10년마다 무대가 되는 궁이 바뀌는 흐름이에요. 지금은 ${esc(c.dae.palace)}궁의 일이 삶의 가운데로 들어오는 때로 읽어요.</p></div>` : ''}
    <h2>열두 궁</h2>
    <div class="zgrid">${c.palaces.map(p => `<div class="zp ${p.isMing ? 'ming' : ''} ${p.now ? 'now' : ''}"><div class="zh"><b>${esc(p.label)}</b><span>${esc(p.ko)}</span></div><div class="zs">${p.major.map(s => `<em>${esc(s.ko)}${s.bright ? `<i>${s.bright}</i>` : ''}${s.hua ? `<u>${esc(s.hua)}</u>` : ''}</em>`).join('') || '<span class="muted">주성 없음</span>'}</div>${p.minor.length ? `<div class="zm">${p.minor.map(s => esc(s.ko)).join(' · ')}</div>` : ''}<div class="zt">${p.isMing ? '<i>명궁</i>' : ''}${p.isShen ? '<i>신궁</i>' : ''}${p.now ? '<i class="n">지금 대한</i>' : ''}</div></div>`).join('')}</div>
    <h2>자미 아씨의 풀이</h2><div id="fai"></div>
    <p class="disc">자미두수는 전통 이론에 바탕을 둔 참고용 해석이에요. 의료·법률·투자 같은 중요한 결정은 꼭 전문가와 상의해 주세요.</p>`;
    window.scrollTo(0, 0);
    fortuneAi('ziwei', { lines: c.lines }, story, '자미두수', '#/ziwei');
  };
}, 'tarot');

route(/^\/thai$/, async () => {
  const S = await saju();
  view.innerHTML = fortuneForm({ title: '태국 점성술', lead: '태어난 요일의 별에서 시작해 여덟 자리를 놓는 태국 전통 점성술 마하탁사예요. 나에게 힘이 되는 요일과 색, 피하면 좋은 것을 알려 줘요.', needTime: false, needGender: false, cta: '내 별 보기', master: 'taksa', samples: STORY_Q.thai });
  bindForm('f'); bindSamples('fss', 'fstory', STORY_Q.thai);
  $('#fgo').onclick = () => {
    const f = readForm('f'); if (!f) return toast('생년월일을 넣어 주세요');
    const story = $('#fstory').value.trim();
    const ti = S.thaiIndex(f), c = S.thaiChart(ti.index);
    const chip = p => `<span class="pchip" style="--c:${p.hex}">${p.ko} · ${p.day} · ${p.color}</span>`;
    view.innerHTML = `<a class="muted" href="#/thai">← 다시 입력</a><h1 style="margin:6px 0 14px">내 태국 점성술</h1>
    <div class="thero" style="--c:${c.me.hex}"><small>태어난 요일의 별</small><b>${c.me.ko}</b><span>${c.me.day} · 상징 색 ${c.me.color} · 숫자 ${c.me.num}</span></div>
    ${ti.notes.map(n => `<p class="note">${n}</p>`).join('')}
    <div class="card reading"><p class="leadline">${c.me.trait.split('. ')[0]}.</p><p>${c.me.trait.split('. ').slice(1).join('. ')}</p></div>
    <h2>나에게 힘이 되는 것</h2>
    <div class="card reading"><p><b>힘이 필요할 때</b><br>${chip(c.lucky[0])}</p><p><b>복과 재물을 부를 때</b><br>${chip(c.lucky[1])}</p><p><b>도움을 청할 때</b><br>${chip(c.helper)}</p></div>
    <h2>피하면 좋은 것</h2>
    <div class="card reading"><p>${chip(c.avoid)}</p><p>중요한 계약이나 큰 결정은 이 요일을 피하고, 중요한 날에는 이 색을 주인공으로 쓰지 않는 편이 좋다고 봐요.</p></div>
    <h2>여덟 자리</h2>
    <div class="rows">${c.seats.map(s => `<div class="row"><span class="ic" style="background:${s.planet.hex};color:#fff;font-size:15px;font-family:var(--serif)">${s.planet.ko}</span><span class="tx"><b>${s.ko} · ${s.mean}</b><small>${s.text}</small></span></div>`).join('')}</div>
    <h2>탁사 점성가의 풀이</h2><div id="fai"></div>
    <p class="disc">태국 전통 점성술에 바탕을 둔 참고용 해석이에요. 태국에서는 하루가 아침 6시에 시작한다고 보아, 그 전에 태어나면 전날 요일로 읽어요.</p>`;
    window.scrollTo(0, 0);
    fortuneAi('thai', { index: ti.index }, story, '태국 점성술', '#/thai');
  };
}, 'tarot');

/* ---------- 상담 (신통 도사, Claude) ---------- */
const ASK_TOPICS = [['love', '💗', '연애'], ['reunion', '🌙', '재회·속마음'], ['money', '🪙', '재물'], ['career', '💼', '직업·이직'], ['exam', '📖', '시험·합격'], ['life', '🔮', '인생 고민']];
async function sajuCtx() {
  const me = store.get().me; const S = await saju(); const t = kst(); const today = S.todayInfo(t.y, t.mo, t.d).ganji;
  if (!me?.res) return { today };
  const r = S.readSaju(me); const d = r.daeun?.list.find(e => t.y >= e.startYear && t.y < e.startYear + 10);
  return { today, pillars: r.pillars.map(p => p.hanja), elements: r.elements.map(e => e.n), daeun: d?.ganzhi || '', gender: me.gender || '' };
}
const askBubble = h => `<div class="chat"><div class="me-b">${esc(h.q)}</div><div class="do-b"><img src="/img/dosa.webp" alt="신통 도사"><div>${paras(h.a)}</div></div></div>`;

route(/^\/ask$/, async () => {
  let pick = 'love', left = null, limit = 2, ready = true, tester = false, tickets = 0;
  const hist = () => store.get().asks || [];
  const me = store.get().me;
  view.innerHTML = `<div class="dosa-say"><img src="/img/dosa.webp" alt="신통 도사"><div class="bub">어서 와요.<br>요즘 마음에 걸리는 일이 무엇인가요?</div></div>
  <div id="log">${hist().slice(0, 2).reverse().map(askBubble).join('')}</div>
  <div class="card" id="askbox">
    <div class="chips" id="tp">${ASK_TOPICS.map(([k, e, l]) => `<button class="chip ${k === pick ? 'on' : ''}" data-k="${k}">${e} ${l}</button>`).join('')}</div>
    <p class="smlabel">이런 고민인가요? 눌러서 골라 보세요</p><div id="aqs"></div>
    <label class="f">직접 적어도 좋아요</label><textarea id="aq" maxlength="300" placeholder="떠오르는 대로 편하게 적어 주세요"></textarea>
    <p class="muted" id="cnt" style="margin:8px 0 0">남은 질문을 확인하는 중…</p>
    <button class="btn" id="ago" style="margin-top:12px">도사에게 묻기</button>
    <button class="btn ghost" id="atar" style="margin-top:10px">타로로 뽑아 보기</button>
  </div>
  ${me?.res ? '' : '<p class="note">생일을 등록해 두면 도사가 내 일주에 맞춰 답해요. <a href="#/saju" style="text-decoration:underline">내 사주 등록하기</a></p>'}
  <p class="disc">적어 주신 고민과 사주 여덟 글자(간지)만 답변을 만들기 위해 전송되고, 이름과 생년월일은 보내지 않아요. 도사에게 묻는 무료 질문은 한 사람당 ${limit}번까지이고, 그 뒤에는 부적(이용권)으로 물어볼 수 있어요. 의료·법률·투자 판단은 꼭 전문가와 상의해 주세요.</p>`;
  const btn = $('#ago'), cnt = $('#cnt');
  const paint = () => {
    if (!ready) { cnt.textContent = '지금은 도사 상담을 준비 중이에요. 타로로 먼저 뽑아 보세요.'; btn.disabled = true; return; }
    if (left === null) { cnt.textContent = '남은 질문을 확인하지 못했어요. 잠시 뒤 다시 열어 주세요.'; btn.disabled = true; return; }
    btn.disabled = false;
    if (tester) { cnt.textContent = '테스터 인증됨: 질문 횟수 제한이 없어요.'; btn.textContent = '도사에게 묻기'; return; }
    if (left > 0) { cnt.textContent = `무료 질문이 ${left}번 남았어요 (모두 ${limit}번)`; btn.textContent = '도사에게 묻기'; }
    else if (tickets > 0) { cnt.textContent = `부적 ${tickets}장이 있어요. 질문 한 번에 1장을 써요.`; btn.textContent = '부적 1장으로 묻기'; }
    else { cnt.textContent = `무료 질문 ${limit}번을 모두 썼어요. 부적 1장으로 더 물어볼 수 있어요.`; btn.textContent = '이용권 보러 가기'; }
  };
  const drawQ = () => { $('#aqs').innerHTML = sampleHtml(ASK_Q[pick], 'aqsb'); bindSamples('aqsb', 'aq', ASK_Q[pick]); };
  const setTopic = k => { pick = k; [...$('#tp').children].forEach(x => x.classList.toggle('on', x.dataset.k === k)); drawQ(); };
  drawQ();
  try { const pre = JSON.parse(sessionStorage.getItem('insang.askq') || 'null'); sessionStorage.removeItem('insang.askq'); if (pre?.q) { if (ASK_Q[pre.topic]) setTopic(pre.topic); $('#aq').value = pre.q; } } catch {}
  $('#tp').onclick = e => { const b = e.target.closest('button'); if (!b) return; setTopic(b.dataset.k); };
  $('#atar').onclick = () => { sessionStorage.setItem('insang.q', $('#aq').value.trim()); location.hash = '#/tarot/' + pick; };
  try { const r = await (await fetch('/api/ask')).json(); left = r.left; limit = r.limit; ready = r.ready !== false; tester = !!r.tester; tickets = r.tickets || 0; } catch { left = null; }
  paint();
  btn.onclick = async () => {
    if (ready && left !== null && !tester && left <= 0 && tickets <= 0) { location.hash = '#/shop'; return; }
    const q = $('#aq').value.trim(); if ([...q].length < 5) return toast('고민을 조금만 더 적어 주세요');
    btn.disabled = true; btn.textContent = '도사가 살펴보는 중…';
    const wait = document.createElement('div'); wait.className = 'chat'; wait.innerHTML = `<div class="me-b">${esc(q)}</div><div class="do-b"><img src="/img/dosa.webp" alt=""><div><p class="dots3"><i></i><i></i><i></i></p></div></div>`; $('#log').append(wait); wait.scrollIntoView({ behavior: 'smooth', block: 'center' });
    let r = null, status = 0;
    try { const res = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic: pick, question: q, saju: await sajuCtx() }) }); status = res.status; r = await res.json(); } catch { r = null; }
    if (r?.paragraphs) {
      const h = { t: Date.now(), topic: pick, q, a: r.paragraphs };
      wait.outerHTML = askBubble(h);
      if (!r.care) store.set({ asks: [h, ...hist()].slice(0, 20) });
      left = r.left; if (typeof r.tickets === 'number') tickets = r.tickets; $('#aq').value = ''; loadWallet();
    } else {
      wait.remove();
      if (status === 429 && r?.error === 'limit') left = 0;
      if (status === 402) { left = 0; tickets = 0; }
      toast(r?.error === 'need_ticket' ? '부적이 필요해요' : r?.error === 'limit' ? '무료 질문을 모두 썼어요' : r?.error === 'busy' ? '오늘은 상담이 많아 마감됐어요' : r?.error === 'too_short' ? '고민을 조금만 더 적어 주세요' : '답을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요');
    }
    paint();
  };
}, 'ask');

/* ---------- 마이페이지 메뉴 ---------- */
const sheet = document.createElement('div'); sheet.id = 'sheet'; document.body.append(sheet);
let AUTH = null;
async function loadAuth() { try { AUTH = await (await fetch('/api/auth/me')).json(); } catch { AUTH = null; } return AUTH; }
const KAKAO_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#191600" d="M12 3.6c-5 0-9 3.1-9 7 0 2.5 1.7 4.700 4.200 5.900l-.9 3.300c-.1.300.2.500.5.300l3.900-2.600c.4 0 .9.100 1.300.100 5 0 9-3.100 9-7s-4-7-9-7z"/></svg>';
const GOOGLE_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.300c0-.800-.1-1.500-.2-2.300H12v4.300h5.900c-.3 1.400-1 2.500-2.200 3.300v2.800h3.600c2.100-1.900 3.300-4.800 3.300-8.100z"/><path fill="#34A853" d="M12 23c3 0 5.500-1 7.300-2.700l-3.600-2.800c-1 .700-2.300 1.100-3.700 1.100-2.900 0-5.300-1.900-6.200-4.600H2.100v2.900C3.900 20.500 7.700 23 12 23z"/><path fill="#FBBC05" d="M5.800 14c-.2-.700-.4-1.400-.4-2.100s.1-1.400.4-2.100V6.900H2.100C1.400 8.400 1 10.100 1 11.900s.4 3.500 1.100 5l3.700-2.900z"/><path fill="#EA4335" d="M12 5.300c1.600 0 3.100.600 4.200 1.700l3.200-3.200C17.500 2 15 1 12 1 7.700 1 3.900 3.500 2.100 6.900l3.700 2.900c.9-2.600 3.300-4.500 6.200-4.500z"/></svg>';
function loginBox(a) {
  if (a?.user) return `<div class="lgbox in"><div class="lgme"><b>${esc(a.user.name || '회원')}님</b><small>${a.user.provider === 'kakao' ? '카카오' : '구글'} 계정으로 로그인했어요. 부적과 연 풀이가 계정에 연결돼요.</small></div><button id="lgout">로그아웃</button></div>`;
  const p = a?.providers || {};
  if (!p.kakao && !p.google) return '<div class="lgbox"><p class="muted" style="margin:0;text-align:center">로그인은 곧 열려요. 지금은 로그인 없이 모든 기능을 쓸 수 있어요.</p></div>';
  const back = encodeURIComponent('/' + (location.hash || '#/'));
  return `<div class="lgbox">
    ${p.kakao ? `<span class="lgtip">⚡ 카카오로 3초 만에 빠르게 로그인!</span><a class="lgkakao" href="/api/auth/kakao/start?returnTo=${back}">${KAKAO_ICON}<span>카카오로 계속하기</span></a>` : ''}
    ${p.google ? `${p.kakao ? '<div class="lgor"><span>다른 방법으로</span></div>' : ''}<div class="lgalt"><a class="lground" href="/api/auth/google/start?returnTo=${back}" aria-label="구글로 로그인">${GOOGLE_ICON}</a></div>` : ''}
    <p class="lgnote">로그인하면 부적과 연 풀이가 계정에 저장돼 다른 기기에서도 쓸 수 있어요.</p></div>`;
}
function openMenu() {
  const me = store.get().me; const n = (store.get().tarot || []).length;
  sheet.innerHTML = `<div class="sh-bg"></div><aside class="sh"><div class="sh-top"><b>마이페이지</b><button id="shx" aria-label="닫기">✕</button></div>
  <p class="sh-lb">내 정보</p>
  <div class="rows"><a class="row" href="#/shop"><span class="tx"><b>이용권</b><small>내 부적 ${WALLET?.tickets ?? 0}장</small></span><i>›</i></a><a class="row" href="#/me"><span class="tx"><b>내 결과</b><small>사주와 타로 기록 ${n ? n + '건' : ''}</small></span><i>›</i></a>
  <a class="row" href="#/saju"><span class="tx"><b>내 명식·대운표</b><small>일주 캐릭터와 만세력 보기</small></span><i>›</i></a>
  <a class="row" href="#/match"><span class="tx"><b>궁합</b><small>두 사람의 일주 케미</small></span><i>›</i></a></div>
  <div id="lgwrap">${loginBox(AUTH)}</div>
  <div class="bd"><div class="bi">📅</div><div class="tx"><small>저장된 생년정보</small><b>${me?.date ? esc(me.date) + (me.time && !me.noTime ? ' ' + esc(me.time) : '') : '없음'}</b></div>${me?.date ? '<button id="shdel">🗑 삭제</button>' : ''}</div>
  <p class="sh-lb">둘러보기</p>
  <div class="rows"><a class="row" href="#/today"><span class="tx"><b>오늘의 운세</b></span><i>›</i></a><a class="row" href="#/tarot"><span class="tx"><b>타로</b></span><i>›</i></a><a class="row" href="#/tojeong"><span class="tx"><b>토정비결</b></span><i>›</i></a><a class="row" href="#/ddi"><span class="tx"><b>띠별 오늘의 운세</b></span><i>›</i></a><a class="row" href="#/ziwei"><span class="tx"><b>자미두수</b></span><i>›</i></a><a class="row" href="#/thai"><span class="tx"><b>태국 점성술</b></span><i>›</i></a><a class="row" href="#/masters"><span class="tx"><b>누구에게 물어볼까?</b></span><i>›</i></a><a class="row" href="#/chars"><span class="tx"><b>일주 60캐릭터</b></span><i>›</i></a></div>
  <p class="sh-lb">도움말</p>
  <div class="rows"><a class="row" href="#/terms"><span class="tx"><b>이용약관</b></span><i>›</i></a><a class="row" href="#/privacy"><span class="tx"><b>개인정보처리방침</b></span><i>›</i></a><a class="row" href="#/refund"><span class="tx"><b>환불 안내</b></span><i>›</i></a>
  <div class="row"><span class="tx"><b>생일은 이 기기에만 저장돼요</b><small>생일과 타로 기록은 서버로 보내지 않아요.</small></span></div></div></aside>`;
  sheet.className = 'open';
  const close = () => { sheet.className = ''; };
  sheet.querySelector('.sh-bg').onclick = close; $('#shx').onclick = close; sheet.querySelectorAll('a.row').forEach(a => a.addEventListener('click', close));
  const bindLogin = () => { const o = $('#lgout'); if (o) o.onclick = async () => { try { await fetch('/api/auth/logout', { method: 'POST' }); } catch {} await loadAuth(); $('#lgwrap').innerHTML = loginBox(AUTH); bindLogin(); toast('로그아웃했어요'); }; };
  bindLogin();
  loadAuth().then(a => { const w = $('#lgwrap'); if (w) { w.innerHTML = loginBox(a); bindLogin(); } });
  const d = $('#shdel'); if (d) d.onclick = () => { if (confirm('저장된 생일 정보를 지울까요?')) { store.set({ me: null }); close(); go(); } };
}
document.querySelector('.top-btn').addEventListener('click', e => { e.preventDefault(); openMenu(); });

// 테스터 인증(메뉴에는 없음): 주소 끝에 #/tester 를 붙여 연다. 인증한 기기에서 로그인하면 계정에도 남는다.
route(/^\/tester$/, async () => {
  let on = false; try { on = (await (await fetch('/api/tester')).json()).tester; } catch {}
  view.innerHTML = `<h1>테스터 인증</h1><p class="lead">${on ? '이 기기는 테스터로 인증돼 있어요. 모든 기능을 부적 없이 볼 수 있어요.' : '등록된 휴대폰 번호를 넣으면 이 기기에서 모든 기능을 부적 없이 볼 수 있어요.'}</p>
  ${on ? '<a class="btn" href="#/">홈으로</a>' : '<div class="card"><label class="f" style="margin-top:0">휴대폰 번호</label><input type="text" id="tph" inputmode="numeric" placeholder="010-0000-0000"><button class="btn" id="tgo" style="margin-top:16px">인증하기</button></div>'}`;
  const b = $('#tgo'); if (b) b.onclick = async () => {
    try { const res = await fetch('/api/tester', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone: $('#tph').value }) }); const r = await res.json();
      if (r.tester) { toast('테스터로 인증됐어요'); loadWallet(); go(); } else toast(res.status === 429 ? '시도가 너무 많아요. 내일 다시 해 주세요' : '등록된 번호가 아니에요'); } catch { toast('인증하지 못했어요. 잠시 뒤 다시 해 주세요'); } };
}, 'me');

if (new URLSearchParams(location.search).get('login') === 'fail') { history.replaceState(null, '', '/' + location.hash); setTimeout(() => toast('로그인하지 못했어요. 잠시 뒤 다시 해 주세요'), 600); }
loadAuth();
loadWallet();
go();
})();
