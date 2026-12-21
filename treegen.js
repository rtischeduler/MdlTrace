// Tree meshes shared by the Tree Generator and the Map Generator.
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const PRESETS = {
  leafy:{height:32,width:2,lean:0.2,spread:16,count:7,size:10,leaf:'#4d7a2a',bark:'#3b2f25'},
  palm:{height:30,width:1.8,lean:0.45,spread:16,count:6,size:5,leaf:'#7c9638',bark:'#a08a52'},
  gold:{height:34,width:2,lean:0.3,spread:18,count:6,size:5,leaf:'#f2bc2e',bark:'#c9952c'},
  cone:{height:18,width:1.4,lean:0,spread:8,count:7,size:6,leaf:'#2f5b2b',bark:'#4a3626'}
};
let rand;
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const between = (a, b) => a + rand() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function texture(colour, draw) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), base = new THREE.Color(colour);
  const tone = f => '#' + base.clone().multiplyScalar(f).getHexString();
  draw(g, tone);
  return c;
}
function leafShape(g, x, y, angle, len, wide, fill) {
  g.save(); g.translate(x, y); g.rotate(angle); g.fillStyle = fill; g.beginPath();
  g.moveTo(0, 0); g.quadraticCurveTo(len*0.4, -wide, len, 0); g.quadraticCurveTo(len*0.4, wide, 0, 0); g.fill(); g.restore();
}
const barkTex = (colour, ringed) => texture(colour, (g, tone) => {
  g.fillStyle = tone(1); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = tone(between(0.55, 1.35)); g.fillRect(rand()*512, rand()*512, between(2, 7), between(8, ringed ? 14 : 60)); }
  if (ringed) for (let y = 0; y < 512; y += 42) { g.fillStyle = tone(0.55); g.fillRect(0, y, 512, 7); g.fillStyle = tone(1.3); g.fillRect(0, y + 7, 512, 3); }
});
const clumpTex = colour => texture(colour, (g, tone) => {
  for (let i = 0; i < 420; i++) { const a = rand()*6.283, d = Math.sqrt(rand())*170; leafShape(g, 256 + Math.cos(a)*d, 256 + Math.sin(a)*d, a + between(-0.6, 0.6), between(45, 85), between(8, 15), tone(between(0.6, 1.4))); }
});
const frondTex = colour => texture(colour, (g, tone) => {
  for (let x = 10; x < 490; x += 9) { const len = 250 * Math.sin(Math.PI * (x + 30) / 560); for (const s of [-1, 1]) leafShape(g, x, 256, s * between(0.75, 1.05), len * between(0.85, 1.1), 9, tone(between(0.7, 1.3))); }
  g.fillStyle = tone(1.35); g.fillRect(0, 251, 500, 10);
});

// Tube along a curve, narrowing from r0 to r1.
function limb(points, r0, r1) {
  const curve = new THREE.CatmullRomCurve3(points), seg = 12, sides = 8;
  const g = new THREE.TubeGeometry(curve, seg, 1, sides), p = g.attributes.position, uv = g.attributes.uv, v = V(0,0,0);
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i/seg), r = r0 + (r1 - r0) * i/seg;
    for (let j = 0; j <= sides; j++) { const k = i*(sides+1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); uv.setXY(k, 0.005 + j/sides*0.49, i/seg); /* left half of the texture: bark */ }
  }
  g.computeVertexNormals(); return g;
}
function clump(at, size, out) {
  for (let i = 0; i < 6; i++) out.push(new THREE.PlaneGeometry(size, size).rotateX(between(-1.2, 1.2)).rotateY(i*1.05 + rand()).translate(at.x + between(-1, 1)*size*0.15, at.y + between(-1, 1)*size*0.15, at.z + between(-1, 1)*size*0.15));
}
function frond(top, angle, length, wide, out) {
  const g = new THREE.PlaneGeometry(length, wide, 10, 2).rotateX(-Math.PI/2), p = g.attributes.position, rise = between(0.15, 0.55);
  for (let i = 0; i < p.count; i++) { const t = p.getX(i)/length + 0.5; p.setXYZ(i, t*length*0.92, (rise*t - 0.75*t*t)*length - Math.abs(p.getZ(i))*0.35, p.getZ(i)); }
  g.computeVertexNormals(); out.push(g.rotateY(angle).translate(top.x, top.y, top.z));
}

// Settings are kept per tree type in this browser.
export const KEY = 'mdltrace.trees';
export let store = {};
export const reload = () => { try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} };
reload();
export const DEBRIS = ['log', 'rock'];
export const settings = type => DEBRIS.includes(type) ? {vars: 2} : ({...PRESETS[type], vars: 1, ...store[type]});

// Variation 0 is the original; the others nudge size, shape and colour a little.
export function vary(o, k) {
  if (o.seed === undefined && o.height === undefined) return {...o, k};
  if (!k) return o;
  rand = rng(o.seed*131 + k*7919);
  const scale = (v, by) => v * between(1 - by, 1 + by);
  const tint = hex => '#' + new THREE.Color(hex).offsetHSL(between(-0.015, 0.015), between(-0.05, 0.05), between(-0.03, 0.03)).getHexString();
  return {...o, height: scale(o.height, 0.18), width: scale(o.width, 0.12), spread: scale(o.spread, 0.15), size: scale(o.size, 0.12),
    lean: Math.min(1, scale(o.lean, 0.35)), seed: o.seed + k*101, leaf: tint(o.leaf), bark: tint(o.bark)};
}

// Fallen logs and boulders: two fixed shapes each. Logs keep bark on the left half of the texture and end grain on the right.
const lump = (x, y, z) => Math.sin(x*3.1 + y*1.7) * Math.sin(y*2.9 - z*2.3) * Math.sin(z*3.7 + x*1.3);
const finish = (parts, atlas) => {
  const map = new THREE.CanvasTexture(atlas); map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)), new THREE.MeshStandardMaterial({map, roughness: 1, metalness: 0, side: THREE.DoubleSide}));
  mesh.geometry.computeBoundingBox();
  return mesh;
};
const speckle = (g, x, w, colour, n, sx, sy, lo, hi) => {
  const c = new THREE.Color(colour);
  for (let i = 0; i < n; i++) { g.fillStyle = '#' + c.clone().multiplyScalar(between(lo, hi)).getHexString(); g.fillRect(x + rand()*(w - sx), rand()*(512 - sy), between(1, sx), between(1, sy)); }
};
function buildLog(k) {
  rand = rng(4111 + k*53);
  const atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 512;
  const g = atlas.getContext('2d'), bark = k ? '#4a3b2c' : '#5a4330';
  g.fillStyle = bark; g.fillRect(0, 0, 512, 512); speckle(g, 0, 512, bark, 3200, 7, 70, 0.45, 1.45);
  for (let i = 0; i < (k ? 150 : 45); i++) { g.fillStyle = `rgba(${70 + rand()*30},${100 + rand()*40},40,0.75)`; g.beginPath(); g.ellipse(rand()*500, rand()*512, between(5, 22), between(4, 14), rand()*3, 0, 6.283); g.fill(); }
  g.fillStyle = '#a9824f'; g.fillRect(512, 0, 512, 512); speckle(g, 512, 512, '#a9824f', 900, 6, 6, 0.75, 1.2);
  for (let r = 245; r > 6; r -= between(13, 26)) { g.strokeStyle = '#6e4f2e'; g.lineWidth = between(2, 6); g.beginPath(); g.arc(768, 256, r, 0, 6.283); g.stroke(); }
  g.strokeStyle = '#3f2c1a'; g.lineWidth = 5;
  for (let i = 0; i < 6; i++) { const a = rand()*6.283; g.beginPath(); g.moveTo(768, 256); g.lineTo(768 + Math.cos(a)*between(90, 240), 256 + Math.sin(a)*between(90, 240)); g.stroke(); }
  const R = k ? 1 : 0.7, L = k ? 9 : 11, sides = 14, seg = 14;
  const jag = Array.from({length: sides}, () => between(-0.55, 0.35));
  const ring = (i, j) => {
    const t = i/seg, a = j/sides*6.283, flare = k ? 1 + 0.55*Math.pow(1 - t, 6)*(1 + Math.sin(a*5)*0.6) : 1;
    const r = R*(1 - 0.22*t)*flare*(1 + 0.09*Math.sin(a*7 + t*9) + 0.08*lump(t*4, Math.cos(a)*2, Math.sin(a)*2));
    const x = (t - 0.5)*L + (i === seg ? jag[j % sides] : 0);
    return V(x, Math.cos(a)*r + Math.sin(t*3.1)*0.25*(k ? -0.4 : 1), Math.sin(a)*r + Math.sin(t*5 + k)*0.18);
  };
  const pos = [], uv = [];
  const tri = (...v) => v.forEach(([p, u, w]) => { pos.push(p.x, p.y, p.z); uv.push(u, w); });
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
    const q = (a, b) => [ring(a, b), 0.005 + b/sides*0.49, a/seg];
    tri(q(i, j), q(i, j+1), q(i+1, j)); tri(q(i+1, j), q(i, j+1), q(i+1, j+1));
  }
  for (const i of [0, seg]) {
    const mid = V(0, 0, 0); for (let j = 0; j < sides; j++) mid.add(ring(i, j)); mid.divideScalar(sides);
    const cap = j => { const a = j/sides*6.283; return [ring(i, j), 0.75 + Math.sin(a)*0.23, 0.5 + Math.cos(a)*0.46]; };
    for (let j = 0; j < sides; j++) i ? tri([mid, 0.75, 0.5], cap(j), cap(j+1)) : tri([mid, 0.75, 0.5], cap(j+1), cap(j));
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  body.computeVertexNormals();
  const stubs = (k ? [[-0.5, 0.5], [2, -1]] : [[-2.5, 0.2], [0.6, -0.9], [3, 0.8]]).map(([x, a]) => {
    const out = V(0, Math.cos(a), Math.sin(a)), base = V(x, 0, 0).addScaledVector(out, R*0.5);
    return limb([base, base.clone().addScaledVector(out, R*0.8).add(V(0.25, 0, 0)), base.clone().addScaledVector(out, R*1.4).add(V(0.7, 0, 0))], R*0.3, R*0.08);
  });
  return finish([body, ...stubs], atlas);
}
function buildRock(k) {
  rand = rng(9001 + k*97);
  const atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 512;
  const g = atlas.getContext('2d'), stone = k ? '#77736a' : '#6f7274';
  g.fillStyle = stone; g.fillRect(0, 0, 1024, 512); speckle(g, 0, 1024, stone, 9000, 7, 7, 0.6, 1.4); speckle(g, 0, 1024, stone, 180, 90, 4, 0.55, 0.85);
  for (let i = 0; i < (k ? 420 : 160); i++) { g.fillStyle = `rgba(${65 + rand()*35},${95 + rand()*40},38,0.6)`; g.beginPath(); g.ellipse(rand()*1024, Math.pow(rand(), 2.4)*(k ? 260 : 180), between(6, 30), between(4, 16), rand()*3, 0, 6.283); g.fill(); }
  const geo = new THREE.IcosahedronGeometry(1, 4), p = geo.attributes.position, v = V(0, 0, 0);
  const cuts = Array.from({length: k ? 7 : 11}, () => [V(between(-1, 1), between(-0.4, 1), between(-1, 1)).normalize(), between(0.66, 0.9)]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    v.multiplyScalar(1 + lump(v.x*1.4 + k*3, v.y*1.4, v.z*1.4)*0.34 + lump(v.x*3.7, v.y*3.7 + k, v.z*3.7)*0.12);
    for (const [n, d] of cuts) { const over = v.dot(n) - d; if (over > 0) v.addScaledVector(n, -over*0.93); }
    v.set(v.x*(k ? 1.5 : 1.1), Math.max(v.y, -0.45)*(k ? 0.62 : 0.9), v.z*(k ? 1.05 : 0.95));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeBoundingBox();
  const b = geo.boundingBox, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, Math.abs(Math.atan2(p.getZ(i), p.getX(i)))/Math.PI, (p.getY(i) - b.min.y)/(b.max.y - b.min.y));
  geo.computeVertexNormals();
  return finish([geo], atlas);
}
// Roblox samples the uploaded image top-down, so debris images are flipped to match the preview.
const flipped = c => { const out = document.createElement('canvas'); out.width = c.width; out.height = c.height; const g = out.getContext('2d'); g.translate(0, c.height); g.scale(1, -1); g.drawImage(c, 0, 0); return out; };

// One tree = one mesh with one texture: bark on the left half, leaves on the right.
export function build(type, o) {
  if (type === 'log') return buildLog(o.k || 0);
  if (type === 'rock') return buildRock(o.k || 0);
  const palm = type === 'palm' || type === 'gold';
  rand = rng(o.seed * 977);
  const wood = [], leaves = [], H = o.height, bend = o.lean * H * 0.25, dir = rand()*6.283;
  const at = t => V(Math.cos(dir)*bend*t*t, H*t, Math.sin(dir)*bend*t*t);
  const trunkTop = type === 'cone' ? 0.3 : palm ? 1 : 0.8;
  wood.push(limb([0, 0.25, 0.5, 0.75, 1].map(t => at(t*trunkTop)), o.width/2, o.width/2 * (palm ? 0.6 : 0.35)));
  if (palm) for (let i = 0; i < o.count; i++) frond(at(1), i/o.count*6.283 + between(-0.3, 0.3), o.spread*between(0.75, 1.1), o.size, leaves);
  else if (type === 'leafy') {
    for (let i = 0; i < o.count; i++) {
      const t = 0.45 + 0.35*i/o.count, a = i*2.4 + rand(), start = at(t);
      const end = at(Math.min(1, t + 0.2)).add(V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(o.spread*between(0.3, 0.55)));
      wood.push(limb([start, start.clone().lerp(end, 0.5).add(V(0, H*0.03, 0)), end], o.width*0.2, o.width*0.07));
      clump(end, o.size, leaves);
    }
    clump(at(0.92), o.size*1.2, leaves);
  } else {
    for (let i = 0; i < o.count; i++) { const t = i/(o.count - 1); clump(at(0.25 + 0.7*t), Math.max(o.size*0.4, o.spread*(1 - t*0.8)), leaves); }
  }
  for (const g of leaves) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.505 + uv.getX(i)*0.49); }
  const atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 512;
  const g = atlas.getContext('2d');
  g.drawImage(barkTex(o.bark, palm), 0, 0);
  g.drawImage((palm ? frondTex : clumpTex)(o.leaf), 512, 0);
  const map = new THREE.CanvasTexture(atlas); map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(mergeGeometries([...wood, ...leaves]), new THREE.MeshStandardMaterial({map, roughness: 0.9, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide}));
  mesh.geometry.computeBoundingBox();
  return mesh;
}
export const dispose = m => { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); };

const base64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); };

// Every variation as repo files. A tree whose settings match the last export is not rebuilt or sent again.
const VERSION = 1;
const digest = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function treeFiles(tell = () => {}, previous = [], exists = () => false) {
  const files = [], trees = [];
  for (const type of [...Object.keys(PRESETS), ...DEBRIS]) {
    const o = settings(type);
    for (let k = 0; k < o.vars; k++) {
      const name = `${type}_${k + 1}`, look = vary(o, k), key = await digest(JSON.stringify([VERSION, type, look, k]));
      trees.push({name, type, key});
      if (previous.some(t => t.name === name && t.key === key) && exists(`Trees/${name}.glb`) && exists(`Trees/${name}.png`)) continue;
      const m = build(type, look); m.name = name;
      tell('Building ' + name + '…');
      const glb = base64(new Uint8Array(await new GLTFExporter().parseAsync(m, {binary: true})));
      const png = (DEBRIS.includes(type) ? flipped(m.material.map.image) : m.material.map.image).toDataURL('image/png').split(',')[1];
      dispose(m);
      files.push({path: `Trees/${name}.glb`, base64: glb}, {path: `Trees/${name}.png`, base64: png});
    }
  }
  const hash = await digest(trees.map(t => t.key).join(''));
  files.push({path: 'Trees/trees.json', base64: btoa(JSON.stringify({hash, trees}))});
  return files;
}
