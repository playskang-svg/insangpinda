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
const acc = t => { const parts = String(t).split(/^## /m); const intro = parts.shift(); return '<div class="card prose" style="padding-bottom:6px">' + md(intro.replace(/\n+$/, '')) + '</div>' + parts.map((p, i) => { const [h, ...r] = p.split('\n'); return '<details class="acc"' + (i === 0 ? ' open' : '') + '><summary>' + esc(h) + '</summary><div class="in prose">' + md(r.join('\n')) + '</div></details>'; }).join(''); };
const grad = p => `linear-gradient(135deg,${p?.main || '#2d3a6b'},${p?.accent || '#51407e'})`;
const DISC = '<p class="disc">사주와 타로는 지금의 흐름을 돌아보는 참고용 해석이에요. 의료·법률·투자 같은 중요한 결정은 꼭 전문가와 상의해 주세요. 입력한 생일은 서버로 보내지 않고 이 기기에만 저장돼요.</p>';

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
  const h = location.hash.replace(/^#/, '') || '/';
  for (const r of routes) { const m = h.match(r.re); if (m) { document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === r.tab)); window.scrollTo(0, 0); view.innerHTML = '<p class="muted" style="text-align:center;padding:40px 0">불러오는 중…</p>'; r.fn(m).catch(e => { console.error(e); view.innerHTML = '<div class="empty">화면을 불러오지 못했어요.<br>잠시 뒤 다시 열어 주세요.</div>'; }); return; }
  }
  location.hash = '#/';
}
window.addEventListener('hashchange', go);

/* ---------- 홈 ---------- */
const TG = { today: ['☀️', '하루 한 장'], yesno: ['❔', '한 장으로 답 듣기'], love: ['💗', '과거·현재·미래'], reunion: ['🌙', '그 사람 마음'], gunghap: ['💞', '두 사람의 흐름'], money: ['🪙', '돈의 흐름과 기회'], career: ['💼', '떠날까 남을까'], exam: ['📖', '준비와 변수'], life: ['🔮', '켈틱 크로스 10장'] };
const TOPICS = [
  { c: '연애', pop: 1, t: '새 연애의 시작', d: '싱글인 지금, 만남의 시기와 인연의 조건', h: '#/tarot/love', i: '/deck/cups-02.webp' },
  { c: '연애', pop: 1, t: '재회·속마음', d: '다시 연락할 때와 놓아야 할 때의 기준', h: '#/tarot/reunion', i: '/deck/m18-moon.webp' },
  { c: '연애', pop: 1, t: '궁합', d: '두 사람의 끌림과 갈등, 맞춰갈 방법', h: '#/match', i: '/img/ilju/byeongja.webp' },
  { c: '연애', t: '우리 사이 타로', d: '나와 상대, 관계의 흐름 5장', h: '#/tarot/gunghap', i: '/deck/m06-lovers.webp' },
  { c: '일/시험', pop: 1, t: '직업·이직', d: '떠날까 남을까, 지금 자리의 흐름', h: '#/tarot/career', i: '/deck/m07-chariot.webp' },
  { c: '일/시험', pop: 1, t: '시험·합격', d: '준비 상태와 변수, 결과의 방향', h: '#/tarot/exam', i: '/deck/m09-hermit.webp' },
  { c: '돈/운세', pop: 1, t: '재물 흐름', d: '지금 돈의 흐름과 새는 곳, 들어올 기회', h: '#/tarot/money', i: '/deck/pentacles-01.webp' },
  { c: '돈/운세', t: '오늘의 운세', d: '오늘의 일진과 내 일간이 만나면', h: '#/today', i: '/img/ilju/gapja.webp' },
  { c: '돈/운세', t: '오늘의 타로 한 장', d: '하루 한 번 별이 건네는 말', h: '#/tarot/today', i: '/deck/m17-star.webp' },
  { c: '나/고민', pop: 1, t: '내 일주 캐릭터', d: '생일로 찾는 타고난 기질과 만세력', h: '#/saju', i: '/img/ilju/gyeongjin.webp' },
  { c: '나/고민', t: '인생 고민 종합', d: '켈틱 크로스 10장으로 길게 보기', h: '#/tarot/life', i: '/deck/m21-world.webp' },
  { c: '나/고민', t: '예 / 아니오', d: '한 장으로 가볍게 답 듣기', h: '#/tarot/yesno', i: '/deck/m00-fool.webp' },
  { c: '가족', t: '가족 궁합', d: '부모님, 아이, 형제와의 케미', h: '#/match', i: '/img/ilju/eulchuk.webp' },
  { c: '가족', t: '일주 60캐릭터', d: '가족의 일주를 찾아 이야기 읽기', h: '#/chars', i: '/img/ilju/gimyo.webp' },
];
const TCATS = ['인기', '연애', '일/시험', '돈/운세', '나/고민', '가족'];
const topicCard = x => `<a class="tcard" href="${x.h}"><div class="ti"><img src="${x.i}" alt="" loading="lazy"><span class="pill">무료</span></div><b>${x.t}</b><p>${x.d}</p></a>`;
const topicBox = (cat, all) => `<div class="tchips">${TCATS.map(c => `<button class="tchip ${c === cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div><div class="tgrid">${TOPICS.filter(x => all || (cat === '인기' ? x.pop : x.c === cat)).slice(0, all ? 99 : 6).map(topicCard).join('')}</div>`;
const bindTopics = box => { box.onclick = e => { const b = e.target.closest('.tchip'); if (!b) return; box.innerHTML = topicBox(b.dataset.c, box.dataset.all === '1'); }; };
const sec = (t, more) => `<div class="sec"><h2>${t}</h2>${more ? `<a href="${more[0]}">${more[1]} ›</a>` : ''}</div>`;
const FREE = [
  ['도사에게 고민 묻기', '고민을 적고 주제를 고르면 타로로 짚어 드려요', '#/ask'],
  ['내 일주는 어떤 캐릭터일까?', '생일로 60캐릭터 중 나를 닮은 이야기를 찾아봐요', '#/saju'],
  ['오늘의 타로 한 장', '하루 한 번 무료로 뒤집어 봐요', '#/tarot/today'],
  ['오늘의 운세', '오늘의 일진과 내 일간으로 보는 하루 흐름', '#/today'],
  ['내 명식과 대운표', '생일로 여덟 글자와 10년 흐름표를 확인해요', '#/saju'],
  ['우리 궁합', '두 사람의 일주로 합과 충을 읽어요', '#/match'],
  ['타로 78장 카드 뜻', '정방향과 역방향 열쇠말을 한눈에 봐요', '#/cards'],
];
const GUIDE = [
  ['생년월일로 내 일주 찾기', '#/saju'], ['갑목부터 계수까지 일간 10가지', '#/stems'], ['두 일주의 궁합 찾아보기', '#/match'],
  ['일주 60캐릭터 모아 보기', '#/chars'], ['오늘의 일진과 띠 확인하기', '#/today'], ['내 대운표로 10년 흐름 보기', '#/saju'],
  ['타로 78장 카드 뜻 사전', '#/cards'], ['예/아니오 타로 한 장 뽑기', '#/tarot/yesno'], ['켈틱 크로스 10장으로 길게 보기', '#/tarot/life'],
  ['고민 적고 도사에게 묻기', '#/ask'],
];
const FOOT = `<footer class="foot"><b>인생핀다 사주</b><p>사주와 타로는 지금의 흐름을 돌아보는 참고용 해석이에요. 의료·법률·투자 같은 중요한 결정은 꼭 전문가와 상의해 주세요.</p><p>입력한 생일과 타로 기록은 서버로 보내지 않고 이 기기에만 저장돼요.</p><nav><a href="#/saju">내 사주</a><a href="#/today">오늘의 운세</a><a href="#/tarot">타로</a><a href="#/match">궁합</a><a href="#/chars">일주 60</a></nav></footer>`;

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
    <div class="duo-r"><a href="#/stems">일간 10가지 도령 <i>›</i></a><a href="#/cards">타로 78장 카드 뜻 <i>›</i></a><a class="fr" href="#/match"><div class="th"><img src="/img/t/byeongin.webp" alt=""><img src="/img/t/eulchuk.webp" alt=""><img src="/img/t/imsin.webp" alt=""><span class="pill">무료</span></div><b>궁합 무료로 보기 <i>›</i></b></a></div>
  </div>

  <a class="askrow" href="#/ask"><img src="/img/dosa.webp" alt=""><b>도사에게 내 고민 묻기</b><span class="pill">무료</span></a>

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
  view.innerHTML = `<h1>내 사주 보기</h1><p class="muted">생일을 넣으면 일주 캐릭터와 만세력, 오행, 대운표가 나와요. 모두 무료예요.</p>
  <div class="card">${birthForm('b', me || {})}<button class="btn" id="go" style="margin-top:22px">내 일주 확인하기</button></div>
  <p class="note">음력 생일은 양력으로 바꿔서 넣어 주세요. 태어난 시간을 모르면 연·월·일 세 기둥(6글자)으로 봐요.</p>${DISC}`;
  bindForm('b');
  $('#go').onclick = async () => {
    const f = readForm('b'); if (!f) return toast('생년월일을 넣어 주세요');
    const S = await saju(); const res = S.readSaju(f);
    store.set({ me: { ...f, res: { charIndex: res.charIndex } } });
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
  <div class="grid2" style="margin-top:6px"><a class="btn gold" href="#/today">오늘의 운세</a><a class="btn ghost" href="#/match">궁합 보기</a></div>
  ${mine ? '<button class="btn ghost" id="redo" style="margin-top:12px">다른 생일로 다시 보기</button>' : ''}
  ${DISC}`;
  document.querySelectorAll('.anchors a').forEach(a => a.onclick = () => document.getElementById(a.dataset.a)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  const rd = $('#redo'); if (rd) rd.onclick = () => { store.set({ me: { ...me, res: null } }); location.hash = '#/saju'; go(); };
}

/* ---------- 오늘의 운세 ---------- */
route(/^\/today$/, async () => {
  const S = await saju(); const t = kst(); const info = S.todayInfo(t.y, t.mo, t.d);
  const me = store.get().me; let sip = null, mychar = null;
  if (me?.res) { const r = S.readSaju(me); mychar = r.char; sip = S.sipsinOf(r.char.ganji[0], info.ganji[0]); }
  const wd = '일월화수목금토'[new Date(Date.UTC(t.y, t.mo - 1, t.d)).getUTCDay()];
  const tip = EL_TIP[info.stemEl];
  view.innerHTML = `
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
  view.innerHTML = `<h1>일주 60캐릭터</h1><p class="muted">눌러서 이야기를 읽어 보세요.</p><div class="cgal" style="margin-top:14px">${all.map(c => `<a class="cg" href="#/char/${c.index}" style="background:${grad(c.palette)}"><img src="/img/t/${c.id}.webp" alt="" loading="lazy"><div><b>${c.ko}</b><span>${c.ganji}</span></div></a>`).join('')}</div>`;
}, 'saju');
route(/^\/char\/(\d+)$/, async m => {
  const S = await saju(); const i = +m[1]; if (!(i >= 0 && i < 60)) return (location.hash = '#/chars');
  const c = S.charAt(i);
  view.innerHTML = `<div class="char-hero" style="background:${grad(c.palette)}"><div class="ganji">${c.ganji}</div><h1>${esc(c.name)}</h1><div class="nick">${esc(c.nickname)}</div><div class="one">“${esc(c.oneLiner)}”</div></div>
  <div class="card"><h3>강점</h3><ul class="dots">${c.strengths.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  <div class="card"><h3>조심하면 좋은 점</h3><ul class="dots warn">${c.cautions.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  ${acc(S.charPage(i))}<a class="btn" href="#/saju">내 일주는 뭘까?</a>${DISC}`;
}, 'saju');

/* ---------- 궁합 ---------- */
route(/^\/match$/, async () => {
  const me = store.get().me;
  view.innerHTML = `<h1>궁합 보기</h1><p class="muted">두 사람의 일주로 합·충·오행 관계를 읽어요.</p>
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
route(/^\/tarot$/, async () => {
  const T = await tarot();
  view.innerHTML = `<h1>타로와 운세</h1><p class="muted">고민에 맞는 배열을 고르고, 오늘의 운세도 함께 보세요.</p><div class="rows" style="margin-top:14px"><a class="row" href="#/today"><span class="ic">☀️</span><span class="tx"><b>오늘의 운세</b><small>오늘의 일진과 내 일간 흐름</small></span><span class="tag">무료</span><i>›</i></a><a class="row" href="#/saju"><span class="ic">🧭</span><span class="tx"><b>내 명식과 대운표</b><small>만세력으로 보는 타고난 결</small></span><span class="tag">무료</span><i>›</i></a></div><h2 style="margin-top:24px">타로</h2><div class="rows" style="margin-top:14px">${T.GENRES.map(g => `<a class="row" href="#/tarot/${g.id}"><span class="ic">${TG[g.id][0]}</span><span class="tx"><b>${g.label}</b><small>${TG[g.id][1]} · ${g.spread.length}장</small></span><span class="tag">무료</span><i>›</i></a>`).join('')}</div>${DISC}`;
}, 'tarot');

route(/^\/tarot\/([a-z]+)$/, async m => {
  const T = await tarot(); const g = T.genreById(m[1]); if (!g) return (location.hash = '#/tarot');
  const needQ = !['today'].includes(g.id);
  view.innerHTML = `<a class="muted" href="#/tarot">← 타로 목록</a><h1 style="margin-top:6px">${g.label}</h1><p class="muted">${g.spread.length}장을 뽑아요.</p>
  ${needQ ? `<label class="f">마음속 질문 <span class="muted" style="font-weight:400">(선택)</span></label><textarea id="q" maxlength="300" placeholder="${g.id === 'yesno' ? '예 또는 아니오로 답할 수 있게 적어 보세요' : '궁금한 상황을 편하게 적어 주세요'}"></textarea>` : '<p class="note">질문 없이 오늘 하루를 비춰 봐요. 마음을 가라앉히고 시작해 보세요.</p>'}
  <button class="btn gold" id="shuf" style="margin-top:20px">카드 섞기</button><div id="stage"></div>`;
  const pq = sessionStorage.getItem('insang.q'); if (pq && $('#q')) { $('#q').value = pq; sessionStorage.removeItem('insang.q'); }
  $('#shuf').onclick = () => startReading(T, g, ($('#q')?.value || '').trim());
}, 'tarot');

async function startReading(T, g, q) {
  $('#shuf').style.display = 'none'; const ta = $('#q'); if (ta) ta.disabled = true;
  const stage = $('#stage');
  const back = deck('back');
  stage.innerHTML = `<div class="stack shuf">${Array.from({ length: 7 }, () => `<img src="${back}" alt="">`).join('')}</div><p class="muted" style="text-align:center">카드를 섞는 중…</p>`;
  const d = T.makeDraw(); const picks = d.order.slice(0, g.spread.length);
  const readP = T.read(g.id, picks, q);
  await new Promise(r => setTimeout(r, 1700));
  const cols = g.spread.length > 5 ? 5 : g.spread.length; const w = cols >= 5 ? 56 : cols === 3 ? 96 : 130;
  const roles = (await readP).free.cards;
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
}

function resultHtml(T, g, q, picks, out) {
  const f = out.free, ch = out.full.chapters.filter(c => ['cards', 'flow', 'timing', 'caution', 'summary'].includes(c.id));
  const TT = { cards: '카드별 풀이', flow: '전체 흐름', timing: '언제, 무엇을', caution: '조심할 점', summary: '총평' };
  return `${q ? `<p class="note">질문: ${esc(q)}</p>` : ''}
  <div class="sipbox">${f.care ? '' : '<span class="kw">한 줄 풀이</span>'}<p style="margin:6px 0 0;font-family:var(--serif);font-size:17px">${esc(f.summary)}</p></div>
  ${f.yesno ? `<div class="yes"><b>${{ yes: '예', no: '아니오', wait: '기다려요', maybe: '반반' }[f.yesno.lean] || '흐름을 봐요'}</b><span>${esc(f.yesno.line)}</span></div>` : ''}
  <h2>뽑힌 카드</h2><div class="card">${f.cards.map(c => `<div class="cardrow"><img class="${c.reversed ? 'rev' : ''}" src="${deck(c.id)}" alt="${esc(c.ko)}"><div><div class="r">${c.roleLabel} · ${c.reversed ? '역방향' : '정방향'}</div><b>${esc(c.ko)}</b><div class="ckw">${(c.keywords || []).map(k => '#' + esc(k)).join(' ')}</div><p>${esc(c.line)}</p></div></div>`).join('')}</div>
  <h2>자세히 읽기</h2>${ch.map((c, i) => `<details class="acc" ${i === 0 ? 'open' : ''}><summary>${TT[c.id]}</summary><div class="in">${c.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</div></details>`).join('')}
  <p class="disc">${esc(T.DISCLAIMER)}</p>`;
}
async function showResult(T, g, q, picks, out) {
  const box = $('#res'); if (!box) return;
  box.innerHTML = resultHtml(T, g, q, picks, out) + `<a class="btn gold" href="#/tarot/${g.id}" style="margin-top:14px">한 번 더 뽑기</a><a class="btn ghost" href="#/me" style="margin-top:10px">내 결과에서 다시 보기</a>`;
  const hist = store.get().tarot || []; hist.unshift({ t: Date.now(), g: g.id, q, picks });
  store.set({ tarot: hist.slice(0, 30) });
  box.scrollIntoView({ behavior: 'smooth' });
}

route(/^\/reading\/(\d+)$/, async m => {
  const T = await tarot(); const h = (store.get().tarot || []).find(x => String(x.t) === m[1]); if (!h) return (location.hash = '#/me');
  const g = T.genreById(h.g); const out = await T.read(h.g, h.picks, h.q);
  view.innerHTML = `<a class="muted" href="#/me">← 내 결과</a><h1 style="margin:6px 0 14px">${g.label}</h1>${resultHtml(T, g, h.q, h.picks, out)}`;
}, 'me');

/* ---------- 내 결과 ---------- */
route(/^\/me$/, async () => {
  const s = store.get(); const T = await tarot();
  const when = t => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
  view.innerHTML = `<h1>내 결과</h1><p class="muted">이 기기에만 저장돼요. 브라우저 기록을 지우면 사라져요.</p>
  <h2>내 사주</h2>${s.me?.res ? `<a class="card" href="#/saju" style="display:block"><b style="font-family:var(--serif)">${esc(s.me.date)} 생${s.me.noTime || !s.me.time ? '' : ' ' + esc(s.me.time)}</b><p class="muted" style="margin:4px 0 0">눌러서 일주 풀이 다시 보기</p></a><button class="btn ghost" id="delme">내 생일 정보 지우기</button>` : '<div class="empty">아직 저장된 사주가 없어요.<br><a class="btn" href="#/saju" style="margin-top:14px">내 사주 보기</a></div>'}
  <h2>타로 기록</h2>${(s.tarot || []).length ? `<div class="list">${s.tarot.map(h => { const g = T.genreById(h.g); return `<a class="item" href="#/reading/${h.t}"><span><b>${g?.label || h.g}</b><br><span class="muted">${h.picks.map(p => T.cardById(p.id)?.ko).slice(0, 3).join(', ')}${h.picks.length > 3 ? ' 외' : ''}</span></span><span class="muted">${when(h.t)}</span></a>`; }).join('')}</div>` : '<div class="empty">아직 뽑은 카드가 없어요.<br><a class="btn gold" href="#/tarot/today" style="margin-top:14px">오늘의 타로</a></div>'}`;
  if ((s.asks || []).length) view.insertAdjacentHTML('beforeend', '<h2>상담 기록</h2>' + s.asks.map(h => `<details class="acc"><summary>${esc(h.q.slice(0, 26))}${h.q.length > 26 ? '…' : ''}</summary><div class="in">${h.a.map(p => `<p>${esc(p)}</p>`).join('')}<p class="muted">${when(h.t)} · 신통 도사</p></div></details>`).join(''));
  const d = $('#delme'); if (d) d.onclick = () => { if (confirm('저장된 생일 정보를 지울까요?')) { store.set({ me: null }); go(); } };
}, 'me');

route(/^\/all$/, async () => {
  view.innerHTML = '<a class="muted" href="#/">← 홈</a><h1 style="margin:6px 0 14px">요즘 제일 궁금한 건 뭐야?</h1>' + TCATS.slice(1).map(c => `<h2 style="margin:22px 0 10px;font-size:18px">${c}</h2><div class="tgrid">${TOPICS.filter(x => x.c === c).map(topicCard).join('')}</div>`).join('');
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
  const draw = k => T.CARDS.filter(c => k === 'all' || (c.suit || 'major') === k).map(c => `<a class="dc" href="#/card/${c.id}"><img src="${deck(c.id)}" alt="${esc(c.ko)}" loading="lazy"><span>${esc(c.ko)}</span></a>`).join('');
  view.innerHTML = `<a class="muted" href="#/tarot">← 타로와 운세</a><h1 style="margin:6px 0 4px">타로 78장 카드 뜻</h1><p class="muted" style="margin:0 0 12px">카드를 누르면 정방향과 역방향 풀이가 나와요.</p><div class="tchips" id="su">${SU.map(([k, l], i) => `<button class="tchip ${i ? '' : 'on'}" data-k="${k}">${l}</button>`).join('')}</div><div class="dgrid" id="dg">${draw('all')}</div>`;
  $('#su').onclick = e => { const b = e.target.closest('button'); if (!b) return; [...$('#su').children].forEach(x => x.classList.toggle('on', x === b)); $('#dg').innerHTML = draw(b.dataset.k); };
}, 'tarot');

route(/^\/card\/([a-z0-9-]+)$/, async m => {
  const T = await tarot(); const c = T.cardById(m[1]); if (!c) return (location.hash = '#/cards');
  const lib = await T.load(); const d = lib.cards[c.id] || {};
  const side = (s, label) => { const x = d[s]; if (!x) return ''; const g = x.general || {};
    return `<details class="acc" ${s === 'upright' ? 'open' : ''}><summary>${label}</summary><div class="in"><p class="ckw" style="margin-bottom:10px">${(x.keywords || []).map(k => '#' + esc(k)).join(' ')}</p><p>${esc(g.line || '')}</p>${(g.detail || []).map(p => `<p>${esc(p)}</p>`).join('')}${g.advice ? `<p class="note">💡 ${esc(g.advice)}</p>` : ''}${[['love', '연애'], ['money', '재물'], ['career', '직업']].map(([k, l]) => x[k]?.line ? `<p><b>${l}</b> · ${esc(x[k].line)}</p>` : '').join('')}</div></details>`; };
  view.innerHTML = `<a class="muted" href="#/cards">← 카드 사전</a><div class="cardtop"><img src="${deck(c.id)}" alt="${esc(c.ko)}"><div><h1>${esc(c.ko)}</h1><p class="muted">${esc(c.en || '')}</p><a class="chip" href="#/tarot/today" style="display:inline-block;margin-top:10px">오늘의 타로 뽑기</a></div></div>${side('upright', '정방향')}${side('reversed', '역방향')}<p class="disc">${esc(T.DISCLAIMER)}</p>`;
}, 'tarot');

/* ---------- 상담 (신통 도사, Claude) ---------- */
const ASK_TOPICS = [['love', '💗', '연애'], ['reunion', '🌙', '재회·속마음'], ['money', '🪙', '재물'], ['career', '💼', '직업·이직'], ['exam', '📖', '시험·합격'], ['life', '🔮', '인생 고민']];
async function sajuCtx() {
  const me = store.get().me; const S = await saju(); const t = kst(); const today = S.todayInfo(t.y, t.mo, t.d).ganji;
  if (!me?.res) return { today };
  const r = S.readSaju(me); const d = r.daeun?.list.find(e => t.y >= e.startYear && t.y < e.startYear + 10);
  return { today, pillars: r.pillars.map(p => p.hanja), elements: r.elements.map(e => e.n), daeun: d?.ganzhi || '', gender: me.gender || '' };
}
const askBubble = h => `<div class="chat"><div class="me-b">${esc(h.q)}</div><div class="do-b"><img src="/img/dosa.webp" alt="신통 도사"><div>${h.a.map(p => `<p>${esc(p)}</p>`).join('')}</div></div></div>`;

route(/^\/ask$/, async () => {
  let pick = 'love', left = null, limit = 2, ready = true, tester = false;
  const hist = () => store.get().asks || [];
  const me = store.get().me;
  view.innerHTML = `<div class="dosa-say"><img src="/img/dosa.webp" alt="신통 도사"><div class="bub">어서 와요.<br>요즘 마음에 걸리는 일이 무엇인가요?</div></div>
  <div id="log">${hist().slice(0, 2).reverse().map(askBubble).join('')}</div>
  <div class="card" id="askbox">
    <div class="chips" id="tp">${ASK_TOPICS.map(([k, e, l]) => `<button class="chip ${k === pick ? 'on' : ''}" data-k="${k}">${e} ${l}</button>`).join('')}</div>
    <label class="f">고민 적기</label><textarea id="aq" maxlength="300" placeholder="예) 요즘 이직을 고민하는데 지금 움직여도 될까요?"></textarea>
    <p class="muted" id="cnt" style="margin:8px 0 0">남은 질문을 확인하는 중…</p>
    <button class="btn" id="ago" style="margin-top:12px">도사에게 묻기</button>
    <button class="btn ghost" id="atar" style="margin-top:10px">타로로 뽑아 보기</button>
  </div>
  ${me?.res ? '' : '<p class="note">생일을 등록해 두면 도사가 내 일주에 맞춰 답해요. <a href="#/saju" style="text-decoration:underline">내 사주 등록하기</a></p>'}
  <p class="disc">적어 주신 고민과 사주 여덟 글자(간지)만 답변을 만들기 위해 전송되고, 이름과 생년월일은 보내지 않아요. 도사에게 묻는 무료 질문은 한 사람당 ${limit}번까지예요. 의료·법률·투자 판단은 꼭 전문가와 상의해 주세요.</p>`;
  const btn = $('#ago'), cnt = $('#cnt');
  const paint = () => {
    if (!ready) { cnt.textContent = '지금은 도사 상담을 준비 중이에요. 타로로 먼저 뽑아 보세요.'; btn.disabled = true; return; }
    if (left === null) { cnt.textContent = '남은 질문을 확인하지 못했어요. 잠시 뒤 다시 열어 주세요.'; btn.disabled = true; return; }
    if (tester) { cnt.textContent = '테스터 인증됨: 질문 횟수 제한이 없어요.'; btn.disabled = false; return; }
    cnt.textContent = left > 0 ? `무료 질문이 ${left}번 남았어요 (모두 ${limit}번)` : `무료 질문 ${limit}번을 모두 썼어요. 타로는 계속 무료로 뽑을 수 있어요.`;
    btn.disabled = left <= 0;
  };
  $('#tp').onclick = e => { const b = e.target.closest('button'); if (!b) return; pick = b.dataset.k; [...$('#tp').children].forEach(x => x.classList.toggle('on', x === b)); };
  $('#atar').onclick = () => { sessionStorage.setItem('insang.q', $('#aq').value.trim()); location.hash = '#/tarot/' + pick; };
  try { const r = await (await fetch('/api/ask')).json(); left = r.left; limit = r.limit; ready = r.ready !== false; tester = !!r.tester; } catch { left = null; }
  paint();
  btn.onclick = async () => {
    const q = $('#aq').value.trim(); if ([...q].length < 5) return toast('고민을 조금만 더 적어 주세요');
    btn.disabled = true; btn.textContent = '도사가 살펴보는 중…';
    const wait = document.createElement('div'); wait.className = 'chat'; wait.innerHTML = `<div class="me-b">${esc(q)}</div><div class="do-b"><img src="/img/dosa.webp" alt=""><div><p class="dots3"><i></i><i></i><i></i></p></div></div>`; $('#log').append(wait); wait.scrollIntoView({ behavior: 'smooth', block: 'center' });
    let r = null, status = 0;
    try { const res = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic: pick, question: q, saju: await sajuCtx() }) }); status = res.status; r = await res.json(); } catch { r = null; }
    btn.textContent = '도사에게 묻기';
    if (r?.paragraphs) {
      const h = { t: Date.now(), topic: pick, q, a: r.paragraphs };
      wait.outerHTML = askBubble(h);
      if (!r.care) store.set({ asks: [h, ...hist()].slice(0, 20) });
      left = r.left; $('#aq').value = '';
    } else {
      wait.remove();
      if (status === 429 && r?.error === 'limit') left = 0;
      toast(r?.error === 'limit' ? '무료 질문을 모두 썼어요' : r?.error === 'busy' ? '오늘은 상담이 많아 마감됐어요' : r?.error === 'too_short' ? '고민을 조금만 더 적어 주세요' : '답을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요');
    }
    paint();
  };
}, 'ask');

/* ---------- 마이페이지 메뉴 ---------- */
const sheet = document.createElement('div'); sheet.id = 'sheet'; document.body.append(sheet);
function openMenu() {
  const me = store.get().me; const n = (store.get().tarot || []).length;
  sheet.innerHTML = `<div class="sh-bg"></div><aside class="sh"><div class="sh-top"><b>마이페이지</b><button id="shx" aria-label="닫기">✕</button></div>
  <p class="sh-lb">내 정보</p>
  <div class="rows"><a class="row" href="#/me"><span class="tx"><b>내 결과</b><small>사주와 타로 기록 ${n ? n + '건' : ''}</small></span><i>›</i></a>
  <a class="row" href="#/saju"><span class="tx"><b>내 명식·대운표</b><small>일주 캐릭터와 만세력 보기</small></span><i>›</i></a>
  <a class="row" href="#/match"><span class="tx"><b>궁합</b><small>두 사람의 일주 케미</small></span><i>›</i></a></div>
  <div class="bd"><div class="bi">📅</div><div class="tx"><small>저장된 생년정보</small><b>${me?.date ? esc(me.date) + (me.time && !me.noTime ? ' ' + esc(me.time) : '') : '없음'}</b></div>${me?.date ? '<button id="shdel">🗑 삭제</button>' : ''}</div>
  <p class="sh-lb">둘러보기</p>
  <div class="rows"><a class="row" href="#/today"><span class="tx"><b>오늘의 운세</b></span><i>›</i></a><a class="row" href="#/tarot"><span class="tx"><b>타로</b></span><i>›</i></a><a class="row" href="#/chars"><span class="tx"><b>일주 60캐릭터</b></span><i>›</i></a></div>
  <p class="sh-lb">도움말</p>
  <div class="rows"><a class="row" id="shtst" href="#"><span class="tx"><b>테스터 인증</b><small id="shtsts">등록된 휴대폰 번호로 인증해요</small></span><i>›</i></a><div class="row"><span class="tx"><b>개인정보는 이 기기에만 저장돼요</b><small>생일과 타로 기록은 서버로 보내지 않아요. 로그인 없이 쓸 수 있어요.</small></span></div></div></aside>`;
  sheet.className = 'open';
  const close = () => { sheet.className = ''; };
  sheet.querySelector('.sh-bg').onclick = close; $('#shx').onclick = close; sheet.querySelectorAll('a.row:not(#shtst)').forEach(a => a.addEventListener('click', close));
  fetch('/api/tester').then(r => r.json()).then(r => { if (r.tester) $('#shtsts').textContent = '인증됨: 모든 기능을 제한 없이 볼 수 있어요'; }).catch(() => {});
  $('#shtst').onclick = async e => { e.preventDefault(); const p = prompt('테스터로 등록된 휴대폰 번호를 입력해 주세요'); if (!p) return;
    try { const res = await fetch('/api/tester', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone: p }) }); const r = await res.json();
      if (r.tester) { $('#shtsts').textContent = '인증됨: 모든 기능을 제한 없이 볼 수 있어요'; toast('테스터로 인증됐어요'); if (location.hash === '#/ask') go(); } else toast(res.status === 429 ? '시도가 너무 많아요. 내일 다시 해 주세요' : '등록된 번호가 아니에요'); } catch { toast('인증하지 못했어요. 잠시 뒤 다시 해 주세요'); } };
  const d = $('#shdel'); if (d) d.onclick = () => { if (confirm('저장된 생일 정보를 지울까요?')) { store.set({ me: null }); close(); go(); } };
}
document.querySelector('.top-btn').addEventListener('click', e => { e.preventDefault(); openMenu(); });
go();
})();

