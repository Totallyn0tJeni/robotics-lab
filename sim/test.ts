// Run with: npm test. Checks the pin data, the physics and every guided project on every board.
import assert from "node:assert/strict";
import { boards } from "../data/boards";
import { PROJECTS, makeProject, whyNot } from "../data/projects";
import { filledHoles, inspect, legHoles, solve, type Circuit } from "./circuit";
import { holeById } from "../models/components";
import { Runtime } from "./runtime";

const B = (id: string) => boards.find((b) => b.id === id)!;
for (const b of boards) { assert.equal(new Set(b.pins.map((p) => p.id)).size, b.pins.length, b.id + " ids"); const inHeaders = b.parts.flatMap((p) => p.pins ?? []); if (b.pinStyle !== "edge") assert.deepEqual([...inHeaders].sort(), b.pins.map((p) => p.id).sort(), b.id + " headers"); }
const count = (id: string, f: (p: any) => any) => B(id).pins.filter(f).length;
assert.equal(count("uno", (p) => /^D\d/.test(p.id)), 14); assert.equal(count("uno", (p) => p.pwm), 6); assert.equal(count("uno", (p) => p.analog), 6);
assert.equal(count("mega", (p) => /^D\d/.test(p.id)), 54); assert.equal(count("mega", (p) => p.pwm), 15); assert.equal(count("mega", (p) => p.analog), 16);
assert.equal(count("nano", (p) => /^D\d/.test(p.id)), 14); assert.equal(count("nano", (p) => p.analog), 8); assert.equal(B("nano").pins.length, 30);
assert.equal(B("pi4").pins.length, 40); assert.equal(count("pi4", (p) => p.net === "GND"), 8); assert.equal(count("pi4", (p) => p.layers.includes("gpio")), 26);
assert.equal(count("pico", (p) => /^GP\d/.test(p.id)), 26); assert.equal(count("pico", (p) => p.analog), 3); assert.equal(B("pico").pins.length, 40);
assert.equal(B("esp32").pins.length, 38); assert.equal(B("nodemcu").pins.length, 30); assert.equal(B("microbit").pins.length, 25);

// Ohm's law: 5 volts, 25 ohm pin, 220 ohm resistor, 2 volt red light plus 10 ohms = 11.8 milliamps
let c: Circuit = { board: B("uno"), comps: [{ id: "r", type: "resistor", value: "220", hole: "b8", state: 0 }, { id: "l", type: "led", value: "red", hole: "c12", state: 0 }], wires: [{ id: "1", a: "pin:D13", b: "a8", color: "" }, { id: "2", a: "a13", b: "pin:GND1", color: "" }] };
const s = solve(c, { D13: { mode: "out", v: 5 } }); assert.ok(Math.abs(s.amps.l - 3 / 255) < 1e-4, "led current " + s.amps.l); assert.equal(inspect(c).length, 0);
c = { ...c, comps: [{ id: "l", type: "led", value: "red", hole: "c12", state: 0 }], wires: [{ id: "1", a: "pin:D13", b: "a12", color: "" }, { id: "2", a: "a13", b: "pin:GND1", color: "" }] };
assert.match(inspect(c)[0].text, /burn out/);
c = { ...c, comps: [{ id: "l", type: "led", value: "red", hole: "c12", flip: true, state: 0 }] }; assert.match(inspect(c)[0].text, /backwards/);
c = { ...c, comps: [], wires: [{ id: "1", a: "pin:5V", b: "T+1", color: "" }, { id: "2", a: "T+2", b: "pin:GND1", color: "" }] }; assert.match(inspect(c)[0].text, /short circuit/);
c = { ...c, comps: [{ id: "m", type: "motor", value: "", hole: "c3", state: 0 }], wires: [{ id: "1", a: "pin:D3", b: "a3", color: "" }, { id: "2", a: "a4", b: "pin:GND1", color: "" }] }; assert.match(inspect(c)[0].text, /transistor/);
c = { board: B("pico"), comps: [{ id: "u", type: "sonar", value: "", hole: "j12", state: 0 }], wires: [{ id: "1", a: "pin:VBUS", b: "g12", color: "" }, { id: "2", a: "g15", b: "pin:GND1", color: "" }, { id: "3", a: "pin:GP16", b: "g14", color: "" }] }; assert.match(inspect(c)[0].text, /only survive 3\.3/);

let n = 0;
for (const b of boards) for (const meta of PROJECTS) {
  if (whyNot(b, meta.id)) continue; const p = makeProject(b, meta.id), tag = b.id + "/" + p.id, used = new Set<string>();
  const cir: Circuit = { board: b, comps: [], wires: [] };
  p.steps.forEach((t, i) => {
    if (t.kind === "part") { const k = { id: "p" + i, type: t.type, value: t.value, hole: t.hole, state: t.type === "button" ? 0 : 0.5 }; cir.comps.push(k); for (const h of filledHoles(k)) { assert.ok(holeById.has(h), tag + " hole " + h); assert.ok(!used.has(h), tag + " clash " + h); used.add(h); } legHoles(k); }
    else { cir.wires.push({ id: "w" + i, a: t.a, b: t.b, color: t.color }); for (const h of [t.a, t.b]) { if (h.startsWith("pin:")) assert.ok(b.pins.some((q) => q.id === h.slice(4)), tag + h); else { assert.ok(holeById.has(h), tag + " hole " + h); assert.ok(!used.has(h), tag + " clash " + h); used.add(h); } } }
  });
  assert.deepEqual(inspect(cir), [], tag + " warnings");
  let text = ""; const rt = new Runtime(() => cir, (x) => (text += x)); rt.start(p.code);
  const go = (ms: number) => { for (let t = 0; t < ms; t += 16) rt.tick(16); assert.equal(rt.error, null, tag + JSON.stringify(rt.error)); };
  const led = () => Object.values(rt.read().led)[0], set = (type: string, v: number) => { cir.comps.find((k) => k.type === type)!.state = v; };
  if (p.id === "blink") { go(200); assert.ok(led() > 0.3, tag + led()); go(500); assert.equal(led(), 0, tag); }
  if (p.id === "button") { go(100); assert.equal(led(), 0, tag); set("button", 1); go(100); assert.ok(led() > 0.3, tag); }
  if (p.id === "dimmer") { set("pot", 1); go(300); const hi = led(); set("pot", 0.3); go(300); const mid = led(); set("pot", 0); go(300); assert.ok(hi > mid && mid > led() , `${tag} ${hi} ${mid} ${led()}`); }
  if (p.id === "night") { set("photo", 0.95); go(300); assert.equal(led(), 0, tag); set("photo", 0.1); go(300); assert.ok(led() > 0.1, tag); }
  if (p.id === "distance") { rt.distance = 40; go(500); assert.match(text, /(39|40)(\.\d+)? cm/, tag + text); }
  if (p.id === "motor") { go(500); const m = Object.values(rt.read().motor)[0]; assert.ok(m > 0.6, tag + m); go(2000); assert.equal(Object.values(rt.read().motor)[0], 0, tag); }
  if (p.id === "servo") { go(1100); const a = Object.values(rt.read().servo)[0]!; assert.ok(a > 60 && a < 120, tag + a); }
  assert.equal(rt.notes.size, 0, tag + [...rt.notes]); n++;
}
const bad = (src: string, re: RegExp, id = "uno") => { const rt = new Runtime(() => ({ board: B(id), comps: [], wires: [] }), () => {}); rt.start(src); for (let i = 0; i < 5; i++) rt.tick(16); assert.match(rt.error?.message ?? "none", re); };
bad("void setup() { pinMode(13, OUTPUT) }\nvoid loop() {}", /semicolon/); bad("void setup() { tone(8, 440); }\nvoid loop() {}", /not something this lab knows/); bad("void setup() { analogWrite(4, 10); }\nvoid loop() {}", /cannot fade/); bad("from machine import Pin\nled = Pin(99, Pin.OUT)", /no pin called/, "pico"); bad("while True:\nprint(1)", /spaces at the start/, "pico");
console.log(`All good: ${boards.length} boards, ${n} project runs, warnings and error messages.`);
