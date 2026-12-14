// 3D «De Tondeuse» — процедурная беспроводная машинка для стрижки (three.js r170, без внешних моделей) над полем шерсти (InstancedMesh).
// Поза — чистая функция прогресса скролла pose(p): hero → проезд по шерсти (дорожка) → встаёт → разлёт 7 частей с выносками → тур 3 частей → сборка → «aan» → вторая дорожка.
// Режимы: full (главная, sticky-секция 1000vh) / idle (over: вращение drag, клик = aan/uit). Mobile: своя камера, 900 волосков, без postFX/теней, выноски скрыты.
// ?p=0.4 — стоп-кадр (часы стоят), ?nofx=1 — без postFX, ?debug — window.__tondeuse.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvasTex(w, h, fn, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
const C = { schuim: 0xECEFEA, melk: 0xFAFBF7, inkt: 0x121A2E, kobalt: 0x0047AB, koraal: 0xFF8A65, vacht: 0xFFC9A8, mos: 0x4C6B1F, avond: 0x0A1A48 };

function backdrop() {
  return canvasTex(512, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f8f2ea'); g.addColorStop(.5, '#f5ece1'); g.addColorStop(1, '#efdccb'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = x.createRadialGradient(w * .7, h * .28, 10, w * .7, h * .28, w * .65); r.addColorStop(0, 'rgba(255,252,246,.85)'); r.addColorStop(1, 'rgba(255,252,246,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h);
  });
}
function rrectShape(w, h, r) { const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; }
function plate(w, h, d, r = .012) { const g = new THREE.ExtrudeGeometry(rrectShape(w, h, r), { depth: d, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g; }

// ---------- модель (единицы ≈ дм; ось машинки — локальная Y, голова с ножами у y=0) ----------
function buildTondeuse(mob) {
  const root = new THREE.Group(), parts = [];
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xc9ced6, metalness: 1, roughness: .2, clearcoat: .3 });
  const steelD = new THREE.MeshPhysicalMaterial({ color: 0x9aa1ab, metalness: 1, roughness: .32 });
  const mk = (name, anchor) => { const g = new THREE.Group(); g.name = name; g.userData.anchor = new THREE.Vector3(...anchor); g.userData.mats = []; root.add(g); parts.push(g); return g; };
  const reg = (g, m) => { g.userData.mats.push({ m, c: m.color.clone() }); return m; };
  const D4 = new THREE.Object3D();
  // 1 Behuizing — эргономичный корпус: тело вращения со ступенчатым профилем (голова с ножами → талия → рукоять → хвост), изогнуто «бананом»,
  //   разделено на переднюю и заднюю скорлупу; резиновые вставки по бокам, вентиляция сзади, светлое кольцо-шов у головы
  const pts = [[0, .05], [.1, .055], [.13, .09], [.142, .18], [.15, .3], [.162, .45], [.168, .6], [.19, .78], [.205, .95], [.195, 1.12], [.165, 1.28], [.13, 1.4], [.07, 1.47], [0, 1.49]].map(([r, y]) => new THREE.Vector2(r, y));
  const bx = y => -.09 * Math.pow((y - .05) / 1.43, 2);
  const bend = geo => { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setX(i, a.getX(i) + bx(y)); } a.needsUpdate = true; geo.computeVertexNormals(); return geo; };
  const body = mk('behuizing', [.2, 1.25, .05]);
  const bodyM = reg(body, new THREE.MeshPhysicalMaterial({ color: 0x0b3f9a, roughness: .32, metalness: 0, clearcoat: .5, clearcoatRoughness: .12, envMapIntensity: .7, side: THREE.DoubleSide }));
  const halves = [-Math.PI / 2, Math.PI / 2].map(ph => { const geo = new THREE.LatheGeometry(pts, mob ? 30 : 56, ph, Math.PI); geo.scale(1, 1, .66); bend(geo); const m = new THREE.Mesh(geo, bodyM); m.castShadow = true; body.add(m); return m; });
  const rubM = reg(body, new THREE.MeshStandardMaterial({ color: C.inkt, roughness: .85 }));
  const seamM = reg(body, new THREE.MeshPhysicalMaterial({ color: C.melk, roughness: .35, clearcoat: .6 }));
  const seam = new THREE.Mesh(new THREE.TorusGeometry(.172, .011, 8, 48), seamM); seam.rotation.x = Math.PI / 2; seam.scale.set(1, .66, 1); seam.position.set(bx(.345), .345, 0); halves[1].add(seam);
  const vent = new THREE.InstancedMesh(new RoundedBoxGeometry(.012, .07, .02, 1, .005), rubM, 5);
  for (let i = 0; i < 5; i++) { D4.position.set(-.04 + i * .02 + bx(1.22), 1.22, -.1); D4.rotation.set(0, 0, 0); D4.updateMatrix(); vent.setMatrixAt(i, D4.matrix); } halves[1].add(vent);
  const capM = reg(body, new THREE.MeshPhysicalMaterial({ color: C.melk, roughness: .4, clearcoat: .6 }));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), capM); cap.scale.set(1, .4, .66); cap.position.set(bx(1.465), 1.465, 0); halves[1].add(cap);
  // 2 Motor — цилиндр, медные кольца обмотки (InstancedMesh), эксцентрик
  const motor = mk('motor', [.1, .56, 0]);
  const motorM = reg(motor, new THREE.MeshStandardMaterial({ color: 0x3a3f4a, metalness: .6, roughness: .45 }));
  const mc = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .3, 28), motorM); mc.position.y = .56; mc.castShadow = true; motor.add(mc);
  const copper = reg(motor, new THREE.MeshStandardMaterial({ color: 0xc8743a, metalness: 1, roughness: .28 }));
  const coils = new THREE.InstancedMesh(new THREE.TorusGeometry(.09, .011, 8, 32), copper, 9);
  for (let i = 0; i < 9; i++) { D4.position.set(0, .44 + i * .03, 0); D4.rotation.set(Math.PI / 2, 0, 0); D4.updateMatrix(); coils.setMatrixAt(i, D4.matrix); } motor.add(coils);
  const ecc = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .08, 16), steel); ecc.position.set(.02, .37, 0); motor.add(ecc);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .2, 10), steel); shaft.position.y = .3; motor.add(shaft);
  // 3 Accu — блок с 4 светодиодами
  const accu = mk('accu', [.12, 1.02, .04]);
  const accuM = reg(accu, new THREE.MeshStandardMaterial({ color: 0x23293a, roughness: .55 }));
  const ab = new THREE.Mesh(new RoundedBoxGeometry(.2, .3, .11, 3, .025), accuM); ab.position.set(bx(1.02), 1.02, 0); ab.castShadow = true; accu.add(ab);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), reg(accu, new THREE.MeshStandardMaterial({ color: C.koraal, roughness: .6 }))); lab.position.set(bx(1.02), 1.04, .056); accu.add(lab);
  const leds = []; for (let i = 0; i < 4; i++) { const m = new THREE.MeshStandardMaterial({ color: 0x223015, emissive: C.mos, emissiveIntensity: .2 }); const s = new THREE.Mesh(new THREE.SphereGeometry(.012, 10, 8), m); s.position.set(-.054 + i * .036 + bx(1.02), .91, .057); accu.add(s); leds.push(m); }
  // 4 Schakelaar — ползунок на лицевой стороне + светящееся кольцо
  const sw = mk('schakelaar', [0, .8, .16]);
  const swM = reg(sw, new THREE.MeshPhysicalMaterial({ color: C.melk, roughness: .35, clearcoat: .8 }));
  const swb = new THREE.Mesh(new RoundedBoxGeometry(.075, .15, .04, 3, .018), swM); swb.position.set(bx(.8), .8, .135); sw.add(swb);
  const knobM = reg(sw, new THREE.MeshStandardMaterial({ color: C.inkt, roughness: .5 }));
  const knob = new THREE.Mesh(new RoundedBoxGeometry(.05, .05, .03, 2, .012), knobM); knob.position.set(bx(.8), .77, .157); sw.add(knob);
  const ringM = new THREE.MeshStandardMaterial({ color: 0xffd9c4, emissive: C.koraal, emissiveIntensity: .0, roughness: .3 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.06, .007, 8, 40), ringM); ring.position.set(bx(.8), .8, .137); ring.scale.set(1, 1.6, 1); sw.add(ring);
  // плоская лицевая грань под выключатель (светлая панель на передней скорлупе)
  const panM = reg(body, new THREE.MeshPhysicalMaterial({ color: C.melk, roughness: .45, clearcoat: .4 }));
  const pan = new THREE.Mesh(new RoundedBoxGeometry(.17, .5, .03, 3, .014), panM); pan.position.set(bx(.8), .8, .112); halves[0].add(pan);
  // 5 Vaste mes — гребёнка: пластина + 22 отдельных зуба с закруглёнными концами
  const vaste = mk('vaste', [.18, .0, 0]);
  const vM = reg(vaste, steel.clone());
  const vp = new THREE.Mesh(plate(.34, .07, .022), vM); vp.position.set(0, .045, 0); vp.castShadow = true; vaste.add(vp);
  const tv = new THREE.InstancedMesh(new RoundedBoxGeometry(.012, .085, .022, 2, .0055), vM, 22);
  for (let i = 0; i < 22; i++) { D4.position.set(-.16 + i * (.32 / 21), -.02, 0); D4.rotation.set(0, 0, 0); D4.updateMatrix(); tv.setMatrixAt(i, D4.matrix); } vaste.add(tv);
  // 6 Snijmes — подвижный нож поверх гребёнки (тёмная сталь), колеблется ±
  const snij = mk('snijmes', [.16, .02, .03]);
  const snM = reg(snij, steelD.clone());
  const sp = new THREE.Mesh(plate(.29, .045, .01), snM); sp.position.set(0, .05, .018); snij.add(sp);
  const ts = new THREE.InstancedMesh(new RoundedBoxGeometry(.011, .05, .01, 2, .005), snM, 16);
  for (let i = 0; i < 16; i++) { D4.position.set(-.135 + i * (.27 / 15), .01, .018); D4.updateMatrix(); ts.setMatrixAt(i, D4.matrix); } snij.add(ts);
  // 7 Opzetkam — насадка-гребень (прозрачная абрикосовая); надевается только в разборе — в работе нож открыт
  const kam = mk('opzetkam', [.2, -.1, .04]);
  const kamM = reg(kam, new THREE.MeshPhysicalMaterial({ color: C.vacht, roughness: .3, transparent: true, opacity: .7 }));
  const kb = new THREE.Mesh(plate(.38, .05, .028), kamM); kb.position.set(0, .1, .04); kam.add(kb);
  const ribG = new RoundedBoxGeometry(.012, .18, .026, 2, .006); ribG.translate(0, -.09, 0);
  const ribs = new THREE.InstancedMesh(ribG, kamM, 16);
  for (let i = 0; i < 16; i++) { D4.position.set(-.17 + i * (.34 / 15), .09, .05); D4.rotation.set(-.35, 0, 0); D4.updateMatrix(); ribs.setMatrixAt(i, D4.matrix); } kam.add(ribs);
  return { root, parts, halves, leds, ringM, knob, snij, kamM, kam };
}
// разлёт: смещение каждой части в локальных координатах машинки (ось Y), at — порядок
const EXPL = [{ o: [0, 0, 0], at: .0 }, { o: [.38, .02, .12], at: .2 }, { o: [.4, .5, .12], at: .3 }, { o: [.1, .32, .78], at: .4 }, { o: [.05, -.36, .1], at: .1 }, { o: [.12, -.62, .3], at: .15 }, { o: [.18, -.92, .2], at: .05 }];
export const TD3 = { EXPL_A: .34, T0: .48, TD: .0733, ASM_A: .7, TOUR: [5, 6, 2] };
const LANE1 = .35, LANE2 = -.45, LANE_W = .2, X0 = -2.3, X1 = 2.4;

function buildFur(n, mob) {   // мягкие изогнутые пряди: широкое основание, сильный изгиб, светлый кончик
  const geo = new THREE.PlaneGeometry(.034, 1, 1, 6); geo.translate(0, .5, 0);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), x = pos.getX(i); pos.setX(i, x * (1 - y * .8) + y * y * .3); pos.setZ(i, Math.sin(y * 3.2) * .05); pos.setY(i, y * (1 - y * .25));
    const c = .5 + .5 * Math.pow(y, .7); col[i * 3] = c; col[i * 3 + 1] = c; col[i * 3 + 2] = c * .97; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false;
  const r = rng(7), S = [], cA = new THREE.Color(0xf6dcc8), cB = new THREE.Color(0xf0b694), cC = new THREE.Color(0xfbefe4), tc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = (r() - .5) * 5.8, z = (r() - .5) * 2.1;
    S.push({ x, z, yaw: r() * Math.PI * 2, tilt: .15 + r() * .45, len: .07 + r() * .05 });
    const clump = Math.sin(x * 2.3 + 1) * Math.cos(z * 3.1) > .35; tc.copy(cC).lerp(clump ? cB : cA, clump ? .5 + .4 * r() : .2 + .5 * r()); mesh.setColorAt(i, tc);
  }
  mesh.instanceColor.needsUpdate = true;
  return { mesh, S };
}

export async function initTondeuse(opts) {
  const { canvas, mode = 'full', section, labels = [], onProgress = () => {} } = opts;
  const mob = matchMedia('(max-width: 760px)').matches, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const QP = new URLSearchParams(location.search), PFIX = QP.get('p');
  onProgress(.15);
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl2');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, alpha: mode === 'idle', powerPreference: 'high-performance' });
  let dprMax = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.6), dprScale = 1;
  renderer.setPixelRatio(dprMax); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !mob; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  if (mode !== 'idle') { scene.background = new THREE.Color(0xf5ece1); scene.fog = new THREE.Fog(0xf5ece1, 7, 15); }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); scene.environmentIntensity = .55;
  const camera = new THREE.PerspectiveCamera(32, 1, .05, 40);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf1e2d4, .55));
  const key = new THREE.DirectionalLight(0xfff4e8, 2.6); key.position.set(3, 4.5, 2); key.castShadow = !mob; key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3, bottom: -3, near: .5, far: 14 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; scene.add(key);
  const rim = new THREE.DirectionalLight(0x6f9bff, 2.0); rim.position.set(-3, 2.2, -2.5); scene.add(rim);
  const bounce = new THREE.PointLight(0xffb48a, 1.2, 4, 1.5); bounce.position.set(0, -.1, 1); scene.add(bounce);
  onProgress(.3);
  const M = buildTondeuse(mob);
  const clip = new THREE.Group(); clip.add(M.root); scene.add(clip);
  let fur = null;
  if (mode === 'full') {
    fur = buildFur(mob ? 900 : 2200, mob); scene.add(fur.mesh);
    const gTex = canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); g.addColorStop(0, '#f3dccb'); g.addColorStop(.7, '#f4e4d6'); g.addColorStop(1, 'rgba(245,236,225,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(7, 3), new THREE.MeshStandardMaterial({ map: gTex, transparent: true, roughness: 1, depthWrite: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.002; scene.add(ground);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(9, 6.5), new THREE.ShadowMaterial({ opacity: .2 })); sh.rotation.x = -Math.PI / 2; sh.receiveShadow = true; sh.position.y = .001; scene.add(sh);
  } else {
    const shTex = canvasTex(256, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(18,26,46,.35)'); g.addColorStop(1, 'rgba(18,26,46,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .7), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = -.08; scene.add(blob);
  }
  onProgress(.5);
  let composer = null, grade = null;
  if (!mob && !QP.has('nofx') && mode === 'full') {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'), import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/ShaderPass.js'), import('three/addons/postprocessing/OutputPass.js')]);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), .18, .4, .98));
    grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D tDiffuse;uniform float uT;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=1.-dot(d,d)*.6;c.rgb*=vec3(1.02,1.,.96);c.rgb*=mix(.93,1.,v);c.rgb+=(h(vUv*vec2(1280.,720.)+uT)-.5)*.01;gl_FragColor=c;}' });
    composer.addPass(grade); composer.addPass(new OutputPass());
  }
  onProgress(.65);
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dprMax * dprScale); renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = (mob ? 42 : 32) * (w / h < 1 ? 1.15 : 1);
    if (mode === 'full' && !mob) camera.setViewOffset(w, h, -w * .13, 0, w, h); else if (mode === 'full') camera.setViewOffset(w, h, 0, h * .16, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(dprMax * dprScale); composer.setSize(w, h); }
  }
  addEventListener('resize', resize); resize();

  // ---------- поза (чистые функции p) ----------
  const { EXPL_A, T0, TD, ASM_A, TOUR } = TD3;
  const QL = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, Math.PI / 2, 'ZYX'));   // лёжа: ножи вперёд (+X), лицо вверх
  const QY = new THREE.Quaternion(), QT = new THREE.Quaternion(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QS = new THREE.Quaternion();
  const Yax = new THREE.Vector3(0, 1, 0), Zax = new THREE.Vector3(0, 0, 1);
  function lying(yaw, out) { QY.setFromAxisAngle(Yax, yaw); QT.setFromAxisAngle(Zax, -.1); return out.copy(QY).multiply(QT).multiply(QL); }
  function standing(yaw, out) { return out.setFromAxisAngle(Yax, yaw); }
  const head1 = p => p < .12 ? X0 : lerp(X0, X1, ss(seg(p, .12, .26)) * .25 + seg(p, .12, .26) * .75);
  const head2 = p => p < .86 ? X1 : lerp(X1, X0, seg(p, .86, .97));
  function partE(i, p) { const ex = EXPL[i]; return ss(seg(p, EXPL_A + ex.at * .25, EXPL_A + .05 + ex.at * .25)) * (1 - ss(seg(p, ASM_A + (.4 - ex.at) * .15, ASM_A + .03 + (.4 - ex.at) * .15))); }
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), W = new THREE.Vector3();
  function clipPose(p, tsec) {
    if (mode === 'idle') { standing(spinDrag + (RM ? 0 : tsec * .25), clip.quaternion); clip.position.set(0, -.05, 0); return { on: power }; }
    const fl = PFIX != null || RM ? 0 : Math.sin(tsec * 1.4) * .025;
    let on = 1;
    if (p < .06) { lying(-.3, clip.quaternion); QA.setFromAxisAngle(new THREE.Vector3(0, 1, 0).applyQuaternion(clip.quaternion), .5); clip.quaternion.premultiply(QA); clip.position.set(.35, .6 + fl, .35); }
    else if (p < .12) { const t = ss(seg(p, .06, .12)); lying(-.3, QA); lying(0, QB); clip.quaternion.slerpQuaternions(QA, QB, t); clip.position.set(lerp(.35, X0, t), lerp(.6, .2, t) + fl * (1 - t), lerp(.35, LANE1, t)); }
    else if (p < .26) { lying(0, clip.quaternion); clip.position.set(head1(p), .2, LANE1); }
    else if (p < .34) { const t = ss(seg(p, .26, .34)); lying(0, QA); standing(-.55, QB); clip.quaternion.slerpQuaternions(QA, QB, t); clip.position.set(lerp(X1, 0, t), lerp(.2, .28, t) + Math.sin(Math.PI * t) * .5, lerp(LANE1, 0, t)); }
    else if (p < .8) { const lift = ss(seg(p, .335, .38)) * (1 - ss(seg(p, .77, .8))); standing(-.55 + (PFIX != null || RM ? 0 : Math.sin(tsec * .3) * .04), clip.quaternion); clip.position.set(0, .28 + lift * .95, 0); on = p < EXPL_A + .02 ? 1 : p > ASM_A + .08 ? 1 : 0; }
    else if (p < .86) { const t = ss(seg(p, .8, .86)); standing(-.55, QA); lying(Math.PI, QB); clip.quaternion.slerpQuaternions(QA, QB, t); clip.position.set(lerp(0, X1, t), lerp(.28, .2, t) + Math.sin(Math.PI * t) * .45, lerp(0, LANE2, t)); }
    else { lying(Math.PI, clip.quaternion); clip.position.set(head2(p), .2, LANE2); }
    return { on: p < .8 ? on : ss(seg(p, .815, .835)) };
  }
  // шерсть: длина волоска = f(положение ножа) — обратимо
  const DM = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3();
  let furKey = '';
  function furPose(p) {
    if (!fur) return;
    const h1 = p < .12 ? -99 : head1(Math.min(p, .26)), h2 = p < .86 ? 99 : head2(p);
    const key = h1.toFixed(3) + '|' + h2.toFixed(3) + (p > .3 && p < .8 ? 's' : '');
    if (key === furKey) return; furKey = key;
    const standCut = p > .3 && p < .8;
    for (let i = 0; i < fur.S.length; i++) {
      const s = fur.S[i]; let k = 1;
      if (Math.abs(s.z - LANE1) < LANE_W) k = Math.min(k, lerp(1, .28, ss((h1 - s.x + .04) / .14)));
      if (Math.abs(s.z - LANE2) < LANE_W) k = Math.min(k, lerp(1, .28, ss((s.x - h2 + .04) / .14)));
      if (standCut && s.x * s.x + s.z * s.z < .05) k = Math.min(k, .5);
      E3.set(s.tilt * (.4 + .6 * k), s.yaw, 0); Q.setFromEuler(E3); S3.set(1, s.len * k, 1); P3.set(s.x, 0, s.z); DM.compose(P3, Q, S3); fur.mesh.setMatrixAt(i, DM);
    }
    fur.mesh.instanceMatrix.needsUpdate = true;
  }
  const DIM = new THREE.Color(0xc9cdd6);
  function setFocus(idx, amt) { M.parts.forEach((g, i) => { const d = idx < 0 || i === idx ? 0 : amt * .6; g.userData.mats.forEach(o => { if (o.c) o.m.color.copy(o.c).lerp(DIM, d); }); }); }
  const hov = M.parts.map(() => ({ v: 0, x: 0 }));
  function pose(p, tsec) {
    const st = clipPose(p, tsec);
    M.parts.forEach((g, i) => { const ex = EXPL[i], e = mode === 'idle' ? 0 : partE(i, p); g.position.set(ex.o[0] * e, ex.o[1] * e, ex.o[2] * e + hov[i].x); });
    const e0 = mode === 'idle' ? 0 : partE(0, p);
    M.halves[0].position.z = .55 * e0; M.halves[1].position.z = -.45 * e0; M.halves[0].rotation.y = -.35 * e0; M.halves[1].rotation.y = .15 * e0;
    const on = st.on;
    M.kam.visible = mode === 'idle' || partE(6, p) > .02;
    M.snij.position.x = on > .5 && !RM && PFIX == null ? Math.sin(tsec * 377) * .006 : 0;
    M.ringM.emissiveIntensity = on * 1.6 + (p > .815 && p < .86 && mode === 'full' ? Math.sin(Math.PI * seg(p, .815, .86)) * 2 : 0);
    M.knob.position.y = lerp(.75, .83, on);
    M.leds.forEach((m, i) => { m.emissive.setHex(on > .5 ? (i < 3 ? C.mos : C.koraal) : C.mos); m.emissiveIntensity = on > .5 ? 1.4 : .15; });
    if (on > .5 && !RM && PFIX == null && mode === 'full') { clip.position.y += Math.sin(tsec * 120) * .0012; }
    clip.updateMatrixWorld(true);
    furPose(p);
    let fi = -1, fa = 0;
    if (mode === 'full' && p >= T0 && p < T0 + TD * 3) { const k = Math.min(2, Math.floor((p - T0) / TD)), u = (p - T0) % TD / TD; fi = TOUR[k]; fa = ss(seg(u, .1, .3)) * (1 - ss(seg(u, .9, 1))); }
    else if (hoverPart >= 0 && mode === 'full') { fi = hoverPart; fa = .35; }
    setFocus(fi, fa);
  }
  // ---------- камера ----------
  const camP = new THREE.Vector3(), tgt = new THREE.Vector3(), A1 = new THREE.Vector3(), A2 = new THREE.Vector3(), B1 = new THREE.Vector3(), B2 = new THREE.Vector3();
  const SA = new THREE.Spherical(), SB = new THREE.Spherical(), SC = new THREE.Spherical();
  function anchorWorld(i, out) { const g = M.parts[i]; return out.copy(g.userData.anchor).applyMatrix4(g.matrixWorld); }
  function shot(name, p, outP, outT) {
    if (name === 'intro') { outP.set(2.0, 1.25, 3.0); outT.set(.15, .45, .2); }
    else if (name === 'drive') { const x = head1(Math.min(Math.max(p, .12), .26)); outP.set(x - .3, 1.15, 2.6); outT.set(x - .45, .15, LANE1); }
    else if (name === 'stand') { outP.set(1.5, 1.2, 2.9); outT.set(0, .85, 0); }
    else if (name === 'wide') { outP.set(2.4, 1.9, 5.8); outT.set(.15, 1.15, 0); }
    else if (name === 'drive2') { const x = head2(Math.max(p, .86)); outP.set(x + .6, 1.25, 2.4); outT.set(x + .5, .15, LANE2); }
    else if (name === 'end') { outP.set(-1.2, 2.6, 3.6); outT.set(-.1, .1, -.1); }
    else { const pi = TOUR[name]; anchorWorld(pi, outT); outP.copy(outT).add(W.set(.8, .6, 1.1)); outT.x -= .12; }
  }
  function cam(p) {
    if (mode === 'idle') { camP.set(1.7, 1.3, 2.9); tgt.set(0, .7, 0); return; }
    let a, b, t;
    if (p < .05) { a = b = 'intro'; t = 0; }
    else if (p < .14) { a = 'intro'; b = 'drive'; t = seg(p, .05, .14); }
    else if (p < .25) { a = b = 'drive'; t = 0; }
    else if (p < .34) { a = 'drive'; b = 'stand'; t = seg(p, .25, .34); }
    else if (p < .4) { a = 'stand'; b = 'wide'; t = seg(p, .34, .4); }
    else if (p < T0) { a = b = 'wide'; t = 0; }
    else if (p < T0 + TD * 3) { const q = (p - T0) / TD + .3, k = Math.min(2, Math.floor(q)); a = k === 0 ? 'wide' : k - 1; b = k; t = Math.min(1, (q - k) / .6); }
    else if (p < .79) { a = 2; b = 'wide'; t = seg(p, T0 + TD * 3, .76); }
    else if (p < .87) { a = 'wide'; b = 'drive2'; t = seg(p, .79, .87); }
    else if (p < .95) { a = b = 'drive2'; t = 0; }
    else { a = 'drive2'; b = 'end'; t = seg(p, .95, 1); }
    shot(a, p, A1, A2); shot(b, p, B1, B2); const e = ss(t);
    tgt.lerpVectors(A2, B2, e); SA.setFromVector3(A1.sub(A2)); SB.setFromVector3(B1.sub(B2));
    let dT = SB.theta - SA.theta; if (dT > Math.PI) dT -= Math.PI * 2; if (dT < -Math.PI) dT += Math.PI * 2;
    SC.set(lerp(SA.radius, SB.radius, e), lerp(SA.phi, SB.phi, e), SA.theta + dT * e);
    camP.setFromSpherical(SC).add(tgt);
  }
  // ---------- выноски ----------
  function placeLabels(p) {
    if (!labels.length || mob) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, colX = w * .74, TOP = 96, BOT = h - 70, G = 64;
    const tourK = p >= T0 && p < T0 + TD * 3 ? Math.floor((p - T0) / TD) : -1, tourPart = tourK >= 0 ? TOUR[tourK] : -1;
    const pos = [];
    labels.forEach((el, i) => {
      anchorWorld(i, W); W.project(camera);
      let a = 0;
      if (p > EXPL_A + .05 && p < T0) a = ss(seg(p, EXPL_A + .05 + i * .006, EXPL_A + .07 + i * .006)) * (1 - ss(seg(p, T0 - .012, T0)));
      if (tourK >= 0) a = i === tourPart ? ss(seg((p - T0) % TD / TD, .25, .45)) * (1 - ss(seg((p - T0) % TD / TD, .9, 1))) : 0;
      const sx = (W.x * .5 + .5) * w, sy = (-W.y * .5 + .5) * h;
      if (W.z > 1 || sx < 0 || sx > w || sy < 0 || sy > h) a = 0;
      if (!el._w) el._w = el.offsetWidth || 240;
      pos.push({ el, a, sx, sy, y: sy });
    });
    const vx = pos.filter(o => o.a > 0).map(o => o.sx); const colAll = Math.min(w - 40 - 250, Math.max(colX * .9, (vx.length ? Math.max(...vx) : colX) + 90));
    pos.forEach(o => o.col = tourK >= 0 ? Math.min(w - 360, o.sx + 170) : colAll);
    const vis = pos.filter(o => o.a > 0).sort((a, b) => a.y - b.y);
    for (let k = 0; k < vis.length; k++) vis[k].y = Math.max(TOP, k ? Math.max(vis[k].y, vis[k - 1].y + G) : vis[k].y);
    if (vis.length) { const over = vis[vis.length - 1].y - BOT; if (over > 0) for (let k = vis.length - 1; k >= 0; k--) vis[k].y = Math.min(vis[k].y - over, k < vis.length - 1 ? vis[k + 1].y - G : Infinity); }
    pos.forEach(o => {
      const dx = Math.max(30, o.col - o.sx), dy = o.y - o.sy;
      o.el.style.opacity = o.a.toFixed(3); o.el.style.visibility = o.a > 0 ? 'visible' : 'hidden';
      o.el.style.transform = `translate(${o.sx.toFixed(1)}px, ${o.sy.toFixed(1)}px)`;
      o.el.style.setProperty('--lead', Math.hypot(dx, dy).toFixed(0) + 'px'); o.el.style.setProperty('--ang', Math.atan2(dy, dx).toFixed(3) + 'rad'); o.el.style.setProperty('--dy', dy.toFixed(0) + 'px');
      o.el.firstElementChild.style.left = (dx + 12).toFixed(0) + 'px';
    });
  }
  // ---------- курсор / наведение / drag / клик aan-uit ----------
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(-9, -9); let mx = 0, my = 0, smx = 0, smy = 0;
  let spinDrag = .4, spinV = 0, hoverPart = -1, power = 1;
  const host = canvas.parentElement;
  if (!mob) host.addEventListener('pointermove', ev => { const b = canvas.getBoundingClientRect(); mouse.set(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1); mx = mouse.x; my = mouse.y; }, { passive: true });
  host.addEventListener('pointerleave', () => { mouse.set(-9, -9); if (hoverPart >= 0) { hoverPart = -1; opts.onHover && opts.onHover(null); } });
  if (mode === 'idle') {
    let down = false, lx = 0, moved = 0;
    host.addEventListener('pointerdown', e => { down = true; moved = 0; lx = e.clientX; host.setPointerCapture(e.pointerId); });
    host.addEventListener('pointermove', e => { if (!down) return; const d = (e.clientX - lx) / 120; lx = e.clientX; moved += Math.abs(d); spinDrag += d; spinV = d; });
    host.addEventListener('pointerup', () => { down = false; if (moved < .05) power = power ? 0 : 1; }); host.addEventListener('pointercancel', () => { down = false; });
    setInterval(() => { if (!down) { spinDrag += spinV; spinV *= .9; } }, 16);
  }
  function hover() {
    if (mob || mouse.x < -2) return;
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(M.parts, true)[0];
    let idx = -1; if (hit) { let o = hit.object; while (o && !M.parts.includes(o)) o = o.parent; idx = M.parts.indexOf(o); }
    if (idx !== hoverPart) { hoverPart = idx; opts.onHover && opts.onHover(idx >= 0 ? opts.partNames[idx] : null); }
  }
  // ---------- цикл ----------
  let ps = PFIX != null ? +PFIX : 0, vis = true, last = performance.now(), slow = 0, fast = 0, warm = 0, idleT = 0;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { rootMargin: '20% 0px' }).observe(canvas);
  function progress() { if (!section) return 0; const b = section.getBoundingClientRect(); return clamp(-b.top / Math.max(1, b.height - innerHeight)); }
  let resolveWarm; const warmed = new Promise(res => resolveWarm = res);
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if ((!vis || document.hidden) && warm >= 24) return;
    const target = PFIX != null ? +PFIX : progress();
    const still = Math.abs(target - ps) < 1e-4 && hoverPart < 0;
    idleT += dt; if (still && warm >= 24 && mode === 'full' && idleT < 1 / 31) return;   // в покое — ~30 fps
    idleT = 0;
    ps += (target - ps) * (RM || QP.has('rec') ? 1 : 1 - Math.exp(-5 * dt));
    if (Math.abs(target - ps) < 1e-5) ps = target;
    smx += (mx - smx) * .05; smy += (my - smy) * .05;
    const ts = PFIX != null ? 0 : now / 1000;
    hov.forEach((hh, i) => { const t = i === hoverPart ? .05 : 0; hh.v += ((t - hh.x) * 190 - hh.v * 19) * dt; hh.x += hh.v * dt; });
    pose(ps, ts); cam(ps);
    if (mob && mode === 'full') { const em = ss(seg(ps, .34, .4)) * (1 - ss(seg(ps, .74, .8))); const k = 1 - ss(seg(ps, .08, .14)); camP.sub(tgt).multiplyScalar(1.1 + .35 * em + .45 * k).add(tgt); tgt.x -= .25 * k; camP.x -= .25 * k; tgt.y += .25 * em; camP.y += .25 * em; }
    camera.position.copy(camP); if (!RM && PFIX == null) { camera.position.x += smx * .12; camera.position.y += smy * .07; }
    camera.lookAt(tgt);
    if (grade) grade.uniforms.uT.value = ts * 60 % 1000;
    if (composer) composer.render(); else renderer.render(scene, camera);
    placeLabels(ps); hover();
    if (opts.onFrame) opts.onFrame(ps);
    if (dt > 1 / 40) { slow += dt; fast = 0; } else { fast += dt; slow = Math.max(0, slow - dt * .5); }
    if (slow > 1 && dprScale > .6) { dprScale -= .12; slow = 0; resize(); }
    if (fast > 4 && dprScale < 1) { dprScale = Math.min(1, dprScale + .06); fast = 0; resize(); }
    if (warm < 24) { warm++; onProgress(.65 + .35 * warm / 24); if (warm === 24) resolveWarm(); }
  }
  if (QP.has('debug')) window.__tondeuse = { renderer, scene, camera, M, composer };
  requestAnimationFrame(frame);
  await Promise.race([warmed, new Promise(res => setTimeout(res, 4000))]);
  onProgress(1);
  return { get p() { return ps; }, renderer };
}
