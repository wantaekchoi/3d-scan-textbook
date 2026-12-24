// 그림 1-1. 3D 장면 하나를 카메라 화면과 바깥에서 본 모습 두 곳에 그립니다. 만들기: npm run parallax
import * as THREE from 'three';

const $ = i => document.getElementById(i), W = 720, H = 460, RAD = Math.PI / 180, EYE = 1.15, WALK = 1, TURN = 15, FOV = 2 * Math.atan(H / W / 2 / .73) / RAD; // 초점거리 0.73, 폰의 1배 렌즈와 비슷합니다
const V = (x, y, z) => new THREE.Vector3(x, y, z), START = V(0, EYE, 0), CHAIR = V(.1, .75, -2.8), TREE = V(1.5, 2.5, -7);
const MOON = V(-Math.sin(20 * RAD), Math.tan(12 * RAD), -Math.cos(20 * RAD)).normalize(); // 달은 방향만 있습니다. 1m 걸을 때 바뀌는 각도가 0.0000002도도 안 됩니다

const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fa3c4');
const haze = new THREE.Fog('#8fa3c4', 12, 60);
scene.add(new THREE.HemisphereLight('#c9d6f2', '#77806f', 1.6));
const sun = new THREE.DirectionalLight('#fff1d6', 2.4); sun.position.set(-5, 9, 3); sun.target.position.set(0, 0, -4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); sun.shadow.normalBias = .02; scene.add(sun, sun.target);
const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...o });
const add = (geo, m, p, to = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

// 바닥: 1m 타일. 걸을 때 바닥도 함께 움직이는 것이 보입니다
const tile = document.createElement('canvas'); tile.width = tile.height = 128; const g = tile.getContext('2d'); g.fillStyle = '#b9c2b0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#afb9a6'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
const map = new THREE.CanvasTexture(tile); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(100, 100); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
add(new THREE.PlaneGeometry(200, 200), mat('#fff', { map }), [0, 0, 0]).rotation.x = -Math.PI / 2;

const chair = new THREE.Group(), wood = mat('#8a4b2a'); chair.position.set(CHAIR.x, 0, CHAIR.z); chair.rotation.y = 30 * RAD; scene.add(chair);
const box = (w, h, d, ...p) => add(new THREE.BoxGeometry(w, h, d), wood, p, chair);
box(.46, .05, .46, 0, .46, 0); for (const x of [-.2, .2]) { box(.045, .46, .045, x, .23, .2); box(.045, .98, .045, x, .49, -.2); } for (const y of [.66, .8, .94]) box(.4, .07, .025, 0, y, -.2);
add(new THREE.CylinderGeometry(.1, .15, 1.9, 12), mat('#6d4a30'), [TREE.x, .95, TREE.z]);
for (const [x, y, z, r] of [[0, 2.5, 0, .95], [.55, 2.2, .2, .6], [-.55, 2.25, .1, .62], [.1, 3.1, -.1, .6]]) add(new THREE.IcosahedronGeometry(r, 2), mat('#4f7d4c', { flatShading: true }), [TREE.x + x, y, TREE.z + z]);
const moon = new THREE.Mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshBasicMaterial({ color: '#fff6d0', fog: false })); scene.add(moon);

const eye = new THREE.PerspectiveCamera(FOV, W / H, .05, 900), side = new THREE.OrthographicCamera(-4.9, 4.9, 4.9 * H / W, -4.9 * H / W, .1, 80); // 나란히 보내는 투영이라 평행한 선이 평행하게 보입니다
side.position.set(12, 14, 4.5); side.lookAt(.2, .9, -3.4); side.updateMatrixWorld();
const outer = new THREE.Group(); scene.add(outer);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const draw = (cam, id) => { renderer.render(scene, cam); $(id).getContext('2d').drawImage(renderer.domElement, 0, 0, W, H); };
const at = (p, cam) => { const q = p.clone().project(cam); return [(q.x + 1) * W / 2, (1 - q.y) * H / 2]; };
const text = ([x, y], s, anchor = 'middle') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}">${s}</text>`;
const line = (a, b, color, faint, dash) => { const [p, q] = [at(a, side), at(b, side)]; return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${color}" stroke-width="4" stroke-dasharray="${dash}" opacity="${faint ? .5 : 1}"/>`; };

const dark = mat('#1c2430'), pale = mat('#8b919b'), edge = new THREE.LineBasicMaterial({ color: '#1f4e8c' });
function body(p, turn, faint) { // 바깥에서 본 카메라와 화각
  const c = new THREE.Group(), m = faint ? pale : dark; c.position.copy(p); c.rotation.y = -turn; add(new THREE.BoxGeometry(.34, .2, .1), m, [0, 0, 0], c); add(new THREE.CylinderGeometry(.06, .06, .08, 16), m, [0, 0, -.08], c).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(.015, .015, EYE, 8), m, [0, -EYE / 2, 0], c);
  if (!faint) { const d = 1.1, y = d * Math.tan(FOV / 2 * RAD), x = y * W / H, k = [[-x, y], [x, y], [x, -y], [-x, -y]].map(([a, b]) => V(a, b, -d)), pts = k.flatMap((q, i) => [V(0, 0, 0), q, q, k[(i + 1) % 4]]); c.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), edge)); }
  outer.add(c);
}
const azimuth = (p, from) => Math.atan2(p.x - from.x, from.z - p.z) / RAD, deg = v => Math.round(Math.abs(v));

let walk = true;
function show() {
  const v = +$('mv').value / 50, moved = v !== 0, now = START.clone(), turn = walk ? 0 : v * TURN * RAD; if (walk) now.x += v * WALK;
  eye.position.copy(now); eye.rotation.set(0, -turn, 0); eye.updateMatrixWorld(); moon.position.copy(now).addScaledVector(MOON, 400); moon.lookAt(now);
  outer.visible = false; moon.visible = true; scene.fog = haze; draw(eye, 'eye');
  for (const c of [...outer.children]) { c.traverse(o => o.geometry?.dispose()); outer.remove(c); }
  if (moved && walk) body(START, 0, true); body(now, turn, false); outer.visible = true; moon.visible = false; scene.fog = null; draw(side, 'side');
  const far = p => p.clone().addScaledVector(MOON, 4.2), both = moved && walk, foot = p => at(V(p.x, 0, p.z), side), left = v < 0 ? now : START, right = v < 0 ? START : now;
  $('sideT').innerHTML = (both ? line(START, CHAIR, '#c8281f', true, '10 8') + line(START, far(START), '#1f4e8c', true, '4 8') : '') + line(now, CHAIR, '#c8281f', false, '10 8') + line(now, far(now), '#1f4e8c', false, '4 8');
  const d = { chair: azimuth(CHAIR, now) - azimuth(CHAIR, START), tree: azimuth(TREE, now) - azimuth(TREE, START) }, name = (p, s, dx, dy, a) => { const [x, y] = at(p, side); return text([x + dx, y + dy], s, a); };
  $('sideT').innerHTML += name(V(TREE.x, 0, TREE.z), '나무', 0, 34) + name(CHAIR, both ? `의자 (두 선 사이 ${deg(d.chair)}도)` : '의자', 34, 6, 'start') + name(far(left), '달 방향', 0, -12)
    + (both ? name(V(left.x, 0, 0), left === now ? '지금 위치' : '처음 위치', 10, 30, 'end') + name(V(right.x, 0, 0), right === now ? '지금 위치' : '처음 위치', 18, 34, 'start') : name(V(0, 0, 0), '카메라', 0, 34));
  $('mvt').textContent = !moved ? '슬라이더를 좌우로 움직여 보세요. 카메라 화면과 바깥에서 본 모습이 함께 바뀝니다.' : walk ? `옆으로 ${Math.abs(v * WALK).toFixed(1)}m 걸었습니다. 카메라에서 본 방향이 의자는 ${deg(d.chair)}도, 나무는 ${deg(d.tree)}도 바뀌었고 달은 그대로입니다. 바뀐 각도가 서로 다르므로 거리를 계산할 수 있습니다.`
    : `제자리에서 ${deg(turn / RAD)}도 돌았습니다. 화면에서 의자와 나무와 달이 모두 ${deg(turn / RAD)}도씩 움직였습니다. 바뀐 각도가 모두 같으므로 거리를 계산할 수 없습니다.`;
  $('walk').setAttribute('aria-pressed', walk); $('turn').setAttribute('aria-pressed', !walk);
}
$('mv').oninput = show; for (const k of ['walk', 'turn']) $(k).onclick = () => { walk = k === 'walk'; if ($('mv').value == 0) $('mv').value = 30; show(); }; show();
