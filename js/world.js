/* مدينة المعرفة – العالم ثلاثي الأبعاد: المشهد، الإضاءة، المدينة، الشخصيات */
(function () {
  'use strict';
  const MK = window.MK;
  const THREE = window.THREE;
  const W = (MK.world = {});
  const rnd = MK.rng(20261106);

  W.HALF = 128;
  W.solids = [];   // {x0,x1,z0,z1}
  W.rounds = [];   // {x,z,r}
  W.noProp = [];   // مناطق لا نضع فيها الأشجار والزينة {x,z,r}
  W.anims = [];    // دوال تُستدعى كل إطار (t, dt)
  W.blocks = [];

  /* ---------- المواد والمجسمات ---------- */
  const flatCache = {}, smoothCache = {};
  function M(color, o) {
    const key = color + (o ? JSON.stringify(o) : '');
    if (!flatCache[key]) {
      flatCache[key] = new THREE.MeshStandardMaterial(Object.assign(
        { color: new THREE.Color(color), roughness: 0.88, metalness: 0, flatShading: true }, o || {}));
    }
    return flatCache[key];
  }
  function MS(color, o) {
    const key = color + (o ? JSON.stringify(o) : '');
    if (!smoothCache[key]) {
      smoothCache[key] = new THREE.MeshStandardMaterial(Object.assign(
        { color: new THREE.Color(color), roughness: 0.75, metalness: 0 }, o || {}));
    }
    return smoothCache[key];
  }
  function glow(color, k) {
    return new THREE.MeshStandardMaterial({ color: new THREE.Color(color), emissive: new THREE.Color(color), emissiveIntensity: k || 0.9, roughness: 0.5 });
  }
  W.M = M; W.MS = MS; W.glow = glow;

  function mesh(geo, mat, parent, x, y, z, cast, recv) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = cast !== false;
    m.receiveShadow = recv !== false;
    if (parent) parent.add(m);
    return m;
  }
  const box = (w, h, d, c, p, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), M(c, o), p, x, y, z);
  const cyl = (rt, rb, h, c, p, x, y, z, seg, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), M(c, o), p, x, y, z);
  const sph = (r, c, p, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 12, 8), M(c, o), p, x, y, z);
  W.box = box; W.cyl = cyl; W.sph = sph; W.mesh = mesh;

  function gableGeo(w, h, d) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return g;
  }
  W.gableGeo = gableGeo;

  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    draw(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return { canvas: c, ctx, tex: t, redraw(fn) { fn(ctx, w, h); t.needsUpdate = true; } };
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  W.canvasTex = canvasTex; W.rr = rr;

  W.addSolid = function (x, z, hw, hd) { W.solids.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd }); };
  W.addRound = function (x, z, r) { W.rounds.push({ x, z, r }); };
  W.keepClear = function (x, z, r) { W.noProp.push({ x, z, r }); };
  function clearAt(x, z, r) {
    for (const n of W.noProp) { const dx = x - n.x, dz = z - n.z; if (dx * dx + dz * dz < (n.r + r) * (n.r + r)) return false; }
    return true;
  }
  W.clearAt = clearAt;

  /* ---------- التهيئة ---------- */
  W.init = function (canvas) {
    const small = Math.min(innerWidth, innerHeight) < 700 || 'ontouchstart' in window;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.6 : 2));
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.shadowMap.enabled = !!MK.state.settings.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    W.renderer = renderer;
    W.small = small;

    const scene = (W.scene = new THREE.Scene());
    scene.fog = new THREE.Fog(0xcdeaff, 110, 300);

    /* السماء */
    const sky = canvasTex(8, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#5db8ff'); g.addColorStop(0.55, '#a9dcff'); g.addColorStop(1, '#eaf7ff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    scene.background = sky.tex;

    const camera = (W.camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.3, 700));
    camera.position.set(0, 6, 30);

    scene.add(new THREE.HemisphereLight(0xcfeaff, 0xe7d9b6, 0.62));
    const sun = (W.sun = new THREE.DirectionalLight(0xfff0d2, 0.85));
    sun.position.set(40, 70, 25);
    sun.castShadow = true;
    const sz = small ? 1024 : 2048;
    sun.shadow.mapSize.set(sz, sz);
    const sc = sun.shadow.camera;
    sc.left = -52; sc.right = 52; sc.top = 52; sc.bottom = -52; sc.near = 10; sc.far = 220;
    sun.shadow.bias = -0.0006;
    scene.add(sun); scene.add(sun.target);

    buildGround(scene);
    buildCity(scene);
    buildClouds(scene);

    addEventListener('resize', W.resize);
    W.resize();
    return renderer;
  };

  W.resize = function () {
    if (!W.renderer) return;
    W.renderer.setSize(innerWidth, innerHeight, false);
    W.camera.aspect = innerWidth / innerHeight;
    W.camera.updateProjectionMatrix();
  };
  W.setShadows = function (on) {
    if (!W.renderer) return;
    W.renderer.shadowMap.enabled = !!on;
    W.scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => (m.needsUpdate = true)); } });
  };

  /* ---------- الأرض والطرق ---------- */
  const ROADS = [-60, 0, 60];
  const ROAD_W = 12;
  const BX = [[-128, -66], [-54, -6], [6, 54], [66, 128]];
  W.BX = BX;

  function buildGround(scene) {
    const grassTex = canvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#8fd16e'; ctx.fillRect(0, 0, w, h);
      const r = MK.rng(7);
      for (let i = 0; i < 700; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(120,190,90,.35)' : 'rgba(170,225,120,.35)';
        ctx.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5);
      }
    });
    grassTex.tex.wrapS = grassTex.tex.wrapT = THREE.RepeatWrapping;
    grassTex.tex.repeat.set(70, 70);
    const ground = mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: grassTex.tex, roughness: 1 }), scene, 0, -0.02, 0, false, true);
    ground.rotation.x = -Math.PI / 2;

    const asphalt = M('#4a5562', { flatShading: false, roughness: 0.95 });
    const H = W.HALF;
    ROADS.forEach((c) => {
      const a = mesh(new THREE.PlaneGeometry(ROAD_W, H * 2 + 6), asphalt, scene, c, 0.03, 0, false, true); a.rotation.x = -Math.PI / 2;
      const b = mesh(new THREE.PlaneGeometry(H * 2 + 6, ROAD_W), asphalt, scene, 0, 0.032, c, false, true); b.rotation.x = -Math.PI / 2;
    });
    /* خطوط الطريق المتقطعة */
    const dashGeo = new THREE.PlaneGeometry(0.35, 3);
    const dashes = [];
    ROADS.forEach((c) => {
      for (let t = -H + 3; t < H; t += 7) {
        const nearX = ROADS.some((r) => Math.abs(t - r) < 9);
        if (nearX) continue;
        dashes.push([c, t, 0]);
        dashes.push([t, c, Math.PI / 2]);
      }
    });
    const dm = new THREE.InstancedMesh(dashGeo, new THREE.MeshBasicMaterial({ color: 0xf6e7a1 }), dashes.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    dashes.forEach((d, i) => {
      e.set(-Math.PI / 2, 0, d[2], 'YXZ'); q.setFromEuler(e);
      p.set(d[0], 0.05, d[1]); m4.compose(p, q, s); dm.setMatrixAt(i, m4);
    });
    scene.add(dm);
    /* ممرات المشاة عند الميدان */
    const zebra = [];
    [[0, 11, 0], [0, -11, 0], [11, 0, Math.PI / 2], [-11, 0, Math.PI / 2]].forEach(([x, z, r]) => {
      for (let i = -2.5; i <= 2.5; i++) zebra.push([x + (r ? 0 : i * 1.7), z + (r ? i * 1.7 : 0), r]);
    });
    const zm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 3.2), new THREE.MeshBasicMaterial({ color: 0xffffff }), zebra.length);
    zebra.forEach((d, i) => {
      e.set(-Math.PI / 2, 0, d[2], 'YXZ'); q.setFromEuler(e);
      p.set(d[0], 0.055, d[1]); m4.compose(p, q, s); zm.setMatrixAt(i, m4);
    });
    scene.add(zm);

    /* قواعد الأحياء (الأرصفة) */
    for (let ix = 0; ix < 4; ix++) {
      for (let iz = 0; iz < 4; iz++) {
        const [x0, x1] = BX[ix], [z0, z1] = BX[iz];
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const blk = { ix, iz, x0, x1, z0, z1, cx, cz, kind: 'filler' };
        W.blocks.push(blk);
      }
    }
  }

  /* ---------- نسيج واجهات المباني ---------- */
  const facadeCache = {};
  function facade(color) {
    if (facadeCache[color]) return facadeCache[color];
    const t = canvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(0,0,0,.07)'; ctx.fillRect(0, h - 10, w, 10);
      for (let i = 0; i < 2; i++) {
        const x = 14 + i * 58;
        ctx.fillStyle = '#fff'; rr(ctx, x - 3, 18, 42, 62, 5); ctx.fill();
        const g = ctx.createLinearGradient(0, 22, 0, 76);
        g.addColorStop(0, '#9bd3f5'); g.addColorStop(1, '#5aa0cf');
        ctx.fillStyle = g; rr(ctx, x, 21, 36, 56, 3); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 4, 25, 8, 44);
        ctx.fillStyle = '#fff'; ctx.fillRect(x + 17, 21, 2, 56);
      }
    });
    t.tex.wrapS = t.tex.wrapT = THREE.RepeatWrapping;
    facadeCache[color] = t.tex;
    return t.tex;
  }
  function facadeBox(w, h, d, wall, roofColor, parent, x, y, z) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const ws = 7, hs = 4.2;
    for (let i = 0; i < 24; i++) {
      const face = Math.floor(i / 4);
      if (face === 0 || face === 1) uv.setXY(i, uv.getX(i) * (d / ws), uv.getY(i) * (h / hs));
      else if (face === 4 || face === 5) uv.setXY(i, uv.getX(i) * (w / ws), uv.getY(i) * (h / hs));
    }
    const side = new THREE.MeshStandardMaterial({ map: facade(wall), roughness: 0.9 });
    const roof = M(roofColor);
    const m = new THREE.Mesh(g, [side, side, roof, roof, side, side]);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  W.facadeBox = facadeBox;

  /* ---------- نسخ مجسمة (أشجار، أعمدة إنارة، ...) ---------- */
  function instanced(geo, mat, list, colors) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    list.forEach((it, i) => {
      e.set(0, it.ry || 0, 0); q.setFromEuler(e);
      s.set(it.sx || it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1);
      p.set(it.x, it.y, it.z);
      m4.compose(p, q, s); im.setMatrixAt(i, m4);
      if (colors) im.setColorAt(i, new THREE.Color(it.c || '#ffffff'));
    });
    im.castShadow = true; im.receiveShadow = true;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  }

  const trees = [], lamps = [], flowers = [], benches = [];
  W.addTree = function (x, z, s) {
    if (!clearAt(x, z, 1.4)) return;
    s = s || 0.85 + rnd() * 0.6;
    const hues = ['#4fbf6a', '#3fae5c', '#62c870', '#8acb52', '#2f9e6a'];
    trees.push({ x, z, s, c: hues[Math.floor(rnd() * hues.length)], ry: rnd() * 6 });
    W.addRound(x, z, 0.55 * s);
  };
  W.addLamp = function (x, z) { if (clearAt(x, z, 0.6)) { lamps.push({ x, z }); W.addRound(x, z, 0.3); } };
  W.addBench = function (x, z, ry) { if (clearAt(x, z, 1.6)) { benches.push({ x, z, ry: ry || 0 }); W.addRound(x, z, 1.0); } };
  W.addFlowers = function (x, z, n, r) {
    const cols = ['#ff6b8a', '#ffd23f', '#ffffff', '#b085ff', '#ff9d4d'];
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r;
      flowers.push({ x: x + Math.cos(a) * d, y: 0.28, z: z + Math.sin(a) * d, c: cols[Math.floor(rnd() * cols.length)], s: 0.7 + rnd() * 0.6 });
    }
  };

  function flushProps(scene) {
    if (trees.length) {
      const trunk = instanced(new THREE.CylinderGeometry(0.16, 0.22, 1.6, 6), M('#8b5a3c'), trees.map((t) => ({ x: t.x, y: 0.8 * t.s, z: t.z, s: t.s })));
      scene.add(trunk);
      const c1 = instanced(new THREE.IcosahedronGeometry(1.25, 0), M('#ffffff'), trees.map((t) => ({ x: t.x, y: 2.5 * t.s, z: t.z, s: t.s, c: t.c, ry: t.ry })), true);
      const c2 = instanced(new THREE.IcosahedronGeometry(0.85, 0), M('#ffffff'), trees.map((t) => ({ x: t.x + 0.25 * t.s, y: 3.4 * t.s, z: t.z - 0.15 * t.s, s: t.s, c: t.c, ry: t.ry + 1 })), true);
      scene.add(c1); scene.add(c2);
    }
    if (lamps.length) {
      scene.add(instanced(new THREE.CylinderGeometry(0.09, 0.12, 4.4, 6), M('#46505e'), lamps.map((l) => ({ x: l.x, y: 2.2, z: l.z }))));
      const head = instanced(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffe9a0, emissiveIntensity: 0.55 }), lamps.map((l) => ({ x: l.x, y: 4.55, z: l.z })));
      head.castShadow = false; scene.add(head);
    }
    if (benches.length) {
      scene.add(instanced(new THREE.BoxGeometry(2.2, 0.16, 0.7), M('#a9794f'), benches.map((b) => ({ x: b.x, y: 0.62, z: b.z, ry: b.ry }))));
      scene.add(instanced(new THREE.BoxGeometry(2.2, 0.55, 0.12), M('#8d6340'), benches.map((b) => ({ x: b.x + Math.sin(b.ry) * 0.3, y: 1.0, z: b.z + Math.cos(b.ry) * 0.3 - (b.ry ? 0 : 0.0), ry: b.ry }))));
      scene.add(instanced(new THREE.BoxGeometry(0.14, 0.6, 0.6), M('#59616d'), benches.flatMap((b) => {
        const cx = Math.cos(b.ry), sx = Math.sin(b.ry);
        return [{ x: b.x + cx * 0.9, y: 0.3, z: b.z - sx * 0.9, ry: b.ry }, { x: b.x - cx * 0.9, y: 0.3, z: b.z + sx * 0.9, ry: b.ry }];
      })));
    }
    if (flowers.length) {
      const f = instanced(new THREE.IcosahedronGeometry(0.16, 0), M('#ffffff'), flowers.map((q) => ({ x: q.x, y: q.y, z: q.z, s: q.s, c: q.c })), true);
      f.castShadow = false; scene.add(f);
    }
  }

  /* ---------- المدينة ---------- */
  function buildCity(scene) {
    const H = W.HALF;
    const pave = M('#e9e4d8', { flatShading: false, roughness: 1 });
    const curb = M('#cfc8b8', { flatShading: false });
    const grassM = M('#7fcb63', { flatShading: false, roughness: 1 });

    /* أي الأحياء تحوي مكانًا تعليميًا؟ */
    const placeBlocks = new Set();
    MK.pack.places.forEach((p) => {
      const b = W.blocks.find((q) => p.pos[0] >= q.x0 && p.pos[0] <= q.x1 && p.pos[1] >= q.z0 && p.pos[1] <= q.z1);
      if (b) { b.kind = 'place'; placeBlocks.add(b); }
    });
    /* الحي الذي يحتوي الميدان هو تقاطع الطرق: لا حاجة له */
    const parkChoice = W.blocks.find((b) => b.kind === 'filler' && b.cx < 0 && b.cz > 0 && b.cz < 60);
    if (parkChoice) parkChoice.kind = 'park';

    W.blocks.forEach((b) => {
      const w = b.x1 - b.x0, d = b.z1 - b.z0;
      const base = mesh(new THREE.BoxGeometry(w - 1, 0.12, d - 1), b.kind === 'park' ? grassM : pave, scene, b.cx, 0.06, b.cz, false, true);
      mesh(new THREE.BoxGeometry(w, 0.1, d), curb, scene, b.cx, 0.05, b.cz, false, true).position.y = 0.04;
      base.position.y = 0.07;
    });

    /* الأماكن التعليمية تُبنى لاحقًا في places.js، هنا نجهّز مناطق الحماية */
    MK.pack.places.forEach((p) => W.keepClear(p.pos[0], p.pos[1], 15));

    W.blocks.forEach((b) => {
      if (b.kind === 'filler') fillerBlock(scene, b);
      else if (b.kind === 'park') parkBlock(scene, b);
      perimeterProps(b);
    });

    /* حدود المدينة: صفّ أشجار كثيف */
    for (let t = -H; t <= H; t += 6) {
      [[t, -H + 1], [t, H - 1], [-H + 1, t], [H - 1, t]].forEach(([x, z]) => {
        W.addTree(x + (rnd() - 0.5) * 2, z + (rnd() - 0.5) * 2, 1.2 + rnd() * 0.6);
      });
    }
    /* أشجار خلف السور لتغطية الأفق */
    for (let t = -H - 14; t <= H + 14; t += 9) {
      [[t, -H - 12], [t, H + 12], [-H - 12, t], [H + 12, t]].forEach(([x, z]) => {
        trees.push({ x, z, s: 1.6 + rnd() * 0.8, c: '#3fae5c', ry: rnd() * 6 });
      });
    }
    W.flushProps = () => flushProps(scene);
  }

  function perimeterProps(b) {
    /* أشجار وأعمدة إنارة ومقاعد على حواف الحي */
    const inset = 1.7;
    const x0 = Math.max(b.x0, -W.HALF) + inset, x1 = Math.min(b.x1, W.HALF) - inset;
    const z0 = Math.max(b.z0, -W.HALF) + inset, z1 = Math.min(b.z1, W.HALF) - inset;
    let k = 0;
    for (let x = x0 + 4; x < x1 - 2; x += 11, k++) {
      if (Math.abs(x) > W.HALF - 4) continue;
      W.addTree(x + (rnd() - 0.5), z0, 0.9 + rnd() * 0.3);
      if (k % 2 === 0) W.addLamp(x + 5, z0 + 0.2);
      W.addTree(x + (rnd() - 0.5), z1, 0.9 + rnd() * 0.3);
      if (k % 2 === 1) W.addLamp(x + 5, z1 - 0.2);
    }
    k = 0;
    for (let z = z0 + 4; z < z1 - 2; z += 11, k++) {
      if (Math.abs(z) > W.HALF - 4) continue;
      W.addTree(x0, z + (rnd() - 0.5), 0.9 + rnd() * 0.3);
      if (k % 2 === 1) W.addLamp(x0 + 0.2, z + 5);
      W.addTree(x1, z + (rnd() - 0.5), 0.9 + rnd() * 0.3);
      if (k % 2 === 0) W.addLamp(x1 - 0.2, z + 5);
    }
  }

  /* بناء مبانٍ عادية في حي */
  const WALLS = ['#f6d7b0', '#cfe8f3', '#f3c6c6', '#d8e8c5', '#ffe29a', '#d9cfee', '#f5e1c8'];
  const ROOFS = ['#c8644f', '#6c8ebf', '#8a6bbf', '#4f9a7a', '#d19a3a'];
  function fillerBlock(scene, b) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    const cols = w > 55 ? 3 : 2, rows = d > 55 ? 2 : 2;
    const lw = (w - 14) / cols, ld = (d - 14) / rows;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const cx = b.x0 + 7 + lw * (i + 0.5), cz = b.z0 + 7 + ld * (j + 0.5);
        if (Math.abs(cx) > W.HALF - 8 || Math.abs(cz) > W.HALF - 8) continue;
        if (!clearAt(cx, cz, 6)) continue;
        if (rnd() < 0.18) { /* ساحة صغيرة بدل مبنى */
          W.addFlowers(cx, cz, 18, 4); W.addTree(cx, cz, 1.2); continue;
        }
        const bw = Math.min(lw - 5, 8 + rnd() * 6), bd = Math.min(ld - 5, 7 + rnd() * 5);
        const bh = 6 + Math.floor(rnd() * 5) * 3;
        const wall = WALLS[Math.floor(rnd() * WALLS.length)];
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        facadeBox(bw, bh, bd, wall, '#d8d2c6', g, 0, bh / 2 + 0.1, 0);
        box(bw + 0.8, 0.5, bd + 0.8, ROOFS[Math.floor(rnd() * ROOFS.length)], g, 0, bh + 0.35, 0);
        box(1.6, 1.2, 1.6, '#9aa4ae', g, (rnd() - 0.5) * bw * 0.5, bh + 1.1, (rnd() - 0.5) * bd * 0.4);
        /* باب */
        const door = box(1.8, 2.6, 0.2, '#7a5a44', g, (rnd() - 0.5) * (bw - 4), 1.4, bd / 2 + 0.05);
        door.castShadow = false;
        /* مظلة متجر */
        if (rnd() < 0.5) box(bw * 0.7, 0.25, 1.6, ['#ff6b57', '#2fa36b', '#3da9fc', '#ffb02e'][Math.floor(rnd() * 4)], g, 0, 3.4, bd / 2 + 0.8);
        scene.add(g);
        W.addSolid(cx, cz, bw / 2 + 0.2, bd / 2 + 0.2);
      }
    }
    W.addFlowers(b.cx, b.cz, 0, 1);
  }

  function parkBlock(scene, b) {
    /* ممران متقاطعان وبركة وملعب أطفال */
    const pathM = M('#efe3c4', { flatShading: false });
    mesh(new THREE.BoxGeometry(b.x1 - b.x0 - 6, 0.04, 3.4), pathM, scene, b.cx, 0.14, b.cz, false, true);
    mesh(new THREE.BoxGeometry(3.4, 0.04, b.z1 - b.z0 - 6), pathM, scene, b.cx, 0.14, b.cz, false, true);
    const pond = cyl(8, 8, 0.12, '#59b8ee', scene, b.cx + 0, 0.16, b.cz, 28, { flatShading: false, roughness: 0.2 });
    pond.castShadow = false;
    cyl(8.6, 8.6, 0.2, '#cfc8b8', scene, b.cx, 0.1, b.cz, 28, { flatShading: false }).castShadow = false;
    W.addRound(b.cx, b.cz, 8.6);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      W.addTree(b.cx + Math.cos(a) * 14, b.cz + Math.sin(a) * 13, 1.2);
    }
    for (let i = 0; i < 5; i++) W.addFlowers(b.cx + Math.cos(i * 1.256) * 11, b.cz + Math.sin(i * 1.256) * 10, 26, 3);
    /* مراجيح */
    const sw = new THREE.Group();
    sw.position.set(b.cx + 22, 0, b.cz + 16);
    [-2.2, 2.2].forEach((x) => { const l = cyl(0.12, 0.12, 3.4, '#ef6a5a', sw, x, 1.6, 0, 6); l.rotation.z = x > 0 ? 0.2 : -0.2; });
    box(5.2, 0.16, 0.16, '#ef6a5a', sw, 0, 3.3, 0);
    const seats = [-1.1, 1.1].map((x) => {
      const g = new THREE.Group(); g.position.set(x, 3.3, 0);
      cyl(0.03, 0.03, 2.1, '#444', g, -0.4, -1, 0, 4); cyl(0.03, 0.03, 2.1, '#444', g, 0.4, -1, 0, 4);
      box(1, 0.12, 0.5, '#ffd23f', g, 0, -2.05, 0);
      sw.add(g); return g;
    });
    W.anims.push((t) => seats.forEach((g, i) => { g.rotation.x = Math.sin(t * 1.6 + i * 1.5) * 0.35; }));
    scene.add(sw);
    W.addSolid(sw.position.x, sw.position.z, 2.8, 0.5);
    /* زلاجة */
    const sl = new THREE.Group();
    sl.position.set(b.cx - 22, 0, b.cz - 16);
    box(2, 0.2, 2, '#3da9fc', sl, 0, 2.6, 0);
    [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([x, z]) => cyl(0.08, 0.08, 2.6, '#c9d3dd', sl, x, 1.3, z, 6));
    const ramp = box(1.6, 0.14, 4.4, '#ffd23f', sl, 0, 1.3, 3.0); ramp.rotation.x = 0.55;
    scene.add(sl);
    W.addSolid(sl.position.x, sl.position.z + 1.2, 1.4, 3.2);
    W.addBench(b.cx + 12, b.cz + 24, 0); W.addBench(b.cx - 12, b.cz - 24, Math.PI);
  }

  /* ---------- السحب ---------- */
  function buildClouds(scene) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false });
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Group();
      const n = 3 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(6 + rnd() * 5, 10, 8), mat);
        s.position.set(k * 8 - n * 4, rnd() * 3, rnd() * 4);
        s.scale.y = 0.55; c.add(s);
      }
      c.position.set(-200 + rnd() * 400, 85 + rnd() * 25, -200 + rnd() * 400);
      c.userData.v = 1.2 + rnd() * 1.4;
      g.add(c);
    }
    scene.add(g);
    W.anims.push((t, dt) => g.children.forEach((c) => { c.position.x += c.userData.v * dt; if (c.position.x > 230) c.position.x = -230; }));
  }

  /* ---------- الشخصيات ---------- */
  function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z || 0); parent.add(g); return g; }

  W.makeCharacter = function (look) {
    if (look.gender === 'robot') return makeRobot(look);
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    const skin = MS(look.skin || '#e6b48c');
    const topM = MS(look.top || '#3da9fc');
    const botM = MS(look.bottom || '#33415c');
    const dark = MS('#2b2330');
    const acc = look.accessory || [];

    const legL = pivot(body, -0.17, 0.8), legR = pivot(body, 0.17, 0.8);
    [legL, legR].forEach((l) => {
      mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.7, 10), botM, l, 0, -0.35, 0);
      mesh(new THREE.BoxGeometry(0.25, 0.14, 0.38), MS('#f4f4f4'), l, 0, -0.76, 0.05);
    });
    mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.8, 14), topM, body, 0, 1.2, 0);
    mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 8), skin, body, 0, 1.64, 0);
    const armL = pivot(body, -0.4, 1.5), armR = pivot(body, 0.4, 1.5);
    [armL, armR].forEach((a) => {
      mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.6, 8), topM, a, 0, -0.3, 0);
      mesh(new THREE.SphereGeometry(0.1, 10, 8), skin, a, 0, -0.66, 0);
    });

    const head = pivot(body, 0, 1.98);
    mesh(new THREE.SphereGeometry(0.37, 20, 16), skin, head, 0, 0, 0);
    [-0.14, 0.14].forEach((x) => {
      mesh(new THREE.SphereGeometry(0.05, 10, 8), dark, head, x, 0.02, 0.33, false);
      mesh(new THREE.SphereGeometry(0.017, 6, 6), MS('#fff'), head, x + 0.015, 0.045, 0.375, false);
      const brow = mesh(new THREE.BoxGeometry(0.11, 0.022, 0.02), dark, head, x, 0.12, 0.345, false); brow.rotation.z = x < 0 ? 0.12 : -0.12;
      const ch = mesh(new THREE.SphereGeometry(0.05, 8, 6), MS('#ff9a9a'), head, x * 1.45, -0.07, 0.31, false); ch.scale.set(1, 0.6, 0.3);
    });
    const sm = mesh(new THREE.TorusGeometry(0.075, 0.013, 6, 14, Math.PI), dark, head, 0, -0.08, 0.345, false); sm.rotation.z = Math.PI;
    mesh(new THREE.SphereGeometry(0.035, 6, 6), skin, head, 0, -0.03, 0.375, false);

    /* الشعر */
    const hairM = MS(look.hair || '#3b2418');
    const style = look.hairStyle || 'short';
    function cap(r, len, tilt, y, z) {
      const c = mesh(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI * len), hairM, head, 0, y || 0.02, z || -0.01, false);
      c.rotation.x = -(tilt || 0.5); return c;
    }
    if (style === 'short') { cap(0.395, 0.62, 0.5); }
    else if (style === 'ponytail') {
      cap(0.395, 0.62, 0.5);
      const t = mesh(new THREE.SphereGeometry(0.15, 10, 8), hairM, head, 0, -0.02, -0.4, false); t.scale.set(0.8, 1.5, 0.8);
      mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 10), MS('#ff6b57'), head, 0, 0.12, -0.38, false).rotation.x = Math.PI / 2;
    } else if (style === 'bob') {
      cap(0.4, 0.64, 0.5);
      [-0.31, 0.31].forEach((x) => { const s = mesh(new THREE.SphereGeometry(0.15, 10, 8), hairM, head, x, -0.12, -0.05, false); s.scale.set(0.8, 1.5, 1.1); });
      const bk = mesh(new THREE.SphereGeometry(0.3, 12, 8), hairM, head, 0, -0.08, -0.16, false); bk.scale.set(1, 1, 0.7);
    } else if (style === 'curly') {
      cap(0.39, 0.6, 0.45);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; mesh(new THREE.SphereGeometry(0.12, 8, 6), hairM, head, Math.cos(a) * 0.28, 0.27 + Math.sin(i) * 0.03, Math.sin(a) * 0.25 - 0.03, false); }
    } else if (style === 'hijab') {
      cap(0.435, 0.68, 0.45, 0.0, -0.02);
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.6, 18, 1, true, Math.PI * 0.45, Math.PI * 1.1), new THREE.MeshStandardMaterial({ color: new THREE.Color(look.hair || '#2e5e4e'), roughness: 0.8, side: THREE.DoubleSide }));
      drape.position.set(0, -0.3, -0.02); drape.castShadow = true; head.add(drape);
      [-1, 1].forEach((s) => { const f = mesh(new THREE.SphereGeometry(0.1, 8, 6), hairM, head, s * 0.33, 0.06, 0.12, false); f.scale.set(0.7, 1.7, 1); });
    } else if (style === 'beret') {
      cap(0.385, 0.5, 0.5);
      const b = mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.12, 14), MS('#c43d3d'), head, 0.06, 0.34, 0.0, false); b.rotation.z = -0.15;
      mesh(new THREE.SphereGeometry(0.035, 6, 6), MS('#c43d3d'), head, 0.08, 0.42, 0, false);
    } else if (style === 'cap') {
      cap(0.395, 0.6, 0.45);
      const cp = mesh(new THREE.SphereGeometry(0.4, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), MS('#f2c14e'), head, 0, 0.06, 0.0, false); cp.rotation.x = -0.2;
      mesh(new THREE.BoxGeometry(0.4, 0.04, 0.26), MS('#f2c14e'), head, 0, 0.17, 0.43, false);
    }

    /* إكسسوارات */
    if (acc.includes('glasses')) {
      [-0.14, 0.14].forEach((x) => mesh(new THREE.TorusGeometry(0.095, 0.014, 6, 14), MS('#33415c'), head, x, 0.025, 0.36, false));
      mesh(new THREE.BoxGeometry(0.08, 0.014, 0.014), MS('#33415c'), head, 0, 0.04, 0.37, false);
    }
    if (acc.includes('mustache')) mesh(new THREE.BoxGeometry(0.22, 0.045, 0.05), hairM, head, 0, -0.035, 0.37, false);
    if (acc.includes('labcoat')) {
      const lc = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.43, 1.0, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }));
      lc.position.set(0, 1.06, 0); lc.castShadow = true; body.add(lc);
      mesh(new THREE.BoxGeometry(0.1, 0.16, 0.04), MS('#2d9cdb'), body, 0.18, 1.35, 0.35, false);
    }
    if (acc.includes('apron')) { mesh(new THREE.BoxGeometry(0.5, 0.7, 0.05), MS('#f7e7c4'), body, 0, 1.02, 0.33, false); }
    if (acc.includes('tie')) { const t = mesh(new THREE.BoxGeometry(0.1, 0.38, 0.04), MS('#d9534f'), body, 0, 1.3, 0.335, false); t.rotation.x = -0.05; }
    if (acc.includes('backpack')) {
      mesh(new THREE.BoxGeometry(0.5, 0.62, 0.26), MS('#ffa94d'), body, 0, 1.25, -0.4);
      mesh(new THREE.BoxGeometry(0.36, 0.28, 0.08), MS('#f08c00'), body, 0, 1.12, -0.55, false);
    }
    if (acc.includes('camera')) { const c = pivot(armR, 0, -0.66); mesh(new THREE.BoxGeometry(0.3, 0.2, 0.18), MS('#2b2b33'), c, 0, -0.02, 0.1); mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10), MS('#8aa2b8'), c, 0, -0.02, 0.22).rotation.x = Math.PI / 2; }
    if (acc.includes('book')) { const c = pivot(armL, 0, -0.66); mesh(new THREE.BoxGeometry(0.34, 0.06, 0.26), MS('#d9534f'), c, 0, -0.04, 0.12); mesh(new THREE.BoxGeometry(0.3, 0.05, 0.22), MS('#ffffff'), c, 0.0, -0.01, 0.12); }

    root.scale.setScalar(0.86);
    return { root, body, legL, legR, armL, armR, head, robot: false, phase: Math.random() * 6 };
  };

  function makeRobot(look) {
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    const main = MS(look.top || '#7b5cff'), light = MS('#e8eef5'), dark = MS('#2b2f45');
    const legL = pivot(body, -0.2, 0.7), legR = pivot(body, 0.2, 0.7);
    [legL, legR].forEach((l) => {
      mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 10), light, l, 0, -0.25, 0);
      mesh(new THREE.BoxGeometry(0.28, 0.16, 0.42), main, l, 0, -0.55, 0.06);
    });
    mesh(new THREE.BoxGeometry(0.82, 0.8, 0.56), main, body, 0, 1.15, 0);
    mesh(new THREE.BoxGeometry(0.5, 0.36, 0.04), dark, body, 0, 1.2, 0.3, false);
    const lights = [0x6af0c8, 0xffd23f, 0xff6b8a].map((c, i) => mesh(new THREE.SphereGeometry(0.05, 8, 6), glow(c, 1), body, -0.14 + i * 0.14, 1.2, 0.33, false));
    W.anims.push((t) => lights.forEach((l, i) => { l.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 3 + i * 2); }));
    const armL = pivot(body, -0.52, 1.45), armR = pivot(body, 0.52, 1.45);
    [armL, armR].forEach((a) => {
      mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.58, 10), light, a, 0, -0.3, 0);
      mesh(new THREE.SphereGeometry(0.13, 10, 8), main, a, 0, -0.66, 0);
    });
    const head = pivot(body, 0, 1.95);
    mesh(new THREE.BoxGeometry(0.78, 0.6, 0.6), light, head, 0, 0, 0);
    mesh(new THREE.BoxGeometry(0.62, 0.42, 0.04), dark, head, 0, 0, 0.31, false);
    [-0.14, 0.14].forEach((x) => mesh(new THREE.BoxGeometry(0.1, 0.12, 0.02), glow(0x6af0f0, 1.2), head, x, 0.05, 0.335, false));
    const sm = mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 12, Math.PI), glow(0x6af0f0, 1.2), head, 0, -0.07, 0.335, false); sm.rotation.z = Math.PI;
    [-1, 1].forEach((s) => { const e = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), main, head, s * 0.44, 0, 0, false); e.rotation.z = Math.PI / 2; });
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), dark, head, 0, 0.5, 0);
    const bulb = mesh(new THREE.SphereGeometry(0.07, 8, 6), glow(0xff6b8a, 1), head, 0, 0.72, 0, false);
    W.anims.push((t) => { bulb.material.emissiveIntensity = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 4)); });
    root.scale.setScalar(0.92);
    return { root, body, legL, legR, armL, armR, head, robot: true, phase: Math.random() * 6 };
  }

  /* تحريك الشخصية: speed من 0 إلى 1 */
  W.animateChar = function (c, t, speed, wave, dt) {
    const sw = Math.sin(t * (6 + speed * 6) + c.phase) * 0.75 * speed;
    c.legL.rotation.x = sw; c.legR.rotation.x = -sw;
    c.armL.rotation.x = -sw * 0.9;
    if (wave) c.armR.rotation.z = -2.5 + Math.sin(t * 9) * 0.35;
    else { c.armR.rotation.z *= 0.8; c.armR.rotation.x = sw * 0.9; }
    c.body.position.y = Math.abs(Math.sin(t * (6 + speed * 6) + c.phase)) * 0.07 * speed + Math.sin(t * 1.6 + c.phase) * 0.012 * (1 - speed);
  };

  /* ---------- الأشخاص المارّة في المدينة ---------- */
  W.citizens = [];
  W.buildCitizens = function (scene) {
    const looks = [
      { gender: 'm', skin: '#e0a97f', hair: '#2a1c14', hairStyle: 'short', top: '#ffb02e', bottom: '#33415c' },
      { gender: 'f', skin: '#d9a47a', hair: '#2e5e4e', hairStyle: 'hijab', top: '#e84a9c', bottom: '#3b3b55' },
      { gender: 'm', skin: '#c88a5c', hair: '#222', hairStyle: 'curly', top: '#2fa36b', bottom: '#4a4a55' },
      { gender: 'f', skin: '#e6b48c', hair: '#5a3422', hairStyle: 'ponytail', top: '#3da9fc', bottom: '#2c4a7a' },
      { gender: 'f', skin: '#c68a5e', hair: '#6a2f4d', hairStyle: 'hijab', top: '#9b5cff', bottom: '#33415c' },
      { gender: 'm', skin: '#d6a176', hair: '#2d2420', hairStyle: 'cap', top: '#ef6a5a', bottom: '#33415c' }
    ];
    const free = W.blocks.filter((b) => b.kind !== 'park');
    for (let i = 0; i < 9; i++) {
      const b = free[Math.floor(rnd() * free.length)];
      const x0 = Math.max(b.x0, -W.HALF) + 4.4, x1 = Math.min(b.x1, W.HALF) - 4.4;
      const z0 = Math.max(b.z0, -W.HALF) + 4.4, z1 = Math.min(b.z1, W.HALF) - 4.4;
      const ch = W.makeCharacter(looks[i % looks.length]);
      scene.add(ch.root);
      W.citizens.push({ ch, path: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], seg: Math.floor(rnd() * 4), u: rnd(), speed: 1.2 + rnd() * 0.8, dir: rnd() < 0.5 ? 1 : -1 });
    }
  };
  W.updateCitizens = function (t, dt, px, pz) {
    W.citizens.forEach((c) => {
      const a = c.path[c.seg], b = c.path[(c.seg + 1) % 4];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      c.u += (c.speed * dt) / len;
      if (c.u >= 1) { c.u = 0; c.seg = (c.seg + 1) % 4; }
      const x = a[0] + (b[0] - a[0]) * c.u, z = a[1] + (b[1] - a[1]) * c.u;
      const near = Math.hypot(px - x, pz - z) < 7;
      c.ch.root.position.set(x, 0.1, z);
      const target = Math.atan2(near ? px - x : b[0] - a[0], near ? pz - z : b[1] - a[1]);
      let d = target - c.ch.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      c.ch.root.rotation.y += d * Math.min(1, dt * 6);
      W.animateChar(c.ch, t, near ? 0.15 : 0.5, near && ((t * 0.5) % 4 < 1.6), dt);
    });
  };
})();
