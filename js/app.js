/* 포만공주 — 앱 로직 (빌드 없이 동작하는 바닐라 JS)
   - 이 기기 모드: config.js가 비어 있으면 기록을 브라우저 localStorage에 저장
   - 서버 모드: config.js에 Supabase 정보가 있으면 아이디·비밀번호로 가입하고 서버(js/cloud.js)에 저장 */
(function () {
  const D = window.PomanData;
  const A = window.Art;
  const Cloud = window.Cloud || { on: false };
  const Q = new URLSearchParams(location.search);
  const DEMO = Q.get('demo') === '1';
  /* 데모 주소(?demo=1)는 서버 설정과 상관없이 항상 이 기기 모드, 별도 저장 칸으로 보여줘요 */
  const CLOUD = !!Cloud.on && !DEMO;
  const LOCAL_KEY = 'poman.v1';
  const KEY = DEMO ? 'poman.demo' : LOCAL_KEY;
  const MEALS = ['아침', '점심', '저녁', '간식'];
  const root = document.getElementById('app');
  const toastEl = document.getElementById('toast');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  /* 매일 하는 '기록'을 가운데 핀쿠션 버튼으로. 룰렛은 기록 화면과 홈에서 들어가요 */
  const TABS = [['home', '공주단', 'home'], ['gallery', '갤러리', 'gallery'], ['log', '기록', 'plus'], ['diary', '다이어리', 'diary'], ['me', '내 카드', 'card']];
  const FULLS = [20, 30, 55, 80, 100];
  const VIS = {
    public: { ko: '전체공개', en: 'Public', desc: '모든 포만공주가 내 카드를 구경할 수 있어요' },
    friends: { ko: '친구공개', en: 'Friends', desc: '초대한 공주단 친구만 내 카드를 봐요' },
    private: { ko: '나만보기', en: 'Only me', desc: '기록은 나만, 순위엔 익명으로 나와요' }
  };
  const WORDS = { 20: '꼬르륵', 30: '살짝 허기', 55: '딱 좋아', 80: '든든해', 100: '터질 것 같아' };

  /* ---------- 유틸 ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const shortDate = (d = new Date()) => (d.getMonth() + 1) + '.' + d.getDate();
  const avg = (list) => (list && list.length ? Math.round(list.reduce((a, l) => a + l.v, 0) / list.length) : null);
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  function seeded(seed) { let x = seed; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); }

  /* ---------- 상태 ---------- */
  const blankDraft = () => ({ name: '', gender: 'f', hair: D.HAIRS[0], theme: 'gingham', cur: '', goal: '', vis: 'friends' });
  function defaults() {
    return { profile: null, logs: {}, diary: [], lastSeen: null, club: [], pending: [], authMode: 'signup', busy: false, gallery: [], gallerySort: 'new', galleryLoading: false, room: null, roomArm: false, delArm: false, myStats: null, demoHearts: {}, reportArm: false, demoReported: {}, sheet: null, obStep: 1, screen: 'loading', meal: '점심', pick: 55, diaryTab: 'me', diaryMode: 'acro', spinDeg: 0, spinResult: null, resetArm: false, draft: blankDraft() };
  }
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && typeof saved === 'object') return { ...defaults(), ...saved, screen: 'loading' };
    } catch (e) { /* 저장 데이터가 깨졌으면 새로 시작 */ }
    return defaults();
  }
  /* 서버 모드에선 로그인 전까지 빈 상태로 시작해요 (이 기기에 남은 기록은 가입할 때 옮겨요) */
  let S = CLOUD ? defaults() : load();
  /* 미리보기용: ?demo=1 은 데모 공주 프로필을 만들고, #title·#home 같은 해시는 그 화면에서 시작해요 */
  (function previewHooks() {
    const q = Q;
    if (DEMO && !S.profile) {
      S.profile = { name: '딸기우유공주', gender: 'f', hair: D.HAIRS[0], theme: 'gingham', cur: '58', goal: '52', vis: 'friends', created: Date.now() - 11 * 86400000, demo: true };
      S.logs = { [dayKey()]: [{ meal: '아침', v: 30 }, { meal: '점심', v: 55 }] };
    }
    /* ?streak=N : 어제까지 N일 연속 성공한 기록, ?fails=N : 그 뒤 최근 N일 연속 넘친 기록을 만들어요 */
    const okDays = Math.min(30, Number(q.get('streak')) || 0), badDays = Math.min(30, Number(q.get('fails')) || 0);
    if (S.profile && (okDays || badDays)) {
      const logs = { ...S.logs };
      for (let i = 1; i <= badDays + okDays; i++) {
        logs[dayKey(addDays(new Date(), -i))] = i <= badDays ? [{ meal: '저녁', v: 100 }] : [{ meal: '점심', v: 55 }];
      }
      S.logs = logs;
      S.profile = { ...S.profile, created: Math.min(S.profile.created, addDays(new Date(), -(badDays + okDays)).getTime()) };
    }
    if (q.get('tab') && D.FRIENDS.some((f) => f.id === q.get('tab'))) S.diaryTab = q.get('tab');
    if (q.get('spin') && D.MENU[Number(q.get('spin'))]) S.spinResult = Number(q.get('spin'));
    if (q.get('sheet') && S.profile) { const k = dayKey(); const l = S.logs[k] || []; if (l.length) S.sheet = { ...l[l.length - 1], i: l.length - 1, k }; }
    if (q.get('step')) S.obStep = Math.min(3, Math.max(1, Number(q.get('step')) || 1));
    if (q.get('solo') && DEMO) S.solo = true;
    const h = location.hash.slice(1);
    if (q.get('room')) S.room = { id: String(q.get('room')), from: 'gallery', stats: null };
    if (['title', 'onboard', 'home', 'log', 'roulette', 'diary', 'me', 'gallery', 'room'].includes(h)) S.screen = h;
  })();
  function save() {
    if (CLOUD) {
      /* 서버 모드: 기록은 서버에 저장하고, 이 기기엔 '마지막으로 본 날'만 남겨요 */
      if (Cloud.user) try { localStorage.setItem('poman.seen.' + Cloud.user.id, S.lastSeen || ''); } catch (e) { /* 무시 */ }
      return;
    }
    const { profile, logs, diary, lastSeen } = S;
    try { localStorage.setItem(KEY, JSON.stringify({ profile, logs, diary, lastSeen })); } catch (e) { /* 저장 공간 없음: 무시 */ }
  }
  function go(screen, extra = {}) { S = { ...S, roomArm: false, delArm: false, reportArm: false, sheet: null, ...extra, screen, resetArm: false }; render(); }

  /* ---------- 계산 ---------- */
  function bestOf(p) {
    const c = parseFloat(p && p.cur), g = parseFloat(p && p.goal);
    if (c > 0 && g > 0 && c > g) { const r = (c - g) / c; return r >= 0.1 ? 55 : r >= 0.05 ? 65 : 75; }
    return 80;
  }
  const best = () => bestOf(S.profile);
  const todayLogs = () => S.logs[dayKey()] || [];
  function rateOf(logs, b) {
    const days = Object.values(logs).filter((d) => d && d.length);
    if (!days.length) return 0;
    return Math.round((days.filter((d) => avg(d) <= b + 10).length / days.length) * 100);
  }
  const myRate = () => rateOf(S.logs, best());
  /* 하루 판정: 끝난 날(어제까지)을 날짜순으로 훑어 꿀꿀 자수와 연속 성공을 계산
     - 성공(평균 ≤ 베스트+10): 연속 +1, 성공 3일이 쌓일 때마다 자수 하나가 풀림
     - 넘침: 자수 +1 (최대 3: 코 → 귀 → 꼬리), 연속 0
     - 기록 없는 날: 자수는 그대로, 연속만 끊김
     - 오늘은 아직 안 끝났으니 자수엔 반영하지 않고, 지금까지 성공이면 연속에만 +1 */
  const judge = () => judgeLogs(S.logs, best());
  function judgeLogs(logs, b) {
    const today = dayKey();
    const keys = Object.keys(logs).filter((k) => k < today && logs[k].length).sort();
    let pig = 0, streak = 0, run = 0;
    const days = [];
    if (keys.length) {
      const end = parseKey(today);
      for (let d = parseKey(keys[0]); d < end; d = addDays(d, 1)) {
        const k = dayKey(d);
        const a = avg(logs[k]);
        let r;
        if (a == null) { r = 'rest'; streak = 0; run = 0; }
        else if (a <= b + 10) { r = 'ok'; streak++; run++; if (run === 3) { pig = Math.max(0, pig - 1); run = 0; } }
        else { r = 'fail'; pig = Math.min(3, pig + 1); streak = 0; run = 0; }
        days.push({ k, r, a });
      }
    }
    const t = avg(logs[today]);
    const todayOk = t != null && t <= b + 10;
    return { pig, streak: streak + (todayOk ? 1 : 0), toUnpig: pig > 0 ? 3 - run : 0, days };
  }
  function me() {
    const p = S.profile;
    const j = judge();
    return { id: 'me', me: true, name: p.name, gender: p.gender, hair: p.hair, theme: p.theme, pig: j.pig, streak: j.streak, toUnpig: j.toUnpig, today: avg(todayLogs()), rate: myRate(), vis: p.vis, best: best() };
  }
  /* 서버에서 받은 친구 카드 → 화면용 멤버. 서버 규칙으로 이미 검사하지만, 화면에 쓰기 전에 한 번 더 걸러요 */
  function memberFrom(f) {
    const logs = {};
    Object.entries(f.days || {}).forEach(([k, v]) => {
      const n = Number(v);
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(n) && n >= 0 && n <= 100) logs[k] = [{ meal: '', v: Math.round(n) }];
    });
    const b = Math.min(100, Math.max(20, Math.round(Number(f.best)) || 80));
    const j = judgeLogs(logs, b);
    return {
      id: String(f.id), username: f.username ? String(f.username) : null, name: f.name ? String(f.name) : '익명 공주',
      gender: f.gender === 'm' ? 'm' : 'f',
      hair: /^#[0-9a-f]{6}$/i.test(f.hair) ? f.hair : D.HAIRS[0],
      theme: D.THEMES.some((t) => t.id === f.theme) ? f.theme : 'gingham',
      vis: VIS[f.vis] ? f.vis : 'private',
      pig: j.pig, streak: j.streak, toUnpig: j.toUnpig, today: avg(logs[dayKey()]), rate: rateOf(logs, b), best: b,
      logs, hearts: Math.max(0, Math.round(Number(f.hearts)) || 0)
    };
  }
  const friends = () => (CLOUD ? S.club : S.solo ? [] : D.FRIENDS);
  const members = () => [me(), ...friends()];
  const rarity = (m) => (m.streak >= 7 ? 'UR' : m.streak >= 3 ? 'SR' : 'R');
  function status(m, b) {
    if (m.today == null) return { key: 'dreamer', en: 'The Dreamer', ko: '꿈꾸는 공주', order: '첫 끼를 기록하고 카드를 깨우기' };
    if (m.today <= b + 10 && m.pig > 0) return { key: 'comeback', en: 'The Comeback', ko: '회복 중인 공주', order: m.toUnpig ? `${m.toUnpig}일 더 성공하면 자수 하나가 풀려요` : '3일 연속 성공하면 자수가 풀려요' };
    if (m.today <= b) return { key: 'star', en: 'The Star', ko: '반짝 공주', order: '오늘처럼만! 별 하나 추가' };
    if (m.today <= b + 10) return { key: 'balance', en: 'The Balance', ko: '균형의 공주', order: '다음 끼는 한 숟갈 덜기' };
    return { key: 'piglet', en: 'The Piglet', ko: '꿀꿀 공주', order: '내일 아침은 30%로 리셋' };
  }
  const dayCount = () => (S.profile ? Math.floor((Date.now() - S.profile.created) / 86400000) + 1 : 1);
  const inviteCode = () => 'PRIN-' + String([...(S.profile ? S.profile.name : 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000, 7) + 1000);

  /* ---------- 공통 조각 ---------- */
  const beads = (cls = '') => `<div class="beads ${cls}" aria-hidden="true"></div>`;
  const stitch = (cls = '') => `<div class="xs ${cls}" aria-hidden="true"></div>`;
  const titleBlock = (script, ko, tag = 'h2') => `<div class="ttl"><span class="script">${script}</span><${tag} class="ttl__ko">${ko}</${tag}></div>`;

  function card(m, idx, b, size = 'mini') {
    const priv = !m.me && m.vis === 'private';
    /* 나만보기 친구: 이름·오늘 상태·성공률을 가리고 '비밀의 공주'로 */
    const st = priv ? { key: 'secret', en: 'The Secret', ko: '비밀의 공주', order: '' } : status(m, m.best || b);
    const r = rarity(m);
    const name = priv ? '익명 공주' : m.name;
    const filled = priv ? 0 : Math.round(m.rate / 20);
    const hearts = Array.from({ length: 5 }, (_, i) => A.heart(size === 'mini' ? 11 : 15, i < filled ? '#E7AABA' : '#FBF8F4')).join('');
    const ava = A.avatar({ gender: m.gender, pig: m.pig, hair: m.hair, size: size === 'mini' ? 96 : 200, tiara: r === 'UR' });
    const stick = [
      `<span class="stk stk--a">${A.cherry(size === 'mini' ? 18 : 30)}</span>`,
      r !== 'R' ? `<span class="stk stk--b">${A.star(size === 'mini' ? 14 : 22, '#E9CF86')}</span>` : '',
      r === 'UR' ? `<span class="stk stk--c">${A.puffyHeart(size === 'mini' ? 18 : 30)}</span>` : ''
    ].join('');
    const today = priv ? '비공개' : m.today == null ? '기록 전' : '오늘 ' + m.today + '%';
    const foot = size === 'full'
      ? `<dl class="pcard__fields"><div><dt>이름</dt><dd>${esc(name)}</dd></div><div><dt>오늘의 주문</dt><dd>${esc(st.order)}</dd></div><div><dt>연속 성공</dt><dd>${m.streak}일 · 성공률 ${m.rate}%</dd></div></dl>`
      : `<div class="pcard__name"><b>${esc(name)}${m.me ? ' <small>(나)</small>' : ''}</b><span>${today}</span></div>`;
    return `<article class="pcard pcard--${size} r-${r}" aria-label="${esc(name)} 카드, ${r} 등급, ${st.ko}">
<div class="pcard__frame"><div class="pcard__inner">
<header class="pcard__top"><span>Poman Princess</span><i></i><b class="pcard__rar">${r}</b></header>
<div class="pcard__hearts" aria-label="성공률 ${m.rate}%">${hearts}</div>
<div class="pcard__win theme-${m.theme}"><span class="pcard__num">${ROMAN[idx] || idx + 1}</span>${stick}<div class="pcard__ava${priv ? ' is-private' : ''}">${ava}</div></div>
<div class="pcard__plate"><b>${st.en}</b><span>${st.ko}</span></div>
${foot}
</div></div></article>`;
  }

  function appHeader() {
    return `<header class="apphead"><button class="apphead__logo script" data-act="toTitle" aria-label="타이틀 화면으로">Poman Princess</button><span class="label apphead__day">Day ${dayCount()}</span></header>`;
  }
  /* 지금 화면이 어느 탭에 속하는지: 공주의 방은 들어온 곳, 룰렛은 기록 */
  const activeTab = () => (S.screen === 'room' ? (S.room && S.room.from === 'gallery' ? 'gallery' : 'home') : S.screen === 'roulette' ? 'log' : S.screen);
  function tabbar() {
    const on = activeTab();
    const badge = (id) => (id === 'home' && S.pending.length ? `<i class="tab__badge" aria-label="새 신청 ${S.pending.length}건">${S.pending.length}</i>` : '');
    return `<nav class="tabbar" aria-label="메뉴">${stitch('tabbar__stitch')}<div class="tabbar__row">${TABS.map(([id, label, ic]) => `<button class="tab${id === 'log' ? ' tab--fab' : ''}${on === id ? ' is-on' : ''}" data-act="tab" data-val="${id}"${on === id ? ' aria-current="page"' : ''}><span class="tab__ic">${A.icon(ic, id === 'log' ? 26 : 22)}${badge(id)}</span><span>${label}</span></button>`).join('')}</div></nav>`;
  }
  const shell = (body) => `<section class="screen screen--tab linen">${appHeader()}<div class="screen__body">${body}</div></section>${tabbar()}`;

  /* ---------- 1. 로딩 (ref07 분석: 부푼 젤리 로고 · 사선 스트라이프 · 하프톤 · 떠다니는 하트 · 진행바) ---------- */
  function viewLoading() {
    const floaters = [
      [8, 14, 46, 0], [80, 10, 30, 1], [14, 66, 26, 2], [78, 60, 52, 3], [44, 84, 22, 4], [88, 34, 20, 1]
    ].map(([x, y, s, d]) => `<span class="float" style="left:${x}%;top:${y}%;animation-delay:-${d * 0.7}s">${A.puffyHeart(s)}</span>`).join('');
    const sparks = [[22, 24, 18], [68, 22, 14], [30, 74, 12], [62, 78, 20], [90, 50, 12], [6, 42, 14]]
      .map(([x, y, s], i) => `<span class="spark" style="left:${x}%;top:${y}%;animation-delay:-${i * 0.4}s">${A.star(s, '#FFFFFF')}</span>`).join('');
    return `<section class="screen loading" aria-label="로딩 중">
<div class="loading__ribbon" aria-hidden="true"></div><div class="loading__dots" aria-hidden="true"></div>
${floaters}${sparks}
<div class="loading__center">
<span class="pill-badge">vol. 01</span>
<h1 class="jelly"><span>Poman</span><span>Princess</span></h1>
<p class="loading__ko">포만공주</p>
<div class="pearlbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="불러오는 중">${Array.from({ length: 14 }, () => '<i></i>').join('')}</div>
<p class="label loading__txt"><span id="loadTxt">Loading</span> <span id="loadPct">0%</span></p>
<button class="btn btn--glossy loading__start" data-act="toTitle" hidden>START</button>
</div>
<p class="label loading__copy">© 2026 Poman Princess Club</p>
</section>`;
  }
  let loadTimer = null;
  function runLoading() {
    clearTimeout(loadTimer);
    let p = 0;
    const bar = root.querySelector('.pearlbar');
    const pearls = bar ? [...bar.children] : [];
    const step = () => {
      if (S.screen !== 'loading') return;
      p = Math.min(100, p + (reduce.matches ? 100 : 3 + Math.random() * 8));
      const n = Math.round((p / 100) * pearls.length);
      pearls.forEach((el, i) => el.classList.toggle('on', i < n));
      bar.setAttribute('aria-valuenow', String(Math.round(p)));
      root.querySelector('#loadPct').textContent = Math.round(p) + '%';
      if (p < 100) { loadTimer = setTimeout(step, 110); return; }
      root.querySelector('#loadTxt').textContent = 'Ready';
      /* 이미 등록한 공주는 START를 누르지 않아도 바로 홈으로. 처음 온 공주만 START → 타이틀 */
      const ready = () => {
        if (S.screen !== 'loading') return;
        if (S.profile && (!CLOUD || Cloud.user)) { go('home'); return; }
        const btn = root.querySelector('.loading__start');
        btn.hidden = false;
        btn.focus();
      };
      booting.then(() => setTimeout(ready, 350));
    };
    loadTimer = setTimeout(step, 250);
  }

  /* ---------- 2. 타이틀 (ref11 별밤·리본달·원형으로 도는 토끼 / ref06 메뉴 알약 버튼 / ref05 진주 줄·PUSH START·카피라이트) ---------- */
  function viewTitle() {
    const rnd = seeded(7);
    const stars = Array.from({ length: 34 }, () => {
      const s = 6 + Math.round(rnd() * 10);
      return `<span class="tstar" style="left:${Math.round(rnd() * 96)}%;top:${Math.round(rnd() * 96)}%;animation-delay:-${(rnd() * 3).toFixed(1)}s">${A.star(s, '#F3DE9E')}</span>`;
    }).join('');
    const orbitMembers = [
      { gender: 'f', hair: '#8A5A4A' }, { gender: 'f', hair: '#3E3036' }, { gender: 'f', hair: '#C9A26B' },
      { gender: 'm', hair: '#4A3A33' }, { gender: 'f', hair: '#B0697E' }
    ];
    const orbit = orbitMembers.map((m, i) => `<span class="orbit__item" style="--a:${i * 72}deg"><span class="orbit__face">${A.avatar({ ...m, size: 50 })}</span></span>`).join('');
    const has = !!S.profile;
    const out = CLOUD && !Cloud.user;
    const back = has && !out; /* 돌아온 공주: '이어하기'를 맨 위에 크게 */
    const start = ['start', out ? '가입하기' : back ? '등록증 고치기' : '처음부터', out ? 'Join the club' : back ? 'Edit my card' : 'New story'];
    const cont = ['continue', out ? '로그인' : '이어하기', back ? esc(S.profile.name) + ' · Day ' + dayCount() : CLOUD ? 'Log in' : 'Continue', !has && !CLOUD, back];
    const items = [
      ...(back ? [cont, start] : [start, cont]),
      ['roulette', '오늘 뭐 먹지?', "Today's menu"],
      ['diary', '공주단 다이어리', 'Friendship diary'],
      ['album', '공주 갤러리', 'Princess gallery ♡']
    ];
    return `<section class="screen title">
${stars}
<div class="pearlstrand pearlstrand--l" aria-hidden="true"></div><div class="pearlstrand pearlstrand--r" aria-hidden="true"></div>
<div class="title__inner">
<div class="title__moon">${A.moon(56)}</div>
<h1 class="title__logo script">Poman<br>Princess</h1>
<p class="title__ko">포만공주</p>
<p class="label title__sub">— entre estrellas, a little diet club —</p>
<div class="orbit" aria-hidden="true"><div class="orbit__ring"></div><div class="orbit__spin">${orbit}</div><span class="orbit__center">${A.bow(44, '#F3DE9E')}</span></div>
<nav class="menu" aria-label="타이틀 메뉴">${items.map(([act, ko, en, dis, main]) => `<button class="menu__btn${main ? ' menu__btn--main' : ''}" data-act="menu" data-val="${act}"${dis ? ' disabled' : ''}><b>${ko}</b><span class="label">${en}</span></button>`).join('')}</nav>
</div>
<p class="label title__copy">© 2026 Poman Princess Club · <a href="terms.html" target="_blank" rel="noopener">이용약관</a> · <a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></p>
</section>`;
  }

  /* ---------- 3. 공주 등록증 (3단계: 내 모습 → 베스트 포만감 → 공개 범위) ---------- */
  const OB_STEPS = ['내 모습', '베스트 포만감', '공개 범위'];
  function viewOnboard() {
    const d = S.draft;
    const step = Math.min(3, Math.max(1, S.obStep || 1));
    const edit = !!S.profile;
    const preview = { id: 'me', me: true, name: d.name.trim() || '이름을 지어줘요', gender: d.gender, hair: d.hair, theme: d.theme, pig: 0, streak: 0, today: null, rate: 80, vis: d.vis };
    const steps = `<ol class="obsteps" aria-label="${step}/3단계">${OB_STEPS.map((s, i) => `<li class="${i + 1 < step ? 'is-done' : i + 1 === step ? 'is-on' : ''}"${i + 1 === step ? ' aria-current="step"' : ''}><i aria-hidden="true"></i><span>${s}</span></li>`).join('')}</ol>`;
    let body;
    if (step === 1) {
      body = `<div class="onboard__preview">${card(preview, 4, bestOf(d), 'mini')}</div>
<label class="fld"><span>닉네임</span><input class="field" data-field="name" maxlength="12" value="${esc(d.name)}" placeholder="예) 딸기우유공주" autocomplete="off"></label>
<div class="fld"><span>나는</span><div class="row">
<button class="chip grow${d.gender === 'f' ? ' is-on' : ''}" data-act="draft" data-key="gender" data-val="f">공주</button>
<button class="chip grow${d.gender === 'm' ? ' is-on peri' : ''}" data-act="draft" data-key="gender" data-val="m">왕자</button></div></div>
<div class="fld"><span>머리색</span><div class="row swatches">${D.HAIRS.map((h, i) => `<button class="swatch${d.hair === h ? ' is-on' : ''}" style="background:${h}" data-act="draft" data-key="hair" data-val="${h}" aria-label="머리색 ${i + 1}번" aria-pressed="${d.hair === h}"></button>`).join('')}</div></div>
<div class="fld"><span>카드 배경</span><div class="row themes">${D.THEMES.map((t) => `<button class="themechip theme-${t.id}${d.theme === t.id ? ' is-on' : ''}" data-act="draft" data-key="theme" data-val="${t.id}" aria-pressed="${d.theme === t.id}"><span>${t.label}</span></button>`).join('')}</div></div>`;
    } else if (step === 2) {
      body = `<div class="gingham-frame"><div class="besttip"><div><span class="script">Your best fullness</span><small>끼니마다 여기서 멈추면 베스트</small></div><b id="bestTip">${bestOf(d)}%</b></div></div>
<p class="small">칼로리 대신 <b>배부른 정도</b>만 기록해요. 몸무게를 알려주면 나에게 맞는 베스트를 계산하고, 비워 두면 80%로 시작해요.</p>
<div class="row">
<label class="fld grow"><span>지금 몸무게 <small class="opt-tag">선택</small></span><input class="field" data-field="cur" inputmode="decimal" value="${esc(d.cur)}" placeholder="kg"></label>
<label class="fld grow"><span>목표 몸무게 <small class="opt-tag">선택</small></span><input class="field" data-field="goal" inputmode="decimal" value="${esc(d.goal)}" placeholder="kg"></label>
</div>
<label class="check check--s"><input type="checkbox" data-field="wconsent"${d.wconsent ? ' checked' : ''}><span>몸무게(건강 관련 정보)를 베스트 포만감 계산에만 쓰는 데 동의해요 <small>(몸무게를 적을 때만 필요)</small></span></label>
<p class="note">몸무게는 공개 범위와 상관없이 나만 봐요.<br>포만공주는 굶는 다이어트가 아니에요. 성장기엔 끼니를 거르지 말고, 먹는 게 힘들 땐 청소년상담 1388에 이야기해요.</p>`;
    } else {
      body = `<div class="onboard__preview onboard__preview--s">${card(preview, 4, bestOf(d), 'mini')}</div>
<div class="fld"><span>내 카드는 누가 볼까요?</span>${Object.entries(VIS).map(([id, v]) => `<button class="opt${d.vis === id ? ' is-on' : ''}" data-act="draft" data-key="vis" data-val="${id}" aria-pressed="${d.vis === id}"><span class="label">${v.en}</span><span><b>${v.ko}</b><small>${v.desc}</small></span></button>`).join('')}</div>
<p class="note center">내 카드 화면에서 언제든 바꿀 수 있어요.</p>`;
    }
    const cta = step < 3
      ? `<button class="btn btn--rose btn--lg" data-act="obNext">다음 · ${OB_STEPS[step]}</button>`
      : `<button class="btn btn--rose btn--lg" data-act="finishOnboard">${edit ? '등록증 저장하기' : '공주 등록증 발급하기'}</button>`;
    return `<section class="screen linen onboard">
<div class="obhead"><button class="iconbtn" data-act="obBack" aria-label="${step > 1 ? '이전 단계' : '뒤로'}">${A.icon('back')}</button>${steps}</div>
${titleBlock(['Welcome, princess', 'Your best fullness', 'Who can see?'][step - 1], edit ? '공주 등록증 고치기' : ['공주 등록증 만들기', '나의 베스트 포만감', '카드 공개 범위'][step - 1], 'h1')}
${body}
<div class="obfoot">${cta}</div>
</section>`;
  }

  /* ---------- 4. 홈 ---------- */
  /* 지금 시간과 오늘 이미 기록한 끼니로 '다음에 기록할 끼니'를 골라요 */
  function nextMeal() {
    const done = new Set(todayLogs().map((l) => l.meal));
    const h = new Date().getHours();
    const now = h >= 4 && h < 10 ? '아침' : h >= 10 && h < 15 ? '점심' : h >= 15 && h < 21 ? '저녁' : '간식';
    if (!done.has(now)) return now;
    const after = MEALS.slice(MEALS.indexOf(now) + 1).find((m) => !done.has(m));
    return after || '간식';
  }
  /* 오늘 평균을 베스트+10 안으로 돌려놓을 수 있는 다음 끼 포만감 (30% 미만은 권하지 않아요) */
  function rescueFull(logs, b) {
    const sum = logs.reduce((a, l) => a + l.v, 0);
    const cap = (b + 10) * (logs.length + 1) - sum;
    return [...FULLS].reverse().find((v) => v >= 30 && v <= cap) || null;
  }
  function verdictLine(logs, b) {
    const t = avg(logs);
    if (t == null) return { ok: null, html: '첫 땀을 놓아 볼까요? 먹고 나서 배부른 정도만 눌러요.' };
    if (t <= b + 10) return { ok: true, html: `오늘 평균 <b>${t}%</b> · 이대로면 오늘 밤 <b>별 자수</b>가 놓여요` };
    const r = rescueFull(logs, b);
    return { ok: false, html: r ? `오늘 평균 <b>${t}%</b> · 다음 끼를 <b>${r}%</b>까지만 먹으면 별이 돌아와요` : `오늘 평균 <b>${t}%</b> · 오늘은 넘쳤어도 괜찮아요. 3일 성공하면 자수가 풀려요` };
  }
  const GREET = () => { const h = new Date().getHours(); return h >= 4 && h < 11 ? 'Good morning' : h < 17 && h >= 11 ? 'Good afternoon' : h < 21 && h >= 17 ? 'Good evening' : 'Sweet night'; };
  function todayHero() {
    const b = best();
    const logs = todayLogs();
    const t = avg(logs);
    const nm = nextMeal();
    const v = verdictLine(logs, b);
    const slots = MEALS.map((m) => {
      const l = logs.filter((x) => x.meal === m);
      const val = l.length ? l[l.length - 1].v : null;
      const next = val == null && m === nm;
      return `<button class="slot${val != null ? ' is-done' : ''}${next ? ' is-next' : ''}" data-act="logMeal" data-val="${m}" aria-label="${m} ${val != null ? val + '% 기록됨, 하나 더 기록하기' : '기록하기'}"><span class="slot__ring">${val != null ? A.heart(16, '#E7AABA', '#B85C78') : next ? A.icon('plus', 16) : ''}</span><b>${m}</b><small>${val != null ? val + '%' : next ? '지금' : '·'}</small></button>`;
    }).join('');
    const allDone = MEALS.slice(0, 3).every((m) => logs.some((l) => l.meal === m));
    const cta = allDone
      ? `<button class="btn btn--peri btn--lg" data-act="tab" data-val="diary">오늘 세 끼 완료 · 친구 응원하러 가기</button>`
      : `<button class="btn btn--rose btn--lg" data-act="logMeal" data-val="${nm}">${A.icon('plus', 18)} ${nm} 포만감 수놓기</button>`;
    return `<div class="patch hero">
<div class="hero__top"><div class="ttl"><span class="script">${GREET()},</span><h2 class="ttl__ko">${esc(S.profile.name)}</h2></div>
<div class="hero__num"><b class="big">${t == null ? '—' : t + '%'}</b><span class="label">today · best ${b}%</span></div></div>
<div class="gauge" role="img" aria-label="오늘 평균 ${t == null ? '기록 없음' : t + '%'}, 베스트 ${b}%, ${b + 10}%까지는 성공"><div class="gauge__zone" style="left:${b}%;width:${Math.min(10, 100 - b)}%"></div><div class="gauge__fill${v.ok === false ? ' is-over' : ''}" style="width:${Math.min(t || 0, 100)}%"></div><div class="gauge__best" style="left:${b}%"><span>best</span></div></div>
<p class="small hero__msg${v.ok === false ? ' is-over' : ''}">${v.html}</p>
<div class="slots">${slots}</div>
${cta}
</div>`;
  }
  function pendingBanner() {
    if (!CLOUD || !S.pending.length) return '';
    return `<div class="patch reqbanner pop"><b class="h">${A.heart(14, '#E7AABA', '#E7AABA')} 공주단 신청이 왔어요</b><ul class="reqs">${S.pending.map((p) => `<li class="req"><span class="grow"><b>${esc(p.name || '새 공주')}</b> <small>@${esc(p.username)}</small></span><button class="chip is-on" data-act="respond" data-val="${esc(p.id)}" data-key="yes">수락</button><button class="chip" data-act="respond" data-val="${esc(p.id)}" data-key="no">거절</button></li>`).join('')}</ul></div>`;
  }
  function viewHome() {
    const b = best();
    const list = members();
    const done = list.filter((m) => m.today != null && m.today <= (m.best || b) + 10).length;
    const rank = [...list].sort((x, y) => y.rate - x.rate);
    const medal = ['#EBD7A0', '#E6E3E8', '#EBCBB2'];
    const solo = list.length === 1;
    const complete = !solo && done === list.length;
    /* 빈 카드 포켓: 바인더는 늘 짝수 칸 이상, 최소 4칸. 빈 칸이 '모으고 싶은 마음'을 만들어요 */
    const empty = Math.max(4, list.length + (list.length % 2)) - list.length;
    const pockets = Array.from({ length: empty }, (_, i) => `<button class="pocket" data-act="pocket" aria-label="빈 카드 자리, 친구 초대하기"><span class="pocket__plus">${A.icon('plus', 20)}</span><b>No. ${ROMAN[list.length + i] || list.length + i + 1}</b><small>${i === 0 ? '친구를 초대해 채워요' : '빈 자리'}</small></button>`).join('');
    return shell(`
${pendingBanner()}
${todayHero()}
<div class="sechead">${titleBlock('Our little club', '우리 공주단 바인더')}<span class="label rose">${solo ? 'Collect your club' : `Set ${done} / ${list.length}`}</span></div>
<div class="binder gingham${complete ? ' is-complete' : ''}">${beads('binder__beads')}
${complete ? '<div class="setdone script">Sparkle set complete!</div>' : ''}
<div class="binder__grid">${list.map((m, i) => cardLink(m, i, b)).join('')}${pockets}</div></div>
<p class="center small">${solo ? '빈 포켓을 눌러 친구를 초대해요. 카드를 모을수록 바인더가 반짝여요.' : `공주단 모두 오늘 성공하면 바인더가 <b>반짝 세트</b>로 바뀌어요. 지금 ${done}명 성공!`}</p>
${solo ? '' : `<div class="sechead">${titleBlock('Weekly ranking', '이번 주 공주 순위')}</div>
<ol class="patch rank">${rank.map((m, i) => `<li><span class="rank__pos label" style="background:${medal[i] || '#F3EDE4'}">${i + 1}</span><b>${!m.me && m.vis === 'private' ? '익명 공주' : esc(m.name)}${m.me ? ' (나)' : ''}</b><span>성공 ${m.rate}%</span></li>`).join('')}</ol>`}
${CLOUD ? friendPanel() : `<button class="btn btn--peri btn--lg" data-act="invite">친구 초대하고 카드 모으기 · ${inviteCode()}</button>`}
<button class="linkbtn" data-act="tab" data-val="roulette">뭐 먹을지 고민돼요 · 메뉴 룰렛 돌리기</button>`);
  }
  function friendPanel() {
    return `<div class="patch friendpanel" id="friendPanel">${titleBlock('Invite a friend', '공주단 친구 추가')}
<p class="small">내 아이디 <b class="rose">@${esc(Cloud.username)}</b>를 알려주거나, 친구 아이디로 신청해요. 친구가 수락하면 서로의 카드가 바인더에 들어와요.</p>
<form class="row" data-form="friend"><input class="field grow" data-field="friendId" maxlength="17" placeholder="친구 아이디" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="친구 아이디"><button class="btn btn--peri" type="submit">신청</button></form>
<button class="linkbtn" data-act="copyId">내 아이디 복사하기</button></div>`;
  }

  /* ---------- 가입 · 로그인 (서버 모드) ---------- */
  function viewAuth() {
    const up = S.authMode === 'signup';
    return `<section class="screen linen onboard auth">
<button class="iconbtn" data-act="toTitle" aria-label="뒤로">${A.icon('back')}</button>
${titleBlock(up ? 'Join the club' : 'Welcome back', up ? '공주단 가입하기' : '로그인', 'h1')}
<div class="row seg" role="tablist"><button class="chip grow${up ? ' is-on' : ''}" role="tab" aria-selected="${up}" data-act="authMode" data-val="signup">가입하기</button><button class="chip grow${up ? '' : ' is-on'}" role="tab" aria-selected="${!up}" data-act="authMode" data-val="login">로그인</button></div>
<form class="authform" data-form="auth" novalidate>
<label class="fld"><span>아이디</span><input class="field" data-field="uid" maxlength="16" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="영문 소문자·숫자·_ 4~16자"></label>
<label class="fld"><span>비밀번호</span><input class="field" type="password" data-field="pw" maxlength="72" autocomplete="${up ? 'new-password' : 'current-password'}" placeholder="8자 이상"></label>
${up ? `<label class="fld"><span>비밀번호 확인</span><input class="field" type="password" data-field="pw2" maxlength="72" autocomplete="new-password"></label>
<label class="check"><input type="checkbox" data-field="age"><span>만 14세 이상이에요</span></label>
<label class="check"><input type="checkbox" data-field="terms"><span><a href="terms.html" target="_blank" rel="noopener">이용약관</a>과 <a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>에 동의해요</span></label>
<p class="note">아이디와 비밀번호만 받아요. 이메일을 받지 않아서 <b>비밀번호를 잊으면 스스로 찾을 수 없어요.</b> 꼭 기억해 주세요.</p>` : ''}
<button class="btn btn--rose btn--lg" type="submit" data-busy>${up ? '가입하고 공주 등록증 만들기' : '로그인'}</button>
</form>
</section>`;
  }

  /* ---------- 5. 포만감 기록 (한 번 누르면 바로 수놓기 + 되돌리기) ---------- */
  const HEART_D = 'M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z';
  /* 포만감만큼 차오른 하트 */
  const fillHeart = (v, size = 34) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="hf${v}"><path d="${HEART_D}"/></clipPath></defs><path d="${HEART_D}" fill="#FBF8F4"/><rect x="0" y="${(21 - 15.5 * v / 100).toFixed(1)}" width="24" height="24" fill="${v > 60 ? '#D58FA3' : '#E7AABA'}" clip-path="url(#hf${v})"/><path d="${HEART_D}" fill="none" stroke="#B85C78" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  /* 베스트에 가장 가까운 한 칸만 best, 베스트+10을 넘으면 넘침, 20%는 너무 배고파 */
  function fullTag(v, b) {
    if (v > b + 10) return '<span class="ftag ftag--over">넘침</span>';
    if (v <= 20) return '<span class="ftag ftag--hungry">너무 배고파</span>';
    const near = FULLS.filter((x) => x > 20 && x <= b + 10).sort((x, y) => Math.abs(x - b) - Math.abs(y - b))[0];
    return v === near ? '<span class="ftag ftag--best">best</span>' : '';
  }
  function viewLog() {
    const b = best();
    const logs = todayLogs();
    const v = verdictLine(logs, b);
    return shell(`
<div class="patch logcard">
<div class="center">${titleBlock('How full are you?', '지금 배가 얼마나 불러요?')}</div>
<div class="row meals" role="radiogroup" aria-label="끼니">${MEALS.map((m) => `<button class="chip${S.meal === m ? ' is-on peri' : ''}" role="radio" aria-checked="${S.meal === m}" data-act="meal" data-val="${m}">${m}${logs.some((l) => l.meal === m) ? ' <small aria-label="기록함">✓</small>' : ''}</button>`).join('')}</div>
<p class="center note">${esc(S.meal)}을(를) 먹고 난 지금, 하나만 누르면 바로 수놓아져요</p>
<div class="fulls">${FULLS.map((x) => `<button class="opt opt--row frow" data-act="stitch" data-val="${x}" aria-label="${x}% ${WORDS[x]}로 기록하기"><span class="frow__h">${fillHeart(x)}</span><b class="opt__num">${x}%</b><span class="frow__w">${WORDS[x]}</span>${fullTag(x, b)}</button>`).join('')}</div>
</div>
<div class="patch todaylist"><div class="row todaylist__head"><b class="h">오늘의 자수</b><span class="small${v.ok === false ? ' rose' : ''}">${logs.length ? '평균 ' + avg(logs) + '% · 베스트 ' + b + '%' : ''}</span></div>
${logs.length ? logs.map((l, i) => `<div class="todaylist__row"><span>${esc(l.meal)}</span><span>${l.v}%</span><button class="iconbtn iconbtn--s" data-act="delLog" data-val="${i}" aria-label="${esc(l.meal)} ${l.v}% 기록 지우기">${A.icon('close', 16)}</button></div>`).join('') : '<p class="small">아직 없어요. 위에서 하나만 눌러요.</p>'}
</div>
<button class="linkbtn" data-act="tab" data-val="roulette">뭐 먹을지 모르겠다면 · 메뉴 룰렛 돌리기</button>`) + (S.sheet ? sheetHTML() : '');
  }
  /* 기록 직후 바텀시트: 수놓는 바늘 모션 + 오늘 판정 미리보기 + 다음 행동 */
  function sheetHTML() {
    const s = S.sheet;
    const b = best();
    const v = verdictLine(todayLogs(), b);
    return `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetT">
<div class="sheet__scrim" data-act="sheetClose"></div>
<div class="sheet__panel">
<svg class="sew" viewBox="0 0 220 40" aria-hidden="true"><path class="sew__line" d="M10 28 C 50 6, 80 34, 110 18 S 170 8, 210 22" fill="none" stroke="#C97D93" stroke-width="2.4" stroke-dasharray="7 6" stroke-linecap="round"/><g class="sew__star" transform="translate(98 6)">${A.star(24, v.ok === false ? '#EDB3C0' : '#D9B56A').replace('<svg', '<svg x="0" y="0"')}</g></svg>
<span class="script">${v.ok === false ? 'Oops, a little much' : 'Stitched!'}</span>
<b class="h sheet__t" id="sheetT">${esc(s.meal)} ${s.v}% 수놓았어요</b>
<p class="sheet__verdict${v.ok === false ? ' is-over' : ''}">${v.html}</p>
${s.v <= 20 ? '<p class="note sheet__care">많이 배고팠죠? 너무 배고프면 다음 끼에 넘치기 쉬워요. 간식 조금은 괜찮아요.</p>' : ''}
<div class="row"><button class="chip grow" data-act="sheetGo" data-val="home">친구 카드 보기</button><button class="btn btn--rose grow" data-act="sheetClose" data-autofocus>좋아요</button></div>
<button class="linkbtn" data-act="undoLog">잘못 눌렀어요 · 되돌리기</button>
</div></div>`;
  }

  /* ---------- 6. 룰렛 (ref12 분석: 손글씨 라벨 + 그림 아이콘이 든 파이 조각, 화살표 바늘) ---------- */
  function wheelSVG() {
    const n = D.MENU.length, cx = 150, cy = 150, R = 140;
    const pt = (deg, r) => { const a = ((deg - 90) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const parts = D.MENU.map((m, i) => {
      const a0 = (360 / n) * i, a1 = a0 + 360 / n, mid = a0 + 180 / n;
      const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [ix, iy] = pt(mid, 112), [tx, ty] = pt(mid, 78);
      return `<path d="M${cx} ${cy}L${x0.toFixed(1)} ${y0.toFixed(1)}A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z" fill="${i % 2 ? '#FBF8F4' : '#F6DCE3'}" stroke="#DDA9B6" stroke-width="1.2" stroke-dasharray="4 3"/>
<g transform="translate(${(ix - 13).toFixed(1)} ${(iy - 13).toFixed(1)})">${A.food(m.icon, 26).replace('<svg', '<svg x="0" y="0"')}</g>
<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" class="wheel__txt">${m.name}</text>`;
    }).join('');
    return `<svg class="wheel__svg" viewBox="0 0 300 300" role="img" aria-label="메뉴 룰렛: ${D.MENU.map((m) => m.name).join(', ')}">
<circle cx="150" cy="150" r="146" fill="#FBF8F4" stroke="#E7AABA" stroke-width="6"/>${parts}
<circle cx="150" cy="150" r="24" fill="#E7AABA" stroke="#FBF8F4" stroke-width="4"/></svg>`;
  }
  function resultHTML() {
    const r = S.spinResult;
    if (r == null) return '<p class="small center">바늘이 멈춘 메뉴와, 내 베스트 포만감에 맞는 양을 알려줘요.</p>';
    const m = D.MENU[r], b = best();
    return `<div class="patch result pop"><span class="script">Today is…</span><b class="h result__name">${m.name}</b>
<p>베스트 포만감 <b class="rose">${b}%</b>라면 <b>${m.amt[b]}</b></p>
<button class="btn btn--rose" data-act="logFromSpin">먹고 나서 기록하기</button></div>`;
  }
  function viewRoulette() {
    return shell(`
<div class="room__top"><button class="iconbtn" data-act="${S.profile ? 'tab' : 'toTitle'}" data-val="log" aria-label="기록으로 돌아가기">${A.icon('back')}</button>${titleBlock("What's for today?", '오늘은 뭘 먹을까?')}</div>
<div class="wheel">
<div class="wheel__pin" aria-hidden="true"></div>
<div class="wheel__rot" id="wheelRot" style="transform:rotate(${S.spinDeg}deg)">${wheelSVG()}</div>
<span class="wheel__hub" aria-hidden="true">${A.heart(20, '#FBF8F4', '#FBF8F4')}</span>
</div>
<button class="btn btn--rose btn--lg" data-act="spin" id="spinBtn">돌려 돌려 ♡</button>
<div id="spinResult">${resultHTML()}</div>`);
  }
  let spinning = false;
  function spin() {
    if (spinning) return;
    const n = D.MENU.length, seg = 360 / n;
    const idx = Math.floor(Math.random() * n);
    const want = (360 - (idx * seg + seg / 2)) % 360;
    const cur = ((S.spinDeg % 360) + 360) % 360;
    const target = S.spinDeg + 360 * 5 + ((want - cur + 360) % 360);
    const rot = root.querySelector('#wheelRot');
    const btn = root.querySelector('#spinBtn');
    S.spinDeg = target;
    const finish = () => {
      spinning = false;
      S.spinResult = idx;
      btn.disabled = false;
      root.querySelector('#spinResult').innerHTML = resultHTML();
    };
    if (reduce.matches) { rot.style.transform = `rotate(${target}deg)`; finish(); return; }
    spinning = true;
    btn.disabled = true;
    rot.classList.add('is-spinning');
    rot.style.transform = `rotate(${target}deg)`;
    rot.addEventListener('transitionend', function done() { rot.removeEventListener('transitionend', done); rot.classList.remove('is-spinning'); finish(); });
  }

  /* ---------- 7. 다이어리 (ref13 분석: 스프링 노트 · 오른쪽 인덱스 탭 · 첫 글자 강조 삼행시 · Best Friend 필기체) ---------- */
  function entryHTML(e, fromName) {
    const body = e.acro
      ? e.lines.map((l, i) => `<p class="acro"><b>${esc(e.heads[i] || '')}</b>${esc(l)}</p>`).join('')
      : `<p>${esc(e.lines[0])}</p>`;
    return `<article class="entry"><header><span class="label">From. ${esc(fromName)}</span><span class="label">${esc(e.date)}</span></header>${body}<span class="entry__heart">${A.heart(14)}</span></article>`;
  }
  /* ---------- 공주 갤러리 · 공주의 방 (그 시절 미니 홈페이지 감성 재해석: 방문자 카운터 · 하트 · 내 방 꾸미기) ---------- */
  function cardLink(m, i, b) {
    const inner = card(m, i, b, 'mini');
    if (m.me) return `<div class="cardlink" role="button" tabindex="0" data-act="tab" data-val="me" aria-label="내 카드 보기">${inner}</div>`;
    const who = !m.me && m.vis === 'private' ? '익명 공주' : m.name;
    return `<div class="cardlink" role="button" tabindex="0" data-act="openRoom" data-val="${esc(m.id)}" aria-label="${esc(who)}의 방에 놀러 가기">${inner}</div>`;
  }
  function galleryList() {
    if (CLOUD) return S.gallery;
    const list = D.GALLERY.filter((g) => !S.demoReported[g.id]).map((g) => ({ ...g, hearts: g.hearts + (S.demoHearts[g.id] ? 1 : 0) }));
    return S.gallerySort === 'hot' ? list.sort((x, y) => y.hearts - x.hearts) : list;
  }
  const roomMember = () => (S.room ? [...galleryList(), ...friends()].find((m) => m.id === S.room.id) : null);
  function roomStats(m) {
    if (CLOUD) return S.room.stats;
    const v = m.visits || { today: 1, total: 12 };
    return { today: v.today, total: v.total, hearts: (m.hearts || 0) + (S.demoHearts[m.id] && !D.GALLERY.some((g) => g.id === m.id) ? 1 : 0), hearted: !!S.demoHearts[m.id] };
  }
  const digits = (label, n) => `<div class="hit"><span class="label">${label}</span><span class="hit__row">${(n == null ? '---' : String(Math.min(n, 99999)).padStart(3, '0')).split('').map((d) => `<i class="hit__d">${d}</i>`).join('')}</span></div>`;
  async function loadGallery() {
    if (!CLOUD) return;
    S.galleryLoading = true;
    try {
      const rows = await Cloud.gallery(S.gallerySort);
      S.gallery = rows.map((g) => ({ ...memberFrom(g), me: String(g.id) === Cloud.user.id }));
    } catch (e) { toast('갤러리를 불러오지 못했어요'); }
    S.galleryLoading = false;
    if (S.screen === 'gallery') render();
  }
  function viewGallery() {
    const list = galleryList();
    const b = best();
    const sorts = [['new', '새로 온 공주'], ['hot', '하트 많은 공주']];
    return shell(`
<div class="center">${titleBlock('Princess gallery', '공주 갤러리')}</div>
<p class="center small">전체공개로 걸어 둔 공주 카드들이에요. 카드를 누르면 그 공주의 방에 놀러 가요.</p>
<div class="row seg">${sorts.map(([id, ko]) => `<button class="chip${S.gallerySort === id ? ' is-on' : ''}" data-act="gallerySort" data-val="${id}">${ko}</button>`).join('')}</div>
${list.length ? `<div class="binder gingham gal">${beads('binder__beads')}<div class="binder__grid">${list.map((m, i) => `<div class="gal__item">${cardLink(m, i, b)}<span class="gal__heart">${A.heart(12, '#E7AABA', '#E7AABA')} ${m.hearts || 0}</span></div>`).join('')}</div></div>`
  : `<div class="patch rules"><p class="small center">${S.galleryLoading ? '갤러리를 불러오는 중이에요…' : '아직 걸린 카드가 없어요. 첫 번째 공주가 되어 볼까요?'}</p></div>`}
${S.profile && S.profile.vis !== 'public' ? '<p class="note center">내 카드도 걸고 싶으면 내 카드 → 공개 범위 → 전체공개</p>' : ''}`);
  }
  const REPORT_REASONS = [['name', '닉네임이 불쾌해요'], ['harass', '괴롭힘·혐오'], ['spam', '광고·도배'], ['etc', '기타']];
  function viewRoom() {
    const m = roomMember();
    if (!m) return shell(`<button class="iconbtn" data-act="roomBack" aria-label="뒤로">${A.icon('back')}</button><p class="small center">방을 찾을 수 없어요.</p>`);
    const priv = m.vis === 'private';
    const st = priv ? null : roomStats(m);
    const isFriend = friends().some((f) => f.id === m.id);
    const idx = Math.max(0, friends().findIndex((f) => f.id === m.id)) + 1;
    const who = priv ? '익명 공주' : m.name;
    const heartBtn = priv ? '' : `<button class="btn ${st && st.hearted ? 'btn--rose' : 'btn--peri'} grow" data-act="heart" data-busy aria-pressed="${!!(st && st.hearted)}">${A.heart(14, '#FFFFFF', '#FFFFFF')} ${st && st.hearted ? '반짝 보냄' : '반짝 보내기'} · ${st ? st.hearts : 0}</button>`;
    const friendBtn = CLOUD && !isFriend && m.username ? '<button class="btn btn--rose grow" data-act="roomFriend">공주단 신청</button>' : '';
    return shell(`
<div class="room__top"><button class="iconbtn" data-act="roomBack" aria-label="뒤로">${A.icon('back')}</button>${titleBlock('Princess room', esc(who) + '의 방')}</div>
${priv ? '<p class="center small">나만보기 공주의 방은 문이 닫혀 있어요.</p>' : `<div class="hits" aria-label="오늘 방문 ${st ? st.today : 0}명, 전체 ${st ? st.total : 0}명">${digits('Today', st && st.today)}${digits('Total', st && st.total)}</div>`}
<div class="mycard">${card(m, idx, best(), 'full')}</div>
${!priv && m.logs ? `<div class="patch rules">${titleBlock('Stitch diary', '최근 7일 자수 기록')}${weekHTML(m.logs, m.best)}</div>` : ''}
${heartBtn || friendBtn ? `<div class="row">${heartBtn}${friendBtn}</div>` : ''}
${CLOUD && isFriend ? `<button class="linkbtn" data-act="unfriend">${S.roomArm ? '한 번 더 누르면 공주단에서 내보내요' : '공주단에서 내보내기 (친구 끊기)'}</button>` : ''}
${m.me || priv ? '' : S.reportArm ? `<div class="patch rules danger"><b class="h">어떤 문제가 있나요?</b>
<p class="small">신고하면 이 카드는 내 갤러리에서 바로 사라져요. 여러 공주가 신고하면 갤러리에서 숨겨져요. 신고한 사람은 알려지지 않아요.</p>
<div class="row wrap">${REPORT_REASONS.map(([id, ko]) => `<button class="chip" data-act="report" data-val="${id}">${ko}</button>`).join('')}</div>
<button class="linkbtn" data-act="reportCancel">그만두기</button></div>` : '<button class="linkbtn linkbtn--quiet" data-act="reportArm">이 카드 신고하기</button>'}`);
  }

  const headsOf = (f) => [...f.name.replace(/\s/g, '')].slice(0, 12);
  const acroOK = (f) => !(CLOUD && f.vis === 'private') && headsOf(f).length > 0;
  const diaryFrom = (r) => ({
    id: r.id, from: String(r.author), to: String(r.target), acro: !!r.acro,
    heads: Array.isArray(r.heads) ? r.heads.map(String) : [], lines: Array.isArray(r.lines) ? r.lines.map(String) : [''],
    date: shortDate(new Date(r.created_at))
  });
  function viewDiary() {
    const tab = S.diaryTab;
    const friend = friends().find((f) => f.id === tab);
    const tabs = [{ id: 'me', label: '나', color: '#E7AABA' }, ...friends().map((f, i) => ({ id: f.id, label: f.vis === 'private' && CLOUD ? '?' : f.name.slice(0, 1), color: ['#C9D4EA', '#F3DE9E', '#D8E6C8', '#EBCBB2'][i % 4] }))];
    let page;
    if (!friend) {
      const nameOf = (id) => (friends().find((f) => f.id === id) || {}).name || '익명 공주';
      const list = CLOUD
        ? S.diary.filter((e) => e.to === Cloud.user.id).map((e) => ({ ...e, fromName: nameOf(e.from) })).reverse()
        : D.SEED_DIARY.map((e) => ({ ...e, fromName: nameOf(e.from) }));
      page = `<div class="nb__head"><span class="script">Best friends</span><b class="h">나에게 온 응원</b></div>
${list.length ? list.map((e) => entryHTML(e, e.fromName)).join('') : '<p class="small">아직 받은 응원이 없어요.</p>'}
${friends().length ? `<div class="cheer"><b class="h">오늘 누구를 응원할까요?</b><div class="row wrap">${friends().map((f) => `<button class="chip" data-act="diaryTab" data-val="${esc(f.id)}">${f.vis === 'private' && CLOUD ? '익명 공주' : esc(f.name)}에게 ✎</button>`).join('')}</div></div>` : '<p class="small">공주단 친구를 추가하면 여기에 친구 탭이 생겨요.</p><button class="btn btn--peri" data-act="tab" data-val="home">친구 추가하러 가기</button>'}`;
    } else {
      if (!acroOK(friend)) S.diaryMode = 'memo';
      const heads = headsOf(friend);
      const mine = S.diary.filter((e) => e.to === friend.id && (!CLOUD || e.from === Cloud.user.id));
      const myName = S.profile ? S.profile.name : '나';
      const form = S.diaryMode === 'acro'
        ? `<div class="acroform">${heads.map((h, i) => `<label class="acroform__row"><b aria-hidden="true">${esc(h)}</b><input class="field field--line" data-field="acro${i}" maxlength="24" placeholder="${esc(h)}(으)로 시작하는 한 줄" aria-label="${esc(h)}로 시작하는 줄"></label>`).join('')}</div>`
        : `<label class="memo"><textarea class="field field--memo" data-field="memo" maxlength="80" rows="3" placeholder="오늘의 응원 한마디"></textarea><span class="label memo__count" id="memoCount">0/80</span></label>`;
      page = `<div class="nb__head"><span class="script">To. ${esc(friend.name)}</span><b class="h">${S.diaryMode === 'acro' ? heads.length + '행시로' : '한마디로'} 응원 남기기</b></div>
<div class="row seg">${acroOK(friend) ? `<button class="chip${S.diaryMode === 'acro' ? ' is-on' : ''}" data-act="diaryMode" data-val="acro">${heads.length}행시</button>` : ''}<button class="chip${S.diaryMode === 'memo' ? ' is-on' : ''}" data-act="diaryMode" data-val="memo">한마디</button></div>
${form}
<button class="btn btn--rose" data-act="saveDiary" data-busy>편지 붙이기</button>
${mine.length ? mine.slice().reverse().map((e) => entryHTML(e, myName)).join('') : ''}`;
    }
    return shell(`
<div class="nb">
<div class="nb__rings" aria-hidden="true">${Array.from({ length: 9 }, () => '<i></i>').join('')}</div>
<div class="nb__page">${page}</div>
<div class="nb__tabs" role="tablist" aria-label="다이어리 탭">${tabs.map((t) => `<button role="tab" aria-selected="${tab === t.id}" class="nb__tab${tab === t.id ? ' is-on' : ''}" style="--c:${t.color}" data-act="diaryTab" data-val="${t.id}">${esc(t.label)}</button>`).join('')}</div>
</div>`);
  }

  /* ---------- 8. 내 카드 ---------- */
  function weekHTML(logs = S.logs, b = best()) {
    const j = judgeLogs(logs, b);
    const map = Object.fromEntries(j.days.map((d) => [d.k, d]));
    const t = avg(logs[dayKey()]);
    const names = ['일', '월', '화', '수', '목', '금', '토'];
    const cells = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(new Date(), i - 6);
      const k = dayKey(d);
      const isToday = i === 6;
      const r = isToday ? (t == null ? 'wait' : t <= b + 10 ? 'ok' : 'fail') : map[k] ? map[k].r : 'none';
      const a = isToday ? t : map[k] && map[k].a;
      const label = { ok: '성공', fail: '넘침', rest: '기록 없음', none: '기록 없음', wait: '진행 중' }[r];
      const mark = r === 'ok' ? A.star(16, '#D9B56A') : r === 'fail' ? '<span class="wk__oink" aria-hidden="true"></span>' : '';
      return `<li class="wk__d wk--${r}${isToday ? ' is-today' : ''}" aria-label="${d.getMonth() + 1}월 ${d.getDate()}일 ${label}${a != null ? ' ' + a + '%' : ''}"><span class="wk__n">${isToday ? '오늘' : names[d.getDay()]}</span><span class="wk__c">${mark}</span><span class="wk__v">${a != null ? a + '%' : '·'}</span></li>`;
    }).join('');
    const note = j.pig ? `지금 꿀꿀 ${j.pig}단계 · ${j.toUnpig}일 더 성공하면 하나가 풀려요` : `지금 자수 없음 · 연속 성공 ${j.streak}일`;
    return `<ol class="wk">${cells}</ol><p class="wk__note">${note}</p>`;
  }
  /* 앱을 열었을 때 지난 날 판정 결과를 한 번 알려줘요 */
  function settleNotice() {
    if (!S.profile) return null;
    const today = dayKey();
    if (S.lastSeen === today) return null;
    const prev = S.lastSeen;
    S.lastSeen = today;
    save();
    if (!prev) return null;
    const y = dayKey(addDays(new Date(), -1));
    const j = judge();
    const yd = j.days.find((d) => d.k === y);
    if (!yd || yd.r === 'rest') return '어제는 기록이 없었어요. 오늘 다시 시작해요';
    if (yd.r === 'ok') return j.streak > 1 ? `어제도 성공! 연속 ${j.streak}일째 반짝` : '어제는 성공! 별 하나 추가';
    return ['', '어제 넘쳐서 돼지 코 자수가 놓였어요', '돼지 귀 자수까지 놓였어요', '꼬리 자수까지 놓였어요'][j.pig] || '어제는 조금 넘쳤어요';
  }

  function myStatsHTML() {
    const st = CLOUD ? S.myStats : { today: 7, total: 241, hearts: 18 };
    if (!st) return '';
    return `<div class="mystats"><span class="label">My room</span><div class="hits hits--s">${digits('Today', st.today)}${digits('Total', st.total)}</div><span class="gal__heart">${A.heart(12, '#E7AABA', '#E7AABA')} ${st.hearts}</span>${S.profile.vis === 'public' ? '' : '<small>전체공개로 바꾸면 갤러리에 걸려요</small>'}</div>`;
  }
  function viewMe() {
    const m = me();
    return shell(`
${CLOUD && S.profile.hidden ? '<div class="patch rules danger"><b class="h">갤러리에서 잠시 숨겨졌어요</b><p class="small">여러 공주의 신고가 쌓여 내 카드가 갤러리에 보이지 않아요. 친구 화면에는 그대로 보여요. 닉네임을 바꾸면 다시 걸려요.</p></div>' : ''}
${myStatsHTML()}
<div class="mycard">${card(m, 4, best(), 'full')}</div>
<p class="center small">연속 성공 3일이면 <b>SR</b>, 7일이면 티아라를 쓴 <b>UR 홀로그램</b> 카드가 돼요.</p>
<button class="btn btn--peri" data-act="menu" data-val="start">등록증 고치기 · 이름·머리색·몸무게</button>
<div class="fld"><span>공개 범위</span><div class="row">${Object.entries(VIS).map(([id, v]) => `<button class="chip grow${S.profile.vis === id ? ' is-on' : ''}" data-act="setVis" data-val="${id}">${v.ko}</button>`).join('')}</div></div>
<div class="fld"><span>카드 배경</span><div class="row themes">${D.THEMES.map((t) => `<button class="themechip theme-${t.id}${S.profile.theme === t.id ? ' is-on' : ''}" data-act="setTheme" data-val="${t.id}"><span>${t.label}</span></button>`).join('')}</div></div>
<div class="patch rules">${titleBlock('Stitch diary', '최근 7일 자수 기록')}
${weekHTML()}
<p class="small">하루가 끝나면 그날 평균 포만감으로 자동 판정해요. 넘친 날엔 자수가 하나씩(코 → 귀 → 꼬리) 놓이고, 3일 성공할 때마다 하나씩 풀려요. 기록이 없는 날은 연속 성공만 끊겨요.</p>
${CLOUD ? '' : `<div class="demo"><span class="label">Try it · 체험용 시간 여행</span>
<div class="row"><button class="chip grow" data-act="passDays" data-val="fail">하루 지나기 (넘친 날)</button><button class="chip grow peri" data-act="passDays" data-val="ok">3일 지나기 (성공)</button></div></div>`}</div>
${CLOUD ? `<p class="center small">로그인 아이디 <b>@${esc(Cloud.username)}</b></p>
<button class="linkbtn" data-act="logout">로그아웃</button>
<p class="center small legal"><a href="terms.html" target="_blank" rel="noopener">이용약관</a> · <a href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a></p>
${S.delArm ? `<div class="patch rules danger"><b class="h">정말 탈퇴할까요?</b>
<p class="small">계정과 모든 기록·친구·편지·하트가 지워지고 <b>되돌릴 수 없어요.</b> 확인을 위해 아이디 <b>${esc(Cloud.username)}</b>를 입력해 주세요.</p>
<input class="field" data-field="delId" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="아이디 확인 입력">
<div class="row"><button class="chip grow" data-act="delCancel">그만두기</button><button class="btn btn--rose grow" data-act="deleteAccount" data-busy>탈퇴하기</button></div></div>` : '<button class="linkbtn linkbtn--quiet" data-act="delArm">회원 탈퇴</button>'}` : `<button class="linkbtn" data-act="reset">${S.resetArm ? '한 번 더 누르면 모든 기록이 지워져요' : '처음부터 다시 하기 (데이터 초기화)'}</button>`}`);
  }

  /* ---------- 렌더 ---------- */
  const VIEWS = { gallery: viewGallery, room: viewRoom, loading: viewLoading, title: viewTitle, auth: viewAuth, onboard: viewOnboard, home: viewHome, log: viewLog, roulette: viewRoulette, diary: viewDiary, me: viewMe };
  let lastScreen = null;
  let settled = false;
  function render() {
    const needsProfile = ['home', 'log', 'diary', 'me', 'gallery', 'room'];
    if (CLOUD && !Cloud.user && (needsProfile.includes(S.screen) || S.screen === 'onboard')) S.screen = 'auth';
    else if (needsProfile.includes(S.screen) && !S.profile) S.screen = 'onboard';
    if (S.screen === 'auth' && (!CLOUD || Cloud.user)) S.screen = 'title';
    const body = root.querySelector('.screen__body');
    const keepScroll = lastScreen === S.screen && body ? body.scrollTop : 0;
    root.innerHTML = VIEWS[S.screen]();
    root.dataset.screen = S.screen;
    const nb = root.querySelector('.screen__body') || root.querySelector('.screen');
    if (nb) nb.scrollTop = keepScroll;
    if (S.screen === 'loading' && lastScreen !== 'loading') runLoading();
    const af = root.querySelector('[data-autofocus]'); if (af) af.focus({ preventScroll: true });
    if (!settled && TABS.some(([id]) => id === S.screen)) { settled = true; const n = settleNotice(); if (n) toast(n); }
    lastScreen = S.screen;
  }

  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2400);
  }

  /* ---------- 서버 모드 도우미 ---------- */
  const AUTH_MSG = {
    taken: '이미 쓰는 아이디예요. 다른 아이디로 정해주세요',
    wrong: '아이디 또는 비밀번호가 맞지 않아요',
    weak: '비밀번호가 너무 쉬워요. 더 길고 어렵게 정해주세요',
    rate: '시도가 너무 많아요. 잠시 후 다시 해주세요',
    confirm: '서버 설정에서 이메일 확인(Confirm email)을 꺼야 가입할 수 있어요',
    domain: '서버가 로그인 주소 형식을 거절했어요. config.js의 idDomain을 바꿔주세요',
    net: '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요',
    server: '서버에서 문제가 생겼어요. 잠시 후 다시 해주세요'
  };
  const SAVE_FAIL = '서버에 저장하지 못했어요. 인터넷 연결을 확인해 주세요';
  const push = (p) => p.catch(() => toast(SAVE_FAIL));
  const syncProfile = () => { if (CLOUD) push(Cloud.saveProfile(S.profile, best())); };
  const syncDay = (k) => { if (CLOUD) push(Cloud.saveDay(k, S.logs[k] || [])); };
  function setBusy(v) {
    S.busy = v;
    root.querySelectorAll('[data-busy]').forEach((b) => { b.disabled = v; });
  }
  async function refreshClub(quiet) {
    try {
      const [club, pending] = await Promise.all([Cloud.club(), Cloud.pending()]);
      S.club = club.map(memberFrom);
      S.pending = pending;
    } catch (e) { if (!quiet) toast('친구 목록을 불러오지 못했어요'); }
  }
  async function hydrate() {
    const d = await Cloud.loadAll();
    S.profile = d.profile;
    S.logs = d.logs;
    S.diary = d.diary.map(diaryFrom);
    try { S.lastSeen = localStorage.getItem('poman.seen.' + Cloud.user.id) || null; } catch (e) { S.lastSeen = null; }
    await refreshClub(true);
  }
  /* 가입 직후: 서버 모드 전에 이 기기에 쌓아 둔 기록이 있으면 계정으로 옮겨요 (데모 기록은 제외) */
  async function migrateLocal() {
    let local = null;
    try { local = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); } catch (e) { /* 깨진 데이터는 무시 */ }
    if (!local || !local.profile || local.profile.demo || !local.profile.name || S.profile) return 0;
    S.profile = { ...blankDraft(), ...local.profile };
    S.logs = { ...(local.logs || {}) };
    await Cloud.saveProfile(S.profile, best());
    const n = await Cloud.importLogs(S.logs);
    try { localStorage.removeItem(LOCAL_KEY); } catch (e) { /* 무시 */ }
    return n;
  }
  async function boot() {
    const wanted = S.screen; /* 주소로 바로 들어온 화면(#home 등)을 기억해 두었다가, 로그인이 이어지면 그리로 */
    try { if (await Cloud.init()) await hydrate(); }
    catch (e) { toast(AUTH_MSG.net); }
    if (Cloud.user && S.screen === 'auth') S.screen = wanted === 'auth' ? 'home' : wanted;
    if (S.screen !== 'loading') render();
  }
  const booting = CLOUD ? boot() : Promise.resolve();

  /* 등록증 단계별 확인: 문제가 있으면 안내 문구, 없으면 null */
  function obCheck(step) {
    const d = S.draft;
    if (step === 1 && !d.name.trim()) return '닉네임을 지어주세요';
    if (step === 2) {
      const cur = parseFloat(d.cur), goal = parseFloat(d.goal);
      const hasW = String(d.cur || '').trim() !== '' || String(d.goal || '').trim() !== '';
      if (hasW && (!(cur >= 25 && cur <= 250) || !(goal >= 25 && goal <= 250))) return '몸무게는 25~250kg 사이 숫자로 둘 다 적거나, 둘 다 비워 두세요';
      if (hasW && !d.wconsent) return '몸무게를 쓰려면 동의 체크가 필요해요. 안 쓰려면 칸을 비워 두세요';
    }
    return null;
  }
  /* ---------- 이벤트 ---------- */
  const ACT = {
    toTitle: () => go('title'),
    menu: async (v) => {
      await booting;
      const out = CLOUD && !Cloud.user;
      if (v === 'start') { if (out) go('auth', { authMode: 'signup' }); else go('onboard', { obStep: 1, draft: S.profile ? { ...S.profile, wconsent: !!S.profile.cur } : blankDraft() }); }
      else if (v === 'continue') { if (out) go('auth', { authMode: 'login' }); else go('home'); }
      else if (v === 'roulette') go('roulette');
      else if (out) go('auth', { authMode: 'login' });
      else if (v === 'diary') go(S.profile ? 'diary' : 'onboard');
      else if (v === 'album') { if (S.profile) ACT.gallery(); else go('onboard'); }
    },
    tab: (v) => {
      if (v === 'log') S.meal = nextMeal();
      go(v);
      if (v === 'gallery') loadGallery();
      /* 서버 모드: 탭을 열 때 친구 소식·받은 편지를 새로 불러와요 */
      if (CLOUD && v === 'home') refreshClub(true).then(() => { if (S.screen === 'home') render(); });
      if (CLOUD && v === 'me') Cloud.visitRoom(Cloud.user.id).then((st) => { S.myStats = st; if (S.screen === 'me') render(); }).catch(() => {});
      if (CLOUD && v === 'diary') Promise.all([refreshClub(true), Cloud.diary().then((rows) => { S.diary = rows.map(diaryFrom); }).catch(() => {})])
        .then(() => { if (S.screen === 'diary') render(); });
    },
    gallery: () => { go('gallery'); loadGallery(); },
    gallerySort: (v) => { S.gallerySort = v === 'hot' ? 'hot' : 'new'; render(); loadGallery(); },
    openRoom: (v) => {
      S.room = { id: v, from: S.screen, stats: null };
      go('room');
      if (CLOUD) Cloud.visitRoom(v).then((st) => { if (S.room && S.room.id === v) { S.room.stats = st; if (S.screen === 'room') render(); } }).catch(() => {});
    },
    roomBack: () => go(S.room && S.room.from === 'gallery' ? 'gallery' : 'home'),
    heart: async () => {
      const m = roomMember();
      if (!m || m.me || S.busy) return;
      if (!CLOUD) { S.demoHearts = { ...S.demoHearts, [m.id]: !S.demoHearts[m.id] }; render(); toast(S.demoHearts[m.id] ? `${m.name}에게 반짝을 보냈어요` : '반짝을 거뒀어요'); return; }
      setBusy(true);
      try {
        const res = await Cloud.toggleHeart(m.id);
        if (res) {
          S.room.stats = { ...(S.room.stats || { today: 0, total: 0 }), hearts: res.hearts, hearted: res.hearted };
          S.gallery = S.gallery.map((g) => (g.id === m.id ? { ...g, hearts: res.hearts } : g));
        }
        setBusy(false);
        render();
        toast(res && res.hearted ? `${m.name}에게 반짝을 보냈어요` : '반짝을 거뒀어요');
      } catch (e) { setBusy(false); toast('반짝을 보내지 못했어요'); }
    },
    roomFriend: async () => {
      const m = roomMember();
      if (!m || !m.username) return;
      try {
        const res = await Cloud.requestFriend(m.username);
        if (res === 'accepted') await refreshClub();
        render();
        toast({ sent: `${m.name}에게 공주단 신청을 보냈어요`, accepted: `${m.name}와 공주단이 됐어요!`, already: '이미 신청했거나 친구예요', limit: '대기 중인 신청이 너무 많아요' }[res] || '신청하지 못했어요');
      } catch (e) { toast('신청하지 못했어요. 잠시 후 다시 해주세요'); }
    },
    unfriend: async () => {
      const m = roomMember();
      if (!m || !CLOUD) return;
      if (!S.roomArm) { S.roomArm = true; render(); return; }
      try {
        await Cloud.unfriend(m.id);
        await refreshClub();
        go('home');
        toast('공주단에서 내보냈어요');
      } catch (e) { toast('처리하지 못했어요. 잠시 후 다시 해주세요'); }
    },
    reportArm: () => { S.reportArm = true; render(); },
    reportCancel: () => { S.reportArm = false; render(); },
    report: async (v) => {
      const m = roomMember();
      if (!m || m.me || !REPORT_REASONS.some(([id]) => id === v)) return;
      if (!CLOUD) { S.demoReported = { ...S.demoReported, [m.id]: true }; go('gallery'); toast('신고했어요. 이 카드는 이제 내 갤러리에 안 보여요'); return; }
      try {
        await Cloud.report(m.id, v);
        S.gallery = S.gallery.filter((g) => g.id !== m.id);
        go(S.room && S.room.from === 'gallery' ? 'gallery' : 'home');
        loadGallery();
        toast('신고했어요. 이 카드는 이제 내 갤러리에 안 보여요');
      } catch (e) { toast('신고하지 못했어요. 잠시 후 다시 해주세요'); }
    },
    delArm: () => { S.delArm = true; render(); },
    delCancel: () => { S.delArm = false; render(); },
    deleteAccount: async () => {
      if (!CLOUD || S.busy) return;
      const el = root.querySelector('[data-field="delId"]');
      const typed = (el ? el.value : '').trim().toLowerCase().replace(/^@/, '');
      if (typed !== Cloud.username) return toast('아이디가 맞지 않아요');
      const uid = Cloud.user.id;
      setBusy(true);
      try {
        await Cloud.deleteAccount();
        try { localStorage.removeItem('poman.seen.' + uid); } catch (e) { /* 무시 */ }
        S = { ...defaults(), screen: 'title' };
        settled = false;
        render();
        toast('탈퇴했어요. 모든 기록을 지웠어요');
      } catch (e) { setBusy(false); toast('탈퇴하지 못했어요. 잠시 후 다시 해주세요'); }
    },
    authMode: (v) => { S.authMode = v === 'login' ? 'login' : 'signup'; render(); },
    doAuth: async () => {
      if (S.busy) return;
      const val = (f) => { const el = root.querySelector(`[data-field="${f}"]`); return el ? el.value : ''; };
      const up = S.authMode === 'signup';
      const id = val('uid').trim().toLowerCase();
      const pw = val('pw');
      if (!Cloud.ID_RE.test(id)) return toast('아이디는 영문 소문자·숫자·밑줄(_) 4~16자로 정해주세요');
      if (pw.length < 8) return toast('비밀번호는 8자 이상이에요');
      if (up) {
        if (pw !== val('pw2')) return toast('비밀번호 확인이 달라요');
        const age = root.querySelector('[data-field="age"]');
        if (!age || !age.checked) return toast('만 14세 이상만 가입할 수 있어요');
        const terms = root.querySelector('[data-field="terms"]');
        if (!terms || !terms.checked) return toast('이용약관과 개인정보처리방침에 동의해 주세요');
      }
      setBusy(true);
      try {
        if (up) await Cloud.signUp(id, pw); else await Cloud.signIn(id, pw);
        await hydrate();
        const moved = up ? await migrateLocal() : 0;
        settled = false;
        go(S.profile ? 'home' : 'onboard', { draft: blankDraft() });
        toast(moved ? `가입 완료! 이 기기 기록 ${moved}일을 계정으로 옮겼어요` : up ? `@${id} 가입 완료! 공주 등록증을 만들어요` : `다시 왔군요, ${S.profile ? S.profile.name : '@' + id}`);
      } catch (e) {
        toast(AUTH_MSG[e.code] || AUTH_MSG.server);
      } finally { setBusy(false); }
    },
    logout: async () => {
      try { await Cloud.signOut(); } catch (e) { /* 이미 끊긴 세션이면 무시 */ }
      S = { ...defaults(), screen: 'title' };
      settled = false;
      render();
      toast('로그아웃했어요');
    },
    addFriend: async () => {
      const el = root.querySelector('[data-field="friendId"]');
      const id = (el ? el.value : '').trim().toLowerCase().replace(/^@/, '');
      if (!Cloud.ID_RE.test(id)) return toast('친구 아이디를 확인해 주세요');
      try {
        const r = await Cloud.requestFriend(id);
        if (r === 'accepted') await refreshClub();
        render();
        toast({ sent: `@${id}에게 신청했어요. 수락하면 바인더에 들어와요`, accepted: `@${id}와 공주단이 됐어요!`, already: '이미 신청했거나 친구예요', not_found: '그런 아이디의 공주가 없어요', self: '내 아이디예요', limit: '대기 중인 신청이 너무 많아요' }[r] || '신청하지 못했어요');
      } catch (e) { toast('신청하지 못했어요. 잠시 후 다시 해주세요'); }
    },
    respond: async (v, el) => {
      const yes = el.dataset.key === 'yes';
      try {
        await Cloud.respondFriend(v, yes);
        await refreshClub();
        render();
        toast(yes ? '공주단 친구가 됐어요!' : '신청을 거절했어요');
      } catch (e) { toast('처리하지 못했어요. 잠시 후 다시 해주세요'); }
    },
    copyId: () => {
      const t = '@' + Cloud.username;
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast(`${t} 복사됨`), () => toast(`내 아이디: ${t}`));
      else toast(`내 아이디: ${t}`);
    },
    draft: (v, el) => { S.draft = { ...S.draft, [el.dataset.key]: v }; render(); },
    obNext: () => {
      const err = obCheck(S.obStep);
      if (err) return toast(err);
      S.obStep = Math.min(3, (S.obStep || 1) + 1);
      render();
      const sc = root.querySelector('.screen'); if (sc) sc.scrollTop = 0;
    },
    obBack: () => {
      if ((S.obStep || 1) > 1) { S.obStep -= 1; render(); return; }
      go(S.profile ? 'me' : 'title');
    },
    finishOnboard: () => {
      const d = S.draft;
      const name = d.name.trim();
      const cur = parseFloat(d.cur), goal = parseFloat(d.goal);
      const hasW = String(d.cur || '').trim() !== '' || String(d.goal || '').trim() !== '';
      for (const st of [1, 2]) { const err = obCheck(st); if (err) { S.obStep = st; render(); return toast(err); } }
      const first = !S.profile;
      const { wconsent, ...clean } = d;
      S.profile = { ...clean, name, cur: hasW ? String(cur) : '', goal: hasW ? String(goal) : '', created: S.profile ? S.profile.created : Date.now() };
      save();
      syncProfile();
      go('home');
      toast(first ? `공주 등록증 발급 완료! ${name}, 첫 땀을 놓아 볼까요?` : '등록증을 고쳤어요');
    },
    meal: (v) => { if (MEALS.includes(v)) { S.meal = v; render(); } },
    logMeal: (v) => { go('log', { meal: MEALS.includes(v) ? v : nextMeal() }); },
    stitch: (v) => {
      const val = Number(v);
      if (!FULLS.includes(val)) return;
      const k = dayKey();
      const list = [...(S.logs[k] || []), { meal: S.meal, v: val }];
      S.logs = { ...S.logs, [k]: list };
      save();
      syncDay(k);
      S.sheet = { meal: S.meal, v: val, i: list.length - 1, k };
      try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { /* 진동 없음 */ }
      S.meal = nextMeal();
      render();
    },
    sheetClose: () => { S.sheet = null; render(); },
    sheetGo: (v) => { ACT.tab(v === 'home' ? 'home' : 'log'); },
    undoLog: () => {
      const s = S.sheet;
      if (!s) return;
      const list = [...(S.logs[s.k] || [])];
      const e = list[s.i];
      if (e && e.meal === s.meal && e.v === s.v) {
        list.splice(s.i, 1);
        S.logs = { ...S.logs, [s.k]: list };
        save();
        syncDay(s.k);
      }
      S.meal = s.meal;
      S.sheet = null;
      render();
      toast('되돌렸어요. 다시 골라 주세요');
    },
    pocket: () => {
      if (!CLOUD) return ACT.invite();
      const el = root.querySelector('[data-field="friendId"]');
      if (el) { el.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); }
    },
    delLog: (v) => {
      const k = dayKey();
      const list = [...(S.logs[k] || [])];
      list.splice(Number(v), 1);
      S.logs = { ...S.logs, [k]: list };
      save();
      syncDay(k);
      render();
    },
    spin: () => spin(),
    logFromSpin: () => (S.profile ? go('log', { meal: nextMeal() }) : go('onboard', { obStep: 1 })),
    diaryTab: (v) => { S.diaryTab = v; render(); },
    diaryMode: (v) => { S.diaryMode = v; render(); },
    saveDiary: async () => {
      const friend = friends().find((f) => f.id === S.diaryTab);
      if (!friend || S.busy) return;
      let entry;
      if (S.diaryMode === 'acro' && acroOK(friend)) {
        const heads = headsOf(friend);
        const lines = heads.map((_, i) => (root.querySelector(`[data-field="acro${i}"]`).value || '').trim());
        if (lines.some((l) => !l)) return toast('모든 줄을 채워주세요');
        entry = { to: friend.id, heads, lines, acro: true, date: shortDate() };
      } else {
        const text = (root.querySelector('[data-field="memo"]').value || '').trim();
        if (!text) return toast('한마디를 적어주세요');
        entry = { to: friend.id, heads: [], lines: [text.slice(0, 80)], acro: false, date: shortDate() };
      }
      if (CLOUD) {
        setBusy(true);
        try {
          const row = await Cloud.addDiary({ target: friend.id, acro: entry.acro, heads: entry.heads, lines: entry.lines });
          S.diary = [...S.diary, diaryFrom(row)];
        } catch (e) { setBusy(false); return toast('편지를 붙이지 못했어요. 잠시 후 다시 해주세요'); }
        setBusy(false);
      } else {
        S.diary = [...S.diary, entry];
        save();
      }
      render();
      toast(`${friend.name}에게 편지를 붙였어요`);
    },
    setVis: (v) => { if (!VIS[v]) return; S.profile = { ...S.profile, vis: v }; save(); syncProfile(); render(); toast(`내 카드가 ${VIS[v].ko}로 바뀌었어요`); },
    setTheme: (v) => { if (!D.THEMES.some((t) => t.id === v)) return; S.profile = { ...S.profile, theme: v }; save(); syncProfile(); render(); },
    /* 체험용 시간 여행: 지난 기록을 n일 앞으로 밀고, 비는 어제~n일 전 자리에 성공/넘침 기록을 채워요 (오늘 기록은 그대로) */
    passDays: (kind) => {
      if (CLOUD) return; /* 서버 모드에선 가짜 기록이 저장되지 않게 꺼둬요 */
      const n = kind === 'ok' ? 3 : 1;
      const today = dayKey();
      const before = judge();
      const logs = {};
      Object.entries(S.logs).forEach(([k, v]) => { logs[k === today ? k : dayKey(addDays(parseKey(k), -n))] = v; });
      for (let i = 1; i <= n; i++) logs[dayKey(addDays(new Date(), -i))] = kind === 'ok' ? [{ meal: '점심', v: best() }] : [{ meal: '저녁', v: 100 }];
      S.logs = logs;
      S.profile = { ...S.profile, created: S.profile.created - n * 86400000 };
      save();
      render();
      const after = judge();
      if (kind === 'ok') toast(after.pig < before.pig ? '3일 연속 성공! 자수 하나가 풀렸어요' : `3일 연속 성공! 지금 ${after.streak}일째`);
      else toast(['', '어제 넘쳐서 돼지 코 자수가 놓였어요', '돼지 귀 자수까지 놓였어요', '꼬리 자수까지 놓였어요'][after.pig] || '이미 꼬리까지 놓였어요');
    },
    invite: () => {
      const code = inviteCode();
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => toast(`초대 코드 ${code} 복사됨`), () => toast(`초대 코드: ${code}`));
      else toast(`초대 코드: ${code}`);
    },
    reset: () => {
      if (CLOUD) return;
      if (!S.resetArm) { S.resetArm = true; render(); return; }
      try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ }
      S = { ...defaults(), screen: 'title' };
      render();
      toast('모든 기록을 지웠어요');
    }
  };

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = ACT[el.dataset.act];
    if (fn) fn(el.dataset.val, el);
  });
  /* 카드처럼 role="button"인 요소도 키보드(Enter·Space)로 누를 수 있게 */
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.sheet) { ACT.sheetClose(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); }
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target.dataset.form;
    if (f === 'auth') ACT.doAuth();
    else if (f === 'friend') ACT.addFriend();
  });
  root.addEventListener('input', (e) => {
    const f = e.target.dataset.field;
    if (!f) return;
    if (S.screen === 'onboard' && ['name', 'cur', 'goal'].includes(f)) {
      S.draft = { ...S.draft, [f]: e.target.value };
      const tip = root.querySelector('#bestTip');
      if (tip) tip.textContent = bestOf(S.draft) + '%';
      const nm = root.querySelector('.onboard__preview .pcard__name b');
      if (f === 'name' && nm) nm.innerHTML = esc(e.target.value.trim() || '이름을 지어줘요') + ' <small>(나)</small>';
    }
    if (f === 'wconsent') S.draft = { ...S.draft, wconsent: !!e.target.checked };
    if (f === 'memo') { const c = root.querySelector('#memoCount'); if (c) c.textContent = e.target.value.length + '/80'; }
  });

  render();
})();
