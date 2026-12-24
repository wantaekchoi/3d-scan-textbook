// 그림 1-1. 3D 장면 하나를 카메라 화면과 뒤에서 내려다본 모습 두 곳에 그립니다. 만들기: npm run parallax
import * as THREE from 'three';

const $ = i => document.getElementById(i), W = 720, H = 460, BH = 640, RAD = Math.PI / 180, EYE = 1.15, WALK = 1, TURN = 8, FOV = 2 * Math.atan(H / W / 2 / .73) / RAD; // 초점거리 0.73, 폰의 1배 렌즈와 비슷합니다
const V = (x, y, z) => new THREE.Vector3(x, y, z), START = V(-.5, EYE, 0), CHAIR = V(-.9, .75, -2.8), TREE = V(.3, 2.5, -7);
const MOON = V(Math.sin(25 * RAD), Math.tan(12 * RAD), -Math.cos(25 * RAD)).normalize(); // 달은 방향만 있습니다. 1m 걸을 때 바뀌는 각도가 0.0000002도도 안 됩니다

const scene = new THREE.Scene(), sky = new THREE.Color('#8fa3c4');
const haze = new THREE.Fog('#8fa3c4', 12, 60);
scene.add(new THREE.HemisphereLight('#c9d6f2', '#77806f', 1.6));
const sun = new THREE.DirectionalLight('#fff1d6', 2.4); sun.position.set(-3, 14, 1); sun.target.position.set(0, 0, -4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); sun.shadow.normalBias = .02; scene.add(sun, sun.target);
const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...o });
const add = (geo, m, p, to = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

// 바닥: 1m 타일. 걸을 때 바닥도 함께 움직이는 것이 보입니다
const tile = document.createElement('canvas'); tile.width = tile.height = 128; const g = tile.getContext('2d'); g.fillStyle = '#b9c2b0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#afb9a6'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
const map = new THREE.CanvasTexture(tile); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(100, 100); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
const ground = add(new THREE.PlaneGeometry(200, 200), mat('#fff', { map }), [0, 0, 0]); ground.rotation.x = -Math.PI / 2;

const chair = new THREE.Group(), wood = mat('#8a4b2a'); chair.position.set(CHAIR.x, 0, CHAIR.z); chair.rotation.y = 30 * RAD; scene.add(chair);
const box = (w, h, d, ...p) => add(new THREE.BoxGeometry(w, h, d), wood, p, chair);
box(.46, .05, .46, 0, .46, 0); for (const x of [-.2, .2]) { box(.045, .46, .045, x, .23, .2); box(.045, .98, .045, x, .49, -.2); } for (const y of [.66, .8, .94]) box(.4, .07, .025, 0, y, -.2);
add(new THREE.CylinderGeometry(.1, .15, 1.9, 12), mat('#6d4a30'), [TREE.x, .95, TREE.z]);
for (const [x, y, z, r] of [[0, 2.5, 0, .95], [.55, 2.2, .2, .6], [-.55, 2.25, .1, .62], [.1, 3.1, -.1, .6]]) add(new THREE.IcosahedronGeometry(r, 2), mat('#4f7d4c', { flatShading: true }), [TREE.x + x, y, TREE.z + z]);
const moon = new THREE.Mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshBasicMaterial({ color: '#fff6d0', fog: false })); scene.add(moon);

const eye = new THREE.PerspectiveCamera(FOV, W / H, .05, 900), back = new THREE.OrthographicCamera(-4.7, 4.7, 4.7 * BH / W, -4.7 * BH / W, .1, 80); // 나란히 보내는 투영이라 평행한 선이 평행하게 보입니다
back.position.set(.2, 10.5, 8); back.lookAt(.2, .75, -4.2); back.updateMatrixWorld(); // 카메라 뒤에서 봐야 두 그림의 왼쪽과 오른쪽이 같습니다
const outer = new THREE.Group(); scene.add(outer);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setSize(W, BH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const render = cam => { const h = cam === eye ? H : BH; renderer.setViewport(0, 0, W, h); renderer.render(scene, cam); return [renderer.domElement, 0, BH - h, W, h, 0, 0, W, h]; };
const at = (p, cam) => { const q = p.clone().project(cam); return [(q.x + 1) * W / 2, (1 - q.y) * (cam === eye ? H : BH) / 2]; };
const RED = '#c8281f', GREEN = '#22642a', BLUE = '#1f4e8c';
const text = (x, y, s, color, anchor = 'middle') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" fill="${color}">${s}</text>`;
const line = (a, b, color, faint) => { const [p, q] = [at(a, back), at(b, back)]; return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${color}" stroke-width="4" ${faint ? 'stroke-dasharray="4 8"' : ''}/>`; };
const arrow = (x, to, y, color) => { const d = Math.sign(to - x) * 14, path = `M${x} ${y}H${to}m${-d} -10l${d} 10l${-d} 10`; return `<path d="${path}" fill="none" stroke="#fff" stroke-width="11"/><path d="${path}" fill="none" stroke="${color}" stroke-width="6"/>`; };

const dark = mat('#1c2430'), pale = mat('#8b919b');
function body(p, turn, m) {
  const c = new THREE.Group(); c.position.copy(p); c.rotation.y = -turn; add(new THREE.BoxGeometry(.4, .26, .12), m, [0, 0, 0], c); add(new THREE.CylinderGeometry(.08, .08, .14, 16), m, [0, 0, -.12], c).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(.02, .02, EYE, 8), m, [0, -EYE / 2, 0], c); c.traverse(o => { o.castShadow = false; }); outer.add(c);
}
const look = (p, turn) => { eye.position.copy(p); eye.rotation.set(0, -turn, 0); eye.updateMatrixWorld(); moon.position.copy(p).addScaledVector(MOON, 400); moon.lookAt(p); return [CHAIR, TREE, moon.position].map(q => at(q, eye)); };

const ghost = document.createElement('canvas'); ghost.width = W; ghost.height = H; // 처음 모습
let walk = true;
function show() {
  const v = +$('mv').value / 50, moved = v > 0, now = START.clone(), turn = walk ? 0 : v * TURN * RAD; if (walk) now.x += v * WALK;
  outer.visible = false; moon.visible = true;
  const from = look(START, 0); scene.background = null; ground.visible = false; const g = ghost.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(...render(eye));
  const to = look(now, turn); scene.background = sky; scene.fog = haze; ground.visible = true; const c = $('eye').getContext('2d'); c.drawImage(...render(eye));
  if (moved) { c.globalAlpha = .35; c.drawImage(ghost, 0, 0); c.globalAlpha = 1; }
  const names = ['의자', '나무', '달'], colors = [RED, GREEN, BLUE], rows = [300, 150, 100], still = i => walk && i === 2;
  $('eyeT').innerHTML = names.map((n, i) => (moved && !still(i) ? arrow(from[i][0], to[i][0], rows[i], colors[i]) : '') + text((from[i][0] + to[i][0]) / 2, rows[i] + (i === 2 ? 62 : -22), moved && still(i) ? n + ' 그대로' : n, colors[i])).join('');

  for (const c of [...outer.children]) { c.traverse(o => o.geometry?.dispose()); outer.remove(c); }
  if (moved && walk) body(START, 0, pale); body(now, turn, dark); outer.visible = true; moon.visible = false; scene.fog = null; $('side').getContext('2d').drawImage(...render(back));
  const both = moved && walk, far = p => p.clone().addScaledVector(MOON, 6), azimuth = (p, q) => Math.atan2(p.x - q.x, q.z - p.z) / RAD, [chair, tree] = [CHAIR, TREE].map(p => Math.round(azimuth(p, START) - azimuth(p, now)));
  const ray = (p, faint) => { const [a, b] = [at(p, back), at(far(p), back)], g = Math.atan2(b[1] - a[1], b[0] - a[0]), tip = t => `L${b[0]} ${b[1]}L${b[0] - 20 * Math.cos(g + t)} ${b[1] - 20 * Math.sin(g + t)}`; return line(p, far(p), BLUE, faint) + `<path d="M${b[0]} ${b[1]}${tip(.5)}${tip(-.5)}" fill="none" stroke="${BLUE}" stroke-width="4"/>`; };
  const rays = (p, faint) => line(p, CHAIR, RED, faint) + line(p, TREE, GREEN, faint) + ray(p, faint), tag = (p, s, dx, dy, color, a) => { const [x, y] = at(p, back); return text(x + dx, y + dy, s, color, a); };
  const curve = (pts, color) => `<polyline points="${pts.map(p => at(p, back).join()).join(' ')}" fill="none" stroke="${color}" stroke-width="5"/>`, steps = f => Array.from({ length: 9 }, (_, k) => f(k / 8));
  const arc = (o, color, r) => curve(steps(k => START.clone().lerp(now, k).sub(o).setLength(r).add(o)), color); // 물체에서 두 카메라를 향한 선 사이의 호
  const half = Math.atan(Math.tan(FOV / 2 * RAD) * W / H), aim = (t, extra) => { const [o, ...e] = [now, ...[-half, half].map(a => V(now.x + 3.4 * Math.sin(t + a), EYE, now.z - 3.4 * Math.cos(t + a)))].map(p => at(p, back)); return `<path d="M${e[0]}L${o}L${e[1]}" fill="none" stroke="#fff" stroke-width="4" ${extra}/>`; };
  $('sideT').innerHTML = (walk ? '' : (moved ? aim(0, 'stroke-dasharray="4 8"') + curve(steps(k => V(now.x + 3.2 * Math.sin(half + turn * k), EYE, now.z - 3.2 * Math.cos(half + turn * k))), '#1c2430') + tag(V(now.x + 3.4 * Math.sin(half + turn), EYE, now.z - 3.4 * Math.cos(half + turn)), `${+(turn / RAD).toFixed(1)}도`, 14, 8, '#1c2430', 'start') : '') + aim(turn, '')) + (both ? rays(START, true) : '') + rays(now, false) + (both ? arc(CHAIR, RED, 1.5) + arc(TREE, GREEN, 4.2) : '')
    + tag(CHAIR, both ? `의자 ${chair}도` : '의자', -34, 8, RED, 'end') + tag(TREE, both ? `나무 ${tree}도` : '나무', -92, 8, GREEN, 'end') + tag(far(now), '달 방향', 8, -46, BLUE) + tag(far(now), '(아주 멀리)', 8, -16, BLUE)
    + (both ? tag(START, '처음 위치', -26, 10, '#4a525e', 'end') + tag(now, '지금 위치', 26, 10, '#1c2430', 'start') : tag(START, '카메라', -26, 10, '#1c2430', 'end'));
  $('mvt').textContent = !moved ? '슬라이더를 오른쪽으로 밀어 보세요.' : walk ? `카메라가 오른쪽으로 ${(v * WALK).toFixed(1)}m 이동했습니다. 카메라에서 본 방향이 가까운 의자는 ${chair}도, 먼 나무는 ${tree}도 바뀌었고 달은 그대로입니다. 많이 바뀐 물체가 더 가까이 있습니다.`
    : `카메라가 제자리에서 오른쪽으로 ${+(turn / RAD).toFixed(1)}도 돌았습니다. 화면에서는 의자, 나무, 달이 모두 왼쪽으로 ${+(turn / RAD).toFixed(1)}도씩 똑같이 움직였습니다. 어느 것이 가까운지 알 수 없습니다.`;
  $('sideC').textContent = walk ? '카메라와 물체를 뒤에서 내려다본 모습. 점선은 처음 위치에서, 실선은 지금 위치에서 바라본 방향입니다.' : '카메라와 물체를 뒤에서 내려다본 모습. 흰 선 안쪽이 화면에 보이는 범위이고 점선은 처음 범위입니다.';
  $('mv0').textContent = walk ? '처음 위치' : '처음 방향';
  $('mvr').textContent = walk ? '오른쪽 1m' : `오른쪽 ${TURN}도`;
  $('mvl').textContent = walk ? '카메라를 오른쪽으로 옮겨 보세요' : '카메라를 오른쪽으로 돌려 보세요';
  $('walk').setAttribute('aria-pressed', walk); $('turn').setAttribute('aria-pressed', !walk);
}
$('mv').oninput = show; for (const k of ['walk', 'turn']) $(k).onclick = () => { walk = k === 'walk'; show(); }; show();
