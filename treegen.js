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
export const settings = type => ({...PRESETS[type], vars: 1, ...store[type]});

// Variation 0 is the original; the others nudge size, shape and colour a little.
export function vary(o, k) {
  if (!k) return o;
  rand = rng(o.seed*131 + k*7919);
  const scale = (v, by) => v * between(1 - by, 1 + by);
  const tint = hex => '#' + new THREE.Color(hex).offsetHSL(between(-0.015, 0.015), between(-0.05, 0.05), between(-0.03, 0.03)).getHexString();
  return {...o, height: scale(o.height, 0.18), width: scale(o.width, 0.12), spread: scale(o.spread, 0.15), size: scale(o.size, 0.12),
    lean: Math.min(1, scale(o.lean, 0.35)), seed: o.seed + k*101, leaf: tint(o.leaf), bark: tint(o.bark)};
}

// One tree = one mesh with one texture: bark on the left half, leaves on the right.
function build(type, o) {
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

// Every variation as repo files. trees.json carries a content hash, so the Convert Trees workflow only fires when a tree changed.
export async function treeFiles(tell = () => {}) {
  const files = [], trees = [];
  let all = '';
  for (const type of Object.keys(PRESETS)) {
    const o = settings(type);
    for (let k = 0; k < o.vars; k++) {
      const name = `${type}_${k + 1}`, m = build(type, vary(o, k)); m.name = name;
      tell('Building ' + name + '…');
      const glb = base64(new Uint8Array(await new GLTFExporter().parseAsync(m, {binary: true})));
      const png = m.material.map.image.toDataURL('image/png').split(',')[1];
      dispose(m);
      files.push({path: `Trees/${name}.glb`, base64: glb}, {path: `Trees/${name}.png`, base64: png});
      trees.push({name, type});
      all += glb + png;
    }
  }
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(all)))].map(b => b.toString(16).padStart(2, '0')).join('');
  files.push({path: 'Trees/trees.json', base64: btoa(JSON.stringify({hash, trees}))});
  return files;
}
