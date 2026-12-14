// 3D «De Schaar» для /over/ — процедурные трим-ножницы (two Extrude-лезвия, кольца Torus, винт, упор для пальца) на резиновом коврике с кудряшками шерсти.
// Idle: медленный поворот, раз в ~3 с «щёлк» (лезвия смыкаются, кудряшка падает); drag — вращение, клик — щелчок. Без внешних моделей, three r170.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function bladeGeo(side) {   // лезвие: длинный клин от винта к кончику + хвостовик к кольцу
  const s = new THREE.Shape();
  s.moveTo(0, -.03); s.quadraticCurveTo(.6, -.035 * side, 1.25, .004 * side); s.lineTo(1.25, .012 * side); s.quadraticCurveTo(.6, .05, 0, .045);
  s.lineTo(-.32, .03); s.quadraticCurveTo(-.45, .02, -.5, -.04 * side); s.lineTo(-.46, -.06 * side); s.quadraticCurveTo(-.3, -.04, 0, -.03);
  const g = new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2, curveSegments: 12 });
  g.scale(1, 2.2, 1); g.translate(0, 0, -.007); return g;
}
export async function initSchaar(opts) {
  const { canvas, onSnip = () => {} } = opts;
  const mob = matchMedia('(max-width: 760px)').matches, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl2');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !mob; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); scene.environmentIntensity = .9;
  const camera = new THREE.PerspectiveCamera(30, 1, .05, 30);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffc9a8, .6));
  const key = new THREE.DirectionalLight(0xfff4e8, 2.4); key.position.set(1.5, 3, 1.5); key.castShadow = !mob; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0x6f9bff, 1.6); rim.position.set(-2, 1.5, -2); scene.add(rim);
  // коврик: серый рифлёный (как верх trimtafel)
  const matTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#7d8189'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#6c7078'; for (let i = 0; i < 256; i += 8) x.fillRect(0, i, 256, 4); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, .04, 64), new THREE.MeshStandardMaterial({ map: matTex, roughness: .9 })); mat.position.y = -.02; mat.receiveShadow = true; scene.add(mat);
  // кудряшки шерсти на коврике
  const curlG = new THREE.TorusGeometry(.028, .007, 6, 18, Math.PI * 1.7); const curlM = new THREE.MeshStandardMaterial({ color: 0xffc9a8, roughness: .9 });
  const N = mob ? 26 : 46, curls = new THREE.InstancedMesh(curlG, curlM, N), r = rng(5), D = new THREE.Object3D(), cBase = [];
  for (let i = 0; i < N; i++) { const a = r() * 6.28, d = .35 + r() * .8; cBase.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, ry: r() * 6.28, rx: r() * 6.28, s: .7 + r() * .8 });
    curls.setColorAt(i, new THREE.Color(0xffc9a8).lerp(new THREE.Color(i % 3 ? 0xfff0e4 : 0xf2a37e), r() * .6)); }
  curls.castShadow = !mob; scene.add(curls);
  // ножницы
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd4d9e0, metalness: 1, roughness: .16, clearcoat: .4 });
  const ringM = new THREE.MeshPhysicalMaterial({ color: 0x0047AB, roughness: .35, clearcoat: .8 });
  const piv = new THREE.Group(); scene.add(piv);
  const mkHalf = side => { const g = new THREE.Group(); const b = new THREE.Mesh(bladeGeo(side), steel); b.castShadow = true; g.add(b);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.11, .022, 12, 40), ringM); ring.position.set(-.6, -.07 * side, 0); ring.scale.set(1, side > 0 ? 1 : .85, 1); ring.castShadow = true; g.add(ring);
    if (side < 0) { const rest = new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 8, 20, Math.PI), steel); rest.position.set(-.62, .1, 0); rest.rotation.z = Math.PI; g.add(rest); }
    g.position.z = side * .012; piv.add(g); return g; };
  const A = mkHalf(1), B = mkHalf(-1);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .06, 20), steel); screw.rotation.x = Math.PI / 2; piv.add(screw);
  piv.rotation.x = -Math.PI / 2; piv.position.y = .07; piv.scale.setScalar(.95);
  const grp = new THREE.Group(); scene.add(grp); grp.add(piv); grp.add(curls);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  let spin = .5, spinV = 0, down = false, lx = 0, moved = 0, snipT = -9;
  const host = canvas.parentElement;
  host.addEventListener('pointerdown', e => { down = true; moved = 0; lx = e.clientX; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', e => { if (!down) return; const d = (e.clientX - lx) / 140; lx = e.clientX; moved += Math.abs(d); spin += d; spinV = d; });
  host.addEventListener('pointerup', e => { down = false; if (moved < .05) { snipT = performance.now() / 1000; onSnip(e.clientX, e.clientY); } });
  let vis = true; new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(canvas);
  const t0 = performance.now() / 1000;
  (function frame() {
    requestAnimationFrame(frame); if (!vis || document.hidden) return;
    const t = performance.now() / 1000;
    if (!down) { spin += spinV + (RM ? 0 : .0025); spinV *= .92; }
    const auto = RM ? 1 : (t - t0) % 3.2 / 3.2, sn = clamp((t - snipT) / .45);
    const close = Math.max(ss(clamp((auto - .55) / .12)) * (1 - ss(clamp((auto - .75) / .2))), sn < 1 ? Math.sin(Math.PI * sn) : 0);
    const open = .42 * (1 - close);
    A.rotation.z = open / 2; B.rotation.z = -open / 2;
    grp.rotation.y = spin;
    cBase.forEach((c, i) => { D.position.set(c.x, .01, c.z); D.rotation.set(Math.PI / 2 + c.rx * .1, c.ry, 0); D.scale.setScalar(c.s); D.updateMatrix(); curls.setMatrixAt(i, D.matrix); });
    curls.instanceMatrix.needsUpdate = true;
    camera.position.set(.2, 1.7, 2.3); camera.lookAt(-.05, 0, 0);
    renderer.render(scene, camera);
  })();
  return { renderer };
}
