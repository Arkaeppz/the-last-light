// render3d.js — the rendered scene layer for THE LAST LIGHT (v2).
// The three rooms and the cliff are real Three.js scenes: geometry,
// canvas-baked textures, shadowed lights and a lit-lens beam, rendered to
// an offscreen WebGL canvas and drawn under the game's own hotspot rings,
// dialogue and inventory. Myst used pre-rendered rooms; this game renders
// its rooms live, which is the same genre idea with the lights left on.
//
// Determinism is a feature here, exactly as in paint.js: every texture is
// baked from a seeded generator, and every moving part (the beam, the
// stove's flicker, Aldous's wave) is a function of the frame counter the
// game hands in. No Math.random, no Date.now anywhere in this file.
//
// If WebGL or the vendored three.min.js is unavailable, available() says
// so and main.js falls back to the painted renderer in paint.js — the
// game below this layer (hotspots, dialogue, inventory, puzzles) is the
// same either way.

// ---------------------------------------------------------------- setup

const Render3D = (function () {
  let renderer = null;
  let glCanvas = null;
  let ready = false;
  let failed = false;

  // One seeded generator for every baked texture (mulberry32, as paint.js).
  function rng32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rr(rng, lo, hi) { return lo + rng() * (hi - lo); }

  function available() {
    if (failed) return false;
    if (ready) return true;
    try {
      init();
      return ready;
    } catch (e) {
      failed = true;
      return false;
    }
  }

  function init() {
    if (typeof THREE === 'undefined') { failed = true; return; }
    glCanvas = document.createElement('canvas');
    glCanvas.width = 1280; glCanvas.height = 720;
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas, antialias: true, preserveDrawingBuffer: true
    });
    renderer.setSize(1280, 720, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    buildWorld();
    ready = true;
  }

  // ------------------------------------------------------- texture bake

  // A canvas texture from a painter callback. All painters are seeded.
  function bake(w, h, painter, seed) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    painter(g, w, h, rng32(seed));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function grain(g, rng, w, h, base, flecks, count, alpha) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < count; i++) {
      g.fillStyle = flecks[Math.floor(rng() * flecks.length) % flecks.length];
      g.globalAlpha = rr(rng, alpha * 0.4, alpha);
      const s = rr(rng, 3, 14);
      g.beginPath();
      g.ellipse(rng() * w, rng() * h, s, s * rr(rng, 0.3, 0.7), rng() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  const TEX = {};
  function buildTextures() {
    TEX.stone = bake(512, 512, (g, w, h, rng) => {
      grain(g, rng, w, h, '#6d5c4c', ['#5a4a3c', '#7d6c58', '#4e4034', '#86755f'], 900, 0.25);
      // Coursed stone blocks: rows with offset joints, dark mortar.
      g.strokeStyle = 'rgba(30,22,16,0.55)'; g.lineWidth = 3;
      const rows = 10;
      for (let rI = 0; rI <= rows; rI++) {
        const y = (h / rows) * rI;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        const off = (rI % 2) * (w / 8);
        for (let cI = 0; cI < 4; cI++) {
          const x = off + (w / 4) * cI;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h / rows); g.stroke();
        }
      }
    }, 4101);
    TEX.plaster = bake(512, 512, (g, w, h, rng) => {
      grain(g, rng, w, h, '#7a6a56', ['#6a5a48', '#87755e', '#5d4d3d'], 1100, 0.22);
    }, 4102);
    TEX.wood = bake(512, 512, (g, w, h, rng) => {
      g.fillStyle = '#5d4630'; g.fillRect(0, 0, w, h);
      const planks = 6;
      for (let p = 0; p < planks; p++) {
        const y0 = (h / planks) * p;
        g.fillStyle = ['#63492e', '#584027', '#6b4f33'][p % 3];
        g.fillRect(0, y0, w, h / planks - 2);
        // Grain streaks running the plank's length.
        for (let i = 0; i < 46; i++) {
          g.strokeStyle = rng() > 0.5 ? 'rgba(40,26,14,0.35)' : 'rgba(140,105,66,0.3)';
          g.lineWidth = rr(rng, 0.6, 1.8);
          const gy = y0 + rng() * (h / planks - 4);
          g.beginPath(); g.moveTo(0, gy);
          g.bezierCurveTo(w * 0.3, gy + rr(rng, -3, 3), w * 0.7, gy + rr(rng, -3, 3), w, gy);
          g.stroke();
        }
        g.fillStyle = 'rgba(15,9,5,0.8)'; g.fillRect(0, y0 + h / planks - 2, w, 2);
      }
    }, 4103);
    TEX.woodDark = bake(256, 256, (g, w, h, rng) => {
      grain(g, rng, w, h, '#3d2b1a', ['#332412', '#48341f', '#2a1c0e'], 500, 0.3);
      g.strokeStyle = 'rgba(18,11,5,0.5)';
      for (let i = 0; i < 22; i++) {
        g.lineWidth = rr(rng, 0.6, 1.6);
        const gy = rng() * h;
        g.beginPath(); g.moveTo(0, gy); g.lineTo(w, gy + rr(rng, -4, 4)); g.stroke();
      }
    }, 4104);
    TEX.pages = bake(256, 256, (g, w, h, rng) => {
      g.fillStyle = '#e9ddc0'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(74,58,40,0.75)'; g.lineWidth = 1.4;
      for (let i = 0; i < 11; i++) {
        const y = 34 + i * 19;
        g.beginPath(); g.moveTo(22, y); g.lineTo(22 + rr(rng, 150, 205), y); g.stroke();
      }
      g.fillStyle = '#8a2a1a';
      g.beginPath(); g.arc(196, 52, 13, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(196, 39); g.lineTo(196, 65); g.moveTo(183, 52); g.lineTo(209, 52); g.stroke();
    }, 4105);
    // The strait chart: coastline, soundings, the rocks marked in red.
    TEX.chart = bake(512, 384, (g, w, h, rng) => {
      g.fillStyle = '#e9ddc0'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#4a3a28'; g.lineWidth = 2;
      g.beginPath();
      g.moveTo(20, 300); g.bezierCurveTo(140, 210, 220, 260, 300, 150);
      g.bezierCurveTo(360, 80, 440, 130, 500, 60); g.stroke();
      g.strokeStyle = '#2e5a7a'; g.lineWidth = 1.4;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(30, 330 - i * 8); g.bezierCurveTo(160, 250 - i * 10, 300, 210 - i * 8, 490, 120 - i * 6);
        g.stroke();
      }
      g.fillStyle = '#2e5a7a'; g.font = 'bold 26px Georgia, serif'; g.textAlign = 'center';
      g.fillText('THE STRAIT', w / 2, 52);
      g.strokeStyle = '#a42422'; g.lineWidth = 2.4;
      for (const [cx, cy] of [[300, 205], [336, 228], [268, 232]]) {
        g.beginPath(); g.arc(cx, cy, 11, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(cx, cy - 15); g.lineTo(cx, cy + 15); g.moveTo(cx - 15, cy); g.lineTo(cx + 15, cy); g.stroke();
      }
      g.fillStyle = '#7a3a2a'; g.font = '15px Georgia, serif';
      g.fillText('rocks marked red', 330, 268);
      g.fillStyle = 'rgba(74,58,40,0.8)'; g.font = '13px Georgia, serif';
      for (let i = 0; i < 26; i++) g.fillText(String(3 + Math.floor(rng() * 28)), rng() * w, 90 + rng() * (h - 110));
    }, 4106);
    // Clock face with the hands stopped at nine, the Meridian's hour.
    TEX.clock = bake(256, 256, (g, w, h) => {
      g.fillStyle = '#f2e8d0'; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2e1c10'; g.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
        g.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116); g.stroke();
      }
      g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke();
      g.lineWidth = 9;
      g.beginPath(); g.moveTo(128, 128); g.lineTo(66, 128); g.stroke();
      g.fillStyle = '#2e1c10'; g.beginPath(); g.arc(128, 128, 9, 0, Math.PI * 2); g.fill();
    }, 4107);
    TEX.rock = bake(512, 512, (g, w, h, rng) => {
      grain(g, rng, w, h, '#4c443c', ['#3c352e', '#5c5348', '#33291f', '#6a6055'], 1500, 0.3);
      g.strokeStyle = 'rgba(20,16,12,0.4)';
      for (let i = 0; i < 26; i++) {
        g.lineWidth = rr(rng, 1, 3);
        g.beginPath();
        let x = rng() * w, y = rng() * h;
        g.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += rr(rng, -50, 50); y += rr(rng, 8, 46); g.lineTo(x, y); }
        g.stroke();
      }
    }, 4108);
    TEX.ground = bake(512, 512, (g, w, h, rng) => {
      grain(g, rng, w, h, '#55503e', ['#474231', '#635c46', '#3a3527'], 1200, 0.28);
      // Wind-bent grass flecks and scattered stones.
      g.strokeStyle = 'rgba(106,122,74,0.65)'; g.lineWidth = 2;
      for (let i = 0; i < 240; i++) {
        const x = rng() * w, y = rng() * h;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(rng, -4, 4), y - rr(rng, 5, 13)); g.stroke();
      }
      g.fillStyle = 'rgba(140,132,118,0.5)';
      for (let i = 0; i < 60; i++) {
        g.beginPath(); g.ellipse(rng() * w, rng() * h, rr(rng, 3, 9), rr(rng, 2, 5), 0, 0, Math.PI * 2); g.fill();
      }
    }, 4109);
    TEX.sea = bake(512, 512, (g, w, h, rng) => {
      g.fillStyle = '#33507e'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) {
        g.strokeStyle = rng() > 0.6 ? 'rgba(190,205,235,0.20)' : 'rgba(16,24,48,0.30)';
        g.lineWidth = rr(rng, 1, 2.4);
        const x = rng() * w, y = rng() * h, len = rr(rng, 14, 60);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + rr(rng, -2, 2)); g.stroke();
      }
    }, 4110);
    TEX.tabby = bake(256, 256, (g, w, h, rng) => {
      g.fillStyle = '#a89f8f'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(52,46,40,0.55)'; g.lineWidth = 7;
      for (let x = 14; x < w; x += 34) {
        g.beginPath(); g.moveTo(x, 0);
        g.bezierCurveTo(x + 9, h * 0.3, x - 9, h * 0.6, x + 4, h); g.stroke();
      }
      grain(g, rng, w, h, 'rgba(0,0,0,0)', ['#7a7264', '#9c9484'], 260, 0.18);
    }, 4111);
    // The end card, painted board and all, for the boathouse wall.
    TEX.endcard = bake(512, 128, (g, w, h) => {
      g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7a5a28'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#2e1c10'; g.textAlign = 'center';
      g.font = 'bold 52px Georgia, serif';
      g.fillText('THE LAST LIGHT', w / 2, 58);
      g.font = '30px Georgia, serif';
      g.fillText('— the light kept —', w / 2, 102);
    }, 4112);
    // Signpost boards.
    TEX.signLamp = bake(256, 64, (g, w, h) => {
      g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8dcc0'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center';
      g.fillText('LAMP ROOM', w / 2, 42);
    }, 4113);
    TEX.signBoat = bake(256, 64, (g, w, h) => {
      g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8dcc0'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center';
      g.fillText('BOATHOUSE', w / 2, 42);
    }, 4114);
    // Lighthouse bands: white with two red stripes.
    TEX.tower = bake(128, 512, (g, w, h) => {
      g.fillStyle = '#eae2d2'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#a42422';
      g.fillRect(0, h * 0.30, w, h * 0.13);
      g.fillRect(0, h * 0.62, w, h * 0.13);
      g.fillStyle = 'rgba(90,80,66,0.25)';
      for (let i = 0; i < 130; i++) g.fillRect((i * 37) % w, (i * 53) % h, 3, 3);
    }, 4115);
  }

  // ---------------------------------------------------------- materials

  const MAT = {};
  function buildMaterials() {
    const std = (opts) => new THREE.MeshStandardMaterial(opts);
    MAT.stone = std({ map: TEX.stone, roughness: 0.96 });
    MAT.plaster = std({ map: TEX.plaster, roughness: 0.94 });
    MAT.wood = std({ map: TEX.wood, roughness: 0.85 });
    MAT.woodDark = std({ map: TEX.woodDark, roughness: 0.9 });
    MAT.brass = std({ color: 0xc9a24a, metalness: 0.85, roughness: 0.34 });
    MAT.brassOld = std({ color: 0x9a7a34, metalness: 0.8, roughness: 0.48 });
    MAT.iron = std({ color: 0x2b2b2e, metalness: 0.6, roughness: 0.62 });
    MAT.glass = std({
      color: 0xbfd4de, metalness: 0.1, roughness: 0.08,
      transparent: true, opacity: 0.32, side: THREE.DoubleSide
    });
    MAT.lensGlass = std({
      color: 0xd8e8ee, metalness: 0.15, roughness: 0.05,
      transparent: true, opacity: 0.22, side: THREE.DoubleSide,
      emissive: 0x24333c, emissiveIntensity: 0.6
    });
    MAT.lampGlass = std({
      color: 0xffd98a, emissive: 0xffb84d, emissiveIntensity: 0,
      transparent: true, opacity: 0.85, roughness: 0.3
    });
    MAT.paper = std({ map: TEX.pages, roughness: 0.92 });
    const floorTex = TEX.wood.clone();
    floorTex.repeat.set(3, 2);
    floorTex.needsUpdate = true;
    MAT.floorWood = std({ map: floorTex, roughness: 0.85 });
    MAT.chart = std({ map: TEX.chart, roughness: 0.92 });
    MAT.rock = std({ map: TEX.rock, roughness: 1 });
    MAT.ground = std({ map: TEX.ground, roughness: 1 });
    MAT.sea = std({ map: TEX.sea, roughness: 0.32, metalness: 0.1 });
    MAT.hull = std({ color: 0x1d1a20, roughness: 0.7, metalness: 0.25 });
    MAT.roof = std({ color: 0x37312c, roughness: 0.95 });
    MAT.coatRed = std({ color: 0x9c2320, roughness: 0.72 });
    MAT.coatGrey = std({ color: 0x5d6d84, roughness: 0.78 });
    MAT.skin = std({ color: 0xd9a37e, roughness: 0.65 });
    MAT.dark = std({ color: 0x241c14, roughness: 0.9 });
  }

  // ------------------------------------------------------ placement kit

  // A camera plus the helpers that put props where the hotspots live:
  // every hotspot in scenes.js is a screen point, so props are placed by
  // casting the ray through that point into the scene.
  function makeCam(px, py, pz, lx, ly, lz) {
    const cam = new THREE.PerspectiveCamera(38, 1280 / 720, 0.1, 300);
    cam.position.set(px, py, pz);
    cam.lookAt(lx, ly, lz);
    cam.updateMatrixWorld(true);
    return cam;
  }
  const _ndc = new THREE.Vector2();
  const _ray = new THREE.Raycaster();
  function rayThrough(cam, sx, sy) {
    _ndc.set((sx / 1280) * 2 - 1, -(sy / 720) * 2 + 1);
    _ray.setFromCamera(_ndc, cam);
    return _ray.ray;
  }
  // The point where the ray through (sx, sy) meets the floor plane y=0.
  function groundPoint(cam, sx, sy) {
    const ray = rayThrough(cam, sx, sy);
    const t = -ray.origin.y / ray.direction.y;
    return ray.origin.clone().add(ray.direction.clone().multiplyScalar(t));
  }
  // The point at a fixed distance along the ray through (sx, sy).
  function pointAt(cam, sx, sy, dist) {
    const ray = rayThrough(cam, sx, sy);
    return ray.at(dist, new THREE.Vector3());
  }
  // World width of one screen pixel at a given distance (for sizing).
  function pxScale(cam, dist) {
    const hAt = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    return hAt / 720;
  }

  function box(w, h, d, mat, x, y, z, shadow) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  }
  function cyl(rt, rb, h, mat, x, y, z, seg) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  // ------------------------------------------------------------ figures

  // A keeper figure from primitives: boots, legs, the long oilskin coat,
  // arms, head and hood. Reads by silhouette, as the brief demands.
  function makeKeeper(coatMat, opts) {
    const o = opts || {};
    const g = new THREE.Group();
    const legMat = MAT.dark;
    for (const s of [-1, 1]) {
      const leg = cyl(0.055, 0.065, 0.52, legMat, s * 0.11, 0.26, 0, 10);
      g.add(leg);
      const boot = box(0.13, 0.09, 0.3, MAT.iron, s * 0.11, 0.045, 0.05);
      g.add(boot);
    }
    // The coat: a flared cylinder, longer at the back like an oilskin.
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.34, 0.86, 18), coatMat);
    coat.position.y = 0.95; coat.castShadow = true; coat.receiveShadow = true;
    g.add(coat);
    const belt = cyl(0.225, 0.235, 0.07, MAT.dark, 0, 1.12, 0, 18);
    g.add(belt);
    // Arms: shoulders at the coat top, hanging or raised.
    const armGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.62, 10);
    const armL = new THREE.Mesh(armGeo, coatMat);
    armL.position.set(-0.30, 1.06, 0); armL.rotation.z = 0.22; armL.castShadow = true;
    const armR = new THREE.Mesh(armGeo, coatMat);
    armR.position.set(0.30, 1.06, 0); armR.rotation.z = -0.22; armR.castShadow = true;
    g.add(armL); g.add(armR);
    // Head, hood and face shadow.
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 16), MAT.skin);
    head.position.y = 1.58; head.castShadow = true;
    g.add(head);
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.185, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), coatMat);
    hood.position.y = 1.615; hood.rotation.x = -0.25; hood.castShadow = true;
    g.add(hood);
    if (o.beard) {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 12),
        new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.95 }));
      beard.position.set(0, 1.40, 0.10); beard.rotation.x = 0.25; beard.castShadow = true;
      g.add(beard);
      const cap = cyl(0.16, 0.165, 0.07, MAT.coatGrey, 0, 1.70, 0, 16);
      g.add(cap);
      const brim = box(0.3, 0.03, 0.16, MAT.coatGrey, 0, 1.665, 0.14);
      g.add(brim);
    }
    g.userData.armR = armR;
    g.userData.armL = armL;
    return g;
  }

  // Mabel the cat, curled on the chart table: a tabby loaf with ears,
  // a tail wrapped round, and a head that lifts once she has been fed.
  function makeCat() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 14),
      new THREE.MeshStandardMaterial({ map: TEX.tabby, roughness: 0.95 }));
    body.scale.set(1.25, 0.55, 1);
    body.position.y = 0.16; body.castShadow = true; body.receiveShadow = true;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14),
      new THREE.MeshStandardMaterial({ map: TEX.tabby, roughness: 0.95 }));
    head.position.set(0.30, 0.26, 0.10); head.castShadow = true;
    g.add(head);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 8),
        new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: 0.95 }));
      ear.position.set(0.30 + s * 0.09, 0.42, 0.10);
      g.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.045, 8, 20, Math.PI * 1.25),
      new THREE.MeshStandardMaterial({ color: 0x7a7264, roughness: 0.95 }));
    tail.rotation.x = Math.PI / 2; tail.rotation.z = 0.6;
    tail.position.y = 0.06;
    g.add(tail);
    g.userData.head = head;
    return g;
  }

  // The Meridian: a dark steamer hull, two masts, a funnel, warm lights.
  function makeShip() {
    const g = new THREE.Group();
    const hull = box(3.4, 0.55, 0.6, MAT.hull, 0, 0.28, 0);
    g.add(hull);
    const bow = box(0.9, 0.5, 0.5, MAT.hull, 2.0, 0.26, 0);
    bow.rotation.y = 0.5; g.add(bow);
    g.add(box(1.1, 0.42, 0.5, MAT.dark, -0.4, 0.76, 0));
    const funnel = cyl(0.14, 0.17, 0.8, MAT.iron, -0.9, 1.1, 0, 12);
    g.add(funnel);
    for (const mx of [1.2, -1.7]) {
      const mast = cyl(0.03, 0.04, 1.9, MAT.woodDark, mx, 1.3, 0, 8);
      g.add(mast);
    }
    const lightMat = new THREE.MeshStandardMaterial({
      color: 0xffc873, emissive: 0xffa63e, emissiveIntensity: 2.4
    });
    for (const [lx, ly] of [[-0.4, 0.8], [0.3, 0.62], [1.2, 2.2], [-1.0, 0.62]]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), lightMat);
      s.position.set(lx, ly, 0.32);
      g.add(s);
    }
    return g;
  }

  // A rowboat: planked hull from shaped boxes, two benches, an oar.
  function makeBoat() {
    const g = new THREE.Group();
    const hullMat = MAT.woodDark;
    const bottom = box(2.6, 0.12, 0.95, hullMat, 0, 0.06, 0);
    g.add(bottom);
    for (const s of [-1, 1]) {
      const side = box(2.6, 0.42, 0.09, hullMat, 0, 0.3, s * 0.48);
      side.rotation.x = s * -0.18;
      g.add(side);
      const bow = box(0.7, 0.4, 0.09, hullMat, 1.5, 0.3, s * 0.34);
      bow.rotation.y = s * -0.6; bow.rotation.x = s * -0.18;
      g.add(bow);
    }
    g.add(box(0.5, 0.08, 0.9, MAT.wood, -0.6, 0.34, 0));
    g.add(box(0.5, 0.08, 0.9, MAT.wood, 0.55, 0.34, 0));
    const oar = cyl(0.03, 0.03, 2.0, MAT.wood, 0.4, 0.42, 0.62, 8);
    oar.rotation.z = Math.PI / 2 - 0.18; oar.rotation.y = 0.3;
    g.add(oar);
    return g;
  }

  // ------------------------------------------------------------- skies

  // One sky backdrop texture per light-state, baked from the same
  // palettes the painted renderer uses, so the two looks stay family.
  const SKY = {};
  function buildSkies() {
    for (const name of ['dusk', 'night', 'dawn']) {
      const pal = PALETTES[name];
      SKY[name] = bake(1024, 512, (g, w, h, rng) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, pal.skyTop);
        grad.addColorStop(0.55, pal.skyMid);
        grad.addColorStop(1, pal.skyLow);
        g.fillStyle = grad; g.fillRect(0, 0, w, h);
        // Sun or moon glow low on the horizon.
        const gx = w * 0.72, gy = h * 0.62;
        const glow = g.createRadialGradient(gx, gy, 6, gx, gy, 240);
        glow.addColorStop(0, name === 'night' ? 'rgba(205,220,255,0.85)' : 'rgba(255,190,110,0.9)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = glow; g.fillRect(0, 0, w, h);
        g.fillStyle = name === 'night' ? '#dfe8fa' : '#ffd9a0';
        g.beginPath(); g.arc(gx, gy, name === 'night' ? 17 : 26, 0, Math.PI * 2); g.fill();
        // Cloud banks: long soft dabs, as in the painted sky.
        for (let i = 0; i < 60; i++) {
          g.fillStyle = [pal.skyMid, pal.skyLow, pal.skyTop][Math.floor(rng() * 3) % 3];
          g.globalAlpha = rr(rng, 0.08, 0.2);
          g.beginPath();
          g.ellipse(rng() * w, rng() * h * 0.6, rr(rng, 60, 170), rr(rng, 7, 18), 0, 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
        if (name === 'night') {
          g.fillStyle = '#ffffff';
          for (let i = 0; i < 130; i++) {
            g.globalAlpha = rr(rng, 0.25, 0.9);
            g.fillRect(rng() * w, rng() * h * 0.55, 1.7, 1.7);
          }
          g.globalAlpha = 1;
        }
      }, 4200 + name.length);
      SKY[name].wrapS = THREE.ClampToEdgeWrapping;
      SKY[name].wrapT = THREE.ClampToEdgeWrapping;
    }
  }

  // Per-state light rig values: hemisphere, key light, sea tint, fog.
  const STATE_STYLE = {
    dusk: {
      hemiSky: 0x9a7a9e, hemiGround: 0x5a4630, hemiInt: 1.45,
      key: 0xff9a58, keyInt: 2.0, seaTint: 0xe8b090, fog: 0x584a5e,
      exposure: 1.18
    },
    night: {
      hemiSky: 0x46548c, hemiGround: 0x2a211a, hemiInt: 1.05,
      key: 0x93a8d8, keyInt: 1.15, seaTint: 0x7688b4, fog: 0x11182e,
      exposure: 1.12
    },
    dawn: {
      hemiSky: 0xbcc6e4, hemiGround: 0x6e5a40, hemiInt: 1.35,
      key: 0xffd9a3, keyInt: 2.4, seaTint: 0xcdd9e8, fog: 0x9aa3b8,
      exposure: 1.2
    }
  };

  function makeRig(scene, keyPos) {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.copy(keyPos);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -8; key.shadow.camera.right = 8;
    key.shadow.camera.top = 8; key.shadow.camera.bottom = -8;
    key.shadow.camera.far = 40;
    key.shadow.bias = -0.0006;
    scene.add(key);
    scene.add(key.target);
    return { hemi, key };
  }

  function applyRig(rig, state) {
    const st = STATE_STYLE[state];
    rig.hemi.color.setHex(st.hemiSky);
    rig.hemi.groundColor.setHex(st.hemiGround);
    rig.hemi.intensity = st.hemiInt;
    rig.key.color.setHex(st.key);
    rig.key.intensity = st.keyInt;
    renderer.toneMappingExposure = st.exposure;
  }

  // A sky backdrop plane + a sea plane, shared by every scene that
  // looks out to the strait. Returns refs the state pass can retint.
  function addBackdrop(scene, skyZ, seaY, seaZ, seaW) {
    const skyMat = new THREE.MeshBasicMaterial({ map: SKY.dusk, fog: false });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(170, 60), skyMat);
    sky.position.set(0, 12, skyZ);
    scene.add(sky);
    const seaMat = MAT.sea.clone();
    seaMat.map = TEX.sea.clone();
    seaMat.map.repeat.set(10, 4);
    seaMat.map.needsUpdate = true;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(seaW, 60), seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, seaY, seaZ);
    sea.receiveShadow = true;
    scene.add(sea);
    return { skyMat, seaMat, sea };
  }

  // Intersect the ray through (sx, sy) with the plane z = const.
  function planePoint(cam, sx, sy, z) {
    const ray = rayThrough(cam, sx, sy);
    const t = (z - ray.origin.z) / ray.direction.z;
    return ray.origin.clone().add(ray.direction.clone().multiplyScalar(t));
  }

  // A wall panel covering the screen rect (x0,y0)-(x1,y1) at depth z.
  function wallPanel(cam, x0, y0, x1, y1, z, mat) {
    const a = planePoint(cam, x0, y0, z);
    const b = planePoint(cam, x1, y1, z);
    const m = box(Math.abs(b.x - a.x), Math.abs(a.y - b.y), 0.25, mat,
      (a.x + b.x) / 2, (a.y + b.y) / 2, z);
    return m;
  }

  // --------------------------------------------------------- the world

  const WORLD = {};

  function buildWorld() {
    buildTextures();
    buildMaterials();
    buildSkies();
    WORLD.lamp = buildLampRoom();
    WORLD.cottage = buildCottage();
    WORLD.cliff = buildCliff();
  }

  // ------------------------------------------------------ the lamp room

  function buildLampRoom() {
    const scene = new THREE.Scene();
    const cam = makeCam(0, 1.62, 7.6, 0, 1.12, -1);
    const rig = makeRig(scene, new THREE.Vector3(3.5, 4.5, -7));
    rig.key.target.position.set(-0.5, 0.6, 3);
    // A soft front fill from the camera side, so the room's props read
    // against the window light instead of falling to silhouette.
    const fill = new THREE.PointLight(0xffe2c4, 5.2, 16, 1.4);
    fill.position.set(1.2, 2.2, 6.2);
    scene.add(fill);
    const bd = addBackdrop(scene, -42, -0.55, -24, 150);
    const WALL_Z = -1.6;
    const dyn = {};

    // Floor and ceiling line.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), MAT.floorWood);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 2.2);
    floor.receiveShadow = true;
    scene.add(floor);

    // Stone walls around the great window (opening 300..980 x 46..470).
    scene.add(wallPanel(cam, -80, -40, 306, 760, WALL_Z, MAT.stone));
    scene.add(wallPanel(cam, 974, -40, 1360, 760, WALL_Z, MAT.stone));
    scene.add(wallPanel(cam, 300, -40, 980, 52, WALL_Z, MAT.stone));
    // Side walls, angled in toward the camera for depth.
    const sideL = box(0.25, 6, 10.5, MAT.stone, 0, 3, 0);
    const sl = planePoint(cam, 0, 400, 3.4);
    sideL.position.set(sl.x - 0.4, 2.4, 1.4); sideL.rotation.y = 0.42;
    scene.add(sideL);
    const sideR = box(0.25, 6, 10.5, MAT.stone, 0, 3, 0);
    const sr = planePoint(cam, 1280, 400, 3.4);
    sideR.position.set(sr.x + 0.4, 2.4, 1.4); sideR.rotation.y = -0.42;
    scene.add(sideR);
    // Ceiling beams.
    for (const bx of [-2.6, 0, 2.6]) {
      const beam = box(0.28, 0.3, 10, MAT.woodDark, bx, 3.6, 1.2);
      scene.add(beam);
    }

    // Window frame and mullions, with glass over the opening.
    const frameMat = MAT.dark;
    const fp = (x0, y0, x1, y1) => scene.add(wallPanel(cam, x0, y0, x1, y1, WALL_Z + 0.16, frameMat));
    fp(296, 40, 314, 476); fp(966, 40, 984, 476);
    fp(296, 40, 984, 58); fp(296, 214, 984, 230); fp(296, 458, 984, 476);
    const glass = wallPanel(cam, 300, 46, 980, 470, WALL_Z + 0.05, MAT.glass);
    glass.castShadow = false; glass.receiveShadow = false;
    scene.add(glass);

    // Rocks at the point, seen through the window's lower corners.
    const rockMat = MAT.rock;
    for (const [rx, ry, rd, rs] of [[150, 448, 13, 1.5], [905, 450, 13.5, 1.1], [90, 462, 14, 0.9]]) {
      const p = pointAt(cam, rx, ry, rd);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
      rock.position.set(p.x, -0.75, p.z);
      rock.castShadow = true;
      scene.add(rock);
    }

    // The Meridian on the strait outside.
    const ship = makeShip();
    const shipDusk = pointAt(cam, 820, 392, 30);
    ship.position.set(shipDusk.x, -0.55 + 0.38, shipDusk.z);
    ship.scale.setScalar(1.5);
    scene.add(ship);
    dyn.ship = ship;
    dyn.shipX = { dusk: shipDusk.x, signalled: pointAt(cam, 400, 392, 30).x };

    // The great lens on its pedestal, centre-frame.
    const lensG = new THREE.Group();
    const lensPos = planePoint(cam, 640, 302, -0.55);
    lensG.position.copy(lensPos);
    const lensR = 148 * pxScale(cam, cam.position.distanceTo(lensPos));
    const drum = (r, h, y) => {
      const m = cyl(r, r, h, MAT.lensGlass, 0, y, 0, 28);
      m.castShadow = false;
      lensG.add(m);
    };
    drum(lensR * 0.82, lensR * 0.42, -lensR * 0.62);
    drum(lensR * 1.0, lensR * 0.6, 0);
    drum(lensR * 0.82, lensR * 0.42, lensR * 0.62);
    for (const ry of [-lensR * 0.86, 0, lensR * 0.86]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(lensR * 1.0, 0.045, 10, 36), MAT.brass);
      ring.rotation.x = Math.PI / 2; ring.position.y = ry;
      ring.castShadow = true;
      lensG.add(ring);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const post = cyl(0.035, 0.035, lensR * 1.9, MAT.brass,
        Math.cos(a) * lensR * 1.02, 0, Math.sin(a) * lensR * 1.02, 8);
      lensG.add(post);
    }
    const lampBall = new THREE.Mesh(new THREE.SphereGeometry(lensR * 0.36, 18, 14), MAT.lampGlass);
    lampBall.scale.setScalar(1.3);
    lampBall.castShadow = false;
    lensG.add(lampBall);
    const capTop = cyl(lensR * 0.5, lensR * 0.72, lensR * 0.24, MAT.brassOld, 0, lensR * 1.05, 0, 20);
    lensG.add(capTop);
    scene.add(lensG);
    dyn.lampBall = lampBall;
    // Pedestal under the lens, down to the floor.
    const pedTop = lensPos.y - lensR * 1.05;
    const ped = box(lensR * 1.15, pedTop, lensR * 1.15, MAT.woodDark, lensPos.x, pedTop / 2, lensPos.z);
    scene.add(ped);
    scene.add(box(lensR * 1.4, 0.14, lensR * 1.4, MAT.woodDark, lensPos.x, pedTop + 0.02, lensPos.z));
    // The lamp's own light, and its beam when lit.
    const lampLight = new THREE.PointLight(0xffc06a, 0, 11, 1.6);
    lampLight.position.copy(lensPos);
    scene.add(lampLight);
    dyn.lampLight = lampLight;
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffd9a0, transparent: true, opacity: 0.09,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    });
    const beamG = new THREE.Group();
    const beamOut = new THREE.Mesh(new THREE.ConeGeometry(1.7, 11, 24, 1, true), beamMat);
    beamOut.rotation.x = Math.PI / 2;
    beamOut.position.z = -5.5;
    beamG.add(beamOut);
    const beamBackMat = beamMat.clone(); beamBackMat.opacity = 0.035;
    const beamBack = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6, 24, 1, true), beamBackMat);
    beamBack.rotation.x = -Math.PI / 2;
    beamBack.position.z = 3;
    beamG.add(beamBack);
    beamG.position.copy(lensPos);
    beamG.visible = false;
    scene.add(beamG);
    dyn.beam = beamG;

    // Logbook lectern, left: slanted stand and the open book.
    const lect = new THREE.Group();
    const lectPos = planePoint(cam, 210, 470, -0.85);
    lect.position.set(lectPos.x, 0, lectPos.z);
    const lectLeg = box(0.5, 1.02, 0.4, MAT.woodDark, 0, 0.51, 0);
    lect.add(lectLeg);
    const lectTop = new THREE.Group();
    lectTop.position.y = 1.06; lectTop.rotation.x = -0.42;
    const desk = box(1.06, 0.05, 0.62, MAT.woodDark, 0, 0, 0);
    lectTop.add(desk);
    for (const s of [-1, 1]) {
      const page = box(0.48, 0.02, 0.56, MAT.paper, s * 0.25, 0.035, 0);
      page.rotation.z = s * -0.05;
      lectTop.add(page);
    }
    const coverB = box(1.0, 0.015, 0.58, MAT.dark, 0, 0.012, 0);
    lectTop.add(coverB);
    lect.add(lectTop);
    scene.add(lect);
    // A small warm light over the lectern, so the open book reads.
    const lectLight = new THREE.PointLight(0xffd9a8, 1.7, 4.5, 1.6);
    lectLight.position.set(lectPos.x + 0.3, 1.75, lectPos.z + 0.9);
    scene.add(lectLight);

    // Oil shelf, right, with the brass oil can and jars.
    const shelfPos = planePoint(cam, 1110, 388, -1.15);
    scene.add(box(1.5, 0.07, 0.42, MAT.woodDark, shelfPos.x, shelfPos.y, shelfPos.z));
    for (const s of [-1, 1]) {
      scene.add(box(0.07, 0.62, 0.3, MAT.woodDark, shelfPos.x + s * 0.62, shelfPos.y - 0.34, shelfPos.z));
    }
    const canG = new THREE.Group();
    const canPos = planePoint(cam, 1075, 372, -1.15);
    canG.position.set(canPos.x, shelfPos.y + 0.03, canPos.z);
    const canBody = cyl(0.09, 0.11, 0.24, MAT.brass, 0, 0.12, 0, 14);
    canG.add(canBody);
    const spout = cyl(0.016, 0.03, 0.3, MAT.brass, 0.11, 0.24, 0, 8);
    spout.rotation.z = -0.7;
    canG.add(spout);
    const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 16, Math.PI), MAT.brass);
    canHandle.position.set(-0.09, 0.18, 0); canHandle.rotation.z = 1.2;
    canG.add(canHandle);
    scene.add(canG);
    for (const [jx, jh] of [[1148, 0.3], [1186, 0.26]]) {
      const jp = planePoint(cam, jx, 380, -1.15);
      const jar = cyl(0.075, 0.075, jh, MAT.coatGrey, jp.x, shelfPos.y + 0.03 + jh / 2, jp.z, 12);
      jar.material = new THREE.MeshStandardMaterial({ color: 0x5d6d84, roughness: 0.4, metalness: 0.1 });
      scene.add(jar);
    }

    // Lens crank wheel, right of the lens.
    const crankG = new THREE.Group();
    const crankPos = planePoint(cam, 880, 432, -0.75);
    crankG.position.copy(crankPos);
    const wheel = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.035, 10, 28), MAT.brassOld);
    rim.castShadow = true;
    wheel.add(rim);
    for (let i = 0; i < 3; i++) {
      const spoke = cyl(0.022, 0.022, 0.58, MAT.brassOld, 0, 0, 0, 8);
      spoke.rotation.z = (i / 3) * Math.PI;
      wheel.add(spoke);
    }
    crankG.add(wheel);
    scene.add(crankG);
    dyn.crankWheel = wheel;
    const crankBase = groundPoint(cam, 880, 500);
    scene.add(box(0.14, crankPos.y, 0.14, MAT.woodDark, crankBase.x, crankPos.y / 2, crankBase.z));

    // The wireless set on its low table, far right.
    const wsPos = planePoint(cam, 1115, 540, -0.55);
    scene.add(box(1.15, 0.62, 0.5, MAT.woodDark, wsPos.x, 0.31, wsPos.z));
    const ws = new THREE.Group();
    ws.position.set(wsPos.x, 0.62, wsPos.z);
    ws.add(box(1.05, 0.52, 0.42, MAT.dark, 0, 0.26, 0));
    ws.add(box(1.05, 0.08, 0.42, MAT.woodDark, 0, 0.56, 0));
    for (const dx of [-0.26, 0.14]) {
      const dial = cyl(0.095, 0.095, 0.04,
        new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.5 }),
        dx, 0.28, 0.22, 18);
      dial.rotation.x = Math.PI / 2;
      ws.add(dial);
      const needle = box(0.015, 0.07, 0.02, MAT.dark, dx + 0.03, 0.31, 0.245);
      needle.rotation.z = -0.5;
      ws.add(needle);
    }
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x661111, emissive: 0xff3322, emissiveIntensity: 0 }));
    led.position.set(0.38, 0.3, 0.22);
    ws.add(led);
    dyn.led = led;
    const aerial = cyl(0.012, 0.012, 1.1, MAT.iron, 0.44, 1.0, -0.1, 6);
    aerial.rotation.z = -0.16;
    ws.add(aerial);
    scene.add(ws);

    // The cottage door, left wall of the back wall.
    const doorPos = planePoint(cam, 97, 580, WALL_Z + 0.14);
    scene.add(box(0.78, 1.72, 0.09, MAT.woodDark, doorPos.x, 0.86, doorPos.z));
    scene.add(box(0.64, 1.56, 0.05, MAT.wood, doorPos.x, 0.82, doorPos.z + 0.05));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), MAT.brass);
    knob.position.set(doorPos.x + 0.2, 0.85, doorPos.z + 0.1);
    scene.add(knob);
    // Rope coil by the door.
    const ropeP = groundPoint(cam, 170, 648);
    for (let i = 0; i < 2; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.17 - i * 0.05, 0.035, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.9 }));
      coil.rotation.x = Math.PI / 2;
      coil.position.set(ropeP.x, 0.04 + i * 0.055, ropeP.z);
      coil.castShadow = true;
      scene.add(coil);
    }
    // The strait chart pinned to the wall.
    const chartP = planePoint(cam, 360, 112, WALL_Z + 0.14);
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), MAT.chart);
    chart.position.copy(chartP);
    scene.add(chart);

    // Wren, standing in the room.
    const wren = makeKeeper(MAT.coatRed);
    wren.scale.setScalar(0.66);
    scene.add(wren);

    return { scene, cam, rig, bd, dyn, wren, floorY: 600 };
  }

  // ------------------------------------------------------- the cottage

  function buildCottage() {
    const scene = new THREE.Scene();
    const cam = makeCam(0, 1.62, 7.8, 0, 1.12, -1);
    const rig = makeRig(scene, new THREE.Vector3(-3.5, 4.2, -6));
    rig.key.target.position.set(1.2, 0.4, 3);
    const fill = new THREE.PointLight(0xffe2c4, 4.6, 16, 1.4);
    fill.position.set(-0.5, 2.1, 6.4);
    scene.add(fill);
    const bd = addBackdrop(scene, -42, -0.55, -24, 150);
    const WALL_Z = -1.6;
    const dyn = {};

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), MAT.floorWood);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 2.2);
    floor.receiveShadow = true;
    scene.add(floor);
    // Plaster walls; the window opening sits at 52..308 x 86..306.
    scene.add(wallPanel(cam, -80, -40, 58, 760, WALL_Z, MAT.plaster));
    scene.add(wallPanel(cam, 302, -40, 1360, 760, WALL_Z, MAT.plaster));
    scene.add(wallPanel(cam, 52, -40, 308, 92, WALL_Z, MAT.plaster));
    scene.add(wallPanel(cam, 52, 300, 308, 760, WALL_Z, MAT.plaster));
    const fp = (x0, y0, x1, y1) => scene.add(wallPanel(cam, x0, y0, x1, y1, WALL_Z + 0.16, MAT.dark));
    fp(48, 82, 62, 310); fp(298, 82, 312, 310); fp(48, 82, 312, 96); fp(48, 296, 312, 310); fp(172, 82, 186, 310); fp(48, 190, 312, 202);
    const glass = wallPanel(cam, 56, 90, 304, 302, WALL_Z + 0.05, MAT.glass);
    glass.castShadow = false; glass.receiveShadow = false;
    scene.add(glass);
    // The sea and a small ship beyond the cottage window.
    const ship = makeShip();
    const shipP = pointAt(cam, 200, 262, 30);
    ship.position.set(shipP.x, -0.55 + 0.3, shipP.z);
    ship.scale.setScalar(1.05);
    scene.add(ship);
    // Side walls for depth.
    for (const s of [-1, 1]) {
      const side = box(0.25, 6, 10.5, MAT.plaster, 0, 3, 0);
      const sp = planePoint(cam, s < 0 ? 0 : 1280, 400, 3.4);
      side.position.set(sp.x + s * 0.4, 2.4, 1.4);
      side.rotation.y = s * -0.42;
      scene.add(side);
    }

    // The stove, left: iron body, pipe, a fire behind its grate, kettle.
    const stoveG = new THREE.Group();
    const stoveP = groundPoint(cam, 135, 512);
    stoveG.position.set(stoveP.x, 0, stoveP.z);
    stoveG.add(box(1.05, 1.15, 0.85, MAT.iron, 0, 0.58, 0));
    stoveG.add(box(1.2, 0.09, 0.95, MAT.iron, 0, 1.19, 0));
    const pipe = cyl(0.09, 0.09, 2.4, MAT.iron, -0.2, 2.3, -0.15, 12);
    stoveG.add(pipe);
    const fireMat = new THREE.MeshStandardMaterial({
      color: 0xff9a3a, emissive: 0xff7d1e, emissiveIntensity: 2.2
    });
    const fire = new THREE.Mesh(new THREE.CircleGeometry(0.21, 18), fireMat);
    fire.position.set(0, 0.52, 0.435);
    stoveG.add(fire);
    // Three grate bars stand in front of the fire, never hiding it.
    for (const gx of [-0.14, 0, 0.14]) {
      stoveG.add(box(0.045, 0.46, 0.03, MAT.iron, gx, 0.52, 0.45));
    }
    stoveG.add(box(0.52, 0.05, 0.03, MAT.iron, 0, 0.76, 0.45));
    stoveG.add(box(0.52, 0.05, 0.03, MAT.iron, 0, 0.28, 0.45));
    const kettle = new THREE.Group();
    const kb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), MAT.iron);
    kb.scale.y = 0.75; kb.castShadow = true;
    kettle.add(kb);
    const kspout = cyl(0.025, 0.04, 0.16, MAT.iron, 0.15, 0.06, 0, 8);
    kspout.rotation.z = -0.8;
    kettle.add(kspout);
    kettle.position.set(0.18, 1.32, 0.1);
    stoveG.add(kettle);
    scene.add(stoveG);
    dyn.fireMat = fireMat;
    const stoveLight = new THREE.PointLight(0xff8f3e, 5, 6, 1.8);
    stoveLight.position.set(stoveP.x, 0.7, stoveP.z + 0.8);
    scene.add(stoveLight);
    dyn.stoveLight = stoveLight;
    // The stove shelf with the matches and a tin mug.
    const shelfP = planePoint(cam, 275, 334, -0.9);
    scene.add(box(0.72, 0.05, 0.3, MAT.woodDark, shelfP.x, shelfP.y, shelfP.z));
    scene.add(box(0.2, 0.07, 0.13,
      new THREE.MeshStandardMaterial({ color: 0xa42422, roughness: 0.8 }),
      shelfP.x - 0.12, shelfP.y + 0.06, shelfP.z));
    scene.add(cyl(0.06, 0.05, 0.15, MAT.brassOld, shelfP.x + 0.18, shelfP.y + 0.1, shelfP.z, 12));

    // The chart table, centre: top, legs, charts, compass, brass lamp.
    const tableG = new THREE.Group();
    const tableP = groundPoint(cam, 640, 582);
    tableG.position.set(tableP.x, 0, tableP.z);
    const TABLE_Y = 0.80;
    tableG.add(box(3.1, 0.09, 1.15, MAT.wood, 0, TABLE_Y - 0.045, 0));
    for (const [lx, lz] of [[-1.42, -0.44], [1.42, -0.44], [-1.42, 0.44], [1.42, 0.44]]) {
      tableG.add(box(0.1, TABLE_Y - 0.09, 0.1, MAT.woodDark, lx, (TABLE_Y - 0.09) / 2, lz));
    }
    const chart1 = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.72), MAT.chart);
    chart1.rotation.x = -Math.PI / 2; chart1.rotation.z = 0.06;
    chart1.position.set(-0.72, TABLE_Y + 0.006, 0.02);
    chart1.receiveShadow = true;
    tableG.add(chart1);
    const chart2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), MAT.paper);
    chart2.rotation.x = -Math.PI / 2; chart2.rotation.z = -0.14;
    chart2.position.set(0.52, TABLE_Y + 0.006, -0.05);
    tableG.add(chart2);
    const compass = cyl(0.09, 0.09, 0.035, MAT.brass, 0.62, TABLE_Y + 0.03, 0.3, 16);
    tableG.add(compass);
    // The brass table lamp.
    const tl = new THREE.Group();
    tl.position.set(1.12, TABLE_Y, -0.28);
    tl.add(cyl(0.03, 0.045, 0.42, MAT.brass, 0, 0.21, 0, 10));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 18, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xd8a24a, emissive: 0xffb84d, emissiveIntensity: 0.7,
        metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide
      }));
    shade.position.y = 0.47;
    tl.add(shade);
    tableG.add(tl);
    dyn.tableShade = shade;
    const tableLight = new THREE.PointLight(0xffc06a, 3.2, 5.5, 1.8);
    tableLight.position.set(tableP.x + 1.12, TABLE_Y + 0.55, tableP.z - 0.28);
    scene.add(tableLight);
    dyn.tableLight = tableLight;
    scene.add(tableG);
    dyn.tableTopY = TABLE_Y;
    dyn.tablePos = tableP;
    // Mabel on the table.
    const cat = makeCat();
    const catP = pointAt(cam, 560, 452, cam.position.distanceTo(
      new THREE.Vector3(tableP.x, TABLE_Y, tableP.z)));
    cat.position.set(catP.x, TABLE_Y + 0.045, tableP.z + 0.08);
    cat.rotation.y = -0.5;
    scene.add(cat);
    dyn.cat = cat;
    // The sardine tin, until it is taken to feed her.
    const tin = cyl(0.085, 0.085, 0.045,
      new THREE.MeshStandardMaterial({ color: 0xb9bec6, metalness: 0.85, roughness: 0.35 }),
      0, 0, 0, 16);
    const tinP = pointAt(cam, 800, 452, cam.position.distanceTo(
      new THREE.Vector3(tableP.x, TABLE_Y, tableP.z)));
    tin.position.set(tinP.x, TABLE_Y + 0.028, tableP.z + 0.1);
    scene.add(tin);
    dyn.tin = tin;

    // The sea chest, right of the table, its lid on a hinge group.
    const chestG = new THREE.Group();
    const chestP = groundPoint(cam, 1010, 562);
    chestG.position.set(chestP.x, 0, chestP.z);
    chestG.add(box(1.65, 0.62, 0.78, MAT.wood, 0, 0.31, 0));
    for (const bx of [-0.55, 0.55]) {
      chestG.add(box(0.09, 0.64, 0.8, MAT.brassOld, bx, 0.32, 0));
    }
    chestG.add(box(0.3, 0.2, 0.05, MAT.iron, 0, 0.34, 0.4));
    const lidG = new THREE.Group();
    lidG.position.set(0, 0.62, -0.39);
    const lidBase = box(1.65, 0.07, 0.78, MAT.wood, 0, 0.035, 0.39);
    lidG.add(lidBase);
    const lidCurve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.39, 1.65, 16, 1, false, 0, Math.PI), MAT.wood);
    lidCurve.rotation.z = Math.PI / 2;
    lidCurve.rotation.y = Math.PI / 2;
    lidCurve.position.set(0, 0.07, 0.39);
    lidCurve.castShadow = true; lidCurve.receiveShadow = true;
    lidG.add(lidCurve);
    for (const bx of [-0.55, 0.55]) {
      const band = box(0.09, 0.3, 0.8, MAT.brassOld, bx, 0.12, 0.39);
      lidG.add(band);
    }
    chestG.add(lidG);
    dyn.chestLid = lidG;
    // Inside, once open: the oil can and the torn page.
    const inside = new THREE.Group();
    const ic = cyl(0.08, 0.1, 0.22, MAT.brass, -0.3, 0.68, 0, 12);
    inside.add(ic);
    const pg = box(0.34, 0.015, 0.26, MAT.paper, 0.32, 0.66, 0.05);
    pg.rotation.y = 0.4;
    inside.add(pg);
    inside.visible = false;
    chestG.add(inside);
    dyn.chestInside = inside;
    scene.add(chestG);
    const lockDot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), MAT.brass);
    const lockP = planePoint(cam, 1010, 513, chestP.z + 0.42);
    lockDot.position.set(chestP.x, 0.36, chestP.z + 0.42);
    scene.add(lockDot);

    // The framed strait chart and the brass clock on the upper wall.
    const framedP = planePoint(cam, 560, 164, WALL_Z + 0.14);
    scene.add(box(2.2, 1.3, 0.07, MAT.woodDark, framedP.x, framedP.y, framedP.z));
    const framed = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.12), MAT.chart);
    framed.position.set(framedP.x, framedP.y, framedP.z + 0.05);
    scene.add(framed);
    const clockP = planePoint(cam, 810, 150, WALL_Z + 0.16);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.30, 24),
      new THREE.MeshStandardMaterial({ map: TEX.clock, roughness: 0.6 }));
    clockFace.position.copy(clockP);
    scene.add(clockFace);
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.035, 8, 24), MAT.brass);
    clockRim.position.copy(clockP);
    scene.add(clockRim);

    // Shelves of jars, right wall, and the spare oilskin.
    const shelf2P = planePoint(cam, 1050, 186, WALL_Z + 0.2);
    scene.add(box(1.7, 0.06, 0.34, MAT.woodDark, shelf2P.x, shelf2P.y, shelf2P.z));
    for (let i = 0; i < 4; i++) {
      const jar = cyl(0.085, 0.085, rr(rng32(500 + i), 0.24, 0.34),
        new THREE.MeshStandardMaterial({ color: [0x7a6a4a, 0x8a7a5a, 0x6a5a44][i % 3], roughness: 0.5 }),
        shelf2P.x - 0.6 + i * 0.4, shelf2P.y + 0.18, shelf2P.z, 12);
      scene.add(jar);
    }
    // Doors: back up to the lamp room (left), out to the cliff (right).
    for (const [dx, dy] of [[64, 530], [1187, 500]]) {
      const dp = planePoint(cam, dx, dy + 55, WALL_Z + 0.14);
      scene.add(box(0.72, 1.85, 0.09, MAT.woodDark, dp.x, 0.93, dp.z));
      scene.add(box(0.58, 1.68, 0.05, MAT.wood, dp.x, 0.88, dp.z + 0.05));
    }
    // A braided rug under the table, and Aldous's boots by the door.
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.55, 26),
      new THREE.MeshStandardMaterial({ color: 0x7a3a2a, roughness: 1 }));
    rug.rotation.x = -Math.PI / 2;
    rug.scale.set(1.35, 0.62, 1);
    const rugP = groundPoint(cam, 640, 612);
    rug.position.set(rugP.x, 0.012, rugP.z);
    rug.receiveShadow = true;
    scene.add(rug);
    const bootP = groundPoint(cam, 112, 646);
    scene.add(box(0.13, 0.24, 0.3, MAT.dark, bootP.x - 0.1, 0.12, bootP.z));
    scene.add(box(0.13, 0.24, 0.3, MAT.dark, bootP.x + 0.12, 0.12, bootP.z));

    const wren = makeKeeper(MAT.coatRed);
    wren.scale.setScalar(0.66);
    scene.add(wren);

    return { scene, cam, rig, bd, dyn, wren, floorY: 600 };
  }

  // ---------------------------------------------------------- the cliff

  function buildCliff() {
    const scene = new THREE.Scene();
    // A high, steep camera: from the cliff top the eye drops to the
    // water, so the boat and the wreck sit in a real band of sea.
    const cam = makeCam(0, 4.4, 11.8, 0, -0.8, -4);
    const rig = makeRig(scene, new THREE.Vector3(-4, 6, -6));
    rig.key.target.position.set(1, 0, -2);
    const bd = addBackdrop(scene, -58, -2.4, -30, 220);
    const dyn = {};

    // Cliff-top ground, the drop to the sea, and the path. The ground
    // ends at z=-3: beyond it the rock face falls to the water, so the
    // boat, the wreck and the signal rocks can actually be seen.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 20), MAT.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, 7);
    ground.receiveShadow = true;
    scene.add(ground);
    const drop = new THREE.Mesh(new THREE.PlaneGeometry(70, 7), MAT.rock);
    drop.position.set(0, -2.0, -5.6);
    drop.rotation.x = -Math.PI / 2 - 0.62;
    drop.receiveShadow = true;
    scene.add(drop);
    const pathMat = new THREE.MeshStandardMaterial({ map: TEX.ground, color: 0xd8c49a, roughness: 1 });
    const pathM = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.1), pathMat);
    pathM.rotation.x = -Math.PI / 2;
    pathM.rotation.z = -0.52;
    const pathP = groundPoint(cam, 780, 566);
    pathM.position.set(pathP.x, 0.012, pathP.z);
    pathM.receiveShadow = true;
    scene.add(pathM);

    // The signal rocks in the sea, foam breaking on them.
    const foamMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f2, roughness: 0.6, transparent: true, opacity: 0.85
    });
    for (const [rx, ry, rd, rs] of [[300, 356, 26, 1.6], [392, 348, 27, 1.2], [350, 366, 25, 0.9]]) {
      const p = pointAt(cam, rx, ry, rd);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), MAT.rock);
      rock.position.set(p.x, -2.5, p.z);
      rock.castShadow = true;
      scene.add(rock);
      const foam = new THREE.Mesh(new THREE.SphereGeometry(rs * 1.15, 12, 8), foamMat);
      foam.scale.y = 0.18;
      foam.position.set(p.x, -2.32, p.z);
      scene.add(foam);
    }
    // The wreck on the outer rocks, its lamp blinking on a fixed cycle.
    const wreck = new THREE.Group();
    const wreckP = pointAt(cam, 790, 344, 30);
    wreck.position.set(wreckP.x, -2.35, wreckP.z);
    const whull = box(2.4, 0.6, 0.7, MAT.hull, 0, 0.2, 0);
    whull.rotation.z = 0.38; whull.rotation.y = 0.4;
    wreck.add(whull);
    const wmast = cyl(0.035, 0.05, 2.0, MAT.woodDark, 0.3, 1.1, 0, 8);
    wmast.rotation.z = 0.5;
    wreck.add(wmast);
    const wlampMat = new THREE.MeshStandardMaterial({
      color: 0xffc873, emissive: 0xffa63e, emissiveIntensity: 0
    });
    const wlamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), wlampMat);
    wlamp.position.set(0.82, 1.95, 0);
    wreck.add(wlamp);
    scene.add(wreck);
    dyn.wreckLamp = wlampMat;
    // The Meridian, turning away on the horizon.
    const ship = makeShip();
    const shipP = pointAt(cam, 950, 318, 36);
    ship.position.set(shipP.x, -2.4, shipP.z);
    ship.scale.setScalar(1.7);
    ship.rotation.y = -0.35;
    scene.add(ship);

    // The lighthouse tower on the headland, lamp still burning pale.
    // Placed by hand on the cliff top (its ground ray lands past the
    // edge), with the beam toned down to a dawn-pale sweep.
    const towerG = new THREE.Group();
    const towerBase = new THREE.Vector3(-6.4, 0, -4.5);
    towerG.position.copy(towerBase);
    // The cliff camera pitches down steeply, so a world-vertical tower
    // projects ~7 degrees off vertical on screen (perspective
    // convergence on a tall, off-axis subject). Counter-rotate the
    // group so the tower reads perfectly vertical in the frame.
    towerG.rotation.z = -0.119;
    const towerMat = new THREE.MeshStandardMaterial({ map: TEX.tower, roughness: 0.8 });
    const tower = cyl(0.42, 0.62, 3.4, towerMat, 0, 1.7, 0, 18);
    towerG.add(tower);
    towerG.add(cyl(0.55, 0.55, 0.14, MAT.iron, 0, 3.46, 0, 18));
    const lampRoomM = new THREE.MeshStandardMaterial({
      color: 0xffe9a8, emissive: 0xffc873, emissiveIntensity: 0.4, roughness: 0.4
    });
    towerG.add(cyl(0.34, 0.34, 0.5, lampRoomM, 0, 3.78, 0, 12));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.5, 14), MAT.iron);
    roof.position.y = 4.28; roof.castShadow = true;
    towerG.add(roof);
    scene.add(towerG);
    dyn.towerLamp = lampRoomM;
    const towerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffe2ae, transparent: true, opacity: 0.05,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    });
    const towerBeam = new THREE.Mesh(new THREE.ConeGeometry(1.0, 10, 20, 1, true), towerBeamMat);
    towerBeam.rotation.z = Math.PI / 2 - 0.06;
    // The beam root follows the straightened lamp room: the counter-
    // rotation above moves the lamp ~0.45 right and ~0.03 down.
    towerBeam.position.set(towerBase.x + 5.45, 3.75, towerBase.z);
    scene.add(towerBeam);
    dyn.towerBeam = towerBeam;

    // The rowboat at the waterline, and Aldous in it at dawn.
    const boat = makeBoat();
    const boatP = pointAt(cam, 630, 414, 25);
    boat.position.set(boatP.x, -2.0, boatP.z);
    boat.rotation.y = 0.25;
    boat.scale.setScalar(1.25);
    scene.add(boat);
    const aldous = makeKeeper(MAT.coatGrey, { beard: true });
    aldous.scale.setScalar(0.68);
    aldous.position.set(boatP.x, -1.68, boatP.z);
    aldous.rotation.y = 0.15;
    aldous.visible = false;
    scene.add(aldous);
    dyn.aldous = aldous;

    // The rocky knoll and the boathouse against it.
    for (const [kx, ky, kd, ks] of [[960, 420, 15, 2.2], [1120, 400, 16, 2.6], [1030, 380, 17, 1.9]]) {
      const p = pointAt(cam, kx, ky, kd);
      const knoll = new THREE.Mesh(new THREE.DodecahedronGeometry(ks, 0), MAT.rock);
      knoll.position.set(p.x, 0.4, p.z - 1.9);
      knoll.castShadow = true; knoll.receiveShadow = true;
      scene.add(knoll);
    }
    const bhG = new THREE.Group();
    const bhBase = groundPoint(cam, 1030, 582);
    bhG.position.copy(bhBase);
    bhG.add(box(2.9, 1.85, 1.6, MAT.wood, 0, 0.93, 0));
    for (const s of [-1, 1]) {
      const roofP = box(1.6, 0.09, 1.7, MAT.roof, s * 0.72, 2.24, 0);
      roofP.rotation.z = s * -0.62;
      bhG.add(roofP);
    }
    bhG.add(box(0.85, 1.15, 0.07, MAT.woodDark, 0, 0.58, 0.83));
    bhG.add(box(0.7, 1.0, 0.05, MAT.wood, 0, 0.55, 0.87));
    const bhKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), MAT.brass);
    bhKnob.position.set(0.26, 0.58, 0.92);
    bhG.add(bhKnob);
    scene.add(bhG);
    // The end card on the boathouse wall, once the light is kept.
    const card = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.59),
      new THREE.MeshStandardMaterial({ map: TEX.endcard, roughness: 0.85 }));
    const cardP = planePoint(cam, 1030, 430, bhBase.z + 0.86);
    card.position.set(cardP.x, cardP.y, bhBase.z + 0.86);
    card.visible = false;
    scene.add(card);
    dyn.endCard = card;

    // The signpost at the top of the path.
    const signG = new THREE.Group();
    const signP = groundPoint(cam, 121, 580);
    signG.position.copy(signP);
    signG.add(cyl(0.05, 0.06, 1.55, MAT.woodDark, 0, 0.78, 0, 8));
    const board1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.24, 0.04),
      new THREE.MeshStandardMaterial({ map: TEX.signLamp, roughness: 0.9 }));
    board1.position.set(0, 1.32, 0);
    signG.add(board1);
    const board2 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.24, 0.04),
      new THREE.MeshStandardMaterial({ map: TEX.signBoat, roughness: 0.9 }));
    board2.position.set(0, 1.02, 0);
    signG.add(board2);
    scene.add(signG);
    // The rope coil on the grass, until Wren takes it.
    const ropeG = new THREE.Group();
    const ropeP = groundPoint(cam, 330, 604);
    ropeG.position.copy(ropeP);
    for (let i = 0; i < 2; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.19 - i * 0.055, 0.04, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.9 }));
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.045 + i * 0.06;
      coil.castShadow = true;
      ropeG.add(coil);
    }
    scene.add(ropeG);
    dyn.ropeCoil = ropeG;
    // The flare box on the path.
    const flareG = new THREE.Group();
    const flareP = groundPoint(cam, 700, 528);
    flareG.position.copy(flareP);
    flareG.add(box(0.55, 0.3, 0.3,
      new THREE.MeshStandardMaterial({ color: 0x9c2a1c, roughness: 0.7 }), 0, 0.15, 0));
    for (let i = 0; i < 3; i++) {
      const fl = cyl(0.032, 0.032, 0.34,
        new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.6 }),
        -0.15 + i * 0.15, 0.42, 0, 8);
      fl.rotation.z = (i - 1) * 0.14;
      flareG.add(fl);
      const tip = cyl(0.033, 0.033, 0.07,
        new THREE.MeshStandardMaterial({ color: 0xa42422, roughness: 0.6 }),
        -0.15 + i * 0.15 + (i - 1) * -0.024, 0.60, 0, 8);
      tip.rotation.z = (i - 1) * 0.14;
      flareG.add(tip);
    }
    scene.add(flareG);
    // Gorse bushes at the cliff edges.
    const gorseMat = new THREE.MeshStandardMaterial({ color: 0x3d4f2c, roughness: 1 });
    const gorseDot = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.8 });
    const grng = rng32(777);
    for (const [gx, gy, gr] of [[180, 484, 0.55], [1120, 662, 0.65], [80, 662, 0.5]]) {
      const gp = groundPoint(cam, gx, gy);
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(gr * rr(grng, 0.6, 1), 10, 8), gorseMat);
        b.position.set(gp.x + rr(grng, -0.4, 0.4), gr * 0.5, gp.z + rr(grng, -0.3, 0.3));
        b.castShadow = true;
        scene.add(b);
      }
      for (let i = 0; i < 7; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), gorseDot);
        d.position.set(gp.x + rr(grng, -gr, gr), rr(grng, 0.2, gr * 1.1), gp.z + rr(grng, -0.3, 0.45));
        scene.add(d);
      }
    }

    scene.fog = new THREE.Fog(0x584a5e, 20, 75);
    const wren = makeKeeper(MAT.coatRed);
    wren.scale.setScalar(0.66);
    scene.add(wren);

    return { scene, cam, rig, bd, dyn, wren, floorY: 620, fog: scene.fog };
  }

  // -------------------------------------------------------- state pass

  // Put one built world into the game's current state: light-state,
  // lamp lit or dark, the ship's answer to the signal, Wren's stance.
  function applyState(w, S, frame) {
    const st = STATE_STYLE[S.light];
    applyRig(w.rig, S.light);
    w.bd.skyMat.map = SKY[S.light];
    w.bd.skyMat.needsUpdate = false;
    w.bd.seaMat.color.setHex(st.seaTint);
    if (w.fog) w.fog.color.setHex(st.fog);

    // Wren stands where the game says, on this scene's floor line.
    const wp = groundPoint(w.cam, S.wrenX, w.floorY);
    w.wren.position.copy(wp);
    w.wren.rotation.y = S.wrenFacing > 0 ? 0.42 : -0.42;
    if (S.wrenTarget !== null && !S.shot) {
      const bob = Math.abs(Math.sin(S.walkingPhase * 5));
      w.wren.position.y += bob * 0.035;
      w.wren.rotation.z = Math.sin(S.walkingPhase * 5) * 0.03;
    } else {
      w.wren.rotation.z = 0;
    }

    const d = w.dyn;
    if (S.scene === 'lamp') {
      const lit = S.flags.lit;
      MAT.lampGlass.emissiveIntensity = lit ? 3.4 : 0.0;
      d.lampLight.intensity = lit ? 16 : 0;
      d.beam.visible = lit;
      if (lit) d.beam.rotation.y = 0.38 * Math.sin(frame * 0.012);
      d.ship.position.x = S.flags.signalled ? d.shipX.signalled : d.shipX.dusk;
      d.led.material.emissiveIntensity = S.light === 'night' ? 1.8 : 0;
      d.crankWheel.rotation.z = S.flags.oiled ? frame * 0.02 : 0;
    } else if (S.scene === 'cottage') {
      const flick = Math.sin(frame * 0.4) * 0.35 + Math.sin(frame * 1.7) * 0.2;
      d.fireMat.emissiveIntensity = 2.1 + flick;
      d.stoveLight.intensity = 4.6 + flick * 1.4;
      const lampOn = S.light !== 'dawn';
      d.tableShade.material.emissiveIntensity = lampOn ? 0.9 : 0.05;
      d.tableLight.intensity = lampOn ? 3.4 : 0;
      d.chestLid.rotation.x = S.flags.chestOpen ? -1.72 : 0;
      d.chestInside.visible = S.flags.chestOpen;
      d.tin.visible = !S.flags.hasSardines && !S.flags.fedCat;
    } else if (S.scene === 'cliff') {
      const dawn = S.light === 'dawn';
      d.wreckLamp.emissiveIntensity = (!dawn && (frame % 100) < 55) ? 2.4 : 0.05;
      d.towerLamp.emissiveIntensity = S.flags.lit ? 1.7 : 0.35;
      d.towerBeam.visible = S.flags.lit;
      const met = S.flags.metAldous;
      d.aldous.visible = met;
      if (met) {
        const wave = -2.35 + Math.sin(frame * 0.16) * 0.38;
        d.aldous.userData.armR.rotation.z = wave;
        d.aldous.userData.armR.position.set(0.40, 1.28, 0);
      }
      d.endCard.visible = met;
      d.ropeCoil.visible = !S.flags.ropeTaken;
    }
  }

  // Render the current scene into the game's 2D context.
  function paint(ctx, S, frame) {
    const w = WORLD[S.scene];
    if (!w) return;
    applyState(w, S, frame);
    renderer.render(w.scene, w.cam);
    ctx.drawImage(glCanvas, 0, 0);
  }

  return { available, paint };
})();
