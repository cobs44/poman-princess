/* 포만공주 — 서버 저장(Supabase) 연결
   config.js에 주소와 공개 키가 없으면 꺼진 채로 있고, 앱은 이 기기에만 저장하는 모드로 동작해요.
   - 로그인: 아이디를 '아이디@idDomain' 내부 주소로 바꿔 Supabase 이메일 로그인에 써요 (메일은 보내지 않음)
   - 비밀번호는 Supabase가 원문을 알 수 없는 형태로 보관해요. 이 코드는 비밀번호를 저장하지 않아요
   - 오류는 화면용 코드(taken, wrong 등)로만 바꿔 넘기고, 서버 원문 메시지는 화면에 보여주지 않아요 */
(function () {
  const C = window.POMAN_CONFIG || {};
  const on = !!(C.supabaseUrl && C.supabaseAnonKey);
  const ID_RE = /^[a-z0-9_]{4,16}$/;
  const MEALS = ['아침', '점심', '저녁', '간식'];
  /* 버전을 고정하고 무결성 해시로 확인해요. 버전을 올릴 땐 해시도 함께 바꿔야 해요 */
  const LIB = {
    src: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js',
    integrity: 'sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p'
  };
  let sb = null;
  let user = null;

  const domain = () => C.idDomain || 'users.poman-princess.app';
  const emailOf = (id) => id + '@' + domain();
  const idOf = (email) => String(email || '').split('@')[0];
  function fail(code) { const e = new Error(code); e.code = code; throw e; }
  function check(res) {
    if (res.error) { console.warn('[poman] server error', res.error.code || ''); fail('server'); }
    return res.data;
  }
  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = LIB.src;
      s.integrity = LIB.integrity;
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = () => { const e = new Error('net'); e.code = 'net'; reject(e); };
      document.head.appendChild(s);
    });
  }
  async function ready() {
    if (sb) return sb;
    await loadLib();
    sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    return sb;
  }
  const cleanEntries = (list) => (Array.isArray(list) ? list : [])
    .filter((l) => l && MEALS.includes(l.meal) && Number.isFinite(Number(l.v)))
    .slice(0, 12)
    .map((l) => ({ meal: l.meal, v: Math.max(0, Math.min(100, Math.round(Number(l.v)))) }));
  const isDay = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);

  window.Cloud = {
    on,
    ID_RE,
    get user() { return user; },
    get username() { return user ? idOf(user.email) : null; },

    /* 저장된 로그인 세션이 있으면 이어서 써요 */
    async init() {
      if (!on) return null;
      await ready();
      const { data } = await sb.auth.getSession();
      user = data && data.session ? data.session.user : null;
      return user;
    },
    async available(id) {
      await ready();
      return !!check(await sb.rpc('username_available', { u: id }));
    },
    async signUp(id, pw) {
      if (!ID_RE.test(id)) fail('bad_id');
      await ready();
      if (!(await this.available(id))) fail('taken');
      const { data, error } = await sb.auth.signUp({ email: emailOf(id), password: pw });
      if (error) {
        const m = String(error.message || '');
        if (/already|registered|exists/i.test(m)) fail('taken');
        if (/password/i.test(m)) fail('weak');
        if (/rate|too many/i.test(m) || error.status === 429) fail('rate');
        if (/email/i.test(m) && /invalid/i.test(m)) fail('domain');
        console.warn('[poman] signup error', error.status || '');
        fail('server');
      }
      if (!data.session) fail('confirm'); // Supabase에서 'Confirm email'이 켜져 있으면 바로 로그인되지 않아요
      user = data.user;
      return user;
    },
    async signIn(id, pw) {
      if (!ID_RE.test(id)) fail('wrong');
      await ready();
      const { data, error } = await sb.auth.signInWithPassword({ email: emailOf(id), password: pw });
      if (error) {
        if (/rate|too many/i.test(String(error.message)) || error.status === 429) fail('rate');
        fail('wrong'); // 아이디가 없는지 비밀번호가 틀렸는지는 구분해서 알려주지 않아요
      }
      user = data.user;
      return user;
    },
    async signOut() {
      if (sb) await sb.auth.signOut();
      user = null;
    },

    /* 내 프로필·기록·다이어리 한 번에 불러오기 */
    async loadAll() {
      const uid = user.id;
      const [p, l, d] = await Promise.all([
        sb.from('profiles').select('username,name,gender,hair,theme,vis,cur_kg,goal_kg,created_at,hidden').eq('id', uid).single(),
        sb.from('logs').select('day,entries').eq('user_id', uid),
        sb.from('diary').select('id,author,target,acro,heads,lines,created_at').order('created_at', { ascending: true }).limit(300)
      ]);
      const prof = check(p);
      const logs = {};
      (check(l) || []).forEach((r) => { if (isDay(r.day)) logs[r.day] = cleanEntries(r.entries); });
      const profile = prof && prof.name ? {
        name: prof.name, gender: prof.gender, hair: prof.hair, theme: prof.theme, vis: prof.vis,
        cur: prof.cur_kg != null ? String(prof.cur_kg) : '', goal: prof.goal_kg != null ? String(prof.goal_kg) : '',
        created: Date.parse(prof.created_at) || Date.now(), hidden: !!prof.hidden
      } : null;
      return { profile, logs, diary: check(d) || [] };
    },
    async saveProfile(p, best) {
      await ready();
      check(await sb.from('profiles').update({
        name: p.name, gender: p.gender, hair: p.hair, theme: p.theme, vis: p.vis, best,
        cur_kg: Number(p.cur) || null, goal_kg: Number(p.goal) || null
      }).eq('id', user.id));
    },
    async saveDay(day, entries) {
      await ready();
      const list = cleanEntries(entries);
      if (!list.length) check(await sb.from('logs').delete().eq('user_id', user.id).eq('day', day));
      else check(await sb.from('logs').upsert({ user_id: user.id, day, entries: list, updated_at: new Date().toISOString() }));
    },
    /* 가입 전 이 기기에 쌓인 기록을 계정으로 옮기기 */
    async importLogs(logs) {
      await ready();
      const rows = Object.entries(logs || {})
        .filter(([k, v]) => isDay(k) && cleanEntries(v).length)
        .map(([k, v]) => ({ user_id: user.id, day: k, entries: cleanEntries(v) }));
      if (rows.length) check(await sb.from('logs').upsert(rows));
      return rows.length;
    },

    /* 공주단(친구) */
    async club() { await ready(); return check(await sb.rpc('my_club')) || []; },
    async pending() { await ready(); return check(await sb.rpc('pending_requests')) || []; },
    async requestFriend(id) { await ready(); return check(await sb.rpc('request_friend', { u: id })); },
    async respondFriend(fromId, accept) { await ready(); check(await sb.rpc('respond_friend', { from_id: fromId, accept })); },

    async unfriend(id) { await ready(); check(await sb.rpc('unfriend', { other: id })); },

    /* 공주 갤러리 · 공주의 방 */
    async gallery(sort) { await ready(); return check(await sb.rpc('public_gallery', { sort: sort === 'hot' ? 'hot' : 'new' })) || []; },
    async visitRoom(id) {
      await ready();
      const rows = check(await sb.rpc('visit_room', { t: id })) || [];
      return rows[0] || null; // 볼 수 없는 방이면 null
    },
    async report(id, reason) { await ready(); check(await sb.rpc('report_card', { t: id, reason })); },
    async toggleHeart(id) { await ready(); return (check(await sb.rpc('toggle_heart', { t: id })) || [])[0] || null; },

    /* 회원 탈퇴: 서버에서 계정과 모든 기록을 지우고 로그아웃 */
    async deleteAccount() {
      await ready();
      check(await sb.rpc('delete_my_account'));
      try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { /* 이미 지워진 세션 */ }
      user = null;
    },

    /* 다이어리 */
    async diary() {
      await ready();
      return check(await sb.from('diary').select('id,author,target,acro,heads,lines,created_at').order('created_at', { ascending: true }).limit(300)) || [];
    },
    async addDiary(e) {
      await ready();
      return check(await sb.from('diary').insert({ target: e.target, acro: e.acro, heads: e.heads, lines: e.lines })
        .select('id,author,target,acro,heads,lines,created_at').single());
    }
  };
})();
