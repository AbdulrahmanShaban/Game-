/* مدينة المعرفة – النواة: أدوات، حالة اللاعب، الحفظ، القراءة الصوتية */
(function () {
  'use strict';
  const MK = (window.MK = window.MK || {});

  /* ---------- أدوات صغيرة ---------- */
  MK.$ = (s, r) => (r || document).querySelector(s);
  MK.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') { for (const sk in v) { if (sk.slice(0, 2) === '--') el.style.setProperty(sk, v[sk]); else el.style[sk] = v[sk]; } }
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };
  MK.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  MK.shuffle = function (arr, rnd) {
    const r = rnd || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  MK.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  MK.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  MK.clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- حزم الدروس ---------- */
  MK.packs = window.LESSON_PACKS || {};
  MK.packIds = Object.keys(MK.packs);
  MK.pack = null;
  MK.placeById = {};
  MK.setPack = function (id) {
    MK.pack = MK.packs[id];
    MK.placeById = {};
    MK.pack.places.forEach((p, i) => {
      p.order = i + 1;
      MK.placeById[p.id] = p;
    });
  };

  /* ---------- حالة اللاعب ---------- */
  MK.newState = function (pack) {
    return {
      v: 1, lesson: pack.id, avatar: 'boy', name: '',
      places: {}, plan: {}, stats: { right: 0, wrong: 0 },
      pos: null, finished: false, updatedAt: 0,
      settings: { voice: true, rate: 1, shadows: true }
    };
  };
  MK.state = null;
  MK.ps = function (id) {
    const s = MK.state;
    if (!s.places[id]) s.places[id] = { visited: false, step: 0, done: false, got: [] };
    return s.places[id];
  };
  MK.isDone = (id) => !!(MK.state.places[id] && MK.state.places[id].done);
  MK.isOpen = (p) => p.requires.every((r) => MK.isDone(r));
  MK.status = (p) => (MK.isDone(p.id) ? 'done' : MK.isOpen(p) ? 'open' : 'locked');
  MK.doneCount = () => MK.pack.places.filter((p) => MK.isDone(p.id)).length;

  /* ---------- الحفظ: قاعدة بيانات المشاهد الخاصة (إن وُجدت) + التخزين المحلي ---------- */
  let dbDoc = null;
  let writing = false;
  let again = false;
  let timer = null;
  const lsKey = (id) => 'mk:v1:' + id;

  MK.initDb = async function (packId) {
    try {
      if (!window.claude || !window.claude.use) return null;
      const both = Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const res = await Promise.race([both, MK.sleep(3500).then(() => null)]);
      if (!res) return null;
      const db = res[0], user = res[1];
      if (!db || !user) return null;
      const uid = await user.id();
      if (!uid) return null;
      dbDoc = db.collection('data/users/' + uid).doc('city-' + packId);
      const snap = await Promise.race([dbDoc.get(), MK.sleep(3500).then(() => null)]);
      if (snap && snap.exists) return MK.clone(snap.data());
      return null;
    } catch (e) {
      dbDoc = null;
      return null;
    }
  };

  MK.loadState = async function (pack) {
    let local = null;
    try {
      const raw = localStorage.getItem(lsKey(pack.id));
      if (raw) local = JSON.parse(raw);
    } catch (e) { local = null; }
    const remote = await MK.initDb(pack.id);
    let best = local;
    if (remote && (!local || (remote.updatedAt || 0) > (local.updatedAt || 0))) best = remote;
    const base = MK.newState(pack);
    if (best && best.lesson === pack.id) {
      const st = Object.assign(base, best);
      st.settings = Object.assign(base.settings, best.settings || {});
      st.stats = Object.assign(base.stats, best.stats || {});
      st.places = best.places || {};
      st.plan = best.plan || {};
      return st;
    }
    return base;
  };

  async function flush() {
    if (!MK.state) return;
    if (writing) { again = true; return; }
    writing = true;
    MK.state.updatedAt = Date.now();
    const snapshot = MK.clone(MK.state);
    try { localStorage.setItem(lsKey(MK.state.lesson), JSON.stringify(snapshot)); } catch (e) { /* التخزين غير متاح */ }
    if (dbDoc) {
      try { await dbDoc.set(snapshot); } catch (e) { /* نكمل بالحفظ المحلي */ }
    }
    writing = false;
    if (again) { again = false; flush(); }
  }
  MK.save = function (now) {
    clearTimeout(timer);
    if (now) flush(); else timer = setTimeout(flush, 600);
  };
  MK.resetState = function () {
    const keepSettings = MK.state ? MK.state.settings : null;
    const keepAvatar = MK.state ? MK.state.avatar : 'boy';
    const keepName = MK.state ? MK.state.name : '';
    MK.state = MK.newState(MK.pack);
    if (keepSettings) MK.state.settings = keepSettings;
    MK.state.avatar = keepAvatar;
    MK.state.name = keepName;
    MK.save(true);
  };
  window.addEventListener('pagehide', () => MK.save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) MK.save(true); });

  /* ---------- القراءة الصوتية (الصوت الوحيد في اللعبة: الحوارات والشروحات) ---------- */
  MK.voice = (function () {
    const synth = window.speechSynthesis || null;
    let arVoice = null;
    let token = 0;

    function pick() {
      if (!synth) return;
      const all = synth.getVoices() || [];
      const ar = all.filter((v) => /^ar/i.test(v.lang) || /arab/i.test(v.name));
      arVoice =
        ar.find((v) => /EG/i.test(v.lang)) ||
        ar.find((v) => /SA/i.test(v.lang)) ||
        ar.find((v) => /AE|JO|LB|KW|QA/i.test(v.lang)) ||
        ar[0] || null;
    }
    if (synth) {
      pick();
      if (synth.addEventListener) synth.addEventListener('voiceschanged', pick);
      else synth.onvoiceschanged = pick;
    }

    function prep(text) {
      let t = String(text);
      const map = (MK.pack && MK.pack.pronounce) || {};
      const keys = Object.keys(map).sort((a, b) => b.length - a.length);
      for (const k of keys) {
        const re = new RegExp(k.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'), 'gi');
        t = t.replace(re, map[k]);
      }
      return t.replace(/[«»()]/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function split(t) {
      const parts = t.match(/[^.!؟?؛:\n]+[.!؟?؛:]?/g) || [t];
      const out = [];
      for (const p of parts) {
        const s = p.trim();
        if (!s) continue;
        if (s.length <= 170) { out.push(s); continue; }
        let cur = '';
        const segs = s.split('،');
        for (let k = 0; k < segs.length; k++) {
          const seg = segs[k] + (k < segs.length - 1 ? '،' : '');
          if ((cur + seg).length > 170 && cur) { out.push(cur.trim()); cur = seg; } else cur += seg;
        }
        if (cur.trim()) out.push(cur.trim());
      }
      return out;
    }

    return {
      /* 'ok' | 'noarabic' | 'none' */
      status() { return !synth ? 'none' : arVoice ? 'ok' : (synth.getVoices().length ? 'noarabic' : 'ok'); },
      stop() { token++; if (synth) { try { synth.cancel(); } catch (e) { /* تجاهل */ } } },
      speak(text, o) {
        o = o || {};
        this.stop();
        if (!synth || !MK.state || !MK.state.settings.voice) return Promise.resolve(false);
        const my = ++token;
        const chunks = split(prep(text));
        return new Promise((resolve) => {
          let i = 0;
          const next = () => {
            if (my !== token) { resolve(false); return; }
            if (i >= chunks.length) { resolve(true); return; }
            const u = new SpeechSynthesisUtterance(chunks[i++]);
            u.lang = arVoice ? arVoice.lang : 'ar-SA';
            if (arVoice) u.voice = arVoice;
            u.rate = MK.clamp((o.rate || 1) * (MK.state.settings.rate || 1), 0.5, 1.6);
            u.pitch = MK.clamp(o.pitch || 1, 0.4, 2);
            u.onend = next;
            u.onerror = () => { if (my === token) next(); else resolve(false); };
            try { synth.speak(u); } catch (e) { resolve(false); }
          };
          next();
        });
      }
    };
  })();
})();
