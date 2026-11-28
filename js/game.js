/* مدينة المعرفة – اللعبة: اللاعب، الكاميرا، الإدخال، حلقة التحديث، وسير التعلم */
(function () {
  'use strict';
  const MK = window.MK;
  const G = (MK.game = {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const LOOKS = {
    boy: { gender: 'm', skin: '#e0a97f', hair: '#2a1c14', hairStyle: 'short', top: '#3da9fc', bottom: '#33415c', accessory: ['backpack'] },
    girl: { gender: 'f', skin: '#e6b48c', hair: '#5a3422', hairStyle: 'ponytail', top: '#e84a9c', bottom: '#33415c', accessory: ['backpack'] }
  };
  const WALK = 4.4, RUN = 8.6, R = 0.5;

  const player = { x: 0, z: 24, vx: 0, vz: 0, ry: Math.PI, ch: null, moving: 0 };
  const cam = { yaw: 0, pitch: 0.42, dist: 9, tx: 0, ty: 1.6, tz: 24 };
  const keys = {};
  const joy = { x: 0, y: 0, id: null };
  let runHold = false;
  let started = false, last = 0, clock = 0, saveClock = 0;
  let THREE, W, P, ui;

  /* ---------- إظهار الأخطاء القاتلة ---------- */
  function fatal(msg) {
    const f = document.getElementById('fatal');
    if (f) { f.hidden = false; f.querySelector('p').textContent = msg; }
  }

  /* ---------- البدء ---------- */
  G.boot = async function () {
    ui = MK.ui; ui.init();
    if (!window.THREE) { fatal('تعذّر تحميل مكتبة الرسوم ثلاثية الأبعاد. تأكد من اتصالك بالإنترنت ثم أعد فتح الصفحة.'); return; }
    THREE = window.THREE; W = MK.world; P = MK.places3d;
    if (!MK.packIds.length) { fatal('لا توجد حزمة دروس محمّلة.'); return; }
    let want = null;
    try { want = localStorage.getItem('mk:lastLesson'); } catch (e) { want = null; }
    MK.setPack(MK.packs[want] ? want : MK.packIds[0]);
    MK.state = await MK.loadState(MK.pack);

    try {
      W.init(document.getElementById('gl'));
      P.build(W.scene);
      W.buildCitizens(W.scene);
      W.flushProps();
    } catch (e) {
      console.error(e);
      fatal('جهازك أو متصفحك لا يدعم الرسوم ثلاثية الأبعاد (WebGL). جرّب متصفحًا حديثًا مثل Chrome أو Safari.');
      return;
    }
    try {
      if (document.fonts && document.fonts.load) document.fonts.load('800 40px "Baloo Bhaijaan 2"').then(() => P.redrawSigns()).catch(() => {});
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => P.redrawSigns()).catch(() => {});
    } catch (e) { /* تجاهل */ }

    bindInput();
    document.getElementById('btnBook').onclick = () => { if (started && !ui.busy()) ui.openNotebook(); };
    document.getElementById('btnSet').onclick = () => { if (started && !ui.busy()) ui.openSettings({ reset: G.reset, shadows: (v) => W.setShadows(v) }); };
    document.getElementById('btnHelp').onclick = () => { if (!ui.busy()) ui.openHelp(); };

    last = performance.now();
    requestAnimationFrame(loop);

    const S = MK.state;
    const hasSave = !!(S.name && (S.pos || Object.keys(S.places).length));
    ui.showStart({
      name: S.name, avatar: S.avatar, hasSave,
      onLesson: (id) => { try { localStorage.setItem('mk:lastLesson', id); } catch (e) { /* تجاهل */ } location.reload(); },
      onStart: (o) => {
        if (o.fresh && hasSave) MK.resetState();
        MK.state.name = o.name; MK.state.avatar = o.avatar;
        MK.save(true);
        G.begin();
      }
    });
    setTimeout(() => ui.voiceNote(), 1200);
  };

  G.reset = function () {
    MK.resetState();
    MK.save(true);
    setTimeout(() => location.reload(), 150);
  };

  G.begin = function () {
    const S = MK.state;
    if (player.ch) W.scene.remove(player.ch.root);
    player.ch = W.makeCharacter(LOOKS[S.avatar] || LOOKS.boy);
    W.scene.add(player.ch.root);
    if (S.pos && isFinite(S.pos[0]) && isFinite(S.pos[1])) { player.x = S.pos[0]; player.z = S.pos[1]; }
    else { player.x = 0; player.z = 24; }
    player.ry = Math.PI; cam.yaw = 0;
    cam.tx = player.x; cam.tz = player.z;
    MK.pack.places.forEach(syncPlace);
    refreshAll();
    started = true;
    ui.voiceNote();
    resumePendingCollect();
    if (!S.places.p1 || !S.places.p1.visited) {
      ui.toast('اتبع السهم الأصفر في أعلى الشاشة إلى أول مكان تعليمي');
    } else ui.toast('أهلًا بعودتك يا ' + S.name + '!');
  };

  /* ---------- حالة الأماكن ---------- */
  function syncPlace(pl) {
    const ps = MK.ps(pl.id), po = P.objs[pl.id];
    pl.steps.forEach((st, si) => {
      if (st.t !== 'collect') return;
      po.items.filter((it) => it.stepIdx === si).forEach((it) => {
        const got = ps.step > si || (ps.step === si && ps.got.includes(it.def.id));
        P.setItemGot(it, got);
        if (got) it.fade = 0;
      });
    });
    const cur = pl.steps[ps.step];
    P.showItems(pl.id, cur && cur.t === 'collect' ? ps.step : -1);
    P.setStatus(pl.id, MK.status(pl));
  }
  function refreshAll() {
    MK.pack.places.forEach((pl) => P.setStatus(pl.id, MK.status(pl)));
    refreshHud();
  }
  function refreshHud() {
    ui.setHud(MK.doneCount(), MK.pack.places.length, objectiveText());
  }
  function objectiveText() {
    const S = MK.state, id = S.active;
    if (!id || MK.isDone(id)) return MK.doneCount() === 0 && !(S.places.p1 && S.places.p1.visited) ? 'تجوّل في المدينة واتبع السهم' : '';
    const pl = MK.placeById[id], ps = MK.ps(id), st = pl.steps[ps.step];
    if (st && st.t === 'collect') {
      const got = pl.steps[ps.step].items.filter((d) => ps.got.includes(d.id)).length;
      return (st.hint || 'اجمع العناصر') + ' (' + got + ' / ' + st.items.length + ')';
    }
    return ps.step > 0 ? 'عد إلى ' + pl.npc.name + ' لتكمل' : '';
  }
  const speaker = (pl) => ({ name: pl.npc.name, role: pl.npc.role, color: pl.color, voice: pl.npc.voice });

  /* ---------- الحديث وسير الخطوات ---------- */
  async function talk(id) {
    if (ui.busy()) return;
    const pl = MK.placeById[id], ps = MK.ps(id), sp = speaker(pl);
    ps.visited = true;
    const status = MK.status(pl);
    if (status === 'locked') {
      const miss = pl.requires.filter((r) => !MK.isDone(r)).map((r) => '«' + MK.placeById[r].name + '»');
      ui.toast('هذا المكان مغلق حاليًا. أكمل أولًا ' + miss.join(' و ') + ' ثم عُد إليه.', 'bad');
      return;
    }
    if (status === 'done') {
      await ui.openLessonContent(sp, ['ملخص ما تعلمناه:', ...pl.recap], pl.name + ' — مراجعة');
      return;
    }
    MK.state.active = id;
    const before = openSet();
    while (ps.step < pl.steps.length) {
      const st = pl.steps[ps.step];
      if (st.t === 'say') {
        await ui.openLessonContent(sp, st.lines, pl.name);
        // يظهر شرح الجزء كاملًا دفعة واحدة دون صفحات متتابعة أو زر «التالي».
        ps.step++; MK.save();
      } else if (st.t === 'collect') {
        P.showItems(id, ps.step);
        const left = st.items.filter((d) => !ps.got.includes(d.id)).length;
        refreshHud();
        if (left === st.items.length) ui.toast(st.hint || 'ابحث عن العناصر المضيئة');
        else await ui.say(sp, ['ما زال أمامك ' + left + ' من ' + st.items.length + '. ' + (st.hint || 'ابحث عن العناصر') + '.'], { last: 'حسنًا' });
        MK.save();
        return;
      } else {
        const ok = await ui.runStep(pl, st, sp);
        if (!ok) { MK.save(); refreshHud(); return; }
        ps.step++; MK.save();
      }
    }
    await finishPlace(pl, before);
  }
  const openSet = () => new Set(MK.pack.places.filter((p) => MK.status(p) === 'open').map((p) => p.id));

  async function finishPlace(pl, before) {
    const ps = MK.ps(pl.id), sp = speaker(pl);
    ps.done = true; ps.step = pl.steps.length;
    MK.save(true);
    refreshAll();
    P.showItems(pl.id, -1);
    const opened = MK.pack.places.filter((p) => MK.status(p) === 'open' && !before.has(p.id));
    ui.toast('أنهيت «' + pl.name + '»! ' + MK.doneCount() + ' من ' + MK.pack.places.length, 'good');
    await ui.openLessonContent(sp, ['أحسنت! أنهيت «' + pl.name + '».', 'ملخص ما تعلمناه:', ...pl.recap], pl.name + ' — اكتمل الجزء');
    if (MK.doneCount() === MK.pack.places.length) {
      MK.state.finished = true; MK.save(true);
      ui.showFinale({ notebook: () => ui.openNotebook() });
    } else if (opened.length) {
      ui.toast('فُتح مكان جديد: «' + opened.map((p) => p.name).join('» و«') + '». اتبع السهم.', 'good');
    }
  }

  /* ---------- جمع العناصر وشرحها مع تحكم الطالب ---------- */
  async function reviewCollectedItem(pl, itemDef) {
    const ps = MK.ps(pl.id);
    const sp = { name: itemDef.title, role: pl.name, color: itemDef.color, voice: pl.npc.voice };
    await ui.openCollectContent(sp, itemDef, pl.name);

    // لا يتقدم الطالب ولا تختفي نافذة الشرح إلا بعد ضغط «التالي».
    if (ps.pendingItem === itemDef.id) delete ps.pendingItem;

    const st = pl.steps[ps.step];
    if (st && st.t === 'collect') {
      const got = st.items.filter((d) => ps.got.includes(d.id)).length;
      if (got >= st.items.length) {
        ps.step++;
        P.showItems(pl.id, -1);
        ui.toast('أحسنت! جمعت كل العناصر. عد إلى ' + pl.npc.name + ' لمتابعة المهمة.', 'good');
      }
    }
    MK.save(true);
    refreshHud();
  }

  async function collect(pl, it) {
    const ps = MK.ps(pl.id), st = pl.steps[ps.step];
    if (!st || st.t !== 'collect' || ps.got.includes(it.def.id) || ps.pendingItem) return;

    ps.got.push(it.def.id);
    ps.pendingItem = it.def.id; // يحفظ العنصر الذي لم ينهِ الطالب قراءة شرحه بعد.
    P.setItemGot(it, true);
    MK.save(true);
    refreshHud();

    // الشرح يظل مفتوحًا بلا مؤقت، ولا يسمح بجمع عنصر آخر قبل اختيار «التالي».
    await reviewCollectedItem(pl, it.def);
  }

  function resumePendingCollect() {
    for (const pl of MK.pack.places) {
      const ps = MK.ps(pl.id);
      if (!ps.pendingItem) continue;
      const st = pl.steps[ps.step];
      const itemDef = st && st.t === 'collect' && st.items.find((d) => d.id === ps.pendingItem);
      if (itemDef) {
        reviewCollectedItem(pl, itemDef);
        return;
      }
      // حماية من حالة قديمة غير متوافقة: لا نغيّر التقدم، فقط ننظف مرجعًا غير صالح.
      delete ps.pendingItem;
      MK.save(true);
    }
  }

  /* ---------- الإدخال ---------- */
  function bindInput() {
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '');
    addEventListener('keydown', (e) => {
      if (typing(e)) return;
      keys[e.code] = true;
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      if (started && !ui.busy() && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space')) { const n = nearNpc(); if (n) talk(n.id); }
    });
    addEventListener('keyup', (e) => { keys[e.code] = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; runHold = false; });

    /* تدوير الكاميرا بالسحب */
    const cv = document.getElementById('gl');
    let drag = null;
    cv.addEventListener('pointerdown', (e) => { if (ui.busy()) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* تجاهل */ } });
    cv.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      cam.yaw -= (e.clientX - drag.x) * 0.0058; cam.pitch = clamp(cam.pitch + (e.clientY - drag.y) * 0.0045, 0.16, 1.3);
      drag.x = e.clientX; drag.y = e.clientY;
    });
    const end = (e) => { if (drag && drag.id === e.pointerId) drag = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * 0.9, 4.5, 15); }, { passive: false });

    /* عصا التحكم اللمسية */
    const touch = window.matchMedia && matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    const joyEl = document.getElementById('joy'), knob = document.getElementById('knob'), runBtn = document.getElementById('runBtn');
    document.body.classList.toggle('touch', !!touch);
    const setJoy = (e) => {
      const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width * 0.36;
      let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      joy.x = dx / max; joy.y = dy / max;
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    };
    joyEl.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (x) { /* تجاهل */ } setJoy(e); e.preventDefault(); });
    joyEl.addEventListener('pointermove', (e) => { if (joy.id === e.pointerId) setJoy(e); });
    const jend = (e) => { if (joy.id === e.pointerId) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
    joyEl.addEventListener('pointerup', jend); joyEl.addEventListener('pointercancel', jend);
    runBtn.addEventListener('pointerdown', (e) => { runHold = true; runBtn.classList.add('on'); try { runBtn.setPointerCapture(e.pointerId); } catch (x) { /* تجاهل */ } e.preventDefault(); });
    const rend = () => { runHold = false; runBtn.classList.remove('on'); };
    runBtn.addEventListener('pointerup', rend); runBtn.addEventListener('pointercancel', rend);
  }

  function nearNpc() {
    let best = null, bd = 1e9;
    MK.pack.places.forEach((pl) => {
      const po = P.objs[pl.id]; const d = Math.hypot(player.x - po.npcX, player.z - po.npcZ);
      if (d < po.talkR && d < bd) { bd = d; best = pl; }
    });
    return best;
  }

  /* ---------- التصادم ---------- */
  function resolve(nx, nz) {
    const lim = W.HALF - 2.5;
    nx = clamp(nx, -lim, lim); nz = clamp(nz, -lim, lim);
    for (let pass = 0; pass < 2; pass++) {
      for (const b of W.solids) {
        if (nx < b.x0 - R || nx > b.x1 + R || nz < b.z0 - R || nz > b.z1 + R) continue;
        const cx = clamp(nx, b.x0, b.x1), cz = clamp(nz, b.z0, b.z1);
        const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
        if (d2 < R * R) {
          if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (R - d) / d; nx += dx * k; nz += dz * k; }
          else {
            const l = nx - b.x0, r = b.x1 - nx, t = nz - b.z0, bt = b.z1 - nz, m = Math.min(l, r, t, bt);
            if (m === l) nx = b.x0 - R; else if (m === r) nx = b.x1 + R; else if (m === t) nz = b.z0 - R; else nz = b.z1 + R;
          }
        }
      }
      for (const c of W.rounds) {
        const dx = nx - c.x, dz = nz - c.z, rr = c.r + R;
        if (Math.abs(dx) > rr || Math.abs(dz) > rr) continue;
        const d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-8) { const d = Math.sqrt(d2), k = (rr - d) / d; nx += dx * k; nz += dz * k; }
      }
    }
    return [nx, nz];
  }
  const inSolid = (x, z, pad) => W.solids.some((b) => x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad);

  /* ---------- الحلقة ---------- */
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    try { frame(dt); } catch (e) { console.error(e); }
    W.renderer.render(W.scene, W.camera);
  }

  function frame(dt) {
    const t = clock;
    W.anims.forEach((fn) => fn(t, dt));

    if (!started) {
      /* خلفية شاشة البداية: دوران بطيء حول الميدان */
      const a = t * 0.12;
      W.camera.position.set(Math.sin(a) * 30, 12, 8 + Math.cos(a) * 30);
      W.camera.lookAt(0, 3, 4);
      W.updateCitizens(t, dt, 999, 999); P.update(t, dt, 999, 999);
      return;
    }

    /* الحركة */
    const busy = ui.busy();
    let fwd = 0, rgt = 0;
    if (!busy) {
      fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
      rgt = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
    }
    const mag = Math.min(1, Math.hypot(fwd, rgt));
    const run = (keys.ShiftLeft || keys.ShiftRight || runHold) && mag > 0.05;
    let tx = 0, tz = 0;
    if (mag > 0.05) {
      const l = Math.hypot(fwd, rgt), f = fwd / l, r = rgt / l;
      const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
      const dx = -sy * f + cy * r, dz = -cy * f - sy * r;
      const sp = (run ? RUN : WALK) * mag;
      tx = dx * sp; tz = dz * sp;
    }
    const k = Math.min(1, dt * 12);
    player.vx += (tx - player.vx) * k; player.vz += (tz - player.vz) * k;
    const sp = Math.hypot(player.vx, player.vz);
    if (sp > 0.02) {
      const [nx, nz] = resolve(player.x + player.vx * dt, player.z + player.vz * dt);
      player.x = nx; player.z = nz;
      let d = Math.atan2(player.vx, player.vz) - player.ry; d = Math.atan2(Math.sin(d), Math.cos(d));
      player.ry += d * Math.min(1, dt * 12);
    }
    player.ch.root.position.set(player.x, 0.12, player.z);
    player.ch.root.rotation.y = player.ry;
    W.animateChar(player.ch, t, clamp(sp / RUN, 0, 1), false, dt);

    /* الكاميرا */
    const kc = Math.min(1, dt * 8);
    cam.tx += (player.x - cam.tx) * kc; cam.tz += (player.z - cam.tz) * kc;
    let dist = cam.dist;
    for (let i = 0; i < 9; i++) {
      const d = dist * (1 - i * 0.09), cp = Math.cos(cam.pitch);
      const cx = cam.tx + Math.sin(cam.yaw) * cp * d, cz = cam.tz + Math.cos(cam.yaw) * cp * d, cyy = cam.ty + Math.sin(cam.pitch) * d;
      if (cyy > 9 || !inSolid(cx, cz, 0.6)) { dist = d; break; }
      dist = d;
    }
    const cp = Math.cos(cam.pitch);
    W.camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * dist, cam.ty + Math.sin(cam.pitch) * dist, cam.tz + Math.cos(cam.yaw) * cp * dist);
    W.camera.lookAt(cam.tx, cam.ty, cam.tz);
    W.sun.position.set(player.x + 40, 70, player.z + 25); W.sun.target.position.set(player.x, 0, player.z);
    W.sun.target.updateMatrixWorld();

    W.updateCitizens(t, dt, player.x, player.z);
    P.update(t, dt, player.x, player.z);

    if (busy) { ui.setPrompt(null); return; }

    /* اكتشاف الأماكن وجمع العناصر */
    MK.pack.places.forEach((pl) => {
      const po = P.objs[pl.id], ps = MK.ps(pl.id);
      if (!ps.visited && Math.hypot(player.x - po.x, player.z - po.z) < 18) {
        ps.visited = true; MK.save();
        ui.toast('اكتشفت مكانًا جديدًا: «' + pl.name + '»');
      }
      const st = pl.steps[ps.step];
      if (st && st.t === 'collect' && MK.status(pl) === 'open') {
        for (const it of po.items) {
          if (it.stepIdx !== ps.step || it.got || !it.group.visible) continue;
          if (Math.hypot(player.x - it.x, player.z - it.z) < it.radius) { collect(pl, it); break; }
        }
      }
    });

    /* زر الحديث */
    const n = nearNpc();
    if (n) ui.setPrompt(document.body.classList.contains('touch') ? 'المس للتعلّم مع ' + n.npc.name : 'اضغط E للتعلّم مع ' + n.npc.name, () => talk(n.id)); else ui.setPrompt(null);

    /* السهم: أقرب مكان مفتوح لم يُنهَ */
    let tgt = null, td = 1e9;
    MK.pack.places.forEach((pl) => {
      if (MK.status(pl) !== 'open') return;
      const po = P.objs[pl.id], d = Math.hypot(po.npcX - player.x, po.npcZ - player.z);
      if (d < td) { td = d; tgt = po; }
    });
    if (tgt && td > 5) {
      const dx = tgt.npcX - player.x, dz = tgt.npcZ - player.z;
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
      ui.setArrow(Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz), td);
    } else ui.setArrow(null);

    /* حفظ الموضع */
    saveClock += dt;
    if (saveClock > 3) { saveClock = 0; MK.state.pos = [Math.round(player.x * 10) / 10, Math.round(player.z * 10) / 10]; MK.save(); }
  }

  /* للاختبار */
  G._player = player; G._talk = talk; G._nearNpc = nearNpc; G._cam = cam;
})();
