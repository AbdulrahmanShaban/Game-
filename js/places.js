/* مدينة المعرفة – الأماكن التعليمية: المباني، الشخصيات، والعناصر التي يجمعها اللاعب */
(function () {
  'use strict';
  const MK = window.MK;
  const THREE = window.THREE;
  const W = MK.world;
  const { box, cyl, sph, mesh, M, MS, glow } = W;
  const P = (MK.places3d = {});
  P.objs = {};
  P.signs = [];
  P.labels = [];

  const FONT = '"Baloo Bhaijaan 2","Tajawal","Segoe UI",Tahoma,sans-serif';
  const anim = (fn) => W.anims.push(fn);

  /* ---------- لافتات وأسماء ---------- */
  function drawSign(ctx, w, h, text, bg, fg) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg; W.rr(ctx, 0, 0, w, h, h * 0.22); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 6; W.rr(ctx, 9, 9, w - 18, h - 18, h * 0.17); ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    try { ctx.direction = 'rtl'; } catch (e) { /* قديم */ }
    let fs = h * 0.52;
    ctx.font = '800 ' + fs + 'px ' + FONT;
    while (ctx.measureText(text).width > w - 56 && fs > 18) { fs -= 4; ctx.font = '800 ' + fs + 'px ' + FONT; }
    ctx.fillText(text, w / 2, h / 2 + fs * 0.05);
  }
  function sign(g, text, w, h, x, y, z, bg, fg, ry) {
    const cw = 512, ch = Math.max(64, Math.round((512 * h) / w));
    const t = W.canvasTex(cw, ch, (ctx, a, b) => drawSign(ctx, a, b, text, bg || '#1f2a44', fg || '#fff'));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t.tex, transparent: true }));
    m.position.set(x, y, z); if (ry) m.rotation.y = ry;
    g.add(m);
    P.signs.push({ t, text, bg: bg || '#1f2a44', fg: fg || '#fff' });
    return m;
  }
  function drawLabel(ctx, w, h, name, role) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(20,24,48,.82)'; W.rr(ctx, 4, 4, w - 8, h - 8, 40); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    try { ctx.direction = 'rtl'; } catch (e) { /* قديم */ }
    ctx.fillStyle = '#fff'; ctx.font = '800 58px ' + FONT; ctx.fillText(name, w / 2, h * 0.38);
    ctx.fillStyle = '#ffd98a'; ctx.font = '600 34px ' + FONT; ctx.fillText(role, w / 2, h * 0.76);
  }
  function label(name, role) {
    const t = W.canvasTex(512, 170, (ctx, w, h) => drawLabel(ctx, w, h, name, role));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t.tex, transparent: true, depthWrite: false }));
    sp.scale.set(3.6, 1.2, 1);
    P.labels.push({ t, name, role });
    return sp;
  }
  P.redrawSigns = function () {
    P.signs.forEach((s) => s.t.redraw((ctx, w, h) => drawSign(ctx, w, h, s.text, s.bg, s.fg)));
    P.labels.forEach((s) => s.t.redraw((ctx, w, h) => drawLabel(ctx, w, h, s.name, s.role)));
  };

  /* ---------- مجسمات صغيرة مشتركة ---------- */
  function door(g, z, c, w) { box(w || 3, 3.8, 0.3, c || '#6b4b36', g, 0, 2.0, z); box(0.3, 0.3, 0.3, '#ffd23f', g, (w || 3) / 2 - 0.5, 2.0, z + 0.2); }
  function blink(m, speed, off) { anim((t) => { m.material.emissiveIntensity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * speed + (off || 0))); }); }
  function crate(g, x, z, s, c) { const b = box(s, s, s, c || '#c99a63', g, x, s / 2 + 0.1, z); b.rotation.y = x * 0.37; return b; }
  function starShape(r1, r2, n) {
    const s = new THREE.Shape();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? r2 : r1;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    s.closePath(); return s;
  }

  /* ---------- مباني الأماكن (الواجهة نحو +z) ---------- */
  const B = {};

  B.plaza = function (g, px, pz, c, pl) {
    cyl(14.5, 14.5, 0.16, '#d9cdb0', g, 0, 0.08, 0, 40, { flatShading: false }).castShadow = false;
    cyl(13, 13, 0.2, '#efe6cf', g, 0, 0.1, 0, 40, { flatShading: false }).castShadow = false;
    cyl(7.5, 7.5, 0.22, '#e2d6b8', g, 0, 0.11, 0, 36, { flatShading: false }).castShadow = false;
    cyl(4.6, 4.8, 0.9, '#b9c6d3', g, 0, 0.55, 0, 28);
    const water = cyl(4.0, 4.0, 0.1, '#59b8ee', g, 0, 1.02, 0, 28, { flatShading: false, roughness: 0.15 }); water.castShadow = false;
    cyl(0.7, 0.9, 2.6, '#b9c6d3', g, 0, 2.2, 0, 14);
    cyl(1.9, 1.2, 0.35, '#b9c6d3', g, 0, 3.4, 0, 18);
    const jet = mesh(new THREE.ConeGeometry(0.6, 2.2, 10), W.glow('#8fd8ff', 0.5), g, 0, 4.5, 0, false);
    anim((t) => { jet.scale.y = 0.85 + Math.sin(t * 3) * 0.18; jet.position.y = 4.5 + Math.sin(t * 3) * 0.1; });
    const drops = [];
    for (let i = 0; i < 8; i++) { const d = mesh(new THREE.SphereGeometry(0.16, 8, 6), W.glow('#bfe9ff', 0.4), g, 0, 3, 0, false); drops.push(d); }
    anim((t) => drops.forEach((d, i) => { const a = i / 8 * 6.28 + t * 0.6, u = (t * 0.9 + i * 0.37) % 1; d.position.set(Math.cos(a) * u * 3.2, 4.4 - u * u * 3.4 + 0.3, Math.sin(a) * u * 3.2); }));
    W.addRound(px, pz, 5.0);
    /* لوحة الترحيب */
    box(0.35, 4.2, 0.35, '#8b5a3c', g, -4.6, 2.1, -16); box(0.35, 4.2, 0.35, '#8b5a3c', g, 4.6, 2.1, -16);
    sign(g, pl.name, 9.6, 2.8, 0, 3.6, -16, c, '#ffffff');
    W.addSolid(px, pz - 16, 5, 0.5);
    [[-10, 6], [10, 6], [-10, -6], [10, -6]].forEach(([x, z]) => W.addBench(px + x, pz + z, Math.atan2(-x, -z)));
    W.addFlowers(px, pz, 40, 12);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.4; W.addLamp(px + Math.cos(a) * 13.6, pz + Math.sin(a) * 13.6); }
  };

  B.lab = function (g, px, pz, c, pl) {
    W.facadeBox(18, 9, 10, '#e3f2fb', '#c7dcea', g, 0, 4.6, 0);
    box(18.8, 0.5, 10.8, '#9ec3dc', g, 0, 9.3, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x7fd0ff, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.8 }));
    dome.position.set(-4, 9.5, 0); dome.castShadow = true; g.add(dome);
    sph(1.1, '#ffffff', g, -4, 10.6, 0, { emissive: new THREE.Color('#6af0f0'), emissiveIntensity: 0.5 });
    cyl(0.15, 0.15, 5, '#44505e', g, 5.5, 12, 0, 6);
    const bulb = mesh(new THREE.SphereGeometry(0.4, 10, 8), glow('#ff5d7a', 1), g, 5.5, 14.6, 0, false); blink(bulb, 4);
    door(g, 5.1, '#2d9cdb', 3.4);
    sign(g, pl.name, 11, 2.7, 0, 6.9, 5.2, c, '#fff');
    [[-6, 5.2], [6, 5.2]].forEach(([x, z]) => { box(2.6, 2.2, 0.2, '#1b2a4a', g, x, 3.4, z); const l = mesh(new THREE.BoxGeometry(2.0, 0.12, 0.05), glow('#6af0c8', 0.9), g, x, 3.4, z + 0.12, false); blink(l, 2, x); });
    cyl(1.3, 1.3, 5, '#57c4e6', g, -10.8, 2.6, -2, 16); cyl(1.3, 1.3, 5, '#57c4e6', g, 10.8, 2.6, -2, 16);
    W.addSolid(px, pz, 9.2, 5.2); W.addSolid(px - 10.8, pz - 2, 1.5, 1.5); W.addSolid(px + 10.8, pz - 2, 1.5, 1.5);
  };

  B.market = function (g, px, pz, c, pl) {
    W.facadeBox(24, 6, 6, '#fbe3c4', '#e0b07a', g, 0, 3.1, -3);
    box(24.8, 0.5, 6.8, c, g, 0, 6.4, -3);
    sign(g, pl.name, 11, 2.7, 0, 5.3, 0.15, c, '#fff');
    door(g, 0.1, '#7a5a44', 3);
    [-12, 12].forEach((x) => cyl(0.12, 0.12, 7.5, '#6b4b36', g, x, 3.7, 2, 6));
    const cols = ['#ff6b57', '#ffd23f', '#3da9fc', '#2fa36b', '#9b5cff'];
    for (let i = 0; i < 13; i++) {
      const u = i / 12, x = -12 + u * 24, y = 7.2 - Math.sin(u * Math.PI) * 1.1;
      const fl = mesh(new THREE.ConeGeometry(0.42, 0.9, 3), M(cols[i % 5]), g, x, y - 0.4, 2, false); fl.rotation.x = Math.PI;
    }
    crate(g, -14, -2, 1.6); crate(g, -14, 0.2, 1.3, '#d9a86a'); crate(g, 14, -2, 1.6, '#d9a86a'); crate(g, 14.1, 0.1, 1.2);
    W.addSolid(px, pz - 3, 12.2, 3.4); W.addSolid(px - 14, pz - 1, 1.2, 1.8); W.addSolid(px + 14, pz - 1, 1.2, 1.8);
  };

  B.workshop = function (g, px, pz, c, pl) {
    W.facadeBox(16, 7, 10, '#f6dcc4', '#d9b690', g, 0, 3.6, 0);
    const roofM = M('#c0653f');
    [-5.4, 0, 5.4].forEach((x) => { const r = new THREE.Mesh(W.gableGeo(5.4, 2.8, 10.6), roofM); r.position.set(x, 7.1, 0); r.castShadow = true; g.add(r); });
    door(g, 5.1, '#6b4b36', 3);
    sign(g, pl.name, 9.5, 2.5, 0, 5.8, 5.2, c, '#fff');
    /* لوحة المخطط */
    const bp = W.canvasTex(256, 170, (ctx, w, h) => {
      ctx.fillStyle = '#2b62b3'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(24, 24, 90, 70); ctx.strokeRect(130, 24, 100, 24); ctx.strokeRect(130, 60, 100, 34); ctx.strokeRect(24, 108, 206, 30);
    });
    box(0.2, 2.6, 0.2, '#6b4b36', g, -11.6, 1.3, 7.6); box(0.2, 2.6, 0.2, '#6b4b36', g, -6.4, 1.3, 7.6);
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.7), new THREE.MeshBasicMaterial({ map: bp.tex }));
    pb.position.set(-9, 3.3, 7.7); g.add(pb);
    box(5.9, 0.12, 0.3, '#6b4b36', g, -9, 1.4, 7.6);
    for (let i = 0; i < 5; i++) box(4, 0.22, 0.7, i % 2 ? '#d9a86a' : '#c99a63', g, 10.5, 0.3 + i * 0.22, 4 + (i % 2) * 0.1);
    crate(g, 11.5, 7, 1.5, '#d9a86a');
    W.addSolid(px, pz, 8.2, 5.2); W.addSolid(px - 9, pz + 7.6, 3, 0.4); W.addSolid(px + 10.5, pz + 4.3, 2.2, 0.8);
  };

  B.studio = function (g, px, pz, c, pl) {
    W.facadeBox(16, 8, 10, '#e6dcff', '#cbbdf2', g, 0, 4.1, 0);
    box(16.8, 0.5, 10.8, '#b6a3ee', g, 0, 8.3, 0);
    door(g, 5.1, '#4a3fa0', 3);
    sign(g, pl.name, 10, 2.6, 0, 6.3, 5.2, c, '#fff');
    const bub = new THREE.Group(); bub.position.set(0, 12.2, 0); g.add(bub);
    box(8, 4, 1, c, bub, 0, 0, 0);
    [-4, 4].forEach((x) => { const e = cyl(2, 2, 1, c, bub, x, 0, 0, 20); e.rotation.x = Math.PI / 2; });
    const tail = mesh(new THREE.ConeGeometry(1.1, 2, 4), M(c), bub, -3, -3, 0); tail.rotation.z = 0.5; tail.rotation.y = Math.PI / 4;
    const dots = [-1.8, 0, 1.8].map((x) => mesh(new THREE.SphereGeometry(0.45, 10, 8), glow('#ffffff', 0.9), bub, x, 0, 0.55, false));
    anim((t) => dots.forEach((d, i) => { d.position.y = Math.max(0, Math.sin(t * 4 - i * 0.9)) * 0.7; }));
    anim((t) => { bub.rotation.y = Math.sin(t * 0.5) * 0.25; });
    W.addSolid(px, pz, 8.2, 5.2);
  };

  B.design = function (g, px, pz, c, pl) {
    W.facadeBox(16, 8, 10, '#ffdcee', '#f3b9d6', g, 0, 4.1, 0);
    box(16.8, 0.5, 10.8, '#ee9cc4', g, 0, 8.3, 0);
    door(g, 5.1, '#8a2f62', 3);
    sign(g, pl.name, 9.5, 2.5, 0, 6.2, 5.2, c, '#fff');
    const pal = cyl(3.2, 3.2, 0.4, '#f7e3c0', g, -9.5, 5, 5.3, 24); pal.rotation.x = Math.PI / 2;
    ['#ff5d7a', '#ffd23f', '#3da9fc', '#2fa36b', '#9b5cff'].forEach((col, i) => {
      const a = i / 5 * 6.28; const d = mesh(new THREE.SphereGeometry(0.5, 10, 8), M(col), g, -9.5 + Math.cos(a) * 1.7, 5 + Math.sin(a) * 1.7, 5.6, false); d.scale.z = 0.4;
    });
    /* حامل لوحة الرسم */
    const e = new THREE.Group(); e.position.set(10.5, 0, 8); g.add(e);
    [-1, 1].forEach((s) => { const l = cyl(0.07, 0.07, 4.2, '#8b5a3c', e, s * 1.1, 2, 0, 6); l.rotation.z = -s * 0.1; });
    cyl(0.07, 0.07, 3.6, '#8b5a3c', e, 0, 1.8, -1.0, 6).rotation.x = 0.35;
    box(3, 2.2, 0.15, '#ffffff', e, 0, 2.7, 0.1);
    box(0.7, 2.0, 0.17, '#3da9fc', e, -0.9, 2.7, 0.12); box(0.7, 1.4, 0.17, '#ffd23f', e, 0, 2.4, 0.12); box(0.7, 1.7, 0.17, '#ff5d7a', e, 0.9, 2.55, 0.12);
    [['#ff5d7a', -12], ['#3da9fc', -13.3], ['#ffd23f', -11]].forEach(([col, x], i) => cyl(0.55, 0.5, 0.8, col, g, x, 0.5, 8 + (i % 2) * 0.8, 10));
    W.addSolid(px, pz, 8.2, 5.2); W.addSolid(px + 10.5, pz + 8, 1.8, 0.8);
  };

  B.pages = function (g, px, pz, c, pl) {
    W.facadeBox(16, 8, 10, '#d9f2e3', '#b6dcc6', g, 0, 4.1, 0);
    box(16.8, 0.5, 10.8, '#85c7a2', g, 0, 8.3, 0);
    door(g, 5.1, '#1f6b4b', 3);
    sign(g, pl.name, 9.5, 2.5, 0, 6.2, 5.2, c, '#fff');
    ['#2fa36b', '#3da9fc', '#ffb02e', '#ef6a5a', '#9b5cff'].forEach((col, i) => {
      const p = box(2.6, 4.2, 0.22, col, g, -5.6 + i * 2.8, 10.7 + (i % 2) * 0.3, 0); p.rotation.z = (i - 2) * 0.12;
      box(1.8, 0.14, 0.05, '#ffffff', p, 0, 1, 0.14, { }); box(1.8, 0.14, 0.05, '#ffffff', p, 0, 0.5, 0.14); box(1.2, 0.14, 0.05, '#ffffff', p, -0.3, 0, 0.14);
    });
    for (let i = 0; i < 4; i++) box(3.2 - i * 0.25, 0.5, 2.2, ['#ef6a5a', '#3da9fc', '#ffb02e', '#2fa36b'][i], g, 11, 0.35 + i * 0.5, 6, { });
    W.addSolid(px, pz, 8.2, 5.2); W.addSolid(px + 11, pz + 6, 1.8, 1.3);
  };

  B.gallery = function (g, px, pz, c, pl) {
    W.facadeBox(22, 8, 7, '#fff1ea', '#f0d8cc', g, 0, 4.1, -0.5);
    box(22.8, 0.5, 7.8, '#e6b8a9', g, 0, 8.3, -0.5);
    sign(g, pl.name, 10, 2.6, 0, 6.3, 3.1, c, '#fff');
    ['#2d9cdb', '#f2994a', '#27ae60', '#bb6bd9'].forEach((col, i) => {
      const x = -8.4 + i * 5.6;
      box(3.4, 2.8, 0.15, '#6b4b36', g, x, 3, 3.05); box(3.0, 2.4, 0.18, col, g, x, 3, 3.08);
    });
    W.addSolid(px, pz - 0.5, 11.2, 3.9);
  };

  B.safety = function (g, px, pz, c, pl) {
    W.facadeBox(16, 8, 10, '#d8e9fb', '#b3d0ee', g, 0, 4.1, 0);
    box(16.8, 0.5, 10.8, '#7fb0e0', g, 0, 8.3, 0);
    door(g, 5.1, '#1f4f8f', 3);
    sign(g, pl.name, 10.5, 2.6, 0, 6.3, 5.2, c, '#fff');
    const s = new THREE.Shape();
    s.moveTo(0, 3); s.quadraticCurveTo(2.4, 2.8, 2.6, 1.8); s.lineTo(2.6, -0.4); s.quadraticCurveTo(2.4, -2.2, 0, -3.2);
    s.quadraticCurveTo(-2.4, -2.2, -2.6, -0.4); s.lineTo(-2.6, 1.8); s.quadraticCurveTo(-2.4, 2.8, 0, 3);
    const sh = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false }), M(c)); sh.position.set(0, 12.6, -0.3); sh.castShadow = true; g.add(sh);
    const ck1 = box(0.45, 1.8, 0.2, '#ffffff', g, 0.6, 12.5, 0.5); ck1.rotation.z = -0.7;
    const ck2 = box(0.45, 1.0, 0.2, '#ffffff', g, -0.55, 12.0, 0.5); ck2.rotation.z = 0.7;
    /* قفل كبير */
    box(2.2, 1.8, 0.8, '#f2c94c', g, -10.5, 1.5, 3);
    const sk = mesh(new THREE.TorusGeometry(0.75, 0.2, 8, 16, Math.PI), M('#9aa4ae'), g, -10.5, 2.4, 3); sk.castShadow = true;
    /* حاجز وكشك */
    box(3, 3, 3, '#e8eef5', g, 10.5, 1.6, 5.5); box(3.2, 0.3, 3.2, '#d9534f', g, 10.5, 3.3, 5.5);
    box(1.2, 0.9, 0.1, '#7fd0ff', g, 10.5, 2, 7.05, { });
    for (let i = 0; i < 6; i++) box(0.9, 0.2, 0.2, i % 2 ? '#ffffff' : '#d9534f', g, 5.5 + i * 0.9, 1.2, 9);
    W.addSolid(px, pz, 8.2, 5.2); W.addSolid(px - 10.5, pz + 3, 1.3, 0.6); W.addSolid(px + 10.5, pz + 5.5, 1.7, 1.7);
  };

  B.tips = function (g, px, pz, c, pl) {
    W.facadeBox(16, 8, 10, '#fff2c4', '#f0dc92', g, 0, 4.1, 0);
    box(16.8, 0.5, 10.8, '#e7c64d', g, 0, 8.3, 0);
    door(g, 5.1, '#8a6a12', 3);
    sign(g, pl.name, 10, 2.6, 0, 6.3, 5.2, c, '#3a2f06');
    [[-6.5, 0.4], [-5.2, 0.8], [-3.9, 0.25]].forEach(([x, k], i) => {
      box(0.18, 3.6, 0.1, '#7b6a3a', g, x, 3.4, 5.1); const kn = cyl(0.36, 0.36, 0.22, ['#2d9cdb', '#e84a9c', '#27ae60'][i], g, x, 1.8 + k * 3, 5.2, 12); kn.rotation.x = Math.PI / 2;
    });
    const gear = new THREE.Group(); gear.position.set(0, 12, 0); g.add(gear);
    const tor = mesh(new THREE.TorusGeometry(2.1, 0.6, 8, 20), M('#f2994a'), gear, 0, 0, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; const t = box(0.9, 0.9, 1.2, '#f2994a', gear, Math.cos(a) * 2.9, Math.sin(a) * 2.9, 0); t.rotation.z = a; }
    anim((t) => { gear.rotation.z = t * 0.5; });
    W.addSolid(px, pz, 8.2, 5.2);
  };

  B.stage = function (g, px, pz, c, pl) {
    box(22, 1.3, 11, '#322c58', g, 0, 0.75, 0);
    box(10, 0.5, 2, '#4a4180', g, 0, 0.3, 6.6); box(10, 0.9, 1.2, '#4a4180', g, 0, 0.5, 6.0);
    const scr = W.canvasTex(512, 256, (ctx, w, h) => {
      const gr = ctx.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#5b3df0'); gr.addColorStop(1, '#e84a9c');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      try { ctx.direction = 'rtl'; } catch (e) { /* قديم */ }
      ctx.font = '800 64px ' + FONT; ctx.fillText('مدينة المعرفة', w / 2, h * 0.42); ctx.font = '600 34px ' + FONT; ctx.fillText('عرض الإنجازات', w / 2, h * 0.72);
    });
    P.stageScreen = scr;
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: scr.tex }));
    sm.position.set(0, 6.2, -4.6); g.add(sm); box(14.6, 7.6, 0.3, '#1b1840', g, 0, 6.2, -4.85);
    [-1, 1].forEach((s) => { box(2.4, 8, 1.6, '#c43d3d', g, s * 11.6, 4.8, -2.5); cyl(0.2, 0.2, 10, '#59616d', g, s * 9.2, 5.8, 4, 6); const sp = mesh(new THREE.ConeGeometry(0.8, 1.6, 10), glow('#fff4b0', 0.9), g, s * 9.2, 11, 4, false); sp.rotation.x = Math.PI; });
    sign(g, pl.name, 8, 2, 0, 11.5, -4.6, c, '#fff');
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(2, 0.9, 5), { depth: 0.5, bevelEnabled: false }), glow('#ffd23f', 0.7));
    star.position.set(0, 14.8, -4.6); g.add(star);
    anim((t) => { star.rotation.y = t * 1.1; });
    W.addSolid(px, pz, 11.2, 5.7);
  };

  /* ---------- العناصر التي يجمعها اللاعب ---------- */
  function ring(g, color) {
    const r = mesh(new THREE.TorusGeometry(1.35, 0.08, 8, 36), glow(color, 0.9), g, 0, 0.16, 0, false);
    r.rotation.x = Math.PI / 2; return r;
  }
  function beam(g, color, h) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, h, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
    b.position.y = h / 2; g.add(b); return b;
  }
  function previewTex(kind, color) {
    return W.canvasTex(256, 192, (ctx, w, h) => {
      ctx.fillStyle = '#fbfbff'; ctx.fillRect(0, 0, w, h);
      const cols = ['#2d9cdb', '#f2994a', '#27ae60', '#bb6bd9', '#ef6a5a', '#f2c94c'];
      if (kind === 'grid') { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = cols[(i * 3 + j) % 6]; ctx.fillRect(14 + i * 80, 12 + j * 56, 70, 48); } }
      else if (kind === 'slides') { ctx.fillStyle = color; ctx.fillRect(16, 14, w - 32, h - 56); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(80, 70, 22, 0, 6.3); ctx.fill(); ctx.fillRect(110, 90, 100, 24);
        for (let i = 0; i < 5; i++) { ctx.fillStyle = i === 1 ? color : '#c8ccd8'; ctx.beginPath(); ctx.arc(w / 2 - 40 + i * 20, h - 24, 6, 0, 6.3); ctx.fill(); }
        ctx.fillStyle = '#333'; ctx.fillRect(4, h / 2 - 14, 8, 28); ctx.fillRect(w - 12, h / 2 - 14, 8, 28); }
      else if (kind === 'masonry') { const hs = [[60, 80, 0], [90, 50, 1], [50, 100, 2], [70, 70, 3], [100, 60, 4], [60, 50, 5]]; const xs = [12, 12, 94, 94, 176, 176]; const ys = [12, 100, 12, 94, 12, 80];
        hs.forEach((q, i) => { ctx.fillStyle = cols[q[2]]; ctx.fillRect(xs[i], ys[i], 70, q[0] * 0.95); }); }
      else { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = cols[(i + j * 3) % 6]; ctx.fillRect(14 + i * 40, 14 + j * 30, 34, 24); }
        ctx.fillStyle = 'rgba(20,20,40,.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = color; ctx.fillRect(54, 22, 148, 110); ctx.fillStyle = '#fff'; ctx.fillRect(60, 28, 136, 98);
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(100, 66, 20, 0, 6.3); ctx.fill(); ctx.fillRect(130, 80, 56, 30); ctx.fillStyle = '#fff'; ctx.font = '700 22px sans-serif'; ctx.fillText('✕', 182, 44); }
    });
  }

  const ITEM = {};
  ITEM.orb = function (g, d) {
    const o = mesh(new THREE.SphereGeometry(0.75, 20, 14), glow(d.color, 1.0), g, 0, 1.9, 0, false);
    const halo = mesh(new THREE.SphereGeometry(1.15, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(d.color), transparent: true, opacity: 0.22, depthWrite: false }), g, 0, 1.9, 0, false);
    return { bob: [o, halo], spin: o, radius: 2.3, solid: null };
  };
  ITEM.capsule = function (g, d) {
    cyl(1.25, 1.4, 0.45, '#2d3a55', g, 0, 0.3, 0, 18);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.2, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.28, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    gl.position.y = 2.1; g.add(gl);
    cyl(1.0, 1.0, 0.2, '#2d3a55', g, 0, 3.75, 0, 18);
    const cap = new THREE.Group(); cap.position.y = 2.1; g.add(cap);
    cyl(0.4, 0.4, 1.0, d.color, cap, 0, 0, 0, 12, { emissive: new THREE.Color(d.color), emissiveIntensity: 0.7 });
    sph(0.4, d.color, cap, 0, 0.5, 0, { emissive: new THREE.Color(d.color), emissiveIntensity: 0.7 });
    sph(0.4, '#ffffff', cap, 0, -0.5, 0, { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.4 });
    return { bob: [cap], spin: cap, radius: 2.4, solid: null };
  };
  ITEM.lantern = function (g, d) {
    cyl(0.1, 0.14, 3.6, '#46505e', g, 0, 1.8, 0, 8);
    box(1.6, 0.12, 0.12, '#46505e', g, 0.55, 3.6, 0);
    const l = new THREE.Group(); l.position.set(1.15, 3.0, 0); g.add(l);
    box(0.9, 1.1, 0.9, d.color, l, 0, 0, 0, { emissive: new THREE.Color(d.color), emissiveIntensity: 0.85 });
    mesh(new THREE.ConeGeometry(0.75, 0.55, 4), M('#46505e'), l, 0, 0.8, 0, false).rotation.y = Math.PI / 4;
    return { bob: [], spin: null, glowObj: l, radius: 2.6, solid: null };
  };
  ITEM.stall = function (g, d) {
    box(4.2, 1.1, 1.8, '#a9794f', g, 0, 0.65, 0.2);
    [[-2, -0.6], [2, -0.6], [-2, 1.0], [2, 1.0]].forEach(([x, z]) => cyl(0.09, 0.09, 3.2, '#6b4b36', g, x, 1.7, z, 6));
    const st = W.canvasTex(128, 64, (ctx, w, h) => { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : d.color; ctx.fillRect(i * 16, 0, 16, h); } });
    st.tex.wrapS = THREE.RepeatWrapping;
    const can = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.2, 2.8), new THREE.MeshStandardMaterial({ map: st.tex, roughness: 0.9 }));
    can.position.set(0, 3.3, 0.2); can.castShadow = true; g.add(can);
    const f = mesh(new THREE.BoxGeometry(4.8, 0.45, 0.1), M(d.color), g, 0, 3.0, 1.55, false);
    sign(g, d.title, 4.2, 1.1, 0, 4.4, 0.2, d.color, '#ffffff');
    box(0.8, 0.5, 0.8, '#ffffff', g, -1.2, 1.45, 0.2); box(0.8, 0.5, 0.8, d.color, g, 0.1, 1.45, 0.2); sph(0.4, d.color, g, 1.3, 1.6, 0.2);
    return { bob: [], spin: null, radius: 3.8, solid: [2.4, 1.4] };
  };
  ITEM.frame = function (g, d) {
    box(0.25, 3.8, 0.25, '#6b4b36', g, -2.0, 1.9, 0); box(0.25, 3.8, 0.25, '#6b4b36', g, 2.0, 1.9, 0);
    box(4.6, 3.6, 0.3, '#f4e3c8', g, 0, 3.1, 0);
    const pv = previewTex(d.preview || 'grid', d.color);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 3.0), new THREE.MeshBasicMaterial({ map: pv.tex }));
    pl.position.set(0, 3.1, 0.18); g.add(pl);
    cyl(0.9, 1.0, 0.3, '#59616d', g, 0, 0.25, 1.4, 14);
    return { bob: [], spin: null, radius: 3.8, solid: [2.4, 0.5] };
  };

  function makeItem(def, shape, wx, wz, stepIdx) {
    const g = new THREE.Group();
    g.position.set(wx, 0.12, wz);
    const base = (ITEM[shape] || ITEM.orb)(g, def);
    const rg = ring(g, def.color);
    const bm = beam(g, def.color, shape === 'orb' || shape === 'capsule' ? 7 : 8.5);
    const it = { def, shape, stepIdx, group: g, x: wx, z: wz, radius: base.radius, base, ring: rg, beam: bm, got: false, vis: false, fade: 1, seed: Math.random() * 6 };
    if (base.solid) W.addSolid(wx, wz, base.solid[0], base.solid[1]);
    g.visible = false;
    return it;
  }
  P.setItemGot = function (it, got) {
    it.got = got;
    it.beam.visible = !got;
    it.ring.material.color.set(got ? '#2fbf71' : it.def.color);
    it.ring.material.emissive.set(got ? '#2fbf71' : it.def.color);
    if (got && it.shape !== 'stall' && it.shape !== 'frame') it.fade = 0.0001;
  };
  P.showItems = function (placeId, stepIdx) {
    const po = P.objs[placeId]; if (!po) return;
    po.items.forEach((it) => { const keep = it.got && (it.shape === 'stall' || it.shape === 'frame'); it.vis = it.stepIdx === stepIdx; it.group.visible = (it.vis && (!it.got || keep || it.fade > 0.05)) || keep; });
  };

  /* ---------- الشخصيات في الأماكن ---------- */
  const STATUS_COLOR = { open: null, done: '#2fbf71', locked: '#9aa3ad' };
  P.setStatus = function (placeId, st) {
    const po = P.objs[placeId]; if (!po) return;
    const col = STATUS_COLOR[st] || po.place.color;
    po.gem.material.color.set(col); po.gem.material.emissive.set(col);
    po.ring.material.color.set(col); po.ring.material.emissive.set(col);
    po.status = st;
    po.gem.visible = true;
  };

  /* ---------- البناء ---------- */
  P.build = function (scene) {
    MK.pack.places.forEach((pl) => {
      const px = pl.pos[0], pz = pl.pos[1];
      const g = new THREE.Group();
      g.position.set(px, 0.12, pz);
      scene.add(g);
      (B[pl.style] || B.lab)(g, px, pz, pl.color, pl);

      /* الشخصية + العلامة */
      const off = pl.npcOff || [0, 10];
      const nx = px + off[0], nz = pz + off[1];
      const ch = W.makeCharacter(pl.npc.look);
      ch.root.position.set(nx, 0.12, nz);
      scene.add(ch.root);
      const lb = label(pl.npc.name, pl.npc.role); lb.position.set(nx, 3.55, nz); scene.add(lb);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), glow(pl.color, 0.9)); gem.position.set(nx, 4.5, nz); scene.add(gem);
      const rg = mesh(new THREE.TorusGeometry(1.8, 0.09, 8, 40), glow(pl.color, 0.9), scene, nx, 0.2, nz, false); rg.rotation.x = Math.PI / 2;
      W.addRound(nx, nz, 0.7);

      const po = { place: pl, id: pl.id, group: g, npc: ch, npcX: nx, npcZ: nz, x: px, z: pz, gem, ring: rg, label: lb, items: [], status: 'open', talkR: 3.6 };
      pl.steps.forEach((st, si) => {
        if (st.t !== 'collect') return;
        st.items.forEach((d) => {
          const it = makeItem(d, st.shape || 'orb', px + d.off[0], pz + d.off[1], si);
          scene.add(it.group); po.items.push(it);
        });
      });
      P.objs[pl.id] = po;
      W.addFlowers(px + 13, pz + 9, 10, 2.4);
    });

    anim((t, dt) => {
      Object.keys(P.objs).forEach((id) => {
        const po = P.objs[id];
        po.gem.position.y = 4.5 + Math.sin(t * 2.2 + po.x) * 0.22; po.gem.rotation.y = t * 1.6;
        po.ring.scale.setScalar(1 + Math.sin(t * 2.4 + po.x) * 0.05);
        po.items.forEach((it) => {
          if (!it.group.visible) return;
          const b = it.base;
          if (it.got && it.fade > 0 && it.shape !== 'stall' && it.shape !== 'frame') {
            it.fade = Math.max(0, it.fade - dt * 2.2);
            const s = it.fade < 0.05 ? 0.0001 : it.fade;
            b.bob.forEach((o) => o.scale.setScalar(s));
            if (b.glowObj) b.glowObj.scale.setScalar(s);
            if (it.fade < 0.05 && it.shape === 'orb') it.group.visible = true;
          }
          b.bob.forEach((o, i) => { o.position.y = (it.shape === 'orb' ? 1.9 : 2.1) + Math.sin(t * 2 + it.seed + i) * 0.18; });
          if (b.spin) b.spin.rotation.y = t * 1.3 + it.seed;
          if (b.glowObj) b.glowObj.rotation.z = Math.sin(t * 1.5 + it.seed) * 0.12;
          it.ring.rotation.z = t * 0.6;
          it.beam.material.opacity = 0.16 + 0.08 * Math.sin(t * 3 + it.seed);
        });
      });
    });
  };

  /* حركة الشخصيات: تلتفت إلى اللاعب عند الاقتراب */
  P.update = function (t, dt, px, pz) {
    Object.keys(P.objs).forEach((id) => {
      const po = P.objs[id];
      const dx = px - po.npcX, dz = pz - po.npcZ, d = Math.hypot(dx, dz);
      const near = d < 11;
      const target = near ? Math.atan2(dx, dz) : 0;
      let a = target - po.npc.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
      po.npc.root.rotation.y += a * Math.min(1, dt * 5);
      W.animateChar(po.npc, t, 0, near && po.status === 'open' && ((t * 0.45) % 3 < 1.2), dt);
      po.label.visible = d < 60;
    });
  };
})();
