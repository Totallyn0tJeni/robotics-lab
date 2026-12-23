// Materials, textures and tiny geometry helpers. Everything here is drawn in code.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const cache = new Map<string, THREE.MeshPhysicalMaterial>();
type P = THREE.MeshPhysicalMaterialParameters;
export function mat(color: string, rough = 0.5, metal = 0, extra: P = {}) {
  const key = color + rough + "|" + metal + JSON.stringify(extra);
  let m = cache.get(key);
  if (!m) cache.set(key, (m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, ...extra })));
  return m;
}
export const M = {
  gold: () => mat("#e6b450", 0.24, 1),
  tin: () => mat("#d5d8de", 0.25, 1),
  steel: () => mat("#c4c8d0", 0.32, 1),
  dark: () => mat("#17171b", 0.55),
  black: () => mat("#1d1d22", 0.42, 0, { clearcoat: 0.25, clearcoatRoughness: 0.5 }),
  white: () => mat("#f3f1ee", 0.5),
  hole: () => mat("#050507", 0.9),
};

export function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
/** Box whose base sits at y. */
export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0) {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
  return mesh(g, m, x, y + h / 2, z);
}
/** Cylinder whose base sits at y. */
export function cyl(r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, r2 = r, seg = 32) {
  return mesh(new THREE.CylinderGeometry(r2, r, h, seg), m, x, y + h / 2, z);
}
export function group(...c: THREE.Object3D[]) {
  const g = new THREE.Group();
  if (c.length) g.add(...c);
  return g;
}
export function instances(geo: THREE.BufferGeometry, m: THREE.Material, pos: [number, number, number][]) {
  const im = new THREE.InstancedMesh(geo, m, pos.length);
  const t = new THREE.Matrix4();
  pos.forEach((p, i) => im.setMatrixAt(i, t.makeTranslation(...p)));
  im.castShadow = im.receiveShadow = true;
  im.computeBoundingSphere();
  return im;
}
export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w); c.height = Math.round(h);
  return [c, c.getContext("2d")!] as const;
}
export function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const labels = new Map<string, THREE.MeshPhysicalMaterial>();
/** Flat plane with laser-etched style text, lying face up at height y. */
export function label(lines: string[], w: number, d: number, y: number, o: { bg?: string; fg?: string; rough?: number; metal?: number; dot?: boolean; size?: number } = {}) {
  const key = JSON.stringify([lines, w, d, o]);
  let m = labels.get(key);
  if (!m) {
    const s = 512 / Math.max(w, d);
    const [c, x] = canvas(w * s, d * s);
    x.fillStyle = o.bg ?? "#1d1d22"; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = o.fg ?? "#a9a9b4"; x.textAlign = "center"; x.textBaseline = "middle";
    const n = lines.length;
    const longest = Math.max(...lines.map((l) => l.length), 1);
    const fs = Math.min((c.width * 0.86) / (longest * 0.6), (c.height * 0.62) / n) * (o.size ?? 1);
    x.font = `600 ${fs}px ui-monospace, Menlo, monospace`;
    lines.forEach((l, i) => x.fillText(l, c.width / 2, c.height / 2 + (i - (n - 1) / 2) * fs * 1.25));
    if (o.dot !== false) { x.globalAlpha = 0.5; x.beginPath(); x.arc(c.width * 0.08, c.height * 0.9, Math.min(c.width, c.height) * 0.035, 0, 7); x.fill(); }
    m = new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: o.rough ?? 0.5, metalness: o.metal ?? 0 });
    labels.set(key, m);
  }
  const p = mesh(new THREE.PlaneGeometry(w, d), m, 0, y, 0);
  p.rotation.x = -Math.PI / 2; p.castShadow = false;
  return p;
}
/** Rounded rectangle shape centred on the origin. */
export function rrect(w: number, h: number, r: number) {
  const s = new THREE.Shape(), a = w / 2, b = h / 2;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false);
  s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false);
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
/** Hollow rounded metal shell facing +z, like a USB connector. */
export function shell(w: number, h: number, depth: number, r: number, wall: number, m: THREE.Material, y: number) {
  const s = rrect(w, h, r);
  s.holes.push(new THREE.Path(rrect(w - wall * 2, h - wall * 2, Math.max(0.05, r - wall)).getPoints(6)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
  const back = box(w - wall, h - wall, 0.4, m, 0, y + wall / 2, -depth / 2 + 0.3);
  return group(mesh(g, m, 0, y + h / 2, -depth / 2), back);
}
/** Seeded random numbers, so every visit draws the same board. */
export function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
