// Soygun: buzun altındaki şehirden ısı çekirdeği çalma. Fikir denemesi, tek dosya.
import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

let seed = 11
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const rr = (a, b) => a + R() * (b - a)
const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp
const el = id => document.getElementById(id)

const gl = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
gl.setPixelRatio(Math.min(devicePixelRatio, 1.5))
gl.shadowMap.enabled = true
gl.shadowMap.type = T.PCFShadowMap
gl.toneMapping = T.ACESFilmicToneMapping
gl.toneMappingExposure = 1.15
document.body.prepend(gl.domElement)
const scene = new T.Scene()
scene.background = new T.Color('#071722')
scene.fog = new T.FogExp2('#0a2230', 0.027)
const cam = new T.PerspectiveCamera(74, 1, 0.05, 95)
cam.rotation.order = 'YXZ'
scene.add(cam)

// ---------- dokular ----------
function tex(size, draw, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = size
  draw(c.getContext('2d'), size)
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8
  if (srgb) t.colorSpace = T.SRGBColorSpace
  return t
}
const blot = (g, s, n, r0, r1, a) => { for (let i = 0; i < n; i++) { const x = R() * s, y = R() * s, r = rr(r0, r1), v = R() > .5 ? 255 : 0
  for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { if (x + dx < -r || x + dx > s + r || y + dy < -r || y + dy > s + r) continue
    const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, `rgba(${v},${v},${v},${a})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2) } } }
function crackLines(g, s, col, n, w) {
  g.strokeStyle = col; g.lineCap = 'round'
  const go = (x, y, a, l, k) => { g.lineWidth = k; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < l; i++) { a += rr(-.5, .5); x += Math.cos(a) * s * .045; y += Math.sin(a) * s * .045; g.lineTo(x, y); if (R() < .2 && k > .8) { g.stroke(); go(x, y, a + rr(-1.3, 1.3), l * .5 | 0, k * .6); g.lineWidth = k; g.beginPath(); g.moveTo(x, y) } } g.stroke() }
  for (let i = 0; i < n; i++) go(s * .5 + rr(-40, 40), s * .5 + rr(-40, 40), i / n * 6.28 + rr(-.3, .3), 15, w)
}
const stoneBump = tex(512, (g, s) => {
  g.fillStyle = '#909090'; g.fillRect(0, 0, s, s); blot(g, s, 420, 4, 42, .13)
  g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 5
  for (let r = 0; r < 4; r++) { const y = r * s / 4; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); for (let k = 0; k < 2; k++) { const x = (k + (r % 2) * .5) * s / 2 + 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s / 4); g.stroke() } }
})
const stoneCol = tex(512, (g, s) => { g.fillStyle = '#7d8a92'; g.fillRect(0, 0, s, s); blot(g, s, 260, 10, 90, .1); g.strokeStyle = 'rgba(20,30,36,.6)'; g.lineWidth = 6; for (let r = 0; r < 4; r++) { const y = r * s / 4; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke() } }, true)
const iceBump = tex(512, (g, s) => { g.fillStyle = '#808080'; g.fillRect(0, 0, s, s); blot(g, s, 300, 10, 80, .16); crackLines(g, s, 'rgba(255,255,255,.35)', 5, 2) })
const iceCol = tex(512, (g, s) => { g.fillStyle = '#7fb4c8'; g.fillRect(0, 0, s, s); blot(g, s, 160, 20, 110, .09); crackLines(g, s, 'rgba(235,252,255,.55)', 6, 2.2) }, true)
const crackTex = tex(512, (g, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.shadowColor = '#ff7a20'; g.shadowBlur = 12; crackLines(g, s, '#ffb070', 9, 5) }, true)

const woodCol = tex(512, (g, s) => { g.fillStyle = '#6b4a31'; g.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${R() > .5 ? '25,14,8' : '170,120,80'},${rr(.05, .25)})`; g.lineWidth = rr(1, 4); const x = R() * s; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rr(-9, 9), s * .3, x + rr(-9, 9), s * .6, x, s); g.stroke() } g.fillStyle = 'rgba(8,4,2,.9)'; for (let i = 0; i < 5; i++) g.fillRect(i * s / 5, 0, 5, s) }, true)
const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({ map: t, roughness: .95 }) }
// ---------- yansıma ortamı ----------
{ const e = new T.Scene(), m = (c, i) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })
  e.add(new T.Mesh(new T.SphereGeometry(40, 16, 12), m('#0b2a38', .7)))
  const a = new T.Mesh(new T.CircleGeometry(9, 20), m('#bfefff', 5)); a.position.y = 26; a.rotation.x = Math.PI / 2; e.add(a)
  for (let i = 0; i < 7; i++) { const p = new T.Mesh(new T.PlaneGeometry(3, 16), m('#3f8ba3', 1.1)); p.position.set(Math.cos(i) * 24, 3, Math.sin(i) * 24); p.lookAt(0, 0, 0); e.add(p) }
  scene.environment = new T.PMREMGenerator(gl).fromScene(e, .04).texture; scene.environmentIntensity = .55 }

const stoneM = new T.MeshStandardMaterial({ map: stoneCol, bumpMap: stoneBump, bumpScale: 5, roughness: .82 })
const darkM = new T.MeshStandardMaterial({ color: '#04090d', roughness: .3 })
const iceM = new T.MeshStandardMaterial({ map: iceCol, bumpMap: iceBump, bumpScale: 4, roughness: .16, metalness: .05, emissive: '#0d3a4b', emissiveIntensity: .35 })
const snowM = new T.MeshStandardMaterial({ color: '#c4dde6', bumpMap: iceBump, bumpScale: 3, roughness: .95 })
const clearM = new T.MeshPhysicalMaterial({ color: '#8fd3e6', roughness: .08, transparent: true, opacity: .5, bumpMap: iceBump, bumpScale: 4, clearcoat: 1, emissive: '#0f4456', emissiveIntensity: .4, depthWrite: false })


// ---------- harita: her harf 4 metrelik bir kare ----------
// # bina  . buz sokak  , taş zemin  ~ boşluk  r oda  D buz tutmuş kapı  O açık kapı  K ocak  1-3 ısı kilidi
// n not  o yağ  H salon  P sütun  G büyük kapı  C çekirdek  E halat
const MAP = [
  '#######################', '#######HHHHHHHHH#######', '#######HPHHHHHPH#######', '#######HHHHCHHHH#######', '#######HPHHHHHPH#######', '#######HHHHHHHHH#######', '##########HHH##########', '##########GGG##########',
  '####......,,,......####', '####.####.,K,.####.####', '####.#rr#.,,,.#rr#.####', '####.D3rD.....Drn#.####', '####.#rr#.~~~.#rr#.####', '####.####.~~~.####.####', '####...............####', '######.####.####.######',
  '#rrr##.#rr#.#rr#.##rrr#', '#rorD..DrrO.OrrD..Drnr#', '#rrr#..#rr#.#rr#..#rrr#', '#####..####.####..#####', '#.....~##.....##~.....#', '#.###.~##..K..##~.###.#', '#.#r#..D.......D..#r#.#', '#.#1#.~##.....##~.#2#.#',
  '#.#D#..##.~~~.##..#D#.#', '#......##.~~~.##......#', '####.####.....####.####', '#rr#.#rr##...##rr#.#rr#', '#ro#.#rn##~~~##rr#.#or#', '#rrD.Orr##~~~##rrO.Drr#', '####.####.....####.####', '####......,,,......####',
  '#########.,K,.#########', '######rrO.,,,.Orr######', '######nr#.,E,.#ro######', '##########,,,##########', '#######################']
const C = 4, NJ = MAP.length, NI = 23, J0 = 34
const cx = i => (i - 11) * C, cz = j => (j - J0) * C, ci = x => Math.round(x / C) + 11, cj = z => Math.round(z / C) + J0
const ch = (i, j) => MAP[j]?.[i] ?? '#', id = (i, j) => j * NI + i
const IN = c => 'rn123oDO'.includes(c), DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const hash = (a, b) => { const v = Math.imul(a * 73856093 ^ b * 19349663, 1274126177) >>> 0; return (v % 1000) / 1000 }
const tall = (i, j) => j < 8 ? 17 : 10 + hash(i >> 2, j >> 2) * 8 + hash(i, j >> 1) * 1.5
const find = c => { const r = []; MAP.forEach((q, j) => [...q].forEach((v, i) => { if (v === c) r.push([i, j]) })); return r }

// ---------- şehir ----------
const KINDS = ['stone', 'dark', 'ice', 'snow', 'wood', 'iron', 'cloth'], bands = {}, X = new T.Matrix4()
const woodM = new T.MeshStandardMaterial({ map: woodCol, bumpMap: woodCol, bumpScale: 3, roughness: .85 }), ironM = new T.MeshStandardMaterial({ color: '#2b2f33', metalness: .7, roughness: .5 }), clothM = new T.MeshStandardMaterial({ color: '#b5562a', roughness: .95, side: T.DoubleSide })
let live = null // doluysa parçalar şehre değil bu listeye gider (kapı kanadı, büyük kapı)
function put(kind, g, x, y, z, ry = 0, rx = 0, rz = 0) { if (g.index) g = g.toNonIndexed(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)))
  if (live) { (live[kind] ??= []).push(g); return } g.applyMatrix4(X); g.computeBoundingBox(); const b = (Math.floor((g.boundingBox.min.z + g.boundingBox.max.z) / 2 / 20)) + '|' + kind; (bands[b] ??= []).push(g) }
function box(kind, w, h, d, x, y, z, ry, rx, rz) {
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > .5, ay = Math.abs(n.getY(i)) > .5; uv.setXY(i, uv.getX(i) * (ax ? d : w) / 4 + x * .13, uv.getY(i) * (ay ? d : h) / 4) }
  put(kind, g, x, y, z, ry, rx, rz)
}
function smooth(n) { const g = new T.IcosahedronGeometry(1, n); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4), p = m.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getZ(i) * .45 + p.getX(i) * .3; u[i * 2 + 1] = p.getY(i) * .6 } m.setAttribute('uv', new T.BufferAttribute(u, 2)); m.computeVertexNormals(); return m }
function lump(kind, r, x, y, z, sx, sy, sz) {
  const g = smooth(3), p = g.attributes.position, o = R() * 9
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = r * (1 + .16 * Math.sin(a * 4 + o) * Math.cos(c * 5 + o) + .1 * Math.sin(b * 9 + o)); p.setXYZ(i, a * k * sx, b * k * sy, c * k * sz) }
  g.computeVertexNormals(); put(kind, g, x, y, z)
}
const icicle = (x, y, z, h, r) => put('ice', new T.ConeGeometry(r, h, 7, 3), x, y - h / 2, z, R() * 6, Math.PI)
function arch(x, y, z, side, w, h) { // karanlık kemerli açıklık ve taş çerçevesi
  box('dark', .5, h, w, x, y + h / 2, z); put('dark', new T.CylinderGeometry(w / 2, w / 2, .5, 10), x, y + h, z, 0, 0, Math.PI / 2)
  put('stone', new T.TorusGeometry(w / 2 + .1, .17, 4, 9, Math.PI), x - side * .28, y + h, z, Math.PI / 2)
  for (const d of [-1, 1]) box('stone', .34, h, .3, x - side * .28, y + h / 2, z + d * (w / 2 + .1))
}
function shut(x, z, side) { const f = x - side * .3
  for (const d of [-1, 1]) { box('wood', .14, 2.9, .74, f, 1.55, z + d * .38); for (const y of [.7, 2.2]) box('iron', .18, .12, .7, f, y, z + d * .38) }
  put('iron', new T.TorusGeometry(.12, .025, 6, 14), f - side * .1, 1.4, z + .14, Math.PI / 2)
  lump('ice', 1, f - side * .02, rr(.3, .9), z + rr(-.4, .4), .22, rr(1, 1.7), rr(.6, .95)); for (let i = 0; i < 4; i++) icicle(f - side * .12, 3.1, z + rr(-.7, .7), rr(.3, .9), .06) }
function pane(x, y, z, side) { const f = x - side * .27; box('iron', .06, 2, .06, f, y + .95, z); for (const h of [.5, 1.2]) box('iron', .06, .06, .95, f, y + h, z) }
function table(x, z, w, d, y = .85) { box('wood', w, .08, d, x, y, z); for (const a of [-1, 1]) for (const b of [-1, 1]) box('wood', .09, y, .09, x + a * (w / 2 - .1), y / 2, z + b * (d / 2 - .1)) }

const lamps = [], blocks = [], doors = {}, papers = [], flasks = [], stoves = [], locks = []
function lantern(x, y, z, power = 9) { put('iron', new T.CylinderGeometry(.1, .12, .05, 10), x, y - .16, z); put('iron', new T.ConeGeometry(.13, .12, 10), x, y + .2, z)
  const p = new T.Vector3(x, y, z).applyMatrix4(X), b = new T.Mesh(new T.CylinderGeometry(.075, .075, .26, 12), new T.MeshBasicMaterial({ color: new T.Color(3.4, 1.9, .8) })); b.position.copy(p); scene.add(b); lamps.push({ p: p.clone().setY(p.y + .1), power, c: '#ffb061' }) }
const matOf = { stone: stoneM, dark: darkM, ice: iceM, snow: snowM, wood: woodM, iron: ironM, cloth: clothM }
function solo(fn) { live = {}; fn(); const g = new T.Group(); for (const k in live) { const m = new T.Mesh(mergeGeometries(live[k]), matOf[k]); m.castShadow = m.receiveShadow = true; g.add(m) } live = null; return g }
const face = (i, j, di, dj) => X.makeRotationY(di === 1 ? Math.PI : di === -1 ? 0 : dj === 1 ? Math.PI / 2 : -Math.PI / 2).setPosition(cx(i) + di * C / 2, 0, cz(j) + dj * C / 2) // yüz: yerel -x sokağa bakar

for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
  const c = ch(i, j), h = tall(i, j), x = cx(i), z = cz(j)
  X.identity()
  if (c === '#') { if (!DIR.some(([a, b]) => ch(i + a, j + b) !== '#') && !DIR.some(([a, b]) => ch(i + a, j + a) !== '#' || ch(i + a, j - a) !== '#')) continue
    box('stone', C, h + 30, C, x, h / 2 - 15, z); if (R() < .6) lump('snow', 1, x, h + .1, z, 2.1, .45, 2.1) }
  if (IN(c)) { box('stone', C, h - 3.7, C, x, (h + 3.7) / 2, z); box('stone', C, 30, C, x, -15, z); box('wood', C, .04, C, x, .01, z); if (!'DO'.includes(c)) for (const k of [-1, 1]) box('wood', C, .2, .22, x, 3.6, z + k) }
  if (',KEHPCG'.includes(c)) box('stone', C, 30, C, x, -15, z)
  if ('HPC'.includes(c)) box('stone', C, 2, C, x, 14, z)
  if (c === 'G') box('stone', C, 11, C, x, 11.5, z)
  if (c === 'P') { put('stone', new T.CylinderGeometry(.75, .9, 13, 16), x, 6.5, z); box('stone', 2.2, .7, 2.2, x, .3, z); blocks.push([x, z, 1.35]) }
  if (c === 'D' || c === 'O') { const ew = ch(i - 1, j) !== '#' && ch(i + 1, j) !== '#'; X.makeRotationY(ew ? 0 : Math.PI / 2).setPosition(x, 0, z)
    for (const k of [-1, 1]) { box('stone', C, 3.7, 1.1, 0, 1.85, k * 1.45); for (const e of [-1, 1]) box('stone', .3, 3, .3, e * 2.05, 1.5, k * 1.02) } box('stone', C, .8, 1.8, 0, 3.3, 0); for (const e of [-1, 1]) box('stone', .34, .4, 2.6, e * 2.05, 3.05, 0)
    const d = doors[id(i, j)] = { i, j, x, z, ew, open: c === 'O', m: 0, a: c === 'O' ? 1 : 0, leaf: [] }
    for (const k of [-1, 1]) { const g = solo(() => { box('wood', .12, 2.85, .88, 0, 1.43, -k * .44); for (const y of [.6, 2.2]) box('iron', .16, .12, .84, 0, y, -k * .44) }), w = new T.Group(); g.position.set(0, 0, k * .9); w.add(g); w.applyMatrix4(X); scene.add(w); d.leaf.push([g, k]) }
    if (c === 'D') { d.ice = new T.Group(); for (const e of [-1, 1]) { const g = solo(() => { lump('ice', 1, 0, .9, 0, .3, 1.7, .85); lump('ice', 1, 0, 2.2, .3, .22, .9, .6) }); g.position.x = e * .22; d.ice.add(g) } d.ice.applyMatrix4(X); scene.add(d.ice) }
    else for (const e of [-1, 1]) lantern(e * 2.35, 2.35, 1.35, 5) }
  // sokağa bakan cepheler
  if (c === '#' || c === 'D' || c === 'O') for (const [a, b] of DIR) { const q = ch(i + a, j + b); if (!'.,~KE'.includes(q)) continue
    face(i, j, a, b); const u = hash(i * 7 + a, j * 5 + b)
    if (c === '#') { if (u < .34 && q !== '~') { arch(0, 0, 0, 1, 1.5, 2.3); shut(0, 0, 1) } else if (u < .6) { put('stone', new T.CylinderGeometry(.3, .38, 4.2, 10), -.3, 2.1, 0) } else if (u < .8) { arch(0, 1.2, 0, 1, .95, 1.4); pane(0, 1.2, 0, 1) } else lump('ice', 1, .2, .6, 0, .9, rr(1.4, 3), 1.5) }
    for (let y = 5; y < Math.min(h - 2.5, 12); y += 4.2) { arch(0, y, 0, 1, .95, 1.5); pane(0, y, 0, 1) }
    box('stone', .5, .35, C + .02, -.15, 4.2, 0); box('stone', 1, .6, C + .1, -.1, h - .2, 0); for (let k = 0; k < 4; k++) icicle(-rr(.2, .5), k < 2 ? 4.05 : h - .4, rr(-2, 2), rr(.3, k < 2 ? 1 : 2.4), rr(.05, .16)) }
}
X.identity()
// oda eşyaları, notlar, yağlar
const wallPic = (i, j, a, b, mat, w, h, y) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(cx(i) + a * 1.97, y, cz(j) + b * 1.97); m.rotation.y = Math.atan2(-a, -b); scene.add(m) }
const back = (i, j) => DIR.find(([a, b]) => ch(i + a, j + b) === '#') || [0, 1]
for (const [i, j] of find('n')) { const [a, b] = back(i, j), x = cx(i) + a * 1.4, z = cz(j) + b * 1.4; table(x, z, 1, 1); blocks.push([x, z, .8]); lantern(x + .25, 1.08, z + .25, 11)
  const m = new T.Mesh(new T.BoxGeometry(.26, .012, .36), new T.MeshStandardMaterial({ color: '#f2e2b8', emissive: '#c98a35', emissiveIntensity: .5 })); m.position.set(x - .15, .91, z - .1); m.rotation.y = .3; scene.add(m); papers.push(m) }
papers.reverse(); { const o = find('n').reverse(); papers.sort((a, b) => b.position.z - a.position.z) }
const flaskM = new T.MeshStandardMaterial({ color: '#ff9a3d', emissive: '#ff6a10', emissiveIntensity: .9, roughness: .3 })
for (const [i, j] of find('o')) { const [a, b] = back(i, j), x = cx(i) + a * 1.3, z = cz(j) + b * 1.3; box('wood', .9, .8, .9, x, .4, z, .2); blocks.push([x, z, .75]); lantern(x + .3, 1.0, z - .3, 7); const m = new T.Mesh(new T.CylinderGeometry(.09, .12, .3, 14), flaskM); m.position.set(x - .1, .96, z + .1); scene.add(m); flasks.push({ m, x, z, on: true }) }
{ const [i, j] = [7, 28]; wallPic(i, j, 1, 0, picture(512, 384, (g, w, h) => { g.fillStyle = '#d8c9a4'; g.fillRect(0, 0, w, h); blot(g, w, 40, 20, 90, .05); g.lineWidth = 7; g.lineCap = 'round'
    g.strokeStyle = '#e07020'; g.beginPath(); g.arc(370, 130, 52, 0, 7); g.stroke(); for (let i = 0; i < 10; i++) { const q = i * .628; g.beginPath(); g.moveTo(370 + Math.cos(q) * 66, 130 + Math.sin(q) * 66); g.lineTo(370 + Math.cos(q) * 98, 130 + Math.sin(q) * 98); g.stroke() }
    const kid = (x, y, k, c) => { g.strokeStyle = c; g.beginPath(); g.arc(x, y - 70 * k, 20 * k, 0, 7); g.moveTo(x, y - 50 * k); g.lineTo(x, y); g.lineTo(x - 18 * k, y + 42 * k); g.moveTo(x, y); g.lineTo(x + 18 * k, y + 42 * k); g.moveTo(x - 30 * k, y - 30 * k); g.lineTo(x + 30 * k, y - 30 * k); g.stroke() }
    kid(70, 290, 1, '#345'); kid(135, 308, .75, '#833'); kid(300, 270, 1.35, '#274'); g.fillStyle = '#333'; g.font = 'italic 34px Georgia'; g.fillText('annem nöbette', 200, 366) }), 1.7, 1.28, 1.9); wallPic(20, 16, 0, -1, picture(1024, 640, (g, w, h) => { g.fillStyle = '#cdbb92'; g.fillRect(0, 0, w, h); blot(g, w, 60, 20, 120, .05); g.strokeStyle = g.fillStyle = '#3a2716'; g.lineWidth = 4
    const t = (s, x, y, z = 34) => { g.font = `italic ${z}px Georgia`; g.fillText(s, x, y) }
    g.beginPath(); for (let i = 0; i <= w; i += 16) g.lineTo(i, 165 + Math.sin(i * .03) * 5); g.stroke(); g.beginPath(); for (let i = 0; i <= w; i += 16) g.lineTo(i, 265 + Math.sin(i * .02) * 12); g.stroke()
    for (let i = 0; i < 6; i++) { const x = 380 + i * 48; g.strokeRect(x, 128, 32, 34); g.beginPath(); g.moveTo(x - 4, 128); g.lineTo(x + 16, 104); g.lineTo(x + 36, 128); g.stroke() } t('Çatı: yukarıdakiler', 340, 84); t('buz', 60, 228)
    for (let i = 0; i < 12; i++) if (i < 5 || i > 6) g.strokeRect(120 + i * 66, 470 - (i % 3) * 26, 50, 90 + (i % 3) * 26); t('Alaz: biz', 60, 420); g.beginPath(); g.moveTo(80, 562); g.lineTo(950, 562); g.stroke(); t('boşluk', 60, 612)
    g.strokeStyle = g.fillStyle = '#b8380e'; g.lineWidth = 6; g.beginPath(); g.arc(512, 500, 30, 0, 7); g.stroke(); for (const a of [-.5, 0, .5]) { g.beginPath(); g.moveTo(512 + a * 60, 455); g.lineTo(512 + a * 300, 285); g.stroke(); g.beginPath(); g.moveTo(512 + a * 300 - 12, 305); g.lineTo(512 + a * 300, 285); g.lineTo(512 + a * 300 + 14, 303); g.stroke() } t('buz eriyor', 690, 330, 38) }), 3.4, 2.1, 2) }
for (const [i, j, k] of [[6, 27, 0], [15, 28, 1], [8, 16, 0], [14, 18, 1], [6, 33, 0], [19, 18, 1]]) { const [a, b] = back(i, j), x = cx(i) + a * 1.35, z = cz(j) + b * 1.35; if (k) { box('wood', 1, 2, 1, x, 1, z, .1) } else { box('wood', a ? 1 : 1.9, .35, a ? 1.9 : 1, x, .25, z); box('cloth', a ? .9 : 1.7, .14, a ? 1.7 : .9, x, .48, z) } blocks.push([x, z, .85]) }
// ocaklar
const fireS = []
function flame(x, y, z, k) { const g = new T.Group(); for (let i = 0; i < 5; i++) { const s = spark(3.2, 1.3 + i * .15, .35, .9 * k); s.position.set(rr(-.16, .16) * k, i * .17 * k, rr(-.16, .16) * k); g.add(s) } g.position.set(x, y, z); scene.add(g); fireS.push(g); return g }
// ısı kilitleri: taş çerçevede dönen halka, ısınınca kızarır
// (PEOPLE bölümündeki spark kullanıldığı için aşağıda kurulur)
const gate = solo(() => { box('stone', 12, 6, .7, 0, 3, 0); for (let i = -5; i <= 5; i += 2) box('iron', .14, 6, .84, i, 3, 0); for (const y of [1, 3, 5]) box('iron', 12, .2, .86, 0, y, 0) }); gate.position.set(0, 0, cz(7)); scene.add(gate)
const plates = [-3.4, 0, 3.4].map(x => { const m = new T.Mesh(new T.TorusGeometry(.8, .13, 10, 32), new T.MeshStandardMaterial({ color: '#33261c', emissive: '#ff6a1a', emissiveIntensity: 0, roughness: .5 })); m.position.set(x, 3.2, .5); gate.add(m); return m })
box('stone', 1.6, 1.1, 1.6, 0, .55, cz(3)); put('stone', new T.CylinderGeometry(3, 3.4, .24, 24), 0, .06, cz(3)); blocks.push([0, cz(3), 1.4])
put('stone', new T.TorusGeometry(3.6, .4, 8, 32), 0, 6.2, cz(1) - 1.8)
for (let i = 0; i < 90; i++) { const x = rr(-46, 46), z = rr(cz(0), cz(36)); if (Math.hypot(x, z) > 7) icicle(x, 27, z, rr(2, 8), rr(.25, .9)) }
for (const k in bands) { const kind = k.split('|')[1], o = new T.Mesh(mergeGeometries(bands[k]), matOf[kind]); o.castShadow = kind !== 'dark' && kind !== 'snow'; o.receiveShadow = true; scene.add(o) }
{ const g = new T.PlaneGeometry(130, 190, 50, 70), p = g.attributes.position, idx = []; for (let i = 0; i < p.count; i++) p.setZ(i, 1.6 * Math.sin(p.getX(i) * .35) * Math.cos(p.getY(i) * .28))
  for (let i = 0; i < g.index.count; i += 3) { const a = [0, 1, 2].map(k => g.index.getX(i + k)); if (Math.hypot(p.getX(a[0]), p.getY(a[0]) - 64) > 3.4) idx.push(...a) } g.setIndex(idx); g.computeVertexNormals(); const m = iceM.clone(); m.side = T.DoubleSide; const o = new T.Mesh(g, m); o.rotation.x = Math.PI / 2; o.position.set(0, 26, -64); scene.add(o) }
const shaft = new T.Mesh(new T.CylinderGeometry(2.6, 5, 30, 40, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(vec3(.5,.85,1.)*f*u.y*.3,1.);}' })); shaft.position.set(0, 13, 0); scene.add(shaft)
const rope = new T.Mesh(new T.CylinderGeometry(.035, .035, 30, 6), new T.MeshStandardMaterial({ color: '#8a5f2c', roughness: .9, emissive: '#2a1604' })); rope.position.set(0, 15.6, 1); scene.add(rope)
const abyss = new T.Mesh(new T.PlaneGeometry(120, 190), new T.MeshBasicMaterial({ color: '#0d4356' })); abyss.rotation.x = -Math.PI / 2; abyss.position.set(0, -34, -64); scene.add(abyss)

// ---------- buz zemin ----------
const tiles = {}, tileGeo = [0, 1, 2].map(() => { const g = new T.BoxGeometry(C - .06, .8, C - .06, 5, 1, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) - R() * 1.1 - .2); g.computeVertexNormals(); return g })
for (const [i, j] of find('.')) { const o = new T.Mesh(tileGeo[(i * 3 + j) % 3], iceM); o.receiveShadow = true; o.rotation.y = ((i + j * 3) % 4) * Math.PI / 2; const t = { x: cx(i), z: cz(j), o, h: 0, gone: 0, vy: 0, y: -.4 }; o.position.set(t.x, t.y, t.z); scene.add(o); tiles[id(i, j)] = t }
function heatTile(t, a) { if (t.gone) return; if (t.o.material === iceM) { const m = t.o.material = iceM.clone(); m.emissiveMap = crackTex; m.emissive = new T.Color('#ff6a1a') } const b = t.h; t.h += a; if (b < .45 && t.h >= .45) hit(1900, .25, .16); if (t.h >= 1) { t.gone = 32; t.vy = 0; version++; hit(500, .9, .3, 'lowpass'); if (Math.hypot(t.x - me.x, t.z - me.z) < 9) shake = Math.max(shake, .3) } }

// ---------- ışıklar ----------
scene.add(new T.HemisphereLight('#6fb6d0', '#0a2a38', .5))
const down = new T.SpotLight('#c9f2ff', 420, 60, .24, .8); down.position.set(0, 32, 0); down.target.position.set(0, 0, 0); scene.add(down, down.target)
const lamp = new T.SpotLight('#dff3ff', 42, 60, .52, .8, 1.35); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .04; lamp.position.set(.18, .22, 0); lamp.target.position.set(0, -.12, -1); cam.add(lamp, lamp.target)
const coreL = new T.PointLight('#ff7a28', 0, 46, 1.35); scene.add(coreL)
const poolL = Array.from({ length: 6 }, () => { const l = new T.PointLight('#ffb061', 0, 13, 1.5); scene.add(l); return l }) // en yakın fenerlere dağıtılan ışıklar

// ---------- çekirdek ve köz ----------
const core = new T.Group(), heart = new T.Mesh(new T.IcosahedronGeometry(.27, 1), new T.MeshBasicMaterial({ color: new T.Color(4.2, 1.7, .5) })); core.add(heart)
const cageM = new T.MeshStandardMaterial({ color: '#4a3524', metalness: .8, roughness: .35 }); for (let i = 0; i < 3; i++) { const t = new T.Mesh(new T.TorusGeometry(.37, .028, 8, 32), cageM); t.rotation.set(i * 1.05, i * .8, 0); core.add(t) } scene.add(core)
const hands = new T.Group(); cam.add(hands)
const koz = new T.Group(), ember = new T.Mesh(new T.IcosahedronGeometry(.06, 1), new T.MeshBasicMaterial({ color: '#fff' })); koz.add(ember)
{ const b = new T.Mesh(new T.CylinderGeometry(.095, .1, .035, 20), cageM), t = new T.Mesh(new T.ConeGeometry(.1, .07, 20), cageM), r = new T.Mesh(new T.TorusGeometry(.055, .009, 8, 20), cageM); b.position.y = -.1; t.position.y = .12; r.position.y = .19; koz.add(b, t, r); for (let i = 0; i < 6; i++) { const q = new T.Mesh(new T.CylinderGeometry(.006, .006, .2, 5), cageM); q.position.set(Math.cos(i * 1.047) * .085, 0, Math.sin(i * 1.047) * .085); koz.add(q) } } cam.add(koz); koz.position.set(.3, -.27, -.62)

// ---------- insanlar ----------
const V = window.ASSETS, loader = new GLTFLoader(), pics = {}
const raw = n => Uint8Array.from(atob(V[n]), c => c.charCodeAt(0)).buffer
const pic = (n, srgb) => pics[n] ??= (() => { const t = new T.TextureLoader().load('data:image/webp;base64,' + V[n]); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t })()
const clips = {}; for (const n in V) if (n.endsWith('.json')) clips[n.slice(0, -5)] = T.AnimationClip.parse(JSON.parse(atob(V[n])));
for (const n in clips) clips[n].tracks = clips[n].tracks.filter(t => t.name.startsWith('Bip01'))
const people = {}
async function person(n) { const root = (await loader.parseAsync(raw(n + '.glb'), '')).scene
  root.traverse(m => { if (!m.isMesh) return; const k = `${n}--${m.material.name}`, op = k.endsWith('opacity'); m.material = new T.MeshStandardMaterial({ name: k, map: pic(k + '_color.webp', true), normalMap: V[k + '_normal.webp'] ? pic(k + '_normal.webp') : null, roughness: k.endsWith('head') ? .6 : .85, alphaTest: op ? .35 : 0, side: op ? T.DoubleSide : T.FrontSide }); m.castShadow = !op; m.frustumCulled = false })
  people[n] = root }
function body(n, frost) { const g = new T.Group(), o = clone(people[n]); o.scale.setScalar(.01); g.add(o); if (frost) o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); Object.assign(m.material, { roughness: .35, bumpMap: iceBump, bumpScale: 5 }); m.material.color.set('#7ea9ba'); m.material.emissive.set('#0c2a36'); m.material.emissiveIntensity = .5 } })
  const mix = new T.AnimationMixer(o), f = n[0] === 'F' && !n.startsWith('Fire_Male') ? 'f' : 'm', act = {}; for (const [k, c] of [['idle', '_idle_look_around_01'], ['walk', '_walk_neutral_01'], ['run', '_run_neutral_01']]) { act[k] = mix.clipAction(clips[f + c]); act[k].play(); act[k].setEffectiveWeight(k === 'idle' ? 1 : 0) }
  const bone = r => { let q; o.traverse(b => { if (b.isBone && r.test(b.name) && !q) q = b }); return q }
  return { g, o, mix, act, bone, w: { idle: 1, walk: 0, run: 0 } } }
function pose(p, dt, want, speed = 1) { for (const k in p.act) { p.w[k] += ((k === want ? 1 : 0) - p.w[k]) * Math.min(1, dt * 8); p.act[k].setEffectiveWeight(p.w[k]) } p.act.walk.timeScale = p.act.run.timeScale = speed; p.mix.update(dt) }
const glowT = tex(64, (g, s) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s) })
const spark = (r, g, b, size) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: new T.Color(r, g, b), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); return s }
function onHead(p, thing, x, y, z) { p.g.updateMatrixWorld(true); const h = p.bone(/Head$/); thing.position.copy(h.worldToLocal(p.g.localToWorld(new T.Vector3(x, y, z)))); thing.scale.multiplyScalar(100); h.add(thing) }
function iceBlock(seedv) { const ig = smooth(4), p = ig.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), q = p.getZ(i), k = 1 + .1 * Math.sin(x * 5 + seedv) + .08 * Math.cos(y * 6 + q * 4); p.setXYZ(i, x * k * .85, y * k * 1.35 + 1.1, q * k * .85) } ig.computeVertexNormals(); const m = new T.Mesh(ig, clearM.clone()); m.material.opacity = .2; m.material.emissiveIntensity = .15; m.material.color.set('#2f7f98'); m.material.clearcoat = .35; return m }

async function hand(n) { const r = (await loader.parseAsync(raw(n + '.glb'), '')).scene, s = n === 'left' ? -1 : 1, m = new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: .85, bumpMap: stoneBump, bumpScale: 1 })
  r.traverse(o => { if (o.isMesh) { o.material = m; o.frustumCulled = false } }); const b = {}; r.traverse(o => { b[o.name] = o })
  // parmakları kürenin etrafına kıvır; kemikler düz sıralı olduğu için zincir elle döndürülür
  const Z = new T.Vector3(0, 0, 1), spin = new T.Quaternion()
  for (const f of ['pinky', 'ring', 'middle', 'index']) { const c = ['proximal', 'intermediate', 'distal', 'tip'].map(k => b[`${f}-finger-${k === 'tip' ? k : 'phalanx-' + k}`]); for (const [q, a] of [[0, .42], [1, .5], [2, .35]]) { const o = c[q].position.clone(); spin.setFromAxisAngle(Z, -s * a); for (let e = q; e < 4; e++) { c[e].position.sub(o).applyQuaternion(spin).add(o); c[e].quaternion.premultiply(spin) } } }
  r.rotation.x = Math.PI / 2; const g = new T.Group(); g.add(r); const cuff = new T.Mesh(new T.CylinderGeometry(.036, .06, .5, 20), new T.MeshStandardMaterial({ map: pic('Fire_Male_06--m130_body_color.webp', true), color: '#7d96a8', roughness: .9 })); cuff.rotation.x = Math.PI / 2; cuff.position.set(s * .037, -.006, .3); g.add(cuff)
  g.scale.setScalar(1.35); g.userData.s = s; g.position.set(s * .225, -.43, -.84); g.rotation.set(.38, s * .3, 0); hands.add(g) }
for (const [i, j] of find('K')) { const x = cx(i), z = cz(j), g = solo(() => { put('stone', new T.CylinderGeometry(1, .7, .7, 12), 0, .35, 0); put('iron', new T.TorusGeometry(.95, .08, 8, 24), 0, .7, 0, 0, Math.PI / 2); for (let k = 0; k < 6; k++) put('wood', new T.CylinderGeometry(.07, .07, 1.1, 7), 0, .75, 0, k, 1.2) }); g.position.set(x, 0, z); scene.add(g); blocks.push([x, z, 1.3]); const f = flame(x, .95, z, 1.1); f.visible = false; stoves.push({ x, z, i, j, f, lit: false, lamp: { p: new T.Vector3(x, 1.9, z), power: 0, c: '#ff8a3a' } }); lamps.push(stoves.at(-1).lamp) }
stoves.sort((a, b) => b.z - a.z)
for (const n of '123') { const [i, j] = find(n)[0], [a, b] = n === '3' ? [0, 0] : [0, 0], x = cx(i), z = cz(j), g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#3b2b20', emissive: '#ff6a1a', emissiveIntensity: 0, roughness: .5 }), r = new T.Mesh(new T.TorusGeometry(.55, .1, 10, 32), m), q = new T.Mesh(new T.OctahedronGeometry(.24), m); r.position.y = q.position.y = 1.55; g.add(solo(() => { put('stone', new T.CylinderGeometry(.35, .55, .95, 10), 0, .47, 0) }), r, q); g.position.set(x, 0, z); scene.add(g); blocks.push([x, z, .75]); const l = { p: new T.Vector3(x, 1.9, z), power: 0, c: '#ff7a28' }; lamps.push(l); locks.push({ x, z, r, q, m, heat: 0, done: false, lamp: l }) }

// ---------- ızgarada yürüme ----------
let version = 0, flows = new Map(), flowV = -1, gateOpen = 0
const passC = (i, j, falls) => { const c = ch(i, j); if (c === '#' || c === '~') return false; if (c === 'D') return doors[id(i, j)].open; if (c === 'G') return gateOpen > .9; if (c === '.') return !tiles[id(i, j)].gone; return true }
function flow(i, j) { if (flowV !== version) { flows.clear(); flowV = version } const k = id(i, j); let d = flows.get(k); if (d) return d; d = new Int16Array(NI * NJ).fill(-1); const q = [k]; d[k] = 0; for (let h = 0; h < q.length; h++) { const a = q[h] % NI, b = q[h] / NI | 0; for (const [u, v] of DIR) { const n = id(a + u, b + v); if (d[n] < 0 && passC(a + u, b + v)) { d[n] = d[q[h]] + 1; q.push(n) } } } if (flows.size > 60) flows.clear(); flows.set(k, d); return d }
function toward(x, z, gx, gz) { const i = ci(x), j = cj(z), a = ci(gx), b = cj(gz); if (i === a && j === b) return [gx, gz]; const f = flow(a, b), here = f[id(i, j)]; if (here < 0) { let best = null, bd = 1e9; for (const [u, v] of DIR) if (passC(i + u, j + v) && f[id(i + u, j + v)] >= 0) { const e = f[id(i + u, j + v)]; if (e < bd) { bd = e; best = [cx(i + u), cz(j + v)] } } return best } for (const [u, v] of DIR) if (f[id(i + u, j + v)] === here - 1) return [cx(i + u), cz(j + v)]; return null }
function sees(x, z, X2, Z2) { const d = Math.hypot(X2 - x, Z2 - z), n = Math.ceil(d / .7); for (let k = 1; k < n; k++) { const i = ci(x + (X2 - x) * k / n), j = cj(z + (Z2 - z) * k / n), c = ch(i, j); if (c === '#' || c === 'D' && !doors[id(i, j)].open || c === 'G' && gateOpen < .9) return false } return true }
function walk(x, z) { const i = ci(x), j = cj(z), c = ch(i, j); if (c === '#') return false; if (c === 'D' || c === 'O') { const d = doors[id(i, j)]; return d.open && Math.abs(d.ew ? z - d.z : x - d.x) < .82 } if (c === 'G') return gateOpen > .6; return true }
const free = (x, z) => walk(x + .32, z + .32) && walk(x - .32, z + .32) && walk(x + .32, z - .32) && walk(x - .32, z - .32) && !blocks.some(b => Math.hypot(x - b[0], z - b[1]) < b[2])
const solid = (x, z) => { for (const [a, b] of [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { const i = ci(x + a), j = cj(z + b), c = ch(i, j); if (c === '~') continue; if (c === '.' && tiles[id(i, j)].gone) continue; return true } return false }

// ---------- nöbetçiler ----------
const guards = [], crew = [], lures = []
const POSTS = [ // tür, devriye kareleri [sütun, satır]
  ['goz', [1, 25], [1, 20], [5, 20], [5, 25]], ['goz', [21, 20], [21, 25], [17, 25], [17, 20]], ['kulak', [9, 20], [13, 20], [13, 26], [9, 26]], ['kulak', [6, 19], [6, 14], [11, 14]], ['goz', [4, 8], [9, 8], [9, 14], [4, 14]], ['goz', [18, 14], [13, 14], [13, 8], [18, 8]],
  ['donuk', [11, 16]], ['donuk', [16, 18]], ['donuk', [18, 10]], ['buz', [9, 31]], ['buz', [4, 27]], ['buz', [18, 28]], ['buz', [9, 24]], ['buz', [4, 11]]]
const HUE = { goz: [.1, .5, .75], kulak: [.45, .18, .8], ara: [.85, .55, .05], av: [.95, .1, .05] }
function cast() {
  POSTS.forEach(([kind, ...way], n) => { const f = n % 2, b = body(f ? 'Female_Adult_15' : 'Male_Adult_18', true), g = b.g; b.o.scale.multiplyScalar(1.08)
    if (kind === 'donuk') b.o.traverse(m => { if (m.isMesh) m.material.color.set('#c9d6da') })
    const eyes = [-1, 1].map(k => { const e = spark(1.2, 4.5, 5.5, .062); b.g.updateMatrixWorld(true); const q = b.g.worldToLocal(b.bone(k < 0 ? /REye$/ : /LEye$/).getWorldPosition(new T.Vector3())); onHead(b, e, q.x, q.y, q.z + .035); return e })
    const aura = spark(.1, .5, .75, 3.2); aura.position.y = 1.15; g.add(aura); b.mix.update(n * .7); let ice = null; if (kind === 'buz') { ice = iceBlock(n); g.add(ice) }
    scene.add(g); guards.push({ kind, way: way.map(([i, j]) => [cx(i), cz(j)]), b, g, eyes, aura, ice, n, sus: 0, mode: 'gez', w: 0, t: 0, stun: 0, melt: 0, goal: null, dead: 0, vy: 0, woke: false }) })
  for (const [i, name] of ['Arda', 'Mina'].entries()) { const b = body(i ? 'Fire_Female_01' : 'Fire_Male_06'); onHead(b, spark(2, 2.3, 2.5, .1), 0, 1.79, .17); b.o.traverse(m => { if (m.isMesh && /body|helmet/.test(m.material.name || '')) m.material = Object.assign(m.material.clone(), { color: new T.Color(i ? '#e8765a' : '#86aac4') }) }); b.mix.update(i * 2)
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const q = c.getContext('2d'); q.font = '600 40px "Segoe UI"'; q.textAlign = 'center'; q.lineWidth = 7; q.strokeStyle = 'rgba(0,0,0,.75)'; q.strokeText(name, 128, 46); q.fillStyle = '#ffc27a'; q.fillText(name, 128, 46); const tag = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, toneMapped: false })); tag.scale.set(.9, .225, 1); tag.position.y = 2.12; b.g.add(tag); scene.add(b.g); crew.push({ name, b, g: b.g, x: 0, z: 0, s: i ? 1 : -1 }) }
  const k = body('Fire_Male_01', true); k.mix.update(1.3); k.g.position.set(cx(15) - 1.1, .02, cz(10) - 1.1); k.g.rotation.y = .7; const q = iceBlock(3); q.material.opacity = .16; k.g.add(q); scene.add(k.g); blocks.push([k.g.position.x, k.g.position.z, 1]); placeGuards()
}
function placeGuards() { for (const g of guards) { Object.assign(g, { sus: 0, mode: 'gez', w: 0, t: 0, stun: 0, goal: null, dead: 0, vy: 0, woke: false, melt: 0, still: false }); if (g.kind === 'buz' || g.wasIce) { g.kind = 'buz'; g.ice.visible = true; g.ice.scale.setScalar(1); g.ice.material.opacity = .2 } const [x, z] = g.way[0]; g.g.position.set(x + (g.kind === 'buz' ? 1.2 : 0), .02, z); g.g.rotation.set(0, Math.PI, 0); g.g.visible = true } }

const comp = new EffectComposer(gl, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }))
comp.addPass(new RenderPass(scene, cam)); comp.addPass(new UnrealBloomPass(new T.Vector2(512, 512), .32, .55, 1.6)); comp.addPass(new OutputPass())
const fit = () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); gl.setSize(innerWidth, innerHeight); comp.setPixelRatio(gl.getPixelRatio()); comp.setSize(innerWidth, innerHeight) }
addEventListener('resize', fit); fit()


const N = 1200, dg = new T.BufferGeometry(), da = new Float32Array(N * 3); for (let i = 0; i < N; i++) da.set([rr(-15, 15), rr(0, 12), rr(-15, 15)], i * 3)
dg.setAttribute('position', new T.BufferAttribute(da, 3)); const dust = new T.Points(dg, new T.PointsMaterial({ color: '#bfeaf7', size: .022, transparent: true, opacity: .7 })); dust.frustumCulled = false; scene.add(dust)
// ---------- ses (müzik yok, yalnızca ortam) ----------
let ac, nb, hum
function audioOn() { if (ac) return ac.resume(); ac = new AudioContext(); nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = 190; g.gain.value = .16; s.connect(f).connect(g).connect(ac.destination); s.start()
  const o = ac.createOscillator(); hum = ac.createGain(); hum.gain.value = 0; o.type = 'sine'; o.frequency.value = 58; o.connect(hum).connect(ac.destination); o.start() }
function hit(freq, dur, vol, type = 'bandpass') { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * .35), t + dur); f.Q.value = 1.2; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random()); s.stop(t + dur) }


// ---------- hikâye ----------
const INTRO = [['Çatı', 'Buzun üstünde bir kasaba. Dokuz yüz kişi, tek bir ocağın etrafında yaşıyor. Yakıt üç gün sonra bitiyor.'], ['Alaz', 'Altınızda üç yüz yıldır donmuş bir şehir var. En dibindeki salonda bir çekirdek hâlâ yanıyor. Bir yıl önce Kerem onu almaya indi. Dönmedi.'], ['Üç kilit', 'Salonun kapısı üç ısı kilidiyle kapalı. Kilitler şehre dağılmış. Elindeki közle ısıtırsan açılırlar.'], ['Köz', 'Köz buz tutmuş kapıları eritir, yolunu aydınlatır, seni ısıtır. Ama tükenir. Ocakları yakarsan dolar, düşersen de oradan devam edersin.']]
const NOTES = [
  ['Kerem\'in kampı', '1. gün. Sokaktakiler ölü değil. Mavi olanlar görüyor, arkalarından geç. Mor olanlar kör ama duyuyor, eğilerek yürü. Beyazlar ise ancak bakmadığında kıpırdıyor. Hepsi sıcağa geliyor: közden bir parça atarsan ona giderler.', 'Mina', 'Kerem\'in yazısı bu. Bize yol bırakmış.'],
  ['Bir çocuğun defteri', 'Annem bu gece nöbete gitti. Üşüyecek misin dedim, bir kere üşüyeceğim dedi. Yukarıdaki insanlar bizi tanımıyormuş ama onlar için duracakmış.', 'Arda', 'Yukarıdakiler mi? O zaman da Çatı var mıymış?'],
  ['Ustaların kaydı', 'Çekirdek her yıl daha sıcak. Üstümüzdeki buz inceliyor, Çatı o buzun üstünde duruyor. Söndüremiyoruz. Tek yol şehri soğuğa açmak ve başında kalmak. Oylandı. Herkes kaldı.', 'Mina', 'Donmamışlar. Kendilerini dondurmuşlar.'],
  ['Kerem\'in son notu', 'Mina, çekirdeği yukarı çıkarmayın. Çatı\'yı bir hafta ısıtır, sonra altındaki buzu eritir. Dokuz yüz kişi buraya düşer. Alırsanız halata varınca karanlığa bırakın. Ben de nöbete kalıyorum.', 'Mina', 'Kerem... Demek telsizde "almayın" diyordun.']]
const once = new Set(), readSet = new Set()
const tell = (k, who, s, t = 4) => { if (once.has(k)) return; once.add(k); say(who + ':', s, t) }
const tips = new Set(); let tipT = 0
function tip(k, s, t = 6) { if (tips.has(k)) return; tips.add(k); el('tip').textContent = s; el('tip').style.opacity = 1; tipT = t }

// ---------- oyun ----------
const me = { x: 0, y: 19, z: 1, vy: 0, yaw: 0, pitch: -.12, run: 1, bob: 0, warm: 1, koz: 1, low: 0 }
let mode = 'menu', carry = false, coreAt = 'yer', thrown = null, shake = 0, clock = 0, sayT = 0, played = 0, open4 = -1, intro = -1, spot = 0, loud = 0, held = false, firing = 0, dropT = 0, deaths = 0, mapOn = false, lampT = 0, hurtT = 0
const keys = {}, seen = new Uint8Array(NI * NJ)
function say(who, s, t = 3.2) { el('say').innerHTML = `<b>${who}</b> ${s}`; el('say').style.opacity = 1; sayT = t }
const coreHome = () => { core.position.set(0, 1.62, cz(3)); core.scale.setScalar(1); coreAt = 'yer'; carry = false; thrown = null }
function fresh() { for (const k in tiles) { const t = tiles[k]; t.gone = t.h = 0; t.o.visible = true; t.o.material = iceM; t.o.position.set(t.x, t.y, t.z) } for (const k in doors) { const d = doors[k]; d.open = ch(d.i, d.j) === 'O'; d.m = 0; d.a = d.open ? 1 : 0; if (d.ice) { d.ice.visible = true; d.ice.scale.set(1, 1, 1) } }
  for (const s of stoves) s.lit = false, s.f.visible = false, s.lamp.power = 0; for (const l of locks) l.heat = 0, l.done = false; for (const f of flasks) f.on = f.m.visible = true; gateOpen = 0; once.clear(); readSet.clear(); seen.fill(0); played = deaths = 0; me.koz = me.warm = 1; version++; coreHome(); placeGuards()
  Object.assign(me, { x: 0, z: 1, y: 19, vy: 0, yaw: 0, pitch: -.12, run: 1 }); crew.forEach(c => { c.x = c.s * 1.6; c.z = -1.5 }); mode = 'drop'; say('Mina:', 'Yavaş in. Aşağıda kimin uyanık olduğunu bilmiyoruz.') }
const base = () => stoves.filter(s => s.lit).at(-1)
function retry() { const s = base(); coreHome(); placeGuards(); for (const l of lures.splice(0)) scene.remove(l.g); for (const k in tiles) { tiles[k].gone = 0; tiles[k].h = 0; tiles[k].o.visible = true; tiles[k].o.position.y = tiles[k].y } version++; Object.assign(me, { x: s ? s.x : 0, z: s ? s.z + 1.9 : 1, y: 0, vy: 0, run: 1, warm: 1, koz: Math.max(me.koz, .7), yaw: 0, pitch: 0 }); mode = 'play'; deaths++; say('Mina:', 'Buradayım. Isın, sonra yeniden deneriz.') }
function lose(t, s) { if (mode !== 'play') return; mode = 'over'; held = false; hit(300, 1.2, .5, 'lowpass'); show(t, s, base() ? 'Ocaktan devam et' : 'Halattan devam et') }
function show(t, s, b) { el('ttl').textContent = t; el('txt').textContent = s; el('go').textContent = b; el('menu').classList.add('on'); el('how').style.display = 'none'; document.exitPointerLock?.() }
const lock = () => { try { gl.domElement.requestPointerLock()?.catch?.(() => {}) } catch {} }
function begin() { intro = -1; el('skip').style.display = 'none'; el('menu').classList.remove('on'); fresh(); lock() }
el('go').onclick = () => { audioOn(); if (mode === 'menu' || mode === 'won') { intro++; if (intro < INTRO.length) { mode = 'menu'; show(...INTRO[intro], intro === INTRO.length - 1 ? 'İpi sal' : 'Devam'); el('skip').style.display = '' } else begin(); return } el('menu').classList.remove('on'); lock(); if (mode === 'pause') mode = 'play'; else retry() }
el('skip').onclick = () => { audioOn(); begin() }
const dist = p => Math.hypot(me.x - p.x, me.z - p.z)
const facing = (x, z) => { const a = Math.atan2(-(x - me.x), -(z - me.z)) - me.yaw; return Math.cos(a) }
function near() { if (mode === 'read') return ['close']; if (mode !== 'play') return []
  if (coreAt === 'bırak' && dist(core.position) < 2) return ['pick']
  const n = papers.findIndex(p => dist(p.position) < 2.1); if (n >= 0) return ['note', n]
  const f = flasks.find(f => f.on && dist(f) < 2.1); if (f) return ['flask', f]
  const s = stoves.find(s => dist(s) < 2.8); if (s && !s.lit) return ['stove', s]
  if (coreAt === 'yer' && dist({ x: 0, z: cz(3) }) < 3.2 && gateOpen > .9) return ['core']
  if (carry && Math.hypot(me.x, me.z - 1) < 2.6) return ['rope']; return [] }
function use() { const [n, o] = near()
  if (n === 'note') { open4 = o; readSet.add(o); el('nt').textContent = NOTES[o][0]; el('nx').textContent = NOTES[o][1]; el('note').classList.add('on'); mode = 'read'; held = false }
  if (n === 'close') { el('note').classList.remove('on'); mode = 'play'; say(NOTES[open4][2] + ':', NOTES[open4][3], 4.5) }
  if (n === 'flask') { o.on = o.m.visible = false; me.koz = Math.min(1, me.koz + .5); hit(1200, .25, .2); tip('yag', 'Yağ közü doldurdu.', 3) }
  if (n === 'stove') { o.lit = o.f.visible = true; o.lamp.power = 26; me.koz = 1; hit(700, .9, .4); lampT = 0; tell('ocak' + o.j, 'Mina', o === stoves[0] ? 'Ocak yandı. Üşürsen buraya dön.' : 'Bu ocak da yandı. Düşersek buradan devam ederiz.') }
  if (n === 'core') { carry = true; coreAt = 'el'; shake = .6; hit(500, 1, .5); for (const g of guards) if (g.kind === 'buz') g.melt = .4 + g.n * .02; tell('cek', 'Mina', 'Hepsi uyanıyor! Halata, hemen!', 5); tip('bırak', 'F: çekirdeği yere bırak. Nöbetçiler ona gider, sen dolaşıp geri alırsın.', 9) }
  if (n === 'pick') { carry = true; coreAt = 'el'; hit(700, .3, .3) }
  if (n === 'rope') { mode = 'up'; say('Mina:', readSet.has(3) ? 'Kerem yapmayın demişti...' : 'Çek, çek, çek!') } }
function toss() { if (mode !== 'play') return; const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw)
  if (carry && !thrown) { let x = me.x + fx * 1.1, z = me.z + fz * 1.1; if (!free(x, z)) x = me.x, z = me.z; carry = false; coreAt = 'bırak'; dropT = 0; core.position.set(x, .4, z); core.scale.setScalar(1); hit(200, .3, .4, 'lowpass'); return }
  if (me.koz < .14) { tip('az' + (clock | 0), 'Köz çok zayıf, yem atamazsın.', 2); return }
  me.koz -= .12; const g = spark(3.4, 1.5, .4, 1.1); g.position.set(me.x, 1.4, me.z); scene.add(g); lures.push({ g, v: new T.Vector3(fx * 9, 3 + me.pitch * 6, fz * 9), t: 13, x: me.x, z: me.z }); hit(1500, .3, .15) }
function drop() { if (near()[0] !== 'rope' || !readSet.has(3)) return; thrown = { v: new T.Vector3(0, 4.5, -9), t: 0 }; for (const g of guards) g.still = true; say('Mina:', 'Nöbet sizde kalsın, Kerem.', 5) }
addEventListener('keydown', e => { if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1; if (e.code === 'KeyE') use(); if (e.code === 'KeyQ') drop(); if (e.code === 'KeyF') toss(); if (e.code === 'KeyM' || e.code === 'Tab') { mapOn = !mapOn; el('map').style.display = mapOn ? 'block' : 'none' } if (e.code === 'Space' && mode === 'play' && me.y <= .01 && me.vy === 0 && solid(me.x, me.z)) { me.vy = 5.2; loud = 9 } })
addEventListener('keyup', e => { keys[e.code] = 0 }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; held = false })
gl.domElement.addEventListener('mousedown', e => { if (e.button === 0) { held = true; if (!document.pointerLockElement && mode === 'play') lock() } else if (e.button === 2) toss() }); addEventListener('mouseup', () => { held = false }); addEventListener('contextmenu', e => e.preventDefault())
addEventListener('mousemove', e => { if (mode === 'menu' || mode === 'over' || !document.pointerLockElement) return; me.yaw -= e.movementX * .0022; me.pitch = clamp(me.pitch - e.movementY * .0022, -1.35, 1.35) })
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play') { mode = 'pause'; show('Durdu', 'Hazır olunca devam et.', 'Devam et') } })

function drawMap() { const c = el('map'), g = c.getContext('2d'), k = 17; c.width = NI * k; c.height = NJ * k; g.fillStyle = '#d9c79c'; g.fillRect(0, 0, c.width, c.height)
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const q = ch(i, j); if (!seen[id(i, j)] || q === '#') continue; g.fillStyle = q === '~' ? '#5b4a35' : q === 'D' && !doors[id(i, j)].open ? '#4f9db5' : IN(q) ? '#c39a62' : q === '.' && tiles[id(i, j)].gone ? '#5b4a35' : '#f3e8c9'; g.fillRect(i * k, j * k, k - 1, k - 1) }
  const dot = (x, z, col, t) => { const X0 = (x / C + 11.5) * k, Y = (z / C + J0 + .5) * k; g.fillStyle = col; g.beginPath(); g.arc(X0, Y, 8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 11px Segoe UI'; g.textAlign = 'center'; g.fillText(t, X0, Y + 4) }
  locks.forEach((l, n) => dot(l.x, l.z, l.done ? '#4f8a3c' : '#c4460f', n + 1)); stoves.forEach(s => { if (s.lit) dot(s.x, s.z, '#d98a1f', 'O') }); dot(0, 1, '#444', 'H'); dot(0, cz(3), '#a01f1f', 'Ç')
  g.save(); g.translate((me.x / C + 11.5) * k, (me.z / C + J0 + .5) * k); g.rotate(-me.yaw); g.fillStyle = '#1d4fd0'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(-6, 7); g.fill(); g.restore() }

const v = new T.Vector3(), look = new T.Vector3()
function heatAhead(dt) { const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), power = carry ? 1.6 : 1; firing = Math.min(1, firing + dt * 5); let hitS = ''
  const l = locks.find(l => !l.done && dist(l) < 3 && facing(l.x, l.z) > .6)
  if (l) { l.heat += dt * .19 * power; hitS = 'Kilit ısınıyor'; if (l.heat >= 1) { l.done = true; const n = locks.filter(q => q.done).length; l.lamp.power = 14; plates[n - 1].material.emissiveIntensity = 2; shake = .7; hit(120, 1.6, .8, 'lowpass'); for (const g of guards) if (g.kind !== 'buz' && !g.dead && Math.hypot(g.g.position.x - l.x, g.g.position.z - l.z) < 34) { g.mode = 'ara'; g.goal = [me.x, me.z]; g.t = 9 } say('Arda:', n === 1 ? 'Kilit açıldı! Sesi duyuldu, oradan uzaklaş!' : n === 2 ? 'İkincisi de tamam. Bir tane kaldı!' : 'Üçü de açık! Salonun kapısı kalkıyor!', 5); lampT = 0 } return hitS }
  for (let k = .6; k < 3.4; k += .5) { const i = ci(me.x + fx * k), j = cj(me.z + fz * k), d = doors[id(i, j)]; if (d && !d.open && ch(i, j) === 'D') { d.m += dt * .42 * power; d.ice.scale.set(1, 1 - d.m * .7, 1 - d.m * .5); if (d.m >= 1) { d.open = true; d.ice.visible = false; version++; hit(800, .7, .4) } return 'Kapı eriyor' } if (ch(i, j) === '#') break }
  for (const g of guards) if (g.kind === 'buz' && dist(g.g.position) < 3.4 && facing(g.g.position.x, g.g.position.z) > .8) { g.melt += dt * .5; return 'Bunu uyandırıyorsun!' }
  if (me.pitch < -.34) { const r = Math.min(6, 1.6 / Math.tan(-me.pitch)), t = tiles[id(ci(me.x + fx * r), cj(me.z + fz * r))]; if (t && !t.gone) { heatTile(t, dt * .5 * power); hitS = 'Zemin eriyor' } } return hitS }

function guardStep(g, dt) { const p = g.g.position, play = mode === 'play'; if (g.dead) { if (g.vy) { g.vy -= 12 * dt; p.y += g.vy * dt; if (p.y < -30) { g.vy = 0; g.g.visible = false } } return }
  const dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz), los = d < 26 && sees(p.x, p.z, me.x, me.z)
  if (g.kind === 'buz') { g.aura.visible = false; g.eyes.forEach(e => { e.material.opacity = .12 }); if (g.melt > 0 && play) { if (carry) g.melt += dt * .4; const k = clamp(g.melt, 0, 1); g.ice.scale.set(1 - k * .3, 1 - k * .75, 1 - k * .3); g.ice.material.opacity = .2 * (1 - k); if (g.melt >= 1) { g.wasIce = true; g.kind = 'goz'; g.ice.visible = false; g.stun = 1.1; hit(90, 1.3, .6, 'lowpass') } } return }
  if (!play) { pose(g.b, 0, 'idle'); return }
  if (g.still) { pose(g.b, dt, 'idle'); return }
  const lure = coreAt === 'bırak' ? { x: core.position.x, z: core.position.z, core: true } : lures.filter(l => l.land && Math.hypot(l.x - p.x, l.z - p.z) < 15).sort((a, b) => b.t - a.t)[0]
  let want = 'idle', sp = 0, goal = null, felt = false
  if (g.kind === 'donuk') { // yalnızca bakılmazken yürür
    look.set(p.x - cam.position.x, p.y + 1 - cam.position.y, p.z - cam.position.z).normalize(); const watched = los && look.dot(v.set(0, 0, -1).applyQuaternion(cam.quaternion)) > .64; if (los && d < 14) g.woke = true
    g.aura.visible = false; g.eyes.forEach(e => { e.material.color.setRGB(4, 4, 4); e.material.opacity = g.woke ? 1 : .3 }); if (g.woke && watched) { tell('donuk', 'Arda', 'Şu beyaz olan... gözünü ondan ayırma!'); return }
    if (g.woke && lure) goal = [lure.x, lure.z]; else if (g.woke && d < 30) goal = [me.x, me.z]; sp = 4.7; want = 'run'; if (d > 34) g.woke = false; if (!goal) { pose(g.b, dt, 'idle'); return } }
  else { if (g.stun > 0) { g.stun -= dt; g.sus = Math.max(0, g.sus - dt * .3); pose(g.b, dt, 'idle'); return }
    if (g.kind === 'goz') { const rng = carry ? 18 : firing > .3 ? 15 : me.low ? 6.5 : 11, fx = Math.sin(g.g.rotation.y), fz = Math.cos(g.g.rotation.y), cone = d < 1.8 || (dx * fx + dz * fz) / (d || 1) > .42; felt = los && cone && d < rng; g.sus = clamp(g.sus + dt * (felt ? 2.1 - d / rng * 1.5 : -.22), 0, 1.2) }
    else { felt = d < loud * (los ? 1 : .6); g.sus = clamp(g.sus + dt * (felt ? 2.4 - d / (loud || 1) * 1.4 : -.22), 0, 1.2) }
    if (carry && d < 17) { felt = true; g.sus = 1.2 }
    if (felt && g.sus > .45 && g.mode === 'gez') { g.mode = 'ara'; g.goal = [me.x, me.z]; g.t = 5 }
    if (g.sus >= 1 && felt) { if (g.mode !== 'av') { hit(260, .7, .5); tell('av', 'Mina', 'Seni fark etti! Yem at ya da gözden kaybol!') } g.mode = 'av'; g.goal = [me.x, me.z]; g.t = 4.5 }
    if (!felt && g.mode !== 'gez' && (g.mode === 'av' || !g.goal || Math.hypot(g.goal[0] - p.x, g.goal[1] - p.z) < .6)) { g.t -= dt; if (g.t <= 0) { if (g.mode === 'av') { g.mode = 'ara'; g.t = 5 } else { g.mode = 'gez'; g.goal = null } } }
    if (lure && !(g.mode === 'av' && d < 3.5 && felt)) { goal = [lure.x, lure.z]; sp = 3.2; g.lured = true } else if (g.mode !== 'gez') { goal = g.goal; sp = g.mode === 'av' ? 4.75 : 2.4 } else { g.lured = false; const w = g.way[g.w]; if (Math.hypot(w[0] - p.x, w[1] - p.z) < .5) g.w = (g.w + 1) % g.way.length; goal = g.way[g.w]; sp = 1.35 }
    want = sp > 3 ? 'run' : 'walk'; const h = g.mode === 'av' ? HUE.av : g.mode === 'ara' ? HUE.ara : HUE[g.kind]; g.aura.visible = true; g.aura.material.color.setRGB(...h); g.eyes.forEach(e => { e.material.opacity = 1; e.material.color.setRGB(h[0] * 7, h[1] * 7, h[2] * 7) }) }
  const s = goal && toward(p.x, p.z, goal[0], goal[1])
  if (s && Math.hypot(goal[0] - p.x, goal[1] - p.z) > (lure && !lure.core ? 1.1 : .35)) { const a = s[0] - p.x, b = s[1] - p.z, q = Math.hypot(a, b) || 1; let mx = a / q, mz = b / q; for (const o of guards) if (o !== g && !o.dead) { const ex = p.x - o.g.position.x, ez = p.z - o.g.position.z, e = Math.hypot(ex, ez); if (e < .9 && e > .01) { mx += ex / e * .5; mz += ez / e * .5 } } for (const k of blocks) { const ex = p.x - k[0], ez = p.z - k[1], e = Math.hypot(ex, ez); if (e < k[2] + .15 && e > .01) { mx += ex / e * 1.2 - ez / e * .8; mz += ez / e * 1.2 + ex / e * .8 } } const st = Math.min(sp * dt, q + .02); p.x += mx * st; p.z += mz * st; const yaw = Math.atan2(mx, mz) - g.g.rotation.y; g.g.rotation.y += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * Math.min(1, dt * 6) }
  else { want = 'idle'; if (g.mode === 'ara' || !goal) g.g.rotation.y += Math.sin(clock * 1.3 + g.n) * dt * 1.2 }
  pose(g.b, dt, want, want === 'run' ? sp / 4.2 : sp / 1.35)
  if (d < 1.1 && me.y > -.5 && g.stun <= 0 && hurtT <= 0) { me.warm -= carry ? .2 : .3; hurtT = carry ? 2.2 : 1.6; g.stun = 2.6; shake = .8; hit(1100, .6, .6); const q = d || 1; for (let k = 0; k < 8; k++) { const nx = me.x + dx / q * .22, nz = me.z + dz / q * .22; if (free(nx, nz)) { me.x = nx; me.z = nz } } tip('dokun', 'Nöbetçi dokundukça donarsın. Sıcaklığın biterse ocağa dönersin.', 6); if (me.warm <= 0) lose('Dondun', 'Nöbetçiler seni soğuğa bıraktı. Yem at, eğil ya da zemini erit.') }
  if (lure?.core && Math.hypot(p.x - lure.x, p.z - lure.z) < 1.3) { dropT += dt; if (dropT > 5) { coreHome(); say('Arda:', 'Çekirdeği geri aldılar! Salona götürüyorlar!', 5) } }
  if (!solid(p.x, p.z)) { g.dead = 1; g.vy = -.5; tell('dus' + g.n, 'Arda', 'Biri aşağı gitti!', 2.5) } }

function step(dt) {
  clock += dt; if (sayT > 0 && (sayT -= dt) <= 0) el('say').style.opacity = 0; if (tipT > 0 && (tipT -= dt) <= 0) el('tip').style.opacity = 0; hurtT -= dt
  if (mode === 'drop') { me.y = Math.max(0, me.y - dt * (me.y > 3 ? 4.6 : 2.4)); if (me.y === 0) { mode = 'play'; hit(160, .3, .5, 'lowpass'); tip('bas', 'Önündeki ocağı yak (E). M: harita. Kerem\'in kampı solda.', 8) } }
  if (mode === 'up') { me.y += dt * 5; me.x *= .95; me.z += (1 - me.z) * dt * 3; if (me.y > 21) { mode = 'won'; ending() } }
  if (thrown) { thrown.t += dt; if (thrown.t > 3.2 && mode === 'play') mode = 'up' }
  let moving = 0, act = ''
  if (mode === 'play') { played += dt
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), l = Math.hypot(f, s), low = keys.KeyC || keys.ControlLeft
    me.low += ((low ? 1 : 0) - me.low) * Math.min(1, dt * 9); const running = l && !low && (keys.ShiftLeft || keys.ShiftRight) && me.run > .02; me.run = clamp(me.run + dt * (running ? -.15 : .17), 0, 1)
    if (l) { const sp = (low ? 1.9 : running ? 6.1 : 3.7) * dt / l, c = Math.cos(me.yaw), q = Math.sin(me.yaw), nx = me.x + (s * c - f * q) * sp, nz = me.z + (-s * q - f * c) * sp; if (free(nx, me.z)) me.x = nx; if (free(me.x, nz)) me.z = nz; moving = running ? 1.5 : low ? .5 : 1 }
    loud = Math.max(loud - dt * 14, l ? running ? 17 : low ? 1 : 6.5 : 0, held ? 4 : 0)
    if (me.vy !== 0 || me.y > 0 || !solid(me.x, me.z)) { me.vy -= 14 * dt; me.y += me.vy * dt; if (me.y <= 0 && me.y > -.6 && solid(me.x, me.z) && me.vy < 0) { me.y = 0; me.vy = 0; loud = 9; hit(140, .2, .3, 'lowpass') } }
    if (me.y < -14) lose('Aşağı düştün', 'Buz incelince kenara çekil. Çöken zemin yarım dakikada yeniden donar.')
    if (moving && me.y === 0) { const b = me.bob; me.bob += dt * moving * 6.6; if ((b / Math.PI | 0) !== (me.bob / Math.PI | 0)) hit(ch(ci(me.x), cj(me.z)) === '.' ? 900 : 420, .1, .08 * moving) }
    // ısı
    if (held && (carry || me.koz > .01)) { act = heatAhead(dt); if (!carry) me.koz = Math.max(0, me.koz - dt * .045) } else firing = Math.max(0, firing - dt * 4)
    if (!carry) me.koz = Math.max(0, me.koz - dt / 420)
    const st = stoves.find(s => s.lit && dist(s) < 5), inn = IN(ch(ci(me.x), cj(me.z))); if (st) { me.warm = Math.min(1, me.warm + dt * .16); me.koz = Math.min(1, me.koz + dt * .2) } else if (carry) me.warm = Math.min(1, me.warm + dt * .02); else if (firing > .3) me.warm = Math.min(1, me.warm + dt * .03); else me.warm -= dt / (me.koz > .02 ? inn ? 420 : 230 : 60)
    if (me.warm <= 0) lose('Dondun', 'Köz bitince soğuk çabuk işler. Ocaklara uğra, odalardaki yağları topla.'); if (me.warm < .3) tell('us' + (played / 60 | 0), 'Mina', 'Ellerin morarıyor. Bir ocağa dön ya da közü aç.')
    if (carry && !thrown) { const i = ci(me.x), j = cj(me.z); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const t = tiles[id(i + a, j + b)]; if (t) { const q = Math.hypot(t.x - me.x, t.z - me.z); if (q < 4.6) heatTile(t, dt * (1 - q / 4.6) * .62) } } }
    if (coreAt === 'bırak') { const t = tiles[id(ci(core.position.x), cj(core.position.z))]; if (t) { heatTile(t, dt * .13); if (t.gone) lose('Çekirdek düştü', 'Buzun üstüne bırakırsan zemini eritir. Taş zemine bırak ya da çabuk dön.') } }
    // keşif ve ipuçları
    const I = ci(me.x), J = cj(me.z); for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) { const k = id(I + a, J + b); if (!seen[k] && I + a >= 0 && I + a < NI && J + b >= 0 && J + b < NJ && Math.hypot(a, b) < 3.6 && sees(me.x, me.z, cx(I + a), cz(J + b))) seen[k] = 1 }
    if (Object.values(doors).some(d => !d.open && dist(d) < 4.5)) tip('kapı', 'Sol tıkı basılı tut: köz buz tutmuş kapıyı eritir.')
    if (locks.some(l => !l.done && dist(l) < 5)) tip('kilit', 'Bu bir ısı kilidi. Karşısında dur, sol tıkı basılı tut. Açılınca ses çıkarır.', 7)
    if (J < 27 && J > 24 && !carry) { tip('eğil', 'C: eğil. F ya da sağ tık: yem at. Yere bakıp sol tıklarsan buz zemini çökertirsin.', 10); tell('ilk', 'Arda', 'Nöbetçiler var. Dikkat et, sırtları dönükken geç.') }
    if (J < 9) tell('kapıda', 'Arda', gateOpen ? 'Kapı açık. İşte orada.' : 'Salon burası. Kapıda üç halka var, üç kilit demek.')
  }
  if (locks.every(l => l.done) && gateOpen < 1) { gateOpen = Math.min(1, gateOpen + dt * .25); if (gateOpen === 1) version++ } gate.position.y = gateOpen * 6.2; const nd = locks.filter(l => l.done).length; plates.forEach((p, i) => { p.material.emissiveIntensity = i < nd ? 2 : 0 })
  for (const k in doors) { const d = doors[k]; d.a += ((d.open ? 1 : 0) - d.a) * Math.min(1, dt * 3); for (const [g, s] of d.leaf) g.rotation.y = s * d.a * 1.45 }
  for (const l of locks) { l.m.emissiveIntensity = l.done ? 1.8 : l.heat * 1.6; l.r.rotation.y += dt * (.2 + l.heat * 3); l.q.rotation.y -= dt * (.3 + l.heat * 4); if (!l.done && !held) l.heat = Math.max(0, l.heat - dt * .05) }
  for (const k in tiles) { const t = tiles[k]; if (!t.h && !t.gone) continue; if (t.gone) { if (t.o.visible) { t.vy -= 11 * dt; t.o.position.y += t.vy * dt; if (t.o.position.y < -33) t.o.visible = false } t.gone -= dt; if (t.gone <= 0) { t.gone = 0; t.h = 0; t.o.material = iceM; t.o.visible = true; t.o.position.y = t.y; version++ } } else { t.o.material.emissiveIntensity = t.h * t.h * 2.4; t.o.position.y = t.y - Math.max(0, t.h - .4) * .16; t.h = Math.max(0, t.h - dt * .035) } }
  for (let i = lures.length - 1; i >= 0; i--) { const l = lures[i]; if (!l.land) { l.v.y -= 12 * dt; const nx = l.x + l.v.x * dt, nz = l.z + l.v.z * dt; if (walk(nx, nz)) { l.x = nx; l.z = nz } else l.v.x = l.v.z = 0; l.g.position.x = l.x; l.g.position.z = l.z; l.g.position.y += l.v.y * dt; if (l.g.position.y < .25) { if (solid(l.x, l.z)) { l.land = true; l.g.position.y = .25; hit(1000, .3, .25) } else if (l.g.position.y < -25) l.t = 0 } } else { l.t -= dt; l.g.scale.setScalar(.7 + Math.sin(clock * 14) * .12 + Math.min(1, l.t / 3) * .4); const t = tiles[id(ci(l.x), cj(l.z))]; if (t) heatTile(t, dt * .05); if (t?.gone) l.t = 0 } if (l.t <= 0) { scene.remove(l.g); lures.splice(i, 1) } }
  if (mode !== 'pause' && mode !== 'read') for (const g of guards) guardStep(g, dt)
  // ekip: son yanan ocakta bekler, çekirdek alınınca halata koşar
  const b0 = base(); for (const c of crew) { const run = carry || coreAt === 'bırak' || mode === 'up', gx = run || !b0 ? c.s * 1.5 : b0.x + c.s * 1.9, gz = run || !b0 ? -1.6 : b0.z + 1.4, far = Math.hypot(gx - c.x, gz - c.z) > .4 && mode !== 'pause' && mode !== 'read' && mode !== 'menu', s = far && toward(c.x, c.z, gx, gz)
    if (s) { const a = s[0] - c.x, b = s[1] - c.z, q = Math.hypot(a, b) || 1, st = Math.min(q, (run ? 5.6 : 3.4) * dt); c.x += a / q * st; c.z += b / q * st } const yaw = (s ? Math.atan2(s[0] - c.x, s[1] - c.z) : Math.atan2(me.x - c.x, me.z - c.z)) - c.g.rotation.y; c.g.rotation.y += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * Math.min(1, dt * 7); c.g.position.set(c.x, 0, c.z); pose(c.b, dt, s ? 'run' : 'idle', run ? 1.3 : .85) }
  // kamera
  shake = Math.max(0, shake - dt * .8); const q = shake * shake * .25
  if (mode === 'menu') cam.position.set(Math.sin(clock * .12) * 1.4, 2.3, 3.4), cam.rotation.set(-.02, Math.sin(clock * .1) * .08, 0)
  else { cam.position.set(me.x + (Math.random() - .5) * q, me.y + 1.68 - me.low * .75 + Math.abs(Math.sin(me.bob)) * .055 + (Math.random() - .5) * q, me.z); cam.rotation.set(me.pitch, me.yaw, Math.sin(me.bob) * .004) }
  cam.updateMatrixWorld(); const both = carry && !thrown; hands.visible = both || mode === 'play' && !carry && coreAt !== 'bırak'; hands.position.y = Math.sin(me.bob * 2) * .012; koz.visible = hands.visible && !both
  for (const h of hands.children) if (h.userData.s < 0) h.visible = both; else if (both) { h.position.set(.225, -.43, -.84); h.rotation.set(.38, .3, 0) } else { h.position.set(.375, -.25 - firing * -.03, -.56 - firing * .08); h.rotation.set(.5, .22, 0) }
  koz.position.set(.3, -.27 + firing * .04 + hands.position.y, -.62 - firing * .1); const kv = me.koz * (.7 + .3 * Math.sin(clock * 11)); ember.material.color.setRGB(.25 + kv * 3 + firing * 3, .06 + kv * 1.1 + firing * 1.2, .02 + kv * .3); ember.scale.setScalar(.7 + me.koz * .5 + firing * .5)
  heart.scale.setScalar(1 + Math.sin(clock * 4) * .06); core.rotation.y += dt * .8
  if (thrown) { thrown.v.y -= 9 * dt; core.position.addScaledVector(thrown.v, dt); if (!thrown.hit && core.position.y < .4) { thrown.hit = true; shake = .5; for (const k in tiles) { const t = tiles[k]; if (Math.hypot(t.x - core.position.x, t.z - core.position.z) < 4) heatTile(t, 1) } } } else if (carry) { core.position.copy(cam.localToWorld(v.set(0, -.4 + hands.position.y, -.92))); core.scale.setScalar(.62) } else if (coreAt === 'yer') core.position.y = 1.62 + Math.sin(clock * 1.4) * .07
  if (carry || thrown) { coreL.position.copy(thrown ? core.position : cam.localToWorld(v.set(0, .35, -1.2))); coreL.intensity = 15 + firing * 10; coreL.distance = 46 } else if (coreAt === 'bırak') { coreL.position.copy(core.position).setY(1.3); coreL.intensity = 24 } else if (gateOpen > 0 && me.z < cz(12)) { coreL.position.set(0, 3, cz(3) + 1.4); coreL.intensity = 38 } else { coreL.position.copy(cam.localToWorld(v.set(.25, -.1, -.9))); coreL.intensity = mode === 'menu' ? 0 : me.koz * 2.6 + firing * 9; coreL.distance = 18 }
  for (const f of fireS) if (f.visible) f.children.forEach((s, i) => { s.position.y = ((clock * (.9 + i * .13) + i * .2) % 1) * 1.1; s.material.opacity = 1 - s.position.y / 1.15; s.scale.setScalar(1.1 - s.position.y * .5) })
  if ((lampT -= dt) <= 0) { lampT = .25; const o = lamps.filter(l => l.power).sort((a, b) => a.p.distanceToSquared(cam.position) - b.p.distanceToSquared(cam.position)); poolL.forEach((l, i) => { const s = o[i]; if (s && s.p.distanceTo(cam.position) < 42) { l.position.copy(s.p); l.intensity = s.power; l.color.set(s.c); l.distance = s.power > 20 ? 20 : 13 } else l.intensity = 0 }); if (mapOn) drawMap() }
  if (hum) hum.gain.value = carry ? .09 : firing * .05
  dust.position.set(Math.round(cam.position.x), -(clock * .12 % 1), Math.round(cam.position.z))
  // yazılar
  const [n] = near(); el('use').textContent = { core: 'E: Çekirdeği al', pick: 'E: Çekirdeği geri al', rope: readSet.has(3) ? 'E: Yukarı çıkar  ·  Q: Karanlığa bırak' : 'E: İpe tutun', note: 'E: Oku', flask: 'E: Yağı al', stove: 'E: Ocağı yak' }[n] || act
  el('hud').style.opacity = mode === 'play' ? 1 : 0; el('goal').textContent = carry || coreAt === 'bırak' ? 'Çekirdeği halata götür' : gateOpen ? 'Salona gir, çekirdeği al' : `Isı kilitlerini aç: ${nd}/3`
  let worst = null; for (const g of guards) if (!g.dead && g.kind !== 'buz' && g.kind !== 'donuk' && g.sus > .08 && (!worst || g.sus > worst.sus)) worst = g
  const hot = worst?.mode === 'av'; el('gd').textContent = !worst ? '' : hot ? 'Peşindeler!' : worst.mode === 'ara' ? 'Seni arıyorlar' : worst.kind === 'kulak' ? 'Biri seni duyuyor' : 'Biri seni görüyor'; el('gd').style.color = hot ? '#ff7a66' : '#ffd36b'
  el('sicb').style.width = clamp(me.warm, 0, 1) * 100 + '%'; el('kozb').style.width = me.koz * 100 + '%'; el('nefb').style.width = me.run * 100 + '%'; el('notes').textContent = `Notlar ${readSet.size}/4`; el('cold').style.opacity = mode === 'play' ? clamp((.45 - me.warm) * 2.4, hurtT > 0 ? hurtT : 0, 1) : 0; el('heat').style.opacity = carry ? .7 : 0
}
function ending() { const t = `Süre ${played / 60 | 0} dakika ${played % 60 | 0} saniye, ${deaths} kez ocağa döndün.`
  if (thrown) show('Nöbet sürüyor', `Çekirdek karanlığa düştü, nöbetçiler oldukları yerde durdu. Çatı soğuk ama hâlâ yerinde. Başka bir ısı bulmak için üç gününüz var. ${t}`, 'Baştan başla')
  else if (readSet.has(3)) show('Bile bile', `Dokuz yüz kişi o gece ısındı. Sen her sabah meydandaki çatlağa bakıyorsun. Dünden biraz daha uzun. ${t}`, 'Baştan başla')
  else show('Çatı ısındı', `Kasaba bayram etti. Bir hafta sonra meydandaki buz ilk kez çatladı. Aşağıda okumadığın bir not kaldı, nedenini o anlatıyordu. ${t}`, 'Baştan başla') }
let last = performance.now(), manual = false
function loop(t) { requestAnimationFrame(loop); if (manual) return; const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); comp.render() }
coreHome()
Promise.all([...['Fire_Male_06', 'Fire_Female_01', 'Fire_Male_01', 'Male_Adult_18', 'Female_Adult_15'].map(person), hand('left'), hand('right')]).then(() => { cast(); crew.forEach(c => { c.x = c.s * 1.6; c.z = -1.5 }); step(.016); gl.compile(scene, cam); el('go').disabled = false; el('go').textContent = 'Başla'; last = performance.now(); requestAnimationFrame(loop); window.__ready = true })
window.__s = { me, keys, use, toss, drop, guards, tiles, doors, locks, stoves, papers, flasks, crew, lures, readSet, flow, toward, cx, cz, ci, cj, MAP, passC, near, step, cam, scene, hold: b => { held = b }, draw: () => comp.render(), stop: () => { manual = true }, get mode() { return mode }, get carry() { return carry }, get gate() { return gateOpen }, get at() { return coreAt }, get played() { return played }, info: () => [gl.info.render.triangles, gl.info.render.calls] }
