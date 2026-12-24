// Board parts, each built from Three.js geometry. Base at y = 0, connectors open toward +z.
import * as THREE from "three";
import { M, box, canvas, cyl, group, instances, label, mat, mesh, rrect, shell, tex } from "./kit";
import type { PartDef } from "./types";

type O = Record<string, any>;

function chip({ w, d, h = 1, label: l = "", label2 }: O) {
  const pads: [number, number, number][] = [];
  for (let i = 0; i < 6; i++) { const t = (i / 5 - 0.5) * 0.8; pads.push([t * w, 0.05, d / 2], [t * w, 0.05, -d / 2], [w / 2, 0.05, t * d], [-w / 2, 0.05, t * d]); }
  return group(box(w, h, d, M.black(), 0, 0.05, 0, 0.12), label([l, label2].filter(Boolean), w * 0.94, d * 0.94, h + 0.06),
    instances(new THREE.BoxGeometry(w * 0.07, 0.1, d * 0.07), M.tin(), pads));
}
function gullWings(s: number, n: number, pitch: number) {
  const pos: [number, number, number][] = [], posT: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) * pitch; pos.push([t, 0.12, s / 2 + 0.55], [t, 0.12, -s / 2 - 0.55]); posT.push([s / 2 + 0.55, 0.12, t], [-s / 2 - 0.55, 0.12, t]); }
  return group(instances(new THREE.BoxGeometry(pitch * 0.5, 0.18, 1.2), M.tin(), pos), instances(new THREE.BoxGeometry(1.2, 0.18, pitch * 0.5), M.tin(), posT));
}
function headerFemale({ cols, rows = 1 }: O) {
  const w = cols * 2.54, d = rows * 2.54, pos: [number, number, number][] = [], leg: [number, number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2) * 2.54, z = (r - (rows - 1) / 2) * 2.54; pos.push([x, 8.52, z]); leg.push([x, -1.6, z]); }
  const rim = rrect(1.9, 1.9, 0.1); rim.holes.push(new THREE.Path(rrect(1.1, 1.1, 0.05).getPoints(2)));
  const rg = new THREE.ShapeGeometry(rim); rg.rotateX(-Math.PI / 2);
  const hg = new THREE.PlaneGeometry(1.1, 1.1); hg.rotateX(-Math.PI / 2);
  return group(box(w - 0.1, 8.5, d - 0.06, M.black(), 0, 0, 0, 0.15), instances(rg, mat("#34343c", 0.5), pos), instances(hg, M.hole(), pos), instances(new THREE.BoxGeometry(0.6, 3.2, 0.6), M.tin(), leg));
}
function headerMale({ cols, rows = 1 }: O) {
  const pos: [number, number, number][] = [], base: [number, number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2) * 2.54, z = (r - (rows - 1) / 2) * 2.54; pos.push([x, 2.85, z]); base.push([x, 1.27, z]); }
  const pin = new THREE.CylinderGeometry(0.45, 0.45, 11.7, 4); pin.rotateY(Math.PI / 4);
  return group(instances(new THREE.BoxGeometry(2.46, 2.54, 2.46), M.black(), base), instances(pin, M.gold(), pos));
}
function headerDown({ cols, castellated }: O) {
  const pos: [number, number, number][] = [], base: [number, number, number][] = [], top: [number, number, number][] = [];
  for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2) * 2.54; pos.push([x, -4.3, 0]); base.push([x, -2.87, 0]); top.push([x, 0.35, 0]); }
  const pin = new THREE.CylinderGeometry(0.45, 0.45, 11.4, 4); pin.rotateY(Math.PI / 4);
  const g = group(instances(new THREE.BoxGeometry(2.46, 2.54, 2.46), M.black(), base), instances(pin, M.gold(), pos));
  g.add(instances(new THREE.CylinderGeometry(0.42, castellated ? 0.8 : 0.95, 0.7, 14), M.tin(), top));
  return g;
}
function usbFace(w: number, h: number, depth: number, r: number, tongue: string, y = 0) {
  return group(shell(w, h, depth, r, 0.35, M.steel(), y), box(w * 0.66, h * 0.24, depth * 0.8, mat(tongue, 0.5), 0, y + h * 0.42, 0),
    box(w * 0.55, 0.08, depth * 0.55, M.gold(), 0, y + h * 0.42 - 0.08, 0.4));
}

const builders: Record<string, (o: O) => THREE.Object3D> = {
  chip,
  dip({ n, label: l }) {
    const len = (n / 2) * 2.54 - 0.4, legs: [number, number, number][] = [];
    for (let i = 0; i < n; i++) legs.push([((i % (n / 2)) - (n / 2 - 1) / 2) * 2.54, 2.6, i < n / 2 ? 4 : -4]);
    const notch = cyl(1, 0.12, mat("#101013", 0.7), -len / 2 + 0.2, 7.28);
    const under = legs.map((p) => [p[0], -1.5, p[2] * 0.95] as [number, number, number]);
    return group(box(len + 1, 3, 10, M.black(), 0, 0, 0, 0.2), box(len, 3.3, 6.4, M.black(), 0, 4, 0, 0.35), instances(new THREE.BoxGeometry(1.1, 5, 0.3), M.tin(), legs),
      instances(new THREE.BoxGeometry(0.5, 3, 0.5), M.tin(), under), label([l], len * 0.8, 4, 7.32), notch);
  },
  qfp({ s, n, label: l }) { return group(box(s, 1.3, s, M.black(), 0, 0.12, 0, 0.12), label([l], s * 0.9, s * 0.9, 1.44, { size: 0.9 }), gullWings(s, n, (s * 0.86) / n)); },
  qfn({ s, label: l }) { return chip({ w: s, d: s, h: 0.9, label: l }); },
  metalChip({ s, label: l, label2 }) {
    return group(box(s, 0.8, s, mat("#17603a", 0.6), 0, 0, 0, 0.1), box(s * 0.86, 1.5, s * 0.86, mat("#cfd2d8", 0.3, 1), 0, 0.7, 0, 0.35), label([l, label2], s * 0.68, s * 0.6, 2.22, { bg: "#c6cad1", fg: "#5d626c", metal: 0.85, rough: 0.35, dot: false }));
  },
  shield({ w, d, h, plain }) { const g = group(box(w, h, d, M.steel(), 0, 0, 0, 0.25)); if (!plain) g.add(label(["WIRELESS"], w * 0.7, d * 0.3, h + 0.02, { bg: "#bfc4cc", fg: "#6d727c", metal: 0.85, rough: 0.35, dot: false })); return g; },
  module({ w, d, label: l }) {
    // Antenna toward -z, metal can toward +z.
    const [c, x] = canvas(360, (360 * d) / w), k = 360 / w;
    x.fillStyle = "#15151b"; x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = "#dba94a"; x.lineWidth = 0.7 * k; x.lineCap = "square"; x.beginPath();
    let px = 1.6; x.moveTo(px * k, 5.6 * k); x.lineTo(px * k, 1.2 * k);
    for (let i = 0; px < w - 3.4; i++) { px += 2; x.lineTo(px * k, (i % 2 ? 4.4 : 1.2) * k); x.lineTo(px * k, (i % 2 ? 1.2 : 4.4) * k); }
    x.stroke();
    const top = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: 0.45, clearcoat: 0.4 }), 0, 0.84, 0);
    top.rotation.x = -Math.PI / 2;
    const cd = d * 0.68, zc = d / 2 - cd / 2 - 0.8, lab = label([l, "2.4 GHz WIRELESS"], w * 0.8, cd * 0.55, 3.32, { bg: "#bfc4cc", fg: "#5f646e", metal: 0.85, rough: 0.34, dot: false });
    lab.position.z = zc;
    return group(box(w, 0.8, d, mat("#15151b", 0.5)), top, box(w * 0.9, 2.4, cd, M.steel(), 0, 0.85, zc, 0.3), lab);
  },
  usbB() {
    const g = group(shell(12, 11, 16, 0.6, 0.5, M.steel(), 0), box(5.6, 5.4, 12, M.white(), 0, 2.8, 0.5, 0.3), box(3.4, 3.2, 0.2, M.hole(), 0, 3.9, 6.5));
    g.add(instances(new THREE.BoxGeometry(0.7, 3, 0.7), M.tin(), [[-1.25, -1.4, -7], [1.25, -1.4, -7], [-1.25, -1.4, -5], [1.25, -1.4, -5], [-6, -1.4, -2.3], [6, -1.4, -2.3]])); return g;
  },
  barrel() {
    const m = M.black(), ring = new THREE.Shape(); ring.absarc(0, 0, 4.4, 0, 7); const hole = new THREE.Path(); hole.absarc(0, 0, 3.1, 0, 7); ring.holes.push(hole);
    const r = mesh(new THREE.ExtrudeGeometry(ring, { depth: 9, bevelEnabled: false, curveSegments: 28 }), m, 0, 6.3, -1.5);
    const pin = cyl(1, 8, M.steel(), 0, 0, 0); pin.rotation.x = Math.PI / 2; pin.position.set(0, 6.3, 2.5);
    return group(r, pin, box(8.9, 6.3, 13.2, m, 0, 0, 0.2, 0.3), box(8.9, 10.8, 4, m, 0, 0, -4.6, 0.4), instances(new THREE.BoxGeometry(1.6, 3, 0.6), M.tin(), [[0, -1.4, -6], [0, -1.4, 0], [4.4, -1.4, -3]]));
  },
  crystal() { const s = rrect(11, 4.6, 2.29); const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.25, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); const rim = new THREE.ExtrudeGeometry(rrect(11.8, 5.2, 2.6), { depth: 0.4, bevelEnabled: false }); rim.rotateX(-Math.PI / 2); const lb = label(["16.000"], 7, 2.4, 3.52, { bg: "#c3c7cf", fg: "#555a64", metal: 0.9, rough: 0.3, dot: false }); return group(mesh(g, M.steel(), 0, 0.25, 0), mesh(rim, M.steel()), lb); },
  sot223() { return group(box(6.5, 1.7, 3.5, M.black(), 0, 0.05, 0, 0.15), box(3, 0.2, 2, M.tin(), 0, 0, -2.6), instances(new THREE.BoxGeometry(0.75, 0.2, 1.6), M.tin(), [[-2.3, 0.1, 2.4], [0, 0.1, 2.4], [2.3, 0.1, 2.4]]), label(["AMS1117"], 5.6, 2.6, 1.77)); },
  can({ label: l }) {
    const pts = [[0, 0], [3.1, 0], [3.15, 0.3], [2.95, 0.7], [3.15, 1.1], [3.15, 5], [2.95, 5.4], [0, 5.4]].map((p) => new THREE.Vector2(p[0], p[1]));
    const top = label([l, "25V"], 3.4, 3, 6.22, { bg: "#cfd2d8", fg: "#33333b", metal: 0.6, rough: 0.35, dot: false });
    const mark = mesh(new THREE.CylinderGeometry(3.17, 3.17, 3.6, 12, 1, true, 0.2, 1), mat("#222228", 0.5), 0, 4, 0);
    return group(box(6.6, 0.8, 6.6, M.black(), 0, 0, 0, 0.3), mesh(new THREE.LatheGeometry(pts, 36), mat("#d3d6dc", 0.28, 1), 0, 0.8, 0), top, mark);
  },
  ceramic({ w, d, h, c }) { return group(box(w * 0.6, h, d, mat(c, 0.55), 0, 0, 0, 0.08), box(w * 0.22, h * 1.02, d * 1.02, M.tin(), -w * 0.39, 0, 0, 0.08), box(w * 0.22, h * 1.02, d * 1.02, M.tin(), w * 0.39, 0, 0, 0.08)); },
  button({ s, cap }) {
    const legs: [number, number, number][] = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([a, b]) => [a * (s / 2 + 0.4), 0.15, (b - 0.5) * s * 0.75]);
    return group(box(s, s * 0.52, s, M.steel(), 0, 0.1, 0, 0.15), cyl(s * 0.29, s * 0.28, mat(cap, 0.45), 0, s * 0.6, 0), instances(new THREE.CylinderGeometry(s * 0.06, s * 0.06, 0.2, 10), M.dark(), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * s * 0.38, s * 0.55, b * s * 0.38])), instances(new THREE.BoxGeometry(0.9, 0.25, 0.7), M.tin(), legs));
  },
  led({ c, power }) {
    const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, emissive: c, emissiveIntensity: 0, transmission: 0 });
    const lens = box(1.1, 0.75, 1.1, m, 0, 0.1, 0, 0.12); lens.userData.glow = power ? "power" : "builtin";
    return group(lens, box(0.5, 0.6, 1.2, M.tin(), -0.8, 0, 0), box(0.5, 0.6, 1.2, M.tin(), 0.8, 0, 0));
  },
  headerFemale, headerMale, headerDown,
  usbMini() { return usbFace(7.7, 3.9, 9, 0.5, "#1b1b1f"); },
  usbMicro() { return usbFace(7.5, 2.7, 5.6, 0.7, "#1b1b1f"); },
  usbC() { return usbFace(9, 3.2, 7.4, 1.5, "#1b1b1f"); },
  hdmi() { return usbFace(6.6, 3.1, 7.6, 0.45, "#1b1b1f"); },
  usbA({ c }) {
    const g = group(box(13.4, 0.8, 17.2, M.steel(), 0, 15.2), box(0.5, 15.5, 17.2, M.steel(), -6.5, 0), box(0.5, 15.5, 17.2, M.steel(), 6.5, 0), box(13, 15.5, 0.5, M.steel(), 0, 0, -8.4), box(13, 1.4, 17, M.steel(), 0, 7.2), box(13, 0.7, 17, M.steel(), 0, 0));
    for (const y of [4.4, 12]) g.add(box(11, 1.9, 12, mat(c, 0.45), 0, y, 1), instances(new THREE.BoxGeometry(1.1, 0.1, 7), M.gold(), [-3.6, -1.2, 1.2, 3.6].map((x) => [x, y - 0.04, 3.2])));
    g.add(box(13.9, 0.5, 0.9, M.steel(), 0, 15.7, 8.3), instances(new THREE.BoxGeometry(0.6, 3, 0.6), M.tin(), [-3.5, -1, 1, 3.5].flatMap((x) => [[x, -1.4, -7], [x, -1.4, -5]] as [number, number, number][])));
    return group(g);
  },
  ethernet() {
    const g = group(box(16, 0.8, 21, M.steel(), 0, 12.7), box(1.2, 13, 21, M.steel(), -7.4, 0), box(1.2, 13, 21, M.steel(), 7.4, 0), box(16, 13, 9, M.steel(), 0, 0, -6), box(15, 1.6, 21, M.steel(), 0, 0), box(14, 11.6, 1, M.hole(), 0, 1.2, -1), box(14, 3, 10, M.black(), 0, 10, 5));
    g.add(instances(new THREE.BoxGeometry(0.5, 0.35, 8), M.gold(), Array.from({ length: 8 }, (_, i) => [(i - 3.5) * 1.05, 9.6, 5])));
    g.add(box(2.4, 1.6, 0.3, mat("#f2b234", 0.4), -5.6, 10.9, 10.5), box(2.4, 1.6, 0.3, mat("#53d76a", 0.4), 5.6, 10.9, 10.5));
    return g;
  },
  audio() { const t = cyl(3, 2.6, M.black()); t.rotation.x = Math.PI / 2; t.position.set(0, 3, 7.4); const h = cyl(1.8, 0.1, M.hole()); h.rotation.x = Math.PI / 2; h.position.set(0, 3, 8.72); return group(box(7, 6, 12.4, M.black(), 0, 0, 0, 0.3), t, h); },
  fpc() { return group(box(21, 3.8, 2.2, mat("#e9e4da", 0.6), 0, 0, 0, 0.2), box(22.4, 1.6, 3, M.black(), 0, 3.6, 0, 0.25), instances(new THREE.BoxGeometry(0.4, 0.2, 1), M.tin(), Array.from({ length: 15 }, (_, i) => [(i - 7) * 1.25, 0.12, 1.5]))); },
  jst() { return group(box(7.8, 5.6, 6.4, M.white(), 0, 0, 0, 0.3), box(5.8, 3.7, 0.3, mat("#2a2a30", 0.8), 0, 1, 3.15), instances(new THREE.BoxGeometry(0.5, 0.5, 3), M.tin(), [[-1, 2.6, 2.2], [1, 2.6, 2.2]])); },
  matrix() {
    const pos: [number, number, number][] = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) pos.push([(c - 2) * 4, 0.35, (r - 2) * 4]);
    const m = new THREE.MeshPhysicalMaterial({ color: "#ffd9d4", emissive: "#ff3322", emissiveIntensity: 0, roughness: 0.3 });
    const im = instances(new THREE.BoxGeometry(1, 0.7, 1.9), m, pos); im.userData.glow = "power"; return group(im);
  },
  grid12() {
    const pos: [number, number, number][] = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) pos.push([(c - 5.5) * 1.75, 0.3, (r - 3.5) * 1.75]);
    // Lit in the shape of a heart.
    const heart = [".##..##.", "########", "########", "########", ".######.", "..####..", "...##..."], on = (r: number, c: number) => heart[r]?.[c - 2] === "#";
    const lit = new THREE.MeshPhysicalMaterial({ color: "#4a1a2c", emissive: "#ff2f74", emissiveIntensity: 0, roughness: 0.3 }), geo = new THREE.BoxGeometry(0.8, 0.5, 1.1);
    const a = instances(geo, lit, pos.filter((_, i) => on(Math.floor(i / 12), i % 12))), b = instances(geo, mat("#3f6273", 0.4), pos.filter((_, i) => !on(Math.floor(i / 12), i % 12)));
    a.userData.glow = "power"; return group(box(22.4, 0.08, 15, mat("#0a3f56", 0.5)), a, b);
  },
  touch() { const s = new THREE.Shape(); s.absarc(-2.4, 0, 2.1, Math.PI / 2, Math.PI * 1.5); s.absarc(2.4, 0, 2.1, -Math.PI / 2, Math.PI / 2); const h = new THREE.Path(rrect(6.6, 2, 0.99).getPoints(10)); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false, curveSegments: 20 }); g.rotateX(-Math.PI / 2); return group(mesh(g, M.gold()), cyl(0.5, 0.15, M.gold(), -2, 0), cyl(0.5, 0.15, M.gold(), 2, 0)); },
};

export function buildPart(p: PartDef) {
  const g = group(builders[p.kind](p.o ?? {}));
  if (p.o?.scale) g.scale.setScalar(p.o.scale);
  g.name = p.id;
  g.traverse((o) => (o.userData.part = p.id));
  return g;
}
