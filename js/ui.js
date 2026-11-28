/* مدينة المعرفة – الواجهة: الحوار، الأنشطة، الدفتر، الإعدادات، شاشة البداية */
(function () {
  'use strict';
  const MK = window.MK;
  const h = MK.h, $ = MK.$;
  const ui = (MK.ui = {});

  let el = {};
  let dialogOpen = false, modalOpen = false, panelOpen = false;
  ui.busy = () => dialogOpen || modalOpen || panelOpen;
  ui.dialogOpen = () => dialogOpen;

  const ICONS = {
    speaker: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    help: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8M12 17h.01"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };
  ui.icon = (n) => ICONS[n] || '';
  const icon = (n) => h('span', { class: 'ico', html: ICONS[n] });

  /* ---------- تهيئة ---------- */
  ui.init = function () {
    ['hud', 'arrow', 'arrowSvg', 'arrowDist', 'stars', 'objective', 'talk', 'dialog', 'dName', 'dRole', 'dText', 'dNext', 'dSpeak', 'dClose', 'dChoices',
      'modal', 'panel', 'toast', 'joy', 'knob', 'runBtn', 'btnBook', 'btnSet', 'btnHelp', 'noVoice'].forEach((id) => { el[id] = document.getElementById(id); });
  };

  /* ---------- شريط الحالة ---------- */
  ui.setHud = function (done, total, objective) {
    el.stars.innerHTML = '';
    for (let i = 0; i < total; i++) el.stars.append(h('span', { class: 'star' + (i < done ? ' on' : ''), html: ICONS.star }));
    el.objective.textContent = objective || '';
    el.objective.hidden = !objective;
  };
  ui.setArrow = function (angle, dist) {
    if (angle == null) { el.arrow.hidden = true; return; }
    el.arrow.hidden = false;
    el.arrowSvg.style.transform = 'rotate(' + angle + 'rad)';
    el.arrowDist.textContent = Math.max(1, Math.round(dist)) + ' م';
  };
  ui.setPrompt = function (text, cb) {
    if (!text) { el.talk.hidden = true; el.talk.onclick = null; return; }
    el.talk.hidden = false; el.talk.textContent = text; el.talk.onclick = cb;
  };
  let toastTimer = 0;
  ui.toast = function (msg, kind) {
    el.toast.textContent = msg; el.toast.className = 'toast show ' + (kind || '');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.toast.className = 'toast'; }, 3200);
  };
  ui.voiceNote = function () {
    const s = MK.voice.status();
    el.noVoice.hidden = !(s !== 'ok' && MK.state && MK.state.settings.voice);
    el.noVoice.textContent = s === 'none' ? 'متصفحك لا يدعم القراءة الصوتية، لذلك تظهر الحوارات مكتوبة فقط.' : 'لم نجد صوتًا عربيًا على جهازك، لذلك تظهر الحوارات مكتوبة. يمكنك إضافة صوت عربي من إعدادات الجهاز.';
  };

  /* ---------- الحوار ---------- */
  function fmt(t) { return String(t).replace(/\{name\}/g, (MK.state && MK.state.name) || 'صديقي'); }
  ui.say = function (sp, lines, opts) {
    opts = opts || {};
    lines = lines.map(fmt);
    return new Promise((resolve) => {
      let i = 0;
      dialogOpen = true;
      el.dialog.hidden = false; el.dChoices.innerHTML = ''; el.dChoices.hidden = true;
      el.dName.textContent = sp.name; el.dRole.textContent = sp.role || '';
      el.dialog.style.setProperty('--who', sp.color || '#ff6b57');
      el.dClose.hidden = !opts.closable;
      const done = (ok) => {
        MK.voice.stop(); dialogOpen = false; el.dialog.hidden = true;
        el.dNext.onclick = el.dSpeak.onclick = el.dClose.onclick = null;
        document.removeEventListener('keydown', key, true);
        resolve(ok);
      };
      const show = () => {
        el.dText.textContent = lines[i];
        el.dNext.textContent = i < lines.length - 1 ? 'التالي' : (opts.last || 'حسنًا');
        el.dText.scrollTop = 0;
        MK.voice.speak((opts.voiceLines && opts.voiceLines[i]) || lines[i], sp.voice);
      };
      const next = () => { if (i < lines.length - 1) { i++; show(); } else done(true); };
      const key = (e) => {
        if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); e.stopPropagation(); next(); }
        else if (e.key === 'Escape' && opts.closable) { e.preventDefault(); done(false); }
      };
      document.addEventListener('keydown', key, true);
      el.dNext.onclick = next;
      el.dSpeak.onclick = () => MK.voice.speak((opts.voiceLines && opts.voiceLines[i]) || lines[i], sp.voice);
      el.dClose.onclick = () => done(false);
      show();
    });
  };
  /* سؤال بخيارات: يعيد رقم الخيار */
  ui.ask = function (sp, text, choices) {
    text = fmt(text);
    return new Promise((resolve) => {
      dialogOpen = true;
      el.dialog.hidden = false;
      el.dName.textContent = sp.name; el.dRole.textContent = sp.role || '';
      el.dialog.style.setProperty('--who', sp.color || '#ff6b57');
      el.dText.textContent = text; el.dClose.hidden = true;
      el.dNext.hidden = true;
      el.dChoices.innerHTML = ''; el.dChoices.hidden = false;
      const finish = (k) => { MK.voice.stop(); dialogOpen = false; el.dialog.hidden = true; el.dNext.hidden = false; el.dChoices.hidden = true; el.dSpeak.onclick = null; resolve(k); };
      choices.forEach((c, k) => el.dChoices.append(h('button', { class: 'btn' + (k === 0 ? ' primary' : ' ghost'), type: 'button', onclick: () => finish(k) }, c)));
      el.dSpeak.onclick = () => MK.voice.speak(text, sp.voice);
      MK.voice.speak(text, sp.voice);
    });
  };

  /* ---------- أساس نافذة النشاط ---------- */
  function openModal(title, prompt, sp, build) {
    return new Promise((resolve) => {
      modalOpen = true;
      const body = h('div', { class: 'm-body' });
      const fb = h('div', { class: 'fb', 'aria-live': 'polite' });
      const foot = h('div', { class: 'm-foot' });
      const closeBtn = h('button', { class: 'btn ghost sm', type: 'button', onclick: () => finish(false) }, 'رجوع إلى المدينة');
      const speak = (t) => MK.voice.speak(t, sp && sp.voice);
      const head = h('div', { class: 'm-head' },
        h('div', { class: 'm-titles' }, h('h2', { class: 'm-title' }, title), prompt ? h('p', { class: 'm-prompt' }, prompt) : null),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اسمع', onclick: () => speak((prompt || title)), html: ICONS.speaker }));
      const card = h('div', { class: 'm-card', role: 'dialog', 'aria-modal': 'true' }, head, body, fb, foot);
      el.modal.innerHTML = ''; el.modal.append(card); el.modal.hidden = false;
      const finish = (ok) => { MK.voice.stop(); modalOpen = false; el.modal.hidden = true; el.modal.innerHTML = ''; document.removeEventListener('keydown', esc, true); resolve(ok); };
      const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(false); } };
      document.addEventListener('keydown', esc, true);
      const api = {
        body, foot, fb, speak,
        say(msg, ok) { fb.className = 'fb ' + (ok === true ? 'ok' : ok === false ? 'bad' : ''); fb.textContent = msg || ''; },
        done: () => finish(true),
        btn(label, cls, fn) { const b = h('button', { class: 'btn ' + (cls || 'primary'), type: 'button', onclick: fn }, label); foot.append(b); return b; },
        clearFoot() { foot.innerHTML = ''; foot.append(closeBtn); },
        shake(node) { node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }
      };
      foot.append(closeBtn);
      build(api);
      if (prompt) speak(prompt);
    });
  }
  const right = () => { MK.state.stats.right++; };
  const wrong = () => { MK.state.stats.wrong++; };
  const progress = (n, i) => h('div', { class: 'dots' }, Array.from({ length: n }, (_, k) => h('span', { class: 'dot' + (k < i ? ' on' : k === i ? ' cur' : '') })));
  const PRAISE = ['أحسنت!', 'ممتاز!', 'إجابة صحيحة!', 'رائع!', 'عمل جميل!'];
  let pi = 0; const praise = () => PRAISE[(pi++) % PRAISE.length];

  /* ---------- اختبر نفسك ---------- */
  function actQuiz(pl, st, sp) {
    const items = st.items;
    return openModal(st.title || 'اختبر نفسك', '', sp, (m) => {
      let i = 0;
      const render = () => {
        const it = items[i];
        m.body.innerHTML = ''; m.say('');
        m.clearFoot();
        const order = it.options.map((_, k) => k);
        const idx = it.options.length > 2 ? MK.shuffle(order) : order;
        const box = h('div', { class: 'opts' });
        let solved = false;
        idx.forEach((k) => {
          const b = h('button', { class: 'opt', type: 'button' }, it.options[k]);
          b.onclick = () => {
            if (solved || b.disabled) return;
            if (k === it.answer) {
              solved = true; right(); b.classList.add('ok');
              box.querySelectorAll('.opt').forEach((o) => { o.disabled = true; });
              const why = it.why || '';
              m.say(praise() + (why ? ' ' + why : ''), true);
              if (why) m.speak(why);
              m.btn(i < items.length - 1 ? 'السؤال التالي' : 'إنهاء', 'primary', () => { if (i < items.length - 1) { i++; render(); } else m.done(); });
              MK.save();
            } else {
              wrong(); b.classList.add('bad'); b.disabled = true; m.shake(b);
              m.say('ليست هذه الإجابة، حاول مرة أخرى.', false);
            }
          };
          box.append(b);
        });
        m.body.append(progress(items.length, i), h('h3', { class: 'q' }, it.q), box);
        m.speak(it.q);
      };
      render();
    });
  }

  /* ---------- التصنيف ---------- */
  function actSort(pl, st, sp) {
    return openModal(st.title, st.prompt, sp, (m) => {
      const items = MK.shuffle(st.items);
      let i = 0;
      const render = () => {
        m.body.innerHTML = ''; m.say('');
        const it = items[i];
        const bs = h('div', { class: 'buckets n' + st.buckets.length });
        const card = h('div', { class: 'sort-item' }, it.text);
        let locked = false;
        st.buckets.forEach((bk, k) => {
          const b = h('button', { class: 'bucket b' + k, type: 'button' }, bk);
          b.onclick = () => {
            if (locked) return;
            if (k === it.bucket) {
              locked = true; right(); b.classList.add('ok');
              m.say(praise() + (it.why ? ' ' + it.why : ''), true);
              if (it.why) m.speak(it.why);
              setTimeout(() => { if (i < items.length - 1) { i++; render(); } else { m.say('أكملت التصنيف كله!', true); m.clearFoot(); m.btn('متابعة', 'primary', m.done); } }, it.why ? 2600 : 900);
            } else { wrong(); m.shake(card); b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 700); m.say('فكّر مرة أخرى، أين تنتمي هذه العبارة؟', false); }
          };
          bs.append(b);
        });
        m.body.append(progress(items.length, i), card, bs);
      };
      render();
    });
  }

  /* ---------- الترتيب ---------- */
  function actOrder(pl, st, sp) {
    return openModal(st.title, st.prompt, sp, (m) => {
      const n = st.items.length;
      let pool = MK.shuffle(st.items.map((t, k) => ({ t, k })));
      if (pool.every((p, j) => p.k === j)) pool.reverse();
      const slotsArr = Array(n).fill(null);
      const render = () => {
        m.body.innerHTML = '';
        const slots = h('ol', { class: 'seq' }, slotsArr.map((s, j) => h('li', { class: 'slot' + (s ? ' full' + (s.locked ? ' ok' : '') : '') },
          s ? h('button', { class: 'slot-btn', type: 'button', onclick: () => { if (!s.locked) { slotsArr[j] = null; pool.push({ t: s.t, k: s.k }); render(); } } }, s.t)
            : h('span', { class: 'slot-empty' }, 'الخطوة ' + (j + 1)))));
        const pb = h('div', { class: 'pool' }, pool.map((p) => h('button', { class: 'chip', type: 'button', onclick: () => {
          const free = slotsArr.indexOf(null); if (free < 0) return;
          slotsArr[free] = { t: p.t, k: p.k }; pool = pool.filter((q) => q !== p); render();
        } }, p.t)));
        m.body.append(slots, pool.length ? h('p', { class: 'hint' }, 'اضغط على الخطوات بالترتيب الصحيح:') : null, pb);
        m.clearFoot();
        if (!pool.length) m.btn('تحقق', 'primary', check);
      };
      const check = () => {
        let allOk = true;
        slotsArr.forEach((s, j) => { if (s && s.k === j) s.locked = true; else { allOk = false; } });
        if (allOk) { right(); render(); m.clearFoot(); m.say('ترتيب صحيح! ' + praise(), true); m.btn('متابعة', 'primary', m.done); MK.save(); return; }
        wrong();
        slotsArr.forEach((s, j) => { if (s && !s.locked) { pool.push({ t: s.t, k: s.k }); slotsArr[j] = null; } });
        render(); m.say('بعض الخطوات في غير مكانها. ثبّتنا الصحيحة، وأعدنا الباقي لتجرب مرة أخرى.', false);
      };
      render();
    });
  }

  /* ---------- أكمل الجملة ---------- */
  function actFill(pl, st, sp) {
    return openModal(st.title, st.prompt, sp, (m) => {
      const ids = st.parts.filter((p) => typeof p === 'object').map((p) => p.b);
      const val = {}; let active = ids[0];
      const used = () => Object.values(val);
      const render = () => {
        m.body.innerHTML = '';
        const sent = h('p', { class: 'sentence' }, st.parts.map((p) => {
          if (typeof p === 'string') return p;
          const v = val[p.b];
          return h('button', { class: 'blank' + (active === p.b ? ' act' : '') + (v ? ' full' : '') + (val['_ok_' + p.b] ? ' ok' : ''), type: 'button',
            onclick: () => { if (val['_ok_' + p.b]) return; if (v) delete val[p.b]; active = p.b; render(); } }, v || '＿＿＿＿');
        }));
        const bank = h('div', { class: 'pool' }, st.bank.map((w) => h('button', { class: 'chip', type: 'button', disabled: used().includes(w), onclick: () => {
          const tgt = active && !val[active] ? active : ids.find((x) => !val[x]);
          if (!tgt) return; val[tgt] = w; active = ids.find((x) => !val[x]) || tgt; render();
        } }, w)));
        m.body.append(sent, bank);
        m.clearFoot();
        if (ids.every((x) => val[x])) m.btn('تحقق', 'primary', check);
      };
      const check = () => {
        let allOk = true;
        ids.forEach((x) => { if (val[x] === st.answers[x]) val['_ok_' + x] = true; else { allOk = false; delete val[x]; } });
        if (allOk) { right(); m.say('أحسنت! أكملت الأمر بشكل صحيح.', true); render(); m.clearFoot(); m.btn('متابعة', 'primary', m.done); MK.save(); }
        else { wrong(); m.say('بعض الكلمات غير مناسبة، وأعدناها لتختار من جديد. فكّر: أي كلمة تناسب نادي القراءة لطالب عمره 13 عامًا؟', false); active = ids.find((x) => !val[x]); render(); }
      };
      render();
    });
  }

  /* ---------- المطابقة ---------- */
  function actMatch(pl, st, sp) {
    return openModal(st.title, st.prompt, sp, (m) => {
      const L = st.pairs.map((p, k) => ({ t: p.l, k }));
      const R = MK.shuffle(st.pairs.map((p, k) => ({ t: p.r, k })));
      const solved = new Set(); let sel = null;
      const render = () => {
        m.body.innerHTML = '';
        const col = (arr, side) => h('div', { class: 'mcol' }, arr.map((x) => h('button', { type: 'button', class: 'mcell' + (solved.has(x.k) ? ' ok' : '') + (sel && sel.side === side && sel.k === x.k ? ' sel' : ''), 'data-k': x.k,
          onclick: (ev) => pick(side, x, ev.currentTarget) }, x.t)));
        m.body.append(h('div', { class: 'match' }, col(L, 'l'), col(R, 'r')));
      };
      const pick = (side, x, node) => {
        if (solved.has(x.k)) return;
        if (!sel || sel.side === side) { sel = { side, k: x.k }; render(); return; }
        if (sel.k === x.k) {
          solved.add(x.k); sel = null; right(); m.say(praise(), true); render();
          if (solved.size === L.length) { m.say('طابقت كل العناصر بنجاح!', true); m.clearFoot(); m.btn('متابعة', 'primary', m.done); MK.save(); }
        } else { wrong(); m.shake(node); sel = null; m.say('هذان لا يتطابقان، حاول مرة أخرى.', false); setTimeout(render, 450); }
      };
      render();
    });
  }

  /* ---------- اختيار التصميمات ---------- */
  function actPalette(pl, st, sp) {
    return openModal(st.title, st.prompt, sp, (m) => {
      const sel = new Set(); let checked = false;
      const render = () => {
        m.body.innerHTML = '';
        const grid = h('div', { class: 'pal-grid' }, st.options.map((o, k) => {
          const on = sel.has(k);
          const verdict = checked ? (on === o.good ? 'ok' : 'bad') : '';
          return h('button', { type: 'button', class: 'pal-card' + (on ? ' sel' : '') + ' ' + verdict, onclick: () => { if (checked && verdict === 'ok') return; if (on) sel.delete(k); else sel.add(k); checked = false; m.say(''); render(); } },
            h('div', { class: 'mini', style: { background: o.bg } },
              h('div', { class: 'mini-bar', style: { background: o.accent } }),
              h('div', { class: 'mini-h', style: { color: o.fg } }, 'نادي القراءة'),
              h('div', { class: 'mini-p', style: { color: o.fg } }, 'نجتمع كل أسبوع لمناقشة كتاب جديد'),
              h('div', { class: 'mini-b', style: { background: o.accent, color: o.bg } }, 'انضم إلينا')),
            h('div', { class: 'swatches' }, o.swatches.map((c) => h('i', { class: 'sw', style: { background: c } }))),
            h('div', { class: 'pal-name' }, o.name),
            checked && verdict === 'bad' ? h('div', { class: 'pal-why' }, o.why) : null,
            checked && verdict === 'ok' ? h('div', { class: 'pal-why good' }, o.why) : null);
        }));
        m.body.append(grid);
        m.clearFoot();
        m.btn('تحقق', 'primary', () => {
          const all = st.options.every((o, k) => sel.has(k) === o.good);
          checked = true;
          if (all) { right(); m.say('اخترت التصميمات الصحيحة. ' + praise(), true); render(); m.clearFoot(); m.btn('متابعة', 'primary', m.done); MK.save(); }
          else { wrong(); m.say('بعض الاختيارات تحتاج إلى مراجعة. اقرأ سبب كل بطاقة، ثم عدّل اختيارك.', false); render(); }
        });
      };
      render();
    });
  }

  /* ---------- ورقة التخطيط ---------- */
  function actPlan(pl, st, sp) {
    return openModal(st.title, st.intro, sp, (m) => {
      const plan = MK.state.plan;
      const val = {};
      st.fields.forEach((f) => { val[f.id] = f.kind === 'multi' ? (plan[f.id] || []).slice() : (plan[f.id] || ''); });
      const optLabel = (o) => (typeof o === 'string' ? o : o.label);
      const valid = (f) => (f.kind === 'text' ? String(val[f.id]).trim().length >= 2 : f.kind === 'one' ? !!val[f.id] : val[f.id].length >= f.min && val[f.id].length <= f.max);
      const render = () => {
        const keepFocus = document.activeElement && document.activeElement.id;
        m.body.innerHTML = '';
        const form = h('div', { class: 'plan' }, st.fields.map((f) => {
          const field = h('div', { class: 'field' + (valid(f) ? ' okf' : '') }, h('label', { class: 'f-label', for: 'f_' + f.id }, f.label));
          if (f.kind === 'text') {
            const inp = h('input', { id: 'f_' + f.id, class: 'inp', type: 'text', maxlength: f.max || 40, placeholder: f.placeholder || '', value: val[f.id], autocomplete: 'off' });
            inp.addEventListener('input', () => { val[f.id] = inp.value; updateBtn(); field.classList.toggle('okf', valid(f)); });
            field.append(inp);
          } else {
            const chips = h('div', { class: 'chips' }, f.options.map((o) => {
              const lab = optLabel(o);
              const on = f.kind === 'one' ? val[f.id] === lab : val[f.id].includes(lab);
              return h('button', { type: 'button', class: 'chip' + (on ? ' sel' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: () => {
                if (f.kind === 'one') val[f.id] = lab;
                else if (on) val[f.id] = val[f.id].filter((x) => x !== lab);
                else if (val[f.id].length < f.max) val[f.id].push(lab);
                else m.say('يمكنك اختيار ' + f.max + ' فقط.', false);
                render();
              } }, o.color ? h('i', { class: 'sw', style: { background: o.color } }) : null, lab);
            }));
            field.append(chips);
            if (f.kind === 'multi') field.append(h('div', { class: 'f-hint' }, 'اختر من ' + f.min + ' إلى ' + f.max));
          }
          return field;
        }));
        m.body.append(form);
        m.clearFoot();
        saveBtn = m.btn('احفظ الورقة', 'primary', save); updateBtn();
        if (keepFocus) { const n = document.getElementById(keepFocus); if (n && n.focus) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (e) { /* تجاهل */ } } }
      };
      let saveBtn = null;
      const updateBtn = () => { if (saveBtn) saveBtn.disabled = !st.fields.every(valid); };
      const save = () => {
        st.fields.forEach((f) => { plan[f.id] = f.kind === 'text' ? String(val[f.id]).trim() : val[f.id]; });
        if (st.final) MK.state.planFinal = true;
        MK.save(true); m.say('تم حفظ ورقتك في دفتر المعلومات.', true); m.clearFoot(); m.btn('متابعة', 'primary', m.done);
      };
      render();
    });
  }

  ui.runStep = function (pl, st, sp) {
    const f = { quiz: actQuiz, sort: actSort, order: actOrder, fill: actFill, match: actMatch, palette: actPalette, plan: actPlan }[st.t];
    return f ? f(pl, st, sp) : Promise.resolve(true);
  };


  /* ---------- تجربة قراءة تعليمية غنية بالوسائط ---------- */
  function lessonTheme(lines) {
    const text = lines.join(' ');
    const themes = [
      { key: 'ai', re: /ذكاء اصطناعي|الذكاء الاصطناعي|AI/i, title: 'مختبر الذكاء الاصطناعي', label: 'فكّر · اطلب · شاهد النتيجة', icon: '🧠',
        flow: [['💬','طلبك'],['🧠','فهم الفكرة'],['🎨','تكوين التصميم'],['🌐','موقع جاهز']] },
      { key: 'website', re: /موقع إلكتروني|مواقع الويب|موقع ويب|صفحات الإنترنت/i, title: 'رحلة داخل موقع إلكتروني', label: 'كل جزء له دور في تجربة الزائر', icon: '🌐',
        flow: [['🏠','الرئيسية'],['📄','المحتوى'],['🖼️','الوسائط'],['🔗','التنقل']] },
      { key: 'tools', re: /Wegic|Jimdo|أدوات إنشاء|أداة ذكية/i, title: 'صندوق أدوات صانع المواقع', label: 'تعرّف على الأدوات قبل أن تبدأ', icon: '🧰',
        flow: [['🔎','استكشف'],['🧩','اختر الأداة'],['✍️','اكتب طلبك'],['🚀','ابدأ الإنشاء']] },
      { key: 'prompt', re: /Prompt|الأوامر|الأمر|اكتب ما تريد/i, title: 'حوّل فكرتك إلى أمر واضح', label: 'كلما كان وصفك أوضح، فهمت الأداة ما تريده بصورة أفضل', icon: '✍️',
        flow: [['🎯','الهدف'],['👥','الجمهور'],['📝','التفاصيل'],['✅','المراجعة']] },
      { key: 'design', re: /ألوان|تصميم|الخطوط|القالب|Modern|Playful|Professional|Creative/i, title: 'استوديو التصميم', label: 'التناسق البصري يجعل الموقع أسهل وأجمل', icon: '🎨',
        flow: [['🎨','الألوان'],['🔤','الخطوط'],['📐','التنسيق'],['✨','الهوية']] },
      { key: 'pages', re: /صفحات|الصفحة|المحتوى/i, title: 'خريطة صفحات الموقع', label: 'رتّب المعلومات حتى يصل الزائر لما يبحث عنه', icon: '🗂️',
        flow: [['🏡','الرئيسية'],['👋','من نحن'],['📰','المحتوى'],['📞','اتصل بنا']] },
      { key: 'gallery', re: /صور|معرض|Gallery|Slideshow|Lightbox|Masonry/i, title: 'معرض الصور التفاعلي', label: 'اعرض الصور بطريقة تساعد الزائر على اكتشافها', icon: '🖼️',
        flow: [['▦','شبكة الصور'],['▶️','عرض الشرائح'],['🔍','تكبير الصورة'],['📚','معرض منظم']] },
      { key: 'safety', re: /أمان|حماية|التواصل|الاتصال|QR/i, title: 'منطقة التواصل الآمن', label: 'اجعل التواصل واضحًا، وانتبه لحماية البيانات', icon: '🛡️',
        flow: [['📧','البريد'],['☎️','التواصل'],['🔒','الحماية'],['🔗','الرابط']] },
      { key: 'plan', re: /خطة|التخطيط|الجمهور|الهدف/i, title: 'لوحة تخطيط المشروع', label: 'ابدأ بالتفكير قبل بناء الموقع', icon: '🧭',
        flow: [['💡','الفكرة'],['🎯','الهدف'],['👥','الجمهور'],['🗂️','الصفحات']] }
    ];
    return themes.find(x => x.re.test(text)) || {
      key: 'discover', title: 'اكتشف الفكرة خطوة بخطوة', label: 'اقرأ، لاحظ، ثم اربط المعلومة بما تعرفه', icon: '💡',
      flow: [['📘','اقرأ'],['🔎','لاحظ'],['💡','افهم'],['✍️','طبّق']]
    };
  }

  function lessonArtSvg(key) {
    const commonStart = '<svg viewBox="0 0 560 250" role="img" aria-label="رسم توضيحي تعليمي" xmlns="http://www.w3.org/2000/svg">';
    const commonEnd = '</svg>';
    const art = {
      ai: '<rect x="184" y="42" width="192" height="166" rx="28" fill="#153f62"/><rect x="205" y="64" width="150" height="122" rx="18" fill="#e9f7ff"/><path d="M245 123c-18-29 18-54 37-30 19-24 55 1 37 30-9 14-24 24-37 34-13-10-28-20-37-34Z" fill="#53b9c5"/><path d="M280 80v-19m-48 62h-20m116 0h20m-68 70v-18" stroke="#ffc83d" stroke-width="8" stroke-linecap="round"/><circle cx="130" cy="83" r="24" fill="#ffc83d"/><path d="M120 83h20m-10-10v20" stroke="#17394b" stroke-width="5" stroke-linecap="round"/><circle cx="425" cy="157" r="31" fill="#ff8a75"/><path d="m412 157 9 9 18-21" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M112 178h70m196-112h70" stroke="#8dd9d1" stroke-width="8" stroke-linecap="round"/>',
      website: '<rect x="110" y="38" width="340" height="174" rx="18" fill="#153f62"/><rect x="124" y="54" width="312" height="144" rx="10" fill="#f3fbff"/><path d="M124 80h312" stroke="#c4dce9" stroke-width="3"/><circle cx="143" cy="67" r="5" fill="#ff806b"/><circle cx="160" cy="67" r="5" fill="#ffc83d"/><circle cx="177" cy="67" r="5" fill="#36c49b"/><rect x="145" y="95" width="118" height="82" rx="8" fill="#bfe7f1"/><rect x="278" y="98" width="132" height="13" rx="6" fill="#1c6b82"/><rect x="278" y="121" width="112" height="8" rx="4" fill="#a8c9d8"/><rect x="278" y="137" width="126" height="8" rx="4" fill="#a8c9d8"/><rect x="278" y="157" width="76" height="19" rx="7" fill="#ffc83d"/><path d="M80 213h400" stroke="#8dd9d1" stroke-width="8" stroke-linecap="round"/>',
      tools: '<rect x="85" y="76" width="170" height="118" rx="20" fill="#1c6b82"/><rect x="305" y="76" width="170" height="118" rx="20" fill="#f09a50"/><path d="M132 76V58h76v18m97 0V58h76v18" stroke="#153f62" stroke-width="10" stroke-linecap="round"/><circle cx="170" cy="130" r="25" fill="#f3fbff"/><path d="M158 130h24m-12-12v24" stroke="#1c6b82" stroke-width="6" stroke-linecap="round"/><circle cx="390" cy="130" r="25" fill="#fff4d2"/><path d="m380 130 8 8 15-18" stroke="#a95b20" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M255 134h50m-14-14 14 14-14 14" stroke="#ffc83d" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
      prompt: '<path d="M98 66q0-22 22-22h320q22 0 22 22v106q0 22-22 22H250l-56 32v-32h-74q-22 0-22-22Z" fill="#153f62"/><rect x="132" y="79" width="296" height="15" rx="7" fill="#9edbe0"/><rect x="132" y="108" width="245" height="12" rx="6" fill="#dff4f7"/><rect x="132" y="133" width="270" height="12" rx="6" fill="#dff4f7"/><circle cx="420" cy="57" r="22" fill="#ffc83d"/><path d="M410 57h20m-10-10v20" stroke="#153f62" stroke-width="5" stroke-linecap="round"/>',
      design: '<circle cx="280" cy="126" r="83" fill="#153f62"/><path d="M280 43a83 83 0 0 1 83 83h-83Z" fill="#ff806b"/><path d="M363 126a83 83 0 0 1-83 83v-83Z" fill="#ffc83d"/><path d="M280 209a83 83 0 0 1-83-83h83Z" fill="#54c4a5"/><path d="M197 126a83 83 0 0 1 83-83v83Z" fill="#5aa8ec"/><rect x="78" y="54" width="60" height="60" rx="14" fill="#ffc83d"/><rect x="422" y="137" width="60" height="60" rx="14" fill="#54c4a5"/><path d="M108 143v50m-25-25h50m319-137v50m-25-25h50" stroke="#fff" stroke-width="8" stroke-linecap="round"/>',
      pages: '<rect x="95" y="45" width="130" height="164" rx="14" fill="#1c6b82"/><rect x="215" y="62" width="130" height="147" rx="14" fill="#f09a50"/><rect x="335" y="45" width="130" height="164" rx="14" fill="#153f62"/><rect x="111" y="66" width="98" height="54" rx="7" fill="#dff4f7"/><rect x="231" y="83" width="98" height="44" rx="7" fill="#fff4d2"/><rect x="351" y="66" width="98" height="54" rx="7" fill="#dff4f7"/><path d="M112 140h95m-95 17h75m-75 17h88m24-30h95m-95 17h75m-75 17h88m24-30h95m-95 17h75m-75 17h88" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
      gallery: '<rect x="100" y="43" width="360" height="166" rx="18" fill="#153f62"/><rect x="117" y="60" width="96" height="132" rx="9" fill="#ffb56c"/><rect x="225" y="60" width="96" height="62" rx="9" fill="#83d2d5"/><rect x="225" y="132" width="96" height="60" rx="9" fill="#f3d36b"/><rect x="333" y="60" width="110" height="132" rx="9" fill="#9c91e8"/><circle cx="165" cy="103" r="19" fill="#fff1d1"/><path d="m127 174 28-36 20 22 19-25 19 29" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="277" cy="89" r="12" fill="#fff"/>',
      safety: '<path d="M280 34 420 83v66c0 44-57 76-140 101-83-25-140-57-140-101V83Z" fill="#153f62"/><path d="m280 65 104 36v48c0 29-42 53-104 74-62-21-104-45-104-74v-48Z" fill="#dff4f7"/><path d="m235 139 30 29 62-70" fill="none" stroke="#28aa86" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><circle cx="120" cy="80" r="25" fill="#ffc83d"/><path d="M109 80h22m-11-11v22" stroke="#153f62" stroke-width="5" stroke-linecap="round"/><circle cx="442" cy="176" r="25" fill="#ff806b"/><path d="M430 176h24m-12-12v24" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
      plan: '<path d="M105 125h92m0 0-15-15m15 15-15 15m92 0h92m0 0-15-15m15 15-15 15" stroke="#ffc83d" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="45" y="78" width="120" height="94" rx="18" fill="#1c6b82"/><rect x="220" y="78" width="120" height="94" rx="18" fill="#f09a50"/><rect x="395" y="78" width="120" height="94" rx="18" fill="#153f62"/><circle cx="105" cy="110" r="13" fill="#fff"/><path d="M85 145h40" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="280" cy="110" r="13" fill="#fff"/><path d="M260 145h40" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="455" cy="110" r="13" fill="#fff"/><path d="M435 145h40" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'
    };
    return commonStart + (art[key] || art.website) + commonEnd;
  }

  function lessonMedia(theme) {
    return h('section', { class: 'lesson-hero-art', 'aria-label': 'وسيلة بصرية توضيحية' },
      h('div', { class: 'lesson-art-copy' },
        h('span', { class: 'lesson-art-kicker' }, 'محطة معرفية'),
        h('strong', { class: 'lesson-art-title' }, theme.title),
        h('span', { class: 'lesson-art-subtitle' }, theme.label)
      ),
      h('div', { class: 'lesson-art-image', html: lessonArtSvg(theme.key) })
    );
  }

  function lessonFlow(theme) {
    return h('div', { class: 'lesson-flow-card' },
      h('div', { class: 'lesson-flow-head' }, h('span', null, '🧩'), h('b', null, 'شاهد الفكرة بصريًا')),
      h('div', { class: 'lesson-flow' }, theme.flow.map((n, i) =>
        h('div', { class: 'lesson-node' + (i === theme.flow.length - 1 ? ' final' : '') },
          h('span', { class: 'lesson-node-icon' }, n[0]), h('b', null, n[1])
        )
      ))
    );
  }

  function lessonTextCards(lines, theme) {
    const badges = ['ابدأ من هنا', 'الفكرة الأساسية', 'تذكّر هذه النقطة', 'اربط المعلومات'];
    const icons = ['✨', '📘', '🔎', '💡', '🧠', '🎯'];
    return h('div', { class: 'lesson-text-cards' },
      h('div', { class: 'lesson-section-heading' },
        h('span', { class: 'lesson-section-icon' }, '📖'),
        h('div', null, h('strong', null, 'الحكاية التعليمية'), h('small', null, 'اقرأ كل فكرة على راحتك'))
      ),
      lines.map((line, i) =>
        h('article', { class: 'lesson-text-card' + (i === 0 ? ' first' : '') },
          h('div', { class: 'lesson-card-index' }, icons[i % icons.length]),
          h('div', { class: 'lesson-card-copy' },
            h('span', { class: 'lesson-card-tag' }, badges[Math.min(i, badges.length - 1)]),
            h('p', { class: 'lesson-paragraph' }, line)
          )
        )
      )
    );
  }

  ui.openLessonContent = function (sp, lines, title) {
    const contentLines = (lines || []).map(fmt).filter(Boolean);
    const theme = lessonTheme(contentLines);
    const content = h('div', { class: 'lesson-content lesson-experience' },
      lessonMedia(theme),
      lessonFlow(theme),
      lessonTextCards(contentLines, theme),
      h('div', { class: 'lesson-end-note' },
        h('span', null, '🌟'),
        h('span', null, 'خذ وقتك في القراءة، وعندما تنتهي يمكنك العودة لاستكشاف المدينة.')
      ),
      h('div', { class: 'lesson-actions' },
        h('button', { type: 'button', class: 'btn primary lesson-return-btn', onclick: () => ui.closePanel() }, 'العودة إلى المدينة')
      )
    );
    return new Promise((resolve) => {
      openPanel(title || sp.role || 'المحتوى التعليمي', content, resolve);
      if (MK.state && MK.state.settings && MK.state.settings.voice && contentLines.length) MK.voice.speak(contentLines.join(' '), sp.voice);
    });
  };

  /* ---------- شرح الكرات والعناصر المضيئة: ثابت حتى يضغط الطالب «التالي» ---------- */
  ui.openCollectContent = function (sp, item, placeTitle) {
    const lines = [item.title, item.text].map(fmt).filter(Boolean);
    const theme = lessonTheme([item.title, item.text]);
    const content = h('div', { class: 'lesson-content collect-lesson lesson-experience' },
      lessonMedia(theme),
      h('div', { class: 'collect-reading-card' },
        h('div', { class: 'collect-reading-top' },
          h('span', { class: 'collect-bulb' }, '💡'),
          h('div', null, h('span', { class: 'lesson-art-kicker' }, 'اكتشاف جديد'), h('h3', { class: 'collect-title' }, fmt(item.title)))
        ),
        h('p', { class: 'collect-explanation' }, fmt(item.text))
      ),
      h('div', { class: 'collect-next-hint' },
        h('span', null, '🕒'),
        h('span', null, 'اقرأ المعلومة وشاهد الرسم التوضيحي. لن تنتقل إلى العنصر التالي إلا عندما تضغط «التالي».')
      ),
      h('div', { class: 'lesson-actions' },
        h('button', { type: 'button', class: 'btn primary collect-next-btn' }, 'فهمت، التالي ←')
      )
    );
    return new Promise((resolve) => {
      const close = openPanel((placeTitle || sp.role || 'المحتوى التعليمي') + ' · ' + item.title, content, resolve, { lockClose: true });
      content.querySelector('.collect-next-btn').onclick = () => close(true);
      if (MK.state && MK.state.settings && MK.state.settings.voice && lines.length) MK.voice.speak(lines.join(' '), sp.voice);
    });
  };

  /* ---------- اللوحات: الدفتر، الإعدادات، المساعدة ---------- */
  function openPanel(title, content, onClose, options) {
    panelOpen = true;
    const close = (force) => {
      if (options && options.lockClose && !force) return;
      panelOpen = false; MK.voice.stop(); el.panel.hidden = true; el.panel.innerHTML = '';
      document.removeEventListener('keydown', esc, true);
      if (onClose) onClose();
    };
    const esc = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!(options && options.lockClose)) close();
      }
    };
    document.addEventListener('keydown', esc, true);
    el.panel.innerHTML = '';
    el.panel.append(h('div', { class: 'p-card', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'p-head' },
        h('h2', null, title),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'إغلاق', hidden: !!(options && options.lockClose), onclick: () => close(), html: ICONS.close })
      ),
      h('div', { class: 'p-body' }, content)));
    el.panel.hidden = false;
    return close;
  }
  ui.closePanel = () => { const c = el.panel.querySelector('.p-head .icon-btn'); if (c) c.click(); };

  ui.openNotebook = function () {
    const pack = MK.pack, S = MK.state;
    const rows = pack.places.map((p) => {
      const ps = S.places[p.id] || {};
      const st = MK.status(p);
      if (!ps.visited && !ps.done) return h('div', { class: 'nb-row unk' }, h('span', { class: 'nb-ic' }, '؟'), h('div', null, h('strong', null, 'مكان لم تكتشفه بعد'), h('div', { class: 'nb-sub' }, 'تجوّل في المدينة لتجده')));
      return h('div', { class: 'nb-row ' + st, style: { '--c': p.color } },
        h('span', { class: 'nb-ic', html: st === 'done' ? ICONS.check : st === 'locked' ? ICONS.lock : ICONS.star }),
        h('div', null, h('strong', null, p.name), h('div', { class: 'nb-sub' }, p.short + (st === 'done' ? ' · مكتمل' : st === 'locked' ? ' · مغلق' : ' · قيد التقدم')),
          st === 'done' && p.recap ? h('ul', { class: 'nb-recap' }, p.recap.map((r) => h('li', null, r))) : null));
    });
    const planKeys = pack.places.flatMap((p) => p.steps.filter((s) => s.t === 'plan').flatMap((s) => s.fields)).reduce((a, f) => { if (!a.find((x) => x.id === f.id)) a.push(f); return a; }, []);
    const planBox = Object.keys(S.plan).length ? h('div', { class: 'nb-plan' }, h('h3', null, 'خطتي لموقعي'),
      planKeys.filter((f) => S.plan[f.id] && S.plan[f.id].length).map((f) => h('div', { class: 'nb-pl' }, h('b', null, f.label.replace(/[؟:]$/, '') + ': '), Array.isArray(S.plan[f.id]) ? S.plan[f.id].join('، ') : S.plan[f.id]))) : null;
    openPanel('دفتر المعلومات', h('div', { class: 'nb' }, h('p', { class: 'nb-intro' }, 'هنا ما اكتشفته في رحلتك: ' + MK.doneCount() + ' من ' + pack.places.length + ' أماكن مكتملة.'), rows, planBox));
  };

  ui.openHelp = function () {
    openPanel('كيف ألعب؟', h('div', { class: 'help' },
      h('ul', null,
        h('li', null, h('b', null, 'المشي: '), 'مفاتيح الأسهم أو WASD، أو عصا التحكم على الشاشة اللمسية.'),
        h('li', null, h('b', null, 'الجري: '), 'اضغط Shift باستمرار، أو زر «جري» على الشاشة اللمسية.'),
        h('li', null, h('b', null, 'النظر حولك: '), 'اسحب بالفأرة أو بإصبعك على المشهد. العجلة تقرّب وتبعّد.'),
        h('li', null, h('b', null, 'التعلّم: '), 'اقترب من الشخصية التعليمية حتى يظهر زر «اضغط E للتعلّم»، ثم اضغط E أو المس الزر لفتح شرح الجزء مباشرة. وعند جمع عنصر مضيء اقرأ المعلومة ثم اضغط «التالي» للمتابعة.'),
        h('li', null, h('b', null, 'السهم الأصفر: '), 'يشير إلى أقرب مكان تعليمي مفتوح لم تنهِه. يمكنك أن تتجول بحرية كما تشاء.'),
        h('li', null, h('b', null, 'الحفظ: '), 'يُحفظ تقدمك تلقائيًا، وتستطيع العودة وإكمال اللعب في أي وقت.'))));
  };

  ui.openSettings = function (hooks) {
    const S = MK.state.settings;
    const row = (label, ctrl) => h('div', { class: 'set-row' }, h('span', null, label), ctrl);
    const tog = (key, cb) => { const b = h('button', { type: 'button', class: 'switch' + (S[key] ? ' on' : ''), role: 'switch', 'aria-checked': S[key] ? 'true' : 'false', onclick: () => { S[key] = !S[key]; b.classList.toggle('on', S[key]); b.setAttribute('aria-checked', S[key] ? 'true' : 'false'); if (cb) cb(S[key]); MK.save(); } }, h('i')); return b; };
    const rate = h('input', { type: 'range', min: '0.7', max: '1.3', step: '0.1', value: S.rate || 1, id: 'rate', 'aria-label': 'سرعة القراءة' });
    rate.addEventListener('input', () => { S.rate = parseFloat(rate.value); MK.save(); });
    let confirmReset = false;
    const resetBtn = h('button', { type: 'button', class: 'btn danger sm' }, 'ابدأ الرحلة من جديد');
    resetBtn.onclick = () => {
      if (!confirmReset) { confirmReset = true; resetBtn.textContent = 'اضغط مرة أخرى لحذف تقدمك'; return; }
      ui.closePanel(); if (hooks && hooks.reset) hooks.reset();
    };
    openPanel('الإعدادات', h('div', { class: 'settings' },
      row('القراءة الصوتية للحوارات', tog('voice', () => { MK.voice.stop(); ui.voiceNote(); })),
      row('سرعة القراءة', rate),
      row('الظلال (أجمل، لكنها أثقل على الأجهزة الضعيفة)', tog('shadows', (v) => { if (hooks && hooks.shadows) hooks.shadows(v); })),
      h('div', { class: 'set-row' }, resetBtn)));
  };

  /* ---------- شاشة البداية ---------- */
  ui.showStart = function (o) {
    panelOpen = true;
    const pack = MK.pack;
    const nameIn = h('input', { id: 'pname', class: 'inp', type: 'text', maxlength: 18, placeholder: 'اكتب اسمك الأول', value: o.name || '', autocomplete: 'off' });
    let avatar = o.avatar || 'boy';
    const av = (k, label) => { const b = h('button', { type: 'button', class: 'avatar ' + k + (avatar === k ? ' sel' : ''), 'aria-pressed': avatar === k ? 'true' : 'false', onclick: () => { avatar = k; avs.forEach((x) => { const on = x.dataset.k === k; x.classList.toggle('sel', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); } }, h('span', { class: 'face' }), h('span', null, label)); b.dataset.k = k; return b; };
    const avs = [av('boy', 'ولد'), av('girl', 'بنت')];
    const lessonSel = MK.packIds.length > 1 ? h('select', { id: 'lessonSel', class: 'inp', onchange: (e) => o.onLesson && o.onLesson(e.target.value) }, MK.packIds.map((id) => h('option', { value: id, selected: id === pack.id }, MK.packs[id].title))) : null;
    const go = (fresh) => {
      const n = nameIn.value.trim();
      if (n.length < 2) { nameIn.classList.add('shake', 'err'); nameIn.focus(); return; }
      panelOpen = false; el.panel.hidden = true; el.panel.innerHTML = '';
      o.onStart({ name: n, avatar, fresh });
    };
    el.panel.innerHTML = '';
    el.panel.append(h('div', { class: 'start' },
      h('div', { class: 'logo' }, h('span', { class: 'logo-mark', html: ICONS.star }), h('h1', null, 'مدينة المعرفة')),
      h('p', { class: 'tag' }, 'مدينة مفتوحة تستكشفها مشيًا وجريًا، وتتعلم فيها بالتجربة'),
      h('div', { class: 'lesson' }, h('div', { class: 'l-meta' }, pack.subject + ' · ' + pack.grade + ' · ' + pack.term), h('div', { class: 'l-title' }, pack.title), lessonSel),
      h('label', { class: 'f-label', for: 'pname' }, 'اسمك'), nameIn,
      h('div', { class: 'avs' }, avs),
      h('div', { class: 'start-actions' },
        o.hasSave ? h('button', { class: 'btn primary', type: 'button', onclick: () => go(false) }, 'أكمل الرحلة') : h('button', { class: 'btn primary', type: 'button', onclick: () => go(true) }, 'ابدأ الرحلة'),
        o.hasSave ? h('button', { class: 'btn ghost', type: 'button', onclick: () => go(true) }, 'ابدأ من جديد') : null),
      h('p', { class: 'start-note' }, 'ستسمع الشخصيات بصوت عربي إن كان جهازك يدعمه. لا توجد موسيقى أو مؤثرات صوتية.')));
    el.panel.hidden = false;
    setTimeout(() => { try { nameIn.focus(); } catch (e) { /* تجاهل */ } }, 50);
    nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(!o.hasSave); });
  };

  /* ---------- الشهادة ---------- */
  ui.showFinale = function (hooks) {
    const f = MK.pack.finale || {}, S = MK.state;
    const total = S.stats.right + S.stats.wrong;
    const acc = total ? Math.round((S.stats.right / total) * 100) : 100;
    openPanel('', h('div', { class: 'cert' },
      h('div', { class: 'cert-stars' }, MK.pack.places.map(() => h('span', { class: 'star on', html: ICONS.star }))),
      h('h1', null, f.title || 'شهادة إنجاز'),
      h('p', { class: 'cert-name' }, S.name || 'صديقي'),
      h('p', null, f.text || ''),
      h('p', { class: 'cert-acc' }, 'أكملت ' + MK.pack.places.length + ' أماكن، ودقة إجاباتك ' + acc + '%'),
      f.ideas ? h('div', { class: 'cert-ideas' }, h('b', null, 'أفكار لمشاريعك القادمة'), h('ul', null, f.ideas.map((x) => h('li', null, x)))) : null,
      h('div', { class: 'start-actions' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => ui.closePanel() }, 'العودة إلى المدينة'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { ui.closePanel(); if (hooks && hooks.notebook) hooks.notebook(); } }, 'افتح دفتر المعلومات'))));
  };
})();
