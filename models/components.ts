// Breadboard, loose components, wires, tools. All geometry, no files. Millimetres, y = 0 is the breadboard surface.
import * as THREE from "three";
import { M, box, canvas, cyl, group, instances, label, mat, mesh, rrect, shell, tex } from "./kit";

export const COLS = 30, PITCH = 2.54;
export const BB = { w: 83, d: 55, h: 8.5 };
export type Hole = { id: string; x: number; z: number; strip: string };
const rowZ: Record<string, number> = { a: -13.97, b: -11.43, c: -8.89, d: -6.35, e: -3.81, f: 3.81, g: 6.35, h: 8.89, i: 11.43, j: 13.97 };
const colX = (c: number) => (c - (COLS + 1) / 2) * PITCH;
export const holes: Hole[] = [];
for (let c = 1; c <= COLS; c++) {
  for (const r in rowZ) holes.push({ id: `${r}${c}`, x: colX(c), z: rowZ[r], strip: `${r < "f" ? "L" : "R"}${c}` });
  if (c % 6) for (const [id, z] of [["T+", -23.6], ["T-", -21.06], ["B+", 21.06], ["B-", 23.6]] as const) holes.push({ id: `${id}${c}`, x: colX(c), z, strip: id });
}
export const holeById = new Map(holes.map((h) => [h.id, h]));

export function buildBreadboard() {
  const k = 20, [c, x] = canvas(BB.w * k, BB.d * k);
  x.fillStyle = "#dfdad4"; x.fillRect(0, 0, c.width, c.height);
  const X = (v: number) => (v + BB.w / 2) * k, Y = (v: number) => (v + BB.d / 2) * k;
  x.fillStyle = "#c6c0b9"; x.fillRect(0, Y(-1.4), c.width, 2.8 * k); x.fillRect(0, Y(-17.6), c.width, 0.4 * k); x.fillRect(0, Y(17.2), c.width, 0.4 * k);
  const line = (z: number, col: string) => { x.fillStyle = col; x.fillRect(X(-37.5), Y(z), 75 * k, 0.35 * k); };
  line(-25.6, "#e0394a"); line(-19.3, "#2f6fe0"); line(18.95, "#e0394a"); line(25.3, "#2f6fe0");
  x.font = `600 ${1.7 * k}px Poppins, Arial`; x.textAlign = "center"; x.textBaseline = "middle";
  for (const [t, z, col] of [["+", -23.6, "#e0394a"], ["−", -21.06, "#2f6fe0"], ["+", 21.06, "#e0394a"], ["−", 23.6, "#2f6fe0"]] as const) { x.fillStyle = col; x.fillText(t, X(-39.4), Y(z)); x.fillText(t, X(39.4), Y(z)); }
  x.fillStyle = "#6b6472"; x.font = `500 ${1.35 * k}px Poppins, Arial`;
  for (const r in rowZ) { x.fillText(r, X(-39.2), Y(rowZ[r])); x.fillText(r, X(39.2), Y(rowZ[r])); }
  for (let i = 1; i <= COLS; i++) if (i === 1 || i % 5 === 0) { x.fillText(`${i}`, X(colX(i)), Y(-16)); x.fillText(`${i}`, X(colX(i)), Y(16)); }
  const top = mesh(new THREE.PlaneGeometry(BB.w - 0.6, BB.d - 0.6), new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: 0.55 }), 0, 0.01, 0);
  top.rotation.x = -Math.PI / 2; top.castShadow = false;
  const hg = new THREE.PlaneGeometry(1.15, 1.15); hg.rotateX(-Math.PI / 2);
  const bevel = new THREE.PlaneGeometry(1.7, 1.7); bevel.rotateX(-Math.PI / 2);
  const g = group(box(BB.w, BB.h, BB.d, mat("#dbd6d0", 0.55), 0, -BB.h, 0, 0.8), top, instances(bevel, mat("#bdb6ae", 0.6), holes.map((h) => [h.x, 0.02, h.z])), instances(hg, mat("#26232b", 0.8), holes.map((h) => [h.x, 0.03, h.z])));
  g.traverse((o) => { o.castShadow = false; }); g.children[0].castShadow = true;
  return g;
}

// ---------- loose components ----------
export type CompType = "led" | "resistor" | "button" | "pot" | "photo" | "npn" | "diode" | "motor" | "servo" | "sonar" | "rgb" | "digit" | "strip" | "screen" | "buzzer" | "switch" | "joystick" | "temp" | "motion";
export type CompInfo = { name: string; legs: string[]; offs: number[]; what: string; variants?: { v: string; name: string }[]; def?: string; cross?: boolean; dip?: boolean; group: "Lights and displays" | "Controls" | "Sensors" | "Movement and sound" | "Building blocks" };
export const COMPS: Record<CompType, CompInfo> = {
  led: { group: "Lights and displays", name: "Light", legs: ["long leg, plus", "short leg, minus"], offs: [0, 1], def: "red", what: "A light-emitting diode. Current flows one way only, from the long leg to the short leg.", variants: ["red", "yellow", "green", "blue", "white"].map((v) => ({ v, name: v[0].toUpperCase() + v.slice(1) })) },
  resistor: { group: "Building blocks", name: "Resistor", legs: ["one end", "other end"], offs: [0, 4], def: "220", what: "Slows the flow of electricity. It keeps lights from burning out. Either way round works.", variants: [["220", "220 ohms"], ["330", "330 ohms"], ["470", "470 ohms"], ["1000", "1,000 ohms"], ["2000", "2,000 ohms"], ["10000", "10,000 ohms"]].map(([v, name]) => ({ v, name })) },
  button: { group: "Controls", name: "Push button", legs: ["left side", "right side"], offs: [0, 2], cross: true, what: "Connects its two sides while you hold it down." },
  pot: { group: "Controls", name: "Dial", legs: ["outer leg", "middle leg", "outer leg"], offs: [0, 1, 2], what: "A potentiometer, 10,000 ohms. Turn it and the middle leg slides between the two outer voltages." },
  photo: { group: "Sensors", name: "Light sensor", legs: ["one leg", "other leg"], offs: [0, 2], what: "A photoresistor. Bright light lowers its resistance. Darkness raises it." },
  npn: { group: "Building blocks", name: "Transistor", legs: ["emitter", "base", "collector"], offs: [0, 1, 2], what: "An NPN transistor, type 2N2222 in a plastic case. A small current into the middle leg lets a big current flow." },
  diode: { group: "Building blocks", name: "Diode", legs: ["plain end", "striped end"], offs: [0, 3], what: "A one-way street for current. Across a motor it catches the kick when the motor stops." },
  motor: { group: "Movement and sound", name: "Motor", legs: ["red wire", "black wire"], offs: [0, 1], what: "A small direct-current motor. It needs far more current than a pin can give." },
  servo: { group: "Movement and sound", name: "Servo", legs: ["brown, ground", "red, 5 volts", "orange, signal"], offs: [0, 1, 2], what: "An SG90 servo. It turns to the exact angle you ask for." },
  sonar: { group: "Sensors", name: "Distance sensor", legs: ["power", "trigger", "echo", "ground"], offs: [0, 1, 2, 3], what: "The HC-SR04. It shouts a sound too high to hear, then times the echo." },
  rgb: { group: "Lights and displays", name: "Colour light", legs: ["red", "longest leg, ground", "green", "blue"], offs: [0, 1, 2, 3], what: "Three lights in one: red, green and blue. Mix them to make any colour. They share one ground leg." },
  digit: { group: "Lights and displays", name: "Number display", legs: ["e", "d", "shared ground", "c", "dot", "g", "f", "shared ground", "a", "b"], offs: [0, 1, 2, 3, 4], dip: true, what: "Seven light bars and a dot. Switch on the right bars to draw a number. Every bar shares the middle ground legs." },
  strip: { group: "Lights and displays", name: "Light strip", legs: ["power", "data in", "ground"], offs: [0, 1, 2], what: "Eight smart lights in a row, type WS2812B. One data wire sets the colour of every light." },
  screen: { group: "Lights and displays", name: "Mini screen", legs: ["ground", "power", "clock", "data"], offs: [0, 1, 2, 3], what: "A tiny glowing screen, 128 dots wide and 64 tall, type SSD1306. It talks over the two-wire bus." },
  switch: { group: "Controls", name: "Slide switch", legs: ["left side", "middle", "right side"], offs: [0, 1, 2], what: "The middle leg connects to whichever side the slider points at. It stays where you leave it." },
  joystick: { group: "Controls", name: "Joystick", legs: ["ground", "power", "left and right", "up and down", "press"], offs: [0, 1, 2, 3, 4], what: "Two dials under one stick, plus a button when you push down. Just like a game controller." },
  temp: { group: "Sensors", name: "Temperature sensor", legs: ["power", "reading", "ground"], offs: [0, 1, 2], what: "The TMP36. Its middle leg gives a voltage that climbs as it gets warmer." },
  motion: { group: "Sensors", name: "Motion sensor", legs: ["power", "signal", "ground"], offs: [0, 1, 2], what: "The HC-SR501. It notices warm bodies moving, like the sensor on a porch light." },
  buzzer: { group: "Movement and sound", name: "Buzzer", legs: ["plus", "minus"], offs: [0, 3], what: "A piezo disc. Switch it on and off hundreds of times a second and you hear a note." },
};
export const OFFBOARD = new Set<CompType>(["motor", "servo", "joystick", "strip"]);
export const LED_COLOR: Record<string, string> = { red: "#ff3347", yellow: "#ffc62e", green: "#39e06b", blue: "#3f7dff", white: "#fff4e0" };

const wireLeg = (pts: [number, number, number][], r = 0.28, m: THREE.Material = M.tin()) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.1), 24, r, 8), m);
const BAND = ["#111", "#7a4a21", "#d33", "#f08020", "#f2d32c", "#3aa655", "#3565d0", "#8a4fd0", "#888", "#fff"];
function bands(v: number) { const s = String(v); return [BAND[+s[0]], BAND[+s[1]], BAND[s.length - 2], "#c9a23a"]; }

/** Legs start at the first hole and run along +x. */
export function buildComp(type: CompType, value: string) {
  const g = group(), P = PITCH;
  if (type === "led") {
    const col = LED_COLOR[value];
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(2.9, 0), new THREE.Vector2(2.9, 1), new THREE.Vector2(2.5, 1), new THREE.Vector2(2.5, 5.8)];
    for (let i = 1; i <= 10; i++) { const a = (i / 10) * (Math.PI / 2); pts.push(new THREE.Vector2(2.5 * Math.cos(a), 5.8 + 2.5 * Math.sin(a))); }
    const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, transparent: true, opacity: 0.82, emissive: col, emissiveIntensity: 0, clearcoat: 1 });
    const lens = mesh(new THREE.LatheGeometry(pts, 32), m, P / 2, 6, 0); lens.userData.lens = true;
    g.add(lens, box(1.6, 2.4, 0.5, M.tin(), P / 2 + 0.7, 7), box(0.6, 3, 0.5, M.tin(), P / 2 - 0.9, 7), wireLeg([[0, -2, 0], [0, 2, 0], [0, 6.4, 0]]), wireLeg([[P, -2, 0], [P, 2, 0], [P, 6.4, 0]]));
    const plus = label(["+"], 1.8, 1.8, 0.1, { bg: "#ffe3ee", fg: "#e8447a", dot: false }); plus.position.x = -1.9; plus.position.z = 0; g.add(plus);
  } else if (type === "resistor") {
    const L = P * 4, pts = [[0, -3.3], [0.9, -3.3], [1.25, -2.9], [1.25, -2.1], [0.95, -1.6], [0.95, 1.6], [1.25, 2.1], [1.25, 2.9], [0.9, 3.3], [0, 3.3]].map((p) => new THREE.Vector2(p[0], p[1]));
    const b = mesh(new THREE.LatheGeometry(pts, 24), mat("#e3c79b", 0.55), L / 2, 2.4, 0); b.rotation.z = Math.PI / 2; g.add(b);
    bands(+value).forEach((c, i) => { const t = [-2.5, -0.9, 0.2, 2.5][i], r = Math.abs(t) > 2 ? 1.29 : 0.99, o = cyl(r, 0.55, mat(c, 0.5)); o.rotation.z = Math.PI / 2; o.position.set(L / 2 + t, 2.4, 0); g.add(o); });
    g.add(wireLeg([[0, -2, 0], [0, 1.6, 0], [0.7, 2.4, 0], [L / 2 - 3, 2.4, 0]]), wireLeg([[L, -2, 0], [L, 1.6, 0], [L - 0.7, 2.4, 0], [L / 2 + 3, 2.4, 0]]));
  } else if (type === "diode") {
    const L = P * 3, b = cyl(1.2, 4.4, M.black()); b.rotation.z = Math.PI / 2; b.position.set(L / 2, 2, 0); const s = cyl(1.23, 0.7, mat("#dcdce2", 0.4)); s.rotation.z = Math.PI / 2; s.position.set(L / 2 + 1.4, 2, 0);
    g.add(b, s, wireLeg([[0, -2, 0], [0, 1.4, 0], [0.6, 2, 0], [L / 2 - 2, 2, 0]]), wireLeg([[L, -2, 0], [L, 1.4, 0], [L - 0.6, 2, 0], [L / 2 + 2, 2, 0]]));
  } else if (type === "button") {
    // Straddles the centre gap: legs sit in rows e and f. The anchor hole is in row e.
    const cz = 3.81, cap = cyl(1.75, 1.6, mat("#e8447a", 0.4), P, 3.6, cz); cap.userData.cap = true;
    g.add(box(6, 3.6, 6, M.black(), P, 0.2, cz, 0.3), box(5.6, 0.2, 5.6, M.steel(), P, 3.7, cz), cap);
    for (const x of [0, 2 * P]) for (const z of [0, 7.62]) g.add(wireLeg([[x, -2, z], [x, 0.8, z], [x, 1.2, z + (z ? -1 : 1)], [x + (x ? -0.6 : 0.6), 1.2, z + (z ? -1.6 : 1.6)]], 0.3));
  } else if (type === "pot") {
    const knob = group(cyl(3.3, 6, mat("#f7f4f0", 0.4), 0, 0, 0, 3), box(0.7, 0.3, 3, mat("#e8447a", 0.4), 0, 5.95, -1.4)); knob.position.set(P, 8, 0); knob.userData.knob = true;
    g.add(box(9.6, 5, 9.6, mat("#2b62c9", 0.45), P, 1.2, 0, 0.4), cyl(3.9, 1.9, M.steel(), P, 6.2), knob); for (let i = 0; i < 3; i++) g.add(wireLeg([[i * P, -2, 0], [i * P, 0.4, 0], [i * P, 1.6, 0]], 0.32));
  } else if (type === "photo") {
    const [c, x] = canvas(256, 256); x.fillStyle = "#e9b98c"; x.fillRect(0, 0, 256, 256); x.strokeStyle = "#b3282d"; x.lineWidth = 15; x.beginPath(); for (let i = 0; i < 6; i++) { const y = 42 + i * 34; x.moveTo(i % 2 ? 60 : 40, y); x.lineTo(i % 2 ? 216 : 196, y); if (i < 5) { x.moveTo(i % 2 ? 60 : 196, y); x.lineTo(i % 2 ? 60 : 196, y + 34); } } x.stroke();
    const f = mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: 0.2, clearcoat: 1 }), P, 7.62, 0); f.rotation.x = -Math.PI / 2;
    g.add(cyl(2.55, 1.8, mat("#e8d6bd", 0.5), P, 5.8), f, wireLeg([[0, -2, 0], [0, 3, 0], [P - 1.1, 6, 0]]), wireLeg([[2 * P, -2, 0], [2 * P, 3, 0], [P + 1.1, 6, 0]]));
  } else if (type === "npn") {
    const s = new THREE.Shape(); s.absarc(0, 0, 2.3, -0.5, Math.PI + 0.5); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 4.8, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 20 }); e.rotateX(-Math.PI / 2);
    const t = mesh(new THREE.PlaneGeometry(3.4, 2.4), label(["2N", "2222"], 3.4, 2.4, 0, { dot: false }).material as THREE.Material, P, 8, 1.24);
    g.add(mesh(e, M.black(), P, 5.4, 0), t); for (let i = 0; i < 3; i++) g.add(wireLeg([[i * P, -2, 0], [i * P, 2.4, 0], [P + (i - 1) * 1.27, 5.6, 0]]));
  } else if (type === "sonar") {
    const w = 45, cx = 1.5 * P;
    const pcb = box(w, 20, 1.4, mat("#1f59a8", 0.45, 0, { clearcoat: 0.4 }), cx, 4, 0); g.add(pcb);
    for (const s of [-1, 1]) { const can = cyl(8, 11.5, M.steel()); can.rotation.x = Math.PI / 2; can.position.set(cx + s * 13, 14, 6.4); const mesh1 = cyl(6.6, 0.2, mat("#4b4e57", 0.6, 0.7)); mesh1.rotation.x = Math.PI / 2; mesh1.position.set(cx + s * 13, 14, 12.2); const ringG = mesh(new THREE.TorusGeometry(7.2, 0.8, 10, 40), M.steel(), cx + s * 13, 14, 12.1); g.add(can, mesh1, ringG); }
    const crystal = cyl(1.7, 3.2, M.steel()); crystal.rotation.z = Math.PI / 2; crystal.position.set(cx, 20.6, 1.8); g.add(crystal);
    const lb = mesh(new THREE.PlaneGeometry(9, 2.6), label(["HC-SR04"], 9, 2.6, 0, { bg: "#1f59a8", fg: "#fff", dot: false }).material as THREE.Material, cx, 16.4, 0.74); g.add(lb, box(10.6, 2.4, 2.6, M.black(), cx, 1.6, 0));
    for (let i = 0; i < 4; i++) g.add(wireLeg([[i * P, -2, 0], [i * P, 1, 0], [i * P, 5, 0]], 0.32, M.gold()));
  } else if (type === "motor") {
    const by = 3.7, m = group(); // sits in front of the breadboard
    const s = rrect(20, 15, 7.4), can = mesh(new THREE.ExtrudeGeometry(s, { depth: 24, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, curveSegments: 20 }), M.steel(), 0, 0, -12); m.add(can);
    const cap = mesh(new THREE.ExtrudeGeometry(rrect(19, 14, 6.9), { depth: 2.4, bevelEnabled: false }), M.white(), 0, 0, -14.6); m.add(cap);
    const rotor = group(); const sh = cyl(1, 9, M.steel()); sh.rotation.x = Math.PI / 2; sh.position.z = 16; rotor.add(sh);
    for (let i = 0; i < 3; i++) { const bl = box(3.6, 11, 0.5, mat("#e8447a", 0.4), 0, 1, 0, 0.24); bl.rotation.y = 0.5; const h = group(bl); h.rotation.z = (i * Math.PI * 2) / 3; h.position.z = 18.4; rotor.add(h); } const hub = cyl(2.2, 3, mat("#ffd1e2", 0.4)); hub.rotation.x = Math.PI / 2; hub.position.z = 18.4; rotor.add(hub); rotor.userData.rotor = true; m.add(rotor);
    m.userData.body = "motor"; m.position.y = by; g.add(m);
  } else if (type === "servo") {
    const blue = mat("#2f74e0", 0.35, 0, { clearcoat: 0.5 }), m = group(box(22.8, 22, 12.2, blue, 0, 0, 0, 0.5), box(32.3, 2.4, 12.2, blue, 0, 15.6, 0, 0.3), cyl(5.9, 4.2, blue, 5.4, 22), cyl(2.6, 4.2, blue, -1.2, 22), cyl(2.3, 2.6, M.white(), 5.4, 26));
    const st = mesh(new THREE.PlaneGeometry(14, 7), label(["SG90", "SERVO"], 14, 7, 0, { bg: "#f7e9f0", fg: "#3a1c2b", dot: false }).material as THREE.Material, 0, 8, 6.12); m.add(st);
    const horn = group(cyl(3.4, 2, M.white(), 0, 0), box(4, 1.6, 17, M.white(), 0, 0.2, -8, 0.7), cyl(0.9, 0.4, M.steel(), 0, 2)); horn.position.set(5.4, 28.2, 0); horn.userData.horn = true; m.add(horn);
    m.userData.body = "servo"; g.add(m);
  }
  else if (type === "rgb") {
    const m = new THREE.MeshPhysicalMaterial({ color: "#f6f2ee", roughness: 0.12, transparent: true, opacity: 0.8, emissive: "#000", emissiveIntensity: 1, clearcoat: 1 }), cx = 1.5 * P;
    const pts = [[0, 0], [2.9, 0], [2.9, 1], [2.5, 1], [2.5, 5.8]].map((p) => new THREE.Vector2(p[0], p[1])); for (let i = 1; i <= 10; i++) { const a = (i / 20) * Math.PI; pts.push(new THREE.Vector2(2.5 * Math.cos(a), 5.8 + 2.5 * Math.sin(a))); }
    const lens = mesh(new THREE.LatheGeometry(pts, 32), m, cx, 7, 0); lens.userData.rgb = true; g.add(lens); ["#ff5566", "#dddde4", "#4fdc80", "#5b92ff"].forEach((c, i) => { g.add(wireLeg([[i * P, -2, 0], [i * P, 2.6, 0], [cx + (i - 1.5) * 1.1, 6, 0], [cx + (i - 1.5) * 1.1, 7.6, 0]])); g.add(cyl(0.5, 0.7, mat(c, 0.4), i * P, 0.05)); });
  } else if (type === "digit") {
    // Sits across the middle gap. The anchor hole is the front-left leg, in row g.
    const cx = 2 * P, cz = -7.62, body = box(12.6, 8, 19, mat("#d9d4ce", 0.6), cx, 0.6, cz, 0.3), face = box(12, 0.2, 18.4, mat("#17131c", 0.45), cx, 8.6, cz); g.add(body, face);
    const seg = (name: string, x: number, z: number, w: number, d: number) => { const b = box(w, 0.25, d, new THREE.MeshPhysicalMaterial({ color: "#5a4550", roughness: 0.4, emissive: "#ff2a3c", emissiveIntensity: 0 }), cx + x, 8.75, cz + z, 0.1); b.userData.seg = name; g.add(b); };
    seg("a", 0, -6.4, 5.4, 1.3); seg("g", 0, 0, 5.4, 1.3); seg("d", 0, 6.4, 5.4, 1.3); seg("f", -3.5, -3.2, 1.3, 5); seg("b", 3.5, -3.2, 1.3, 5); seg("e", -3.5, 3.2, 1.3, 5); seg("c", 3.5, 3.2, 1.3, 5); seg("dot", 5.2, 6.9, 1.2, 1.2);
    for (let i = 0; i < 5; i++) for (const z of [0, -15.24]) g.add(wireLeg([[i * P, -2, z], [i * P, 0.4, z], [i * P, 1.4, z]], 0.3));
  } else if (type === "buzzer") {
    const cx = 1.5 * P; g.add(cyl(6, 8.2, M.black(), cx, 1), cyl(1.1, 0.1, M.hole(), cx, 9.2), wireLeg([[0, -2, 0], [0, 0.5, 0], [0, 1.4, 0]], 0.3), wireLeg([[3 * P, -2, 0], [3 * P, 0.5, 0], [3 * P, 1.4, 0]], 0.3));
    const pl = label(["+"], 2.4, 2.4, 9.24, { bg: "#1d1d22", fg: "#ffffff", dot: false }); pl.position.x = cx - 3.8; g.add(pl);
    const ring = mesh(new THREE.TorusGeometry(7.4, 0.22, 8, 48), new THREE.MeshBasicMaterial({ color: "#ff7fae", transparent: true, opacity: 0 }), cx, 9.6, 0); ring.rotation.x = Math.PI / 2; ring.castShadow = false; ring.userData.wave = true; g.add(ring);
  } else if (type === "switch") {
    const nub = box(2.6, 3.4, 2.4, M.white(), 0, 5, 0, 0.3); nub.userData.nub = true; nub.position.x = P; g.add(box(8.8, 4.6, 4, M.steel(), P, 0.8, 0, 0.3), box(5.6, 0.1, 2.7, M.hole(), P, 5.4), nub); for (let i = 0; i < 3; i++) g.add(wireLeg([[i * P, -2, 0], [i * P, 0.4, 0], [i * P, 1.4, 0]], 0.32));
  } else if (type === "temp") {
    const s = new THREE.Shape(); s.absarc(0, 0, 2.3, -0.5, Math.PI + 0.5); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 4.8, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 20 }); e.rotateX(-Math.PI / 2);
    g.add(mesh(e, M.black(), P, 5.4, 0), mesh(new THREE.PlaneGeometry(3.4, 2.4), label(["TMP", "36"], 3.4, 2.4, 0, { dot: false, fg: "#ffb3c8" }).material as THREE.Material, P, 8, 1.24)); for (let i = 0; i < 3; i++) g.add(wireLeg([[i * P, -2, 0], [i * P, 2.4, 0], [P + (i - 1) * 1.27, 5.6, 0]]));
  } else if (type === "motion") {
    const cx = P, dome = mesh(new THREE.IcosahedronGeometry(10.6, 3), new THREE.MeshPhysicalMaterial({ color: "#fbfaf8", roughness: 0.55, transparent: true, opacity: 0.94, flatShading: true }), cx, 15, 1.4); dome.scale.z = 0.85;
    const eye = mesh(new THREE.TorusGeometry(11, 0.5, 8, 48), new THREE.MeshBasicMaterial({ color: "#ff5fa2", transparent: true, opacity: 0 }), cx, 15, 3); eye.userData.alert = true; eye.castShadow = false;
    g.add(box(32.5, 24, 1.4, mat("#1c7a48", 0.45, 0, { clearcoat: 0.4 }), cx, 3, 0), box(23, 23, 1.6, M.white(), cx, 3.5, 1.4, 0.4), dome, eye, box(7.8, 2.4, 2.5, M.black(), cx, 1, 0)); for (let i = 0; i < 3; i++) g.add(wireLeg([[i * P, -2, 0], [i * P, 1, 0], [i * P, 4, 0]], 0.32, M.gold()));
  } else if (type === "screen") {
    const cx = 1.5 * P, [c, x] = canvas(512, 256); x.fillStyle = "#04050a"; x.fillRect(0, 0, 512, 256); const t = tex(c);
    const glass = mesh(new THREE.PlaneGeometry(22.4, 11.2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), cx, 13.6, 1.56); glass.castShadow = false; glass.userData.screen = { x, t };
    g.add(box(27, 27, 1.3, mat("#16337a", 0.45, 0, { clearcoat: 0.4 }), cx, 1.4, 0), box(26, 15.4, 0.9, mat("#07080e", 0.15, 0, { clearcoat: 1 }), cx, 6.8, 1), glass); for (const sx of [-1, 1]) for (const y of [3.6, 26]) { const h = cyl(1.1, 1.5, M.gold()); h.rotation.x = Math.PI / 2; h.position.set(cx + sx * 11.4, y, 0); g.add(h); }
    for (let i = 0; i < 4; i++) g.add(wireLeg([[i * P, -2, 0], [i * P, 1, 0], [i * P, 3.4, 0]], 0.32, M.gold()));
  } else if (type === "strip") {
    const m = group(box(54, 1.6, 10, mat("#2a2433", 0.5), 0, 0, 0, 0.2)); for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 6.6, px = box(3.6, 0.5, 3.6, new THREE.MeshPhysicalMaterial({ color: "#efe9df", roughness: 0.3, emissive: "#000", emissiveIntensity: 1 }), x, 2.5, 0, 0.1); px.userData.pixel = i; m.add(box(5, 1.5, 5, M.white(), x, 1.5, 0, 0.2), px, box(1.1, 0.7, 1.6, mat("#b98d4a", 0.5), x + 3.3, 1.6, 2.6)); }
    g.add(m);
  } else if (type === "joystick") {
    const stick = group(cyl(2, 9, M.black(), 0, 0), cyl(8.6, 3.4, M.black(), 0, 9, 0, 9.4), cyl(6.6, 0.3, mat("#2b2b33", 0.8), 0, 12.4)); stick.position.y = 12; stick.userData.stick = true;
    const m = group(box(26, 1.6, 34, mat("#1b1b22", 0.45, 0, { clearcoat: 0.4 }), 0, 3), box(16, 11, 16, M.black(), 0, 4.6, 1, 0.6), cyl(9.4, 2.2, M.black(), 0, 13, 1, 7), stick, box(12.8, 2.5, 2.5, M.black(), 0, 4.6, -14.6)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(cyl(1.8, 3, mat("#d9b25a", 0.3, 1), sx * 10.4, 0, sz * 13)); stick.position.z = 1; g.add(m);
  }
  return g;
}
export const WIRE_COLORS = ["#ff4d8d", "#ffd23f", "#4fd18b", "#58a6ff", "#ff8a3d", "#c58bff", "#f4f4f8"];
type V3 = [number, number, number];
export function buildWire(a: V3, b: V3, color: string, bulge = 0) {
  const d = Math.hypot(a[0] - b[0], a[2] - b[2]), h = Math.max(a[1], b[1]) + 6 + d * 0.2;
  const nx = (-(b[2] - a[2]) / (d || 1)) * bulge, nz = ((b[0] - a[0]) / (d || 1)) * bulge, mid = (t: number): V3 => [a[0] + (b[0] - a[0]) * t + nx, h, a[2] + (b[2] - a[2]) * t + nz];
  const curve = new THREE.CatmullRomCurve3([a, [a[0], a[1] + 5, a[2]], mid(0.28), mid(0.72), [b[0], b[1] + 5, b[2]], b].map((p) => new THREE.Vector3(...(p as V3))), false, "centripetal");
  const g = group(mesh(new THREE.TubeGeometry(curve, 56, 0.75, 10), mat(color, 0.42, 0, { clearcoat: 0.4 })));
  for (const p of [a, b]) g.add(box(2.3, 5.4, 2.3, M.black(), p[0], p[1] + 0.3, p[2], 0.25), box(0.6, 1.6, 0.6, M.gold(), p[0], p[1] - 1.2, p[2]));
  return g;
}
/** Three-colour lead from an off-board body to its holes. */
export function buildLead(a: V3, b: V3, color: string) {
  const c = new THREE.CatmullRomCurve3([a, [a[0], a[1] + 4, a[2] - 5], [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 10, (a[2] + b[2]) / 2], [b[0], b[1] + 6, b[2]], [b[0], b[1] - 1, b[2]]].map((p) => new THREE.Vector3(...(p as V3))));
  return group(mesh(new THREE.TubeGeometry(c, 40, 0.6, 8), mat(color, 0.45)), box(2, 4, 2, M.black(), b[0], b[1], b[2], 0.2));
}
export function buildIron() {
  const tip = mesh(new THREE.ConeGeometry(1.1, 7, 20), new THREE.MeshPhysicalMaterial({ color: "#c9ccd4", metalness: 1, roughness: 0.25, emissive: "#ff5a1f", emissiveIntensity: 0.6 }), 0, 3.5, 0); tip.rotation.x = Math.PI; tip.userData.tip = true;
  const g = group(tip, cyl(1.3, 14, M.steel(), 0, 7), cyl(3.4, 2, mat("#3a1c2b", 0.4), 0, 21), cyl(3.1, 26, mat("#e8447a", 0.4, 0, { clearcoat: 0.6 }), 0, 23, 0, 4), cyl(3.3, 8, mat("#fce4ec", 0.6), 0, 26));
  const tilt = group(g); g.rotation.z = -0.34; g.rotation.x = 0.4; return tilt;
}
export function pedestalGeo(r: number) {
  const pts = [[0, -0.5], [r * 0.97, -0.5], [r, -0.44], [r, -0.08], [r * 0.985, -0.015], [r * 0.97, 0], [0, 0]].map((p) => new THREE.Vector2(p[0], p[1]));
  return new THREE.LatheGeometry(pts, 96);
}
export { shell };
