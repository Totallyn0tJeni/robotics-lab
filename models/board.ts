// Turns a board definition into a 3D object: solder mask, copper traces, printed labels and parts.
import * as THREE from "three";
import { canvas, group, instances, M, mat, mesh, rrect, seeded, tex } from "./kit";
import { buildPart } from "./parts";
import type { BoardDef, PartDef, PinDef } from "./types";

export const THICK = 1.6;
export const LAYER_COLOR = { power: "#ff4d5e", ground: "#0c0a10", gpio: "#ff6fae", analog: "#b26bff", comms: "#4b8dff" } as const;

export const toLocal = (b: BoardDef, x: number, y: number) => [x - b.w / 2, b.d / 2 - y] as const;
/** Height of the point where a wire touches a pin, measured from the top of the board. */
export const pinTop = (b: BoardDef) => ({ female: 8.5, up: 8.7, down: 0.8, edge: 0.15 })[b.pinStyle];
export const boardLift = (b: BoardDef) => (b.pinStyle === "down" ? 10.2 : 3);
export const partRot = (p: PartDef) => ((p.rot ?? 0) * Math.PI) / 180;

export function shapeOf(b: BoardDef) {
  let s: THREE.Shape;
  if (b.outline) { s = new THREE.Shape(); b.outline.forEach(([x, y], i) => (i ? s.lineTo(x - b.w / 2, y - b.d / 2) : s.moveTo(x - b.w / 2, y - b.d / 2))); s.closePath(); }
  else s = rrect(b.w, b.d, b.corner);
  for (const [x, y, r] of b.holes) { const h = new THREE.Path(); h.absarc(x - b.w / 2, y - b.d / 2, r, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
}
/** Joint positions in board millimetres. */
export function jointsOf(b: BoardDef): { part: string; x: number; y: number }[] {
  const out: { part: string; x: number; y: number }[] = [];
  for (const p of b.parts) {
    if (p.pins) for (const id of p.pins) { const q = b.pins.find((n) => n.id === id)!; out.push({ part: p.id, x: q.x, y: q.y }); }
    else for (const [dx, dz] of p.joints ?? []) { const a = partRot(p); out.push({ part: p.id, x: p.x + dx * Math.cos(a) + dz * Math.sin(a), y: p.y - (-dx * Math.sin(a) + dz * Math.cos(a)) }); }
  }
  return out;
}
const size = (p: PartDef, o: THREE.Object3D) => { const v = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); return [v.x, v.z] as const; };

function drawPcb(b: BoardDef, bottom: boolean, sizes: Map<string, readonly [number, number]>, silk = true) {
  const k = bottom ? Math.min(11, 1000 / b.w) : Math.min(22, 1900 / b.w), [c, x] = canvas(b.w * k, b.d * k), [c2, r] = canvas(b.w * k * 0.5, b.d * k * 0.5);
  const base = new THREE.Color(b.mask), hsl = { h: 0, s: 0, l: 0 }; base.getHSL(hsl);
  const shade = (dl: number, ds = 0) => "#" + new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s + ds), Math.max(0, hsl.l + dl)).getHexString();
  const X = (v: number) => (bottom ? b.w - v : v) * k, Y = (v: number) => (b.d - v) * k;
  x.fillStyle = b.mask; x.fillRect(0, 0, c.width, c.height);
  r.scale(0.5, 0.5); r.fillStyle = "rgb(0,84,0)"; r.fillRect(0, 0, c.width, c.height); // green is roughness, blue is metal
  const rnd = seeded(b.id + bottom);
  // Copper traces under the mask: 45 degree routes between real pads and parts.
  x.lineCap = x.lineJoin = "round"; x.strokeStyle = shade(0.055, 0.05);
  const targets = b.parts.filter((p) => !p.pins).map((p) => [p.x, p.y]);
  const route = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    const dx = x1 - x0, dy = y1 - y0, m = Math.min(Math.abs(dx), Math.abs(dy));
    x.lineWidth = w * k; x.beginPath(); x.moveTo(X(x0), Y(y0));
    const s = 0.25 + rnd() * 0.5, sx = Math.sign(dx), sy = Math.sign(dy);
    if (Math.abs(dx) > Math.abs(dy)) { const a = (Math.abs(dx) - m) * s; x.lineTo(X(x0 + sx * a), Y(y0)); x.lineTo(X(x0 + sx * (a + m)), Y(y1)); }
    else { const a = (Math.abs(dy) - m) * s; x.lineTo(X(x0), Y(y0 + sy * a)); x.lineTo(X(x1), Y(y0 + sy * (a + m))); }
    x.lineTo(X(x1), Y(y1)); x.stroke();
  };
  for (const p of b.pins) { const t = targets[Math.floor(rnd() * Math.min(4, targets.length))]; route(p.x, p.y, t[0] + (rnd() - 0.5) * 8, t[1] + (rnd() - 0.5) * 8, p.net ? 0.6 : 0.24); }
  for (let i = 0; i < 40; i++) { const a = targets[Math.floor(rnd() * targets.length)], x0 = a[0] + (rnd() - 0.5) * 14, y0 = a[1] + (rnd() - 0.5) * 14; route(x0, y0, x0 + (rnd() - 0.5) * 26, y0 + (rnd() - 0.5) * 18, 0.22); }
  const metal = (draw: (g: CanvasRenderingContext2D) => void, col = "#e8be62") => { x.fillStyle = col; draw(x); r.fillStyle = "rgb(0,70,255)"; draw(r); };
  for (let i = 0; i < b.w * b.d * 0.035; i++) { const vx = rnd() * b.w, vy = rnd() * b.d; metal((g) => { g.beginPath(); g.arc(X(vx), Y(vy), 0.28 * k, 0, 7); g.fill(); }, shade(0.12)); x.fillStyle = "#08080a"; x.beginPath(); x.arc(X(vx), Y(vy), 0.12 * k, 0, 7); x.fill(); }
  // Mounting hole rings
  for (const [hx, hy, hr] of b.holes) metal((g) => { g.beginPath(); g.arc(X(hx), Y(hy), (hr + (b.pinStyle === "edge" ? 1.9 : 0.8)) * k, 0, 7); g.fill(); });
  if (b.pinStyle === "edge" ) for (const p of b.pins) { const big = p.y > 3; metal((g) => { if (big) g.fillRect(X(p.x) - 2.6 * k, Y(6.9), 5.2 * k, 6.9 * k); else g.fillRect(X(p.x) - 0.48 * k, Y(4.4), 0.96 * k, 4.4 * k); }); }
  // Through-hole pads
  const js = jointsOf(b);
  if (b.pinStyle !== "edge") for (const j of js) metal((g) => { g.beginPath(); g.arc(X(j.x), Y(j.y), 0.95 * k, 0, 7); g.fill(); });
  if (b.pinStyle !== "edge") for (const j of js) { x.fillStyle = "#07070a"; x.beginPath(); x.arc(X(j.x), Y(j.y), 0.48 * k, 0, 7); x.fill(); }
  // Printed labels
  x.fillStyle = x.strokeStyle = "#f4f1ec"; x.textAlign = "center"; x.textBaseline = "middle";
  const text = (t: string, tx: number, ty: number, s: number, rot = 0) => { x.save(); x.translate(X(tx), Y(ty)); x.rotate((-rot * Math.PI) / 180); x.font = `600 ${s * k}px Poppins, Arial, sans-serif`; x.fillText(t, 0, 0); x.restore(); };
  if (bottom) { text(b.name, b.w / 2, b.d / 2 - 1.5, Math.min(3, b.w / 18), 180); text("Solder side", b.w / 2, b.d / 2 + 2, Math.min(1.8, b.w / 26), 180); }
  else if (silk) {
    x.lineWidth = 0.18 * k;
    for (const p of b.parts) { const s = sizes.get(p.id)!; if (p.kind === "touch") continue; x.strokeRect(X(p.x) - (s[0] / 2 + 0.4) * k, Y(p.y) - (s[1] / 2 + 0.4) * k, (s[0] + 0.8) * k, (s[1] + 0.8) * k); }
    for (const p of b.parts) if (!p.pins && !p.joints) { const s = sizes.get(p.id)!; x.fillStyle = "#cfd3da"; r.fillStyle = "rgb(0,80,255)"; for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const pw = Math.min(1.1, s[0] / 6), ph = Math.min(1.1, s[1] / 7), px = X(p.x) + sx * (s[0] / 2 - pw / 2) * k - (pw / 2) * k, py = Y(p.y) + ((i - 1.5) * s[1] * 0.24 - ph / 2) * k; x.fillRect(px, py, pw * k, ph * k); r.fillRect(px, py, pw * k, ph * k); } x.fillStyle = "#f4f1ec"; }
    for (const [t, tx, ty, s, rot] of b.silk ?? []) text(t, tx, ty, s, rot);
    if (b.pinStyle !== "edge") for (const p of b.pins) if (p.label && !(b.id === "mega" && p.x > 92) && b.id !== "pi4") { const up = p.y > b.d / 2, off = b.pinStyle === "down" ? 1.95 : 2.7; text(p.label, p.x, p.y + (up ? -off : off), b.pinStyle === "down" ? 0.92 : 1.15, b.pinStyle === "down" || p.label.length > 2 ? 90 : 0); }
    if (b.pinStyle === "edge") for (const p of b.pins) if (p.y > 3) text(p.label, p.x, 10.8, 2);
  }
  return [tex(c), tex(c2, false)] as const;
}

export type BoardModel = {
  root: THREE.Group; // origin at the centre of the top surface, millimetres
  parts: Map<string, THREE.Object3D>;
  glows: THREE.MeshPhysicalMaterial[];
  builtin: THREE.MeshPhysicalMaterial[];
  setSilk: (on: boolean) => void;
};
/** Joints the learner solders. Side pins are soldered from above, everything else from underneath. */
export const solderSide = (b: BoardDef) => (b.pinStyle === "down" || b.pinStyle === "edge" ? "top" : "bottom");
export const solderJoints = (b: BoardDef) => { const heads = new Set(b.parts.filter((p) => p.pins).map((p) => p.id)); return jointsOf(b).filter((j) => b.pinStyle !== "down" || heads.has(j.part)); };
const bareCache = new Map<string, THREE.Texture>();
const pcbCache = new Map<string, readonly (readonly [THREE.Texture, THREE.Texture])[]>();

export function buildBoard(b: BoardDef): BoardModel {
  const parts = new Map<string, THREE.Object3D>(), sizes = new Map<string, readonly [number, number]>(), glows: THREE.MeshPhysicalMaterial[] = [], builtin: THREE.MeshPhysicalMaterial[] = [];
  for (const p of b.parts) {
    const o = buildPart(p); o.rotation.y = partRot(p); o.updateMatrixWorld(true); sizes.set(p.id, size(p, o));
    const [x, z] = toLocal(b, p.x, p.y); o.position.set(x, 0, z); parts.set(p.id, o);
    o.traverse((m) => { if (m.userData.glow) (m.userData.glow === "power" ? glows : builtin).push((m as THREE.Mesh).material as THREE.MeshPhysicalMaterial); });
  }
  let t = pcbCache.get(b.id);
  if (!t) pcbCache.set(b.id, (t = [drawPcb(b, false, sizes), drawPcb(b, true, sizes)]));
  const shape = shapeOf(b), body = new THREE.ExtrudeGeometry(shape, { depth: THICK - 0.04, bevelEnabled: false, curveSegments: 20 });
  body.rotateX(-Math.PI / 2);
  const edge = new THREE.Color(b.mask).lerp(new THREE.Color("#c9b27a"), 0.35);
  const root = group(mesh(body, mat("#" + edge.getHexString(), 0.6), 0, -THICK + 0.02, 0));
  const face = (i: number) => {
    const g = new THREE.ShapeGeometry(shape, 20), uv = g.attributes.uv, ps = g.attributes.position;
    for (let n = 0; n < uv.count; n++) { const u = ps.getX(n) / b.w + 0.5; uv.setXY(n, i ? 1 - u : u, ps.getY(n) / b.d + 0.5); }
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshPhysicalMaterial({ map: t![i][0], roughnessMap: t![i][1], metalnessMap: t![i][1], roughness: 1, metalness: 1, clearcoat: 0.45, clearcoatRoughness: 0.28, side: i ? THREE.BackSide : THREE.FrontSide });
    const o = mesh(g, m, 0, i ? -THICK - 0.005 : 0.005, 0); o.castShadow = false; o.userData.pcb = true; return o;
  };
  const front = face(0); root.add(front, face(1));
  const setSilk = (on: boolean) => { const m = front.material as THREE.MeshPhysicalMaterial; if (on) m.map = t![0][0]; else { let bare = bareCache.get(b.id); if (!bare) bareCache.set(b.id, (bare = drawPcb(b, false, sizes, false)[0])); m.map = bare; } };
  parts.forEach((o) => root.add(o));
  return { root, parts, glows, builtin, setSilk };
}
/** Small coloured beads that sit on the pins, one per layer the viewer switched on. */
export const beadGeo = () => new THREE.SphereGeometry(0.62, 14, 10);
export const pinPos = (b: BoardDef, p: PinDef): [number, number, number] => { const [x, z] = toLocal(b, p.x, p.y); return [x, pinTop(b), z]; };

/** Big readable pin names, floating just off the board. */
export function pinLabelPlane(b: BoardDef) {
  const pad = 9, W = b.w + pad * 2, D = b.d + pad * 2, k = Math.min(24, 2600 / W), [c, x] = canvas(W * k, D * k);
  x.textBaseline = "middle";
  for (const p of b.pins) {
    if (!p.label) continue;
    const col = p.net === "GND" ? "#241a30" : p.layers.includes("power") ? "#ff4d5e" : p.layers.includes("analog") ? "#a45cf5" : p.layers.includes("gpio") ? "#e8447a" : "#6d6478";
    const inner = (b.id === "pi4" && p.y < 52) || (b.id === "mega" && p.x > 93 && p.x < 95), right = b.id === "mega" && p.x > 92;
    const up = p.y > b.d / 2, txt = p.net === "3V3" && b.id === "pi4" ? "3V3" : p.label.replace("~", "");
    const px = (p.x + pad) * k, py = (b.d - p.y + pad) * k, s = 1.5 * k;
    x.font = `600 ${s}px Poppins, Arial, sans-serif`; const tw = x.measureText(txt).width + s * 0.8;
    x.save(); x.translate(px, py);
    let ang = right ? 0 : -Math.PI / 2, off = right ? 3 : 3; if (!right && !up) ang = Math.PI / 2; if (inner) ang += Math.PI;
    if (b.pinStyle === "edge") off = p.y > 3 ? 4.4 : 2.6;
    x.rotate(ang); x.fillStyle = col; x.beginPath(); x.roundRect(off * k, -s * 0.72, tw, s * 1.44, s * 0.5); x.fill();
    x.fillStyle = "#fff"; x.translate(off * k + tw / 2, 0); if (ang > 0.1) x.rotate(Math.PI); x.textAlign = "center"; x.fillText(txt, 0, 0); x.restore();
  }
  const m = new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, toneMapped: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(W, D), m); p.rotation.x = -Math.PI / 2; p.position.y = pinTop(b) + 0.6; p.renderOrder = 3; p.raycast = () => {};
  return p;
}
/** A shiny cone of solder. Cold joints are dull and lumpy. */
export function solderGeo(cold: boolean) {
  const pts = (cold ? [[0, 1.0], [0.55, 0.95], [0.95, 0.6], [1.05, 0.25], [0.9, 0]] : [[0.3, 1.5], [0.36, 1.1], [0.5, 0.6], [0.78, 0.22], [1.1, 0]]).map((p) => new THREE.Vector2(p[0], p[1]));
  return new THREE.LatheGeometry(pts.reverse(), 20);
}
export { instances, M };
