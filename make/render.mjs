// 가상 전시실을 만들고 카메라를 움직여 영상으로 뽑는다. 실제 장소·사람·상표가 없다. 질감도 여기서 그린다.
//   cd make && npm i && node render.mjs walk|turn <출력 폴더> [장면 수]
//   node render.mjs <카메라.json> <출력 폴더>   [{eye, target, fov?}, ...] 자리마다 그림 한 장. 만든 3D 와 비교할 때 쓴다
// 결과: <출력 폴더>/<이름>.mp4 와 진짜 카메라 자리 <이름>-정답.json
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const [arg, out, count = '300'] = process.argv.slice(2), cams = arg?.endsWith('.json') && JSON.parse(await readFile(arg)), move = cams ? 'cams' : arg, N = cams ? cams.length : +count;
const paths = {
  // 옆으로 걷기: 앞을 보고 8m 옆으로. 손 흔들림을 조금 넣는다
  walk: t => { const x = -4 + 8 * t, s = Math.sin(t * 60) * .012; return { eye: [x, 1.4 + s, 0], target: [x + s, 1.3 + s, -5] }; },
  // 제자리에서 돌기: 같은 자리에서 왼쪽 45도에서 오른쪽 45도까지
  turn: t => { const a = (t - .5) * Math.PI / 2; return { eye: [0, 1.4, 0], target: [Math.sin(a) * 5, 1.3, -Math.cos(a) * 5] }; },
};
if (!(cams || paths[move]) || !out) { console.error('node render.mjs walk|turn|<카메라.json> <출력 폴더> [장면 수]'); process.exit(1); }

const page = `<!doctype html><script type="importmap">{"imports":{"crucible":"/node_modules/@codepawlhq/crucible/build/crucible.module.js"}}</script>
<canvas width="1280" height="720"></canvas><script type="module">
import { CrucibleRenderer, box, cylinder, sphere } from 'crucible';
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (R() - .5) * 26; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0);
  return { image: c, colorSpace: 'srgb' }; };
const hsl = (h, s, l) => 'hsl(' + h + ' ' + s + '% ' + l + '%)';
const spots = (g, w, h, n, r, hue) => { for (let i = 0; i < n; i++) { g.fillStyle = hsl(hue + R() * 30, 18, 25 + R() * 50); g.globalAlpha = .35; g.beginPath(); g.ellipse(R() * w, R() * h, R() * r, R() * r, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
const brick = tex(4096, 1024, (g, w, h) => { g.fillStyle = '#b9b0a4'; g.fillRect(0, 0, w, h); for (let y = 0, k = 0; y < h; y += 32, k++) for (let x = -40 * (k % 2); x < w; x += 80) { g.fillStyle = hsl(14 + R() * 14, 30 + R() * 15, 38 + R() * 24); g.fillRect(x + 2, y + 2, 76, 28); } spots(g, w, h, 500, 26, 15); });
const floor = tex(2048, 1024, (g, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 256) { const o = (y / 64 % 2) * 128; g.fillStyle = hsl(30 + R() * 10, 32, 34 + R() * 22); g.fillRect(x - o, y, 254, 62); g.fillRect(x - o + 2048, y, 254, 62); } spots(g, w, h, 700, 18, 28); });
const paint = () => tex(512, 512, (g, w, h) => { g.fillStyle = hsl(R() * 360, 40, 75); g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = hsl(R() * 360, 60, 25 + R() * 55); g.beginPath(); if (R() > .5) g.ellipse(R() * w, R() * h, 15 + R() * 80, 15 + R() * 80, R() * 3, 0, 7); else { g.moveTo(R() * w, R() * h); g.lineTo(R() * w, R() * h); g.lineTo(R() * w, R() * h); } g.fill(); } });
const crate = () => tex(512, 512, (g, w, h) => { for (let x = 0; x < w; x += 64) { g.fillStyle = hsl(32 + R() * 12, 38, 40 + R() * 22); g.fillRect(x, 0, 61, h); } spots(g, w, h, 160, 16, 30); g.strokeStyle = '#4b3620'; g.lineWidth = 34; g.strokeRect(17, 17, w - 34, h - 34); });
const m = (p, s, a = 0) => new Float32Array([s[0] * Math.cos(a), 0, -s[0] * Math.sin(a), 0, 0, s[1], 0, 0, s[2] * Math.sin(a), 0, s[2] * Math.cos(a), 0, ...p, 1]);
const parts = [], add = (geometry, p, s, map, a) => parts.push({ name: 'p' + parts.length, geometry, matrix: m(p, s, a), material: { color: [1, 1, 1], metallic: 0, roughness: .95, emission: 0, map } });
// 기본 도형에는 질감 좌표가 없다: 상자는 면마다, 둥근 것은 둘레와 높이로 붙인다
const uv = (g, round) => { const p = g.positions, n = g.normals, u = new Float32Array(p.length / 3 * 2);
  for (let i = 0; i < p.length / 3; i++) { const [x, y, z] = p.slice(i * 3, i * 3 + 3), ax = [0, 1, 2].map(k => Math.abs(n[i * 3 + k])), k = ax.indexOf(Math.max(...ax));
    u.set(round ? [Math.atan2(z, x) / Math.PI / 2 + .5, .5 - y] : k == 0 ? [z + .5, .5 - y] : k == 1 ? [x + .5, z + .5] : [x + .5, .5 - y], i * 2); }
  return { ...g, uvs: u }; };
const B = uv(box()), C = uv(cylinder(40), 1), S = uv(sphere(40, 24), 1);
add(B, [0, -.03, -2], [16, .1, 8], floor); add(B, [0, 2, -5.1], [16, 4, .2], brick);
for (let i = 0; i < 6; i++) add(B, [-6 + i * 2.4, 1.75 + (i % 2) * .25, -4.97], [1.3, 1.1, .06], paint());
for (const [x, z, h, a] of [[-4.6, -3.4, .9, .3], [-3, -2.7, .6, -.5], [-.9, -3.6, 1.1, .7], [1.2, -2.8, .7, .2], [3.1, -3.5, 1, -.3], [5, -2.9, .65, .6]]) add(B, [x, h / 2, z], [h, h, h], crate(), a);
for (const x of [-2, 2.2]) add(C, [x, 1, -4.1], [.35, 2, .35], paint());
for (const [x, z] of [[-3, -2.7], [1.2, -2.8]]) add(S, [x, x < 0 ? .85 : .95, z], [.25, .25, .25], paint());
const canvas = document.querySelector('canvas'), r = new CrucibleRenderer(canvas, parts, { samples: 4, memoryBudgetMiB: 512, background: [.8, .84, .88] });
window.shot = c => { r.render({ ...c, up: [0, 1, 0], fov: c.fov ?? 37.8 }); return canvas.toDataURL('image/jpeg', .95); };
</script>`;

const server = createServer(async (q, s) => {
  if (q.url === '/') return s.writeHead(200, { 'Content-Type': 'text/html' }).end(page);
  try { const f = await readFile(new URL('.' + q.url, import.meta.url)); s.writeHead(200, { 'Content-Type': 'text/javascript' }).end(f); } catch { s.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
await mkdir(`${out}/${move}`, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', args: ['--use-angle=metal'] });
const tab = await browser.newPage(); tab.on('pageerror', e => { console.error(e.message); process.exit(1); });
await tab.goto(`http://127.0.0.1:${server.address().port}/`); await tab.waitForFunction(() => window.shot);
const truth = [];
for (let i = 0; i < N; i++) {
  const c = cams ? cams[i] : paths[move](i / (N - 1)); truth.push(c);
  await writeFile(`${out}/${move}/${String(i + 1).padStart(5, '0')}.jpg`, Buffer.from((await tab.evaluate(c => window.shot(c), c)).split(',')[1], 'base64'));
}
await browser.close(); server.close();
if (cams) process.exit();
await writeFile(`${out}/${move}-정답.json`, JSON.stringify(truth));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', `${out}/${move}/%05d.jpg`, '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', `${out}/${move}.mp4`]);
console.log(`${out}/${move}.mp4`, N, '장면');
