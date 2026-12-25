// Run with: npm test. Checks the pin data, the physics and every guided project on every board.
import assert from "node:assert/strict";
import { boards } from "../data/boards";
import { PROJECTS, makeProject, whyNot } from "../data/projects";
import { filledHoles, inspect, legHoles, solve, type Circuit } from "./circuit";
import { holeById } from "../models/components";
import { Runtime } from "./runtime";
import { behaves } from "./check";
import { FAULTS, benchFrom, breakIt, canFix } from "../data/faults";
import { QUIZ } from "../data/quiz";
import { clean, pack, unpack } from "../lib/share";
import { goalState, merge, pathState, PASS, type Results } from "../lib/progress";
import { PATH } from "../data/path";

const B = (id: string) => boards.find((b) => b.id === id)!;
for (const b of boards) { assert.equal(new Set(b.pins.map((p) => p.id)).size, b.pins.length, b.id + " ids"); const inHeaders = b.parts.flatMap((p) => p.pins ?? []); if (b.pinStyle !== "edge") assert.deepEqual([...inHeaders].sort(), b.pins.map((p) => p.id).sort(), b.id + " headers"); }
const count = (id: string, f: (p: any) => any) => B(id).pins.filter(f).length;
assert.equal(count("uno", (p) => /^D\d/.test(p.id)), 14); assert.equal(count("uno", (p) => p.pwm), 6); assert.equal(count("uno", (p) => p.analog), 6);
assert.equal(count("mega", (p) => /^D\d/.test(p.id)), 54); assert.equal(count("mega", (p) => p.pwm), 15); assert.equal(count("mega", (p) => p.analog), 16);
assert.equal(count("nano", (p) => /^D\d/.test(p.id)), 14); assert.equal(count("nano", (p) => p.analog), 8); assert.equal(B("nano").pins.length, 30);
assert.equal(B("pi4").pins.length, 40); assert.equal(count("pi4", (p) => p.net === "GND"), 8); assert.equal(count("pi4", (p) => p.layers.includes("gpio")), 26);
assert.equal(count("pico", (p) => /^GP\d/.test(p.id)), 26); assert.equal(count("pico", (p) => p.analog), 3); assert.equal(B("pico").pins.length, 40);
assert.equal(B("esp32").pins.length, 38); assert.equal(B("pi5").pins.length, 40); assert.equal(B("zero2w").pins.length, 40); assert.equal(count("pico2", (p) => p.analog), 3); assert.equal(count("unor4", (p) => /^D\d/.test(p.id)), 14); assert.equal(count("xiao", (p) => /^D\d/.test(p.id)), 11); assert.equal(count("xiao", (p) => p.analog), 4); assert.equal(B("bluepill").pins.length, 40); assert.equal(count("bluepill", (p) => p.analog), 10); assert.equal(B("nodemcu").pins.length, 30); assert.equal(B("microbit").pins.length, 25);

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
  const lit = (k: string) => { const o = rt.read().led, f = Object.keys(o).find((x) => x.endsWith("." + k)); return f ? o[f] : -1; };
  if (p.id === "tune") { go(150); assert.ok(Math.abs(rt.read().tone - 262) < 1, tag + rt.read().tone); go(350); assert.ok(Math.abs(rt.read().tone - 294) < 1, tag + rt.read().tone); }
  if (p.id === "colours") { go(500); assert.ok(lit("red") > 0.3 && lit("green") === 0 && lit("blue") > 0.02, tag); go(2000); assert.ok(lit("red") === 0 && lit("green") > 0.05, tag); }
  if (p.id === "thermo") { set("temp", 0.5); go(1200); const last = +text.trim().split("\n").pop()!.split(" ")[0]; assert.ok(Math.abs(last - 20) < 1.2, tag + text); }
  if (p.id === "alarm") { set("motion", 0); go(500); assert.equal(led(), 0, tag); set("motion", 1); go(500); assert.ok(led() > 0.2 && /Someone/.test(text), tag); }
  if (p.id === "count") { go(300); assert.ok(lit("a") > 0.05 && lit("g") === 0, tag); go(700); assert.ok(lit("a") === 0 && lit("b") > 0.1 && lit("c") > 0.1, tag); }
  if (p.id === "stick") { const j = cir.comps.find((k) => k.type === "joystick")!; j.state = 1; j.state2 = 0; go(300); assert.ok(lit("red") > 0.3 && lit("blue") < 0.05, `${tag} ${lit("red")} ${lit("blue")}`); j.state = 0; j.state2 = 1; go(300); assert.ok(lit("red") < 0.05 && lit("blue") > 0.05, tag); }
  if (p.id === "rainbow") { go(300); const px = Object.values(rt.read().pixels)[0]; assert.equal(px.length, 8, tag); assert.ok(new Set(px).size > 5, tag); }
  if (p.id === "hello") { go(1500); const d = Object.values(rt.read().screen)[0]!; assert.ok(d && d.some((o) => o.s?.includes("Hello")), tag); }
  assert.equal(rt.notes.size, 0, tag + [...rt.notes]); n++;
}
const alone = (id: string, type: any, hole: string, wires: [string, string][], state = 1): Circuit => ({ board: B(id), comps: [{ id: "x", type, value: "", hole, state, state2: state }], wires: wires.map(([a, b], i) => ({ id: "w" + i, a, b, color: "" })) });
assert.match(inspect(alone("uno", "rgb", "c5", [["pin:D9", "a5"], ["a6", "pin:GND1"]]))[0].text, /burn out your colour light/); assert.match(inspect(alone("pico", "joystick", "c3", [["pin:GND1", "a3"], ["pin:VBUS", "a4"], ["pin:GP26", "a5"]]))[0].text, /could get 5\.0 volts/); assert.match(inspect(alone("uno", "temp", "c3", [["pin:GND1", "a3"], ["pin:5V", "a5"]]))[0].text, /swapped/);
const bad = (src: string, re: RegExp, id = "uno") => { const rt = new Runtime(() => ({ board: B(id), comps: [], wires: [] }), () => {}); rt.start(src); for (let i = 0; i < 5; i++) rt.tick(16); assert.match(rt.error?.message ?? "none", re); };
bad("void setup() { pinMode(13, OUTPUT) }\nvoid loop() {}", /semicolon/); bad("void setup() { shiftOut(8); }\nvoid loop() {}", /not something this lab knows/); bad("void setup() { analogWrite(4, 10); }\nvoid loop() {}", /cannot fade/); bad("from machine import Pin\nled = Pin(99, Pin.OUT)", /no pin called/, "pico"); bad("while True:\nprint(1)", /spaces at the start/, "pico");
// Header order, read from each maker's own pinout diagram with the USB port on the left. Digital edge first, then the power and analog edge.
{ const row = (id: string, ids: string[]) => { const ps = ids.map((i) => { const p = B(id).pins.find((q) => q.id === i); assert.ok(p, id + " has no " + i); return p!; });
    for (let i = 1; i < ps.length; i++) assert.ok(ps[i].y === ps[0].y && ps[i].x > ps[i - 1].x, `${id}: ${ps[i].id} should be right of ${ps[i - 1].id}`);
    assert.equal(B(id).pins.filter((p) => p.y === ps[0].y && p.x <= ps[ps.length - 1].x).length, ps.length, id + " has extra pins in a row"); };
  const run = (k: string, a: number, z: number) => Array.from({ length: Math.abs(z - a) + 1 }, (_, i) => k + (a + Math.sign(z - a) * i));
  const top = ["SCL", "SDA", "AREF", "GND3", ...run("D", 13, 0)], power = ["NC", "IOREF", "RESET", "3V3", "5V", "GND1", "GND2", "VIN"];
  for (const id of ["uno", "unor4"]) { row(id, top); row(id, [...power, ...run("A", 0, 5)]); assert.equal(B(id).pins.length, 32); }
  row("mega", [...top, ...run("D", 14, 21)]); row("mega", [...power, ...run("A", 0, 15)]);
  row("nano", [...run("D", 12, 2), "GND2", "RST2", "D0", "D1"]); row("nano", ["D13", "3V3", "REF", ...run("A", 0, 7), "5V", "RST1", "GND1", "VIN"]);
  assert.ok(B("nano").pins.find((p) => p.id === "D12")!.y > B("nano").pins.find((p) => p.id === "D13")!.y);
  row("xiao", run("D", 0, 6)); row("xiao", ["5V", "GND", "3V3", ...run("D", 10, 7)]);
  // Raspberry Pi's pins 1 to 20 and 40 down to 21, by printed function. Ground pins only need to be ground.
  const line = (id: string, y: number) => B(id).pins.filter((p) => p.y === y).sort((a, b) => a.x - b.x).map((p) => p.net === "GND" ? "G" : p.id.replace("GP", "")).join(" ");
  for (const id of ["pico", "pico2"]) { const lo = B(id).pins.find((p) => p.id === "GP0")!.y, hi = B(id).pins.find((p) => p.id === "VBUS")!.y; assert.ok(lo < hi);
    assert.equal(line(id, lo), "0 1 G 2 3 4 5 G 6 7 8 9 G 10 11 12 13 G 14 15"); assert.equal(line(id, hi), "VBUS VSYS G EN 3V3 VREF 28 G 27 26 RUN 22 G 21 20 19 18 G 17 16"); }
  assert.equal([...B("microbit").pins].sort((a, b) => a.x - b.x).map((p) => p.net === "GND" ? "G" : p.net === "3V3" ? "V" : p.id.slice(1)).join(" "), "3 0 4 5 6 7 1 8 9 10 11 12 2 13 14 15 16 V V V 19 20 G G G");
  // The Mega's double header: even numbers on the left, odd on the right, 5 volts at the top and ground at the bottom.
  const m = B("mega").pins, at = (i: string) => m.find((p) => p.id === i)!;
  for (let n = 22; n < 54; n += 2) { assert.ok(at("D" + n).x < at("D" + (n + 1)).x && at("D" + n).y === at("D" + (n + 1)).y); if (n > 22) assert.ok(at("D" + n).y < at("D" + (n - 2)).y); }
  assert.ok(at("5V2").y > at("D22").y && at("GND4").y < at("D52").y);
  for (const [id, a] of [["uno", 0.02], ["mega", 0.02], ["nano", 0.02], ["unor4", 0.008]] as const) assert.equal(B(id).maxPinCurrent, a); }
// The voltage meter: 11.8 milliamps through a 25 ohm pin leaves 4.71 volts at the resistor, and 2.12 across the light.
{ const p = makeProject(B("uno"), "blink"), bench = benchFrom(p), rt = new Runtime(() => ({ board: B("uno"), ...bench }), () => {}); rt.start(p.code); for (let i = 0; i < 5; i++) rt.tick(20);
  assert.ok(Math.abs(rt.voltage("b8")! - 4.706) < 0.02 || Math.abs(rt.voltage("a8")! - 4.706) < 0.02, "meter " + rt.voltage("a8")); assert.ok(Math.abs(rt.voltage("e12")! - 2.118) < 0.02, "meter " + rt.voltage("e12")); assert.ok(Math.abs(rt.voltage("e13")!) < 0.01); assert.equal(rt.voltage("j25"), null); assert.ok(Math.abs(rt.voltage("pin:5V")! - 5) < 0.02); }
// Every puzzle must really be broken, the working version must pass, and the danger warnings must not give it away.
let f = 0;
for (const b of boards) for (const x of FAULTS) { if (!canFix(b, x)) continue; const p = makeProject(b, x.project), tag = b.id + "/fix/" + x.id, good = behaves(x.project, b, benchFrom(p), p.code); assert.ok(good.ok, tag + " original: " + good.why); const y = breakIt(x, b), v = behaves(x.project, b, y, y.code); assert.ok(!v.ok, tag + " still works"); assert.equal(inspect({ board: b, ...y }).filter((w) => w.level === "stop").length, 0, tag + " danger"); f++; }
for (const p of PROJECTS) { assert.equal(QUIZ[p.id]?.length, 3, p.id + " quiz"); for (const q of QUIZ[p.id]) assert.equal(new Set(q.options).size, 3); }
// Progress: best scores stick, a failed try never undoes a success, and the learning path covers every project and puzzle.
{ let r = merge(undefined, { kind: "quiz", id: "blink", board: "uno", score: 2, outOf: 3 }, 1); r = merge(r, { kind: "quiz", id: "blink", board: "pico", score: 1, outOf: 3 }, 5);
  assert.deepEqual([r.best, r.last, r.tries, r.first, r.at, r.done], [2, 1, 2, 1, 5, true]); assert.deepEqual(r.boards, ["uno", "pico"]);
  const fix = merge(merge(undefined, { kind: "fix", id: "home", done: true }, 1), { kind: "fix", id: "home", done: false }, 2); assert.ok(fix.done && fix.tries === 2 && fix.best === undefined);
  assert.equal(merge(undefined, { kind: "fix", id: "home", done: false }, 1).done, false);
  const inPath = PATH.flatMap((s) => s.goals), keys = inPath.map((g) => g.key);
  assert.equal(new Set(keys).size, keys.length, "path keys");
  for (const p of PROJECTS) assert.equal(inPath.filter((g) => g.kind === "wire" && g.ids?.includes(p.id)).length, 1, p.id + " in path");
  for (const x of FAULTS) assert.equal(inPath.filter((g) => g.kind === "fix" && g.ids?.includes(x.id)).length, 1, x.id + " in path");
  const rs: Results = {}, add = (kind: string, id: string, score?: number) => { rs[kind + ":" + id] = merge(rs[kind + ":" + id], { kind, id, score, outOf: 3 }, 1); };
  assert.equal(pathState(rs, PATH).next?.goal.key, "explore"); assert.equal(pathState(rs, PATH).met, 0);
  add("explore", "uno"); add("explore", "pi4"); assert.equal(goalState(rs, PATH[0].goals[0]).got, 2); add("explore", "pico"); assert.ok(goalState(rs, PATH[0].goals[0]).met);
  add("build", "nano"); add("wire", "blink"); assert.equal(pathState(rs, PATH).next?.goal.key, "wire:blink", "a project needs its quiz too");
  add("quiz", "blink", PASS - 1); assert.equal(pathState(rs, PATH).next?.goal.key, "wire:blink"); add("quiz", "blink", PASS); assert.equal(pathState(rs, PATH).next?.goal.key, "wire:button");
  for (const x of FAULTS.filter((y) => y.level === "Gentle").slice(1)) add("fix", x.id); const gentle = goalState(rs, inPath.find((g) => g.key === "fix:Gentle")!); assert.ok(!gentle.met && gentle.left.length === 1);
  assert.equal(pathState(rs, PATH).met, 3); }
(async () => {
  for (const b of boards) { const p = makeProject(b, "blink"), bench = benchFrom(p), back = await unpack(await pack(b.id, bench, p.code)); assert.ok(back && back.board.id === b.id && back.code === p.code, b.id + " share"); assert.equal(back!.bench.comps.length, bench.comps.length); assert.equal(back!.bench.wires.length, bench.wires.length); assert.ok(behaves("blink", b, back!.bench, back!.code).ok); }
  assert.equal(await unpack("not-a-circuit"), null); assert.equal(await unpack(""), null); assert.equal(clean({ v: 1, b: "nope", c: [], w: [] }), null);
  const odd = clean({ v: 1, b: "uno", c: [["bomb", "", "a1"], ["led", "<b>", "c5"], ["led", "red", "z99"], ["led", "red", "c5"], ["digit", "", "a3"]], w: [["pin:D13", "pin:XX"], ["a1", "a1"], ["pin:D13", "a5", "javascript:1"], [1, 2]], s: 42 })!;
  assert.equal(odd.bench.comps.length, 1); assert.equal(odd.bench.comps[0].value, "red"); assert.equal(odd.bench.wires.length, 1); assert.equal(odd.bench.wires[0].color, "#ff4d8d"); assert.equal(odd.code, "");
console.log(`All good: ${boards.length} boards, ${n} project runs, ${f} puzzles, quizzes, share links, warnings and error messages.`);
})();
