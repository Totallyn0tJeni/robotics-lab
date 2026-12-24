// A small direct-current circuit solver.
// It turns holes and wires into electrical nodes, then solves Kirchhoff's current law with Ohm's law.
// Diodes and transistors are handled as on/off segments, which is accurate enough for teaching.
import { COMPS, holeById, type CompType } from "@/models/components";
import type { BoardDef, PinDef } from "@/models/types";

export type Comp = { id: string; type: CompType; value: string; hole: string; flip?: boolean; state: number; state2?: number; press?: boolean };
export type Wire = { id: string; a: string; b: string; color: string };
export type Circuit = { board: BoardDef; comps: Comp[]; wires: Wire[] };
/** What a pin is doing right now. */
export type Drive = { mode: "out"; v: number } | { mode: "in" | "pullup" | "pulldown" };
export type Drives = Record<string, Drive>;

const split = (h: string) => { const m = /^([a-jTB][+-]?)(\d+)$/.exec(h)!; return [m[1], +m[2]] as const; };
export function legHoles(c: Pick<Comp, "type" | "hole" | "flip">): string[] {
  const [r, col] = split(c.hole);
  if (COMPS[c.type].dip) return [...[0, 1, 2, 3, 4].map((d) => `g${col + d}`), ...[0, 1, 2, 3, 4].map((d) => `c${col + d}`)];
  const o = COMPS[c.type].offs, list = c.flip ? [...o].reverse() : o;
  return list.map((d) => `${r}${col + d}`);
}
/** Every hole a part physically fills, including the far legs of a push button. */
export function filledHoles(c: Pick<Comp, "type" | "hole" | "flip">): string[] {
  const l = legHoles(c); if (COMPS[c.type].dip) return [...l, ...["d", "e", "f"].flatMap((r) => l.slice(0, 5).map((h) => r + h.slice(1)))]; return COMPS[c.type].cross ? [...l, ...l.map((h) => "f" + h.slice(1))] : l;
}
export const strip = (t: string, board: BoardDef): string => {
  if (!t.startsWith("pin:")) return holeById.get(t)?.strip ?? "none:" + t;
  const p = board.pins.find((q) => q.id === t.slice(4)); return p?.net ? "net:" + p.net : t;
};

export function nodesOf(c: Circuit) {
  const up = new Map<string, string>();
  const find = (a: string): string => { let r = a; while (up.has(r) && up.get(r) !== r) r = up.get(r)!; return r; };
  const join = (a: string, b: string) => { const x = find(a), y = find(b); if (x !== y) up.set(x, y); };
  for (const w of c.wires) join(strip(w.a, c.board), strip(w.b, c.board));
  for (const k of c.comps) if (k.type === "button") for (const h of legHoles(k)) join(strip(h, c.board), strip("f" + h.slice(1), c.board));
  return (t: string) => find(strip(t, c.board));
}

const LED_V: Record<string, number> = { red: 2.0, yellow: 2.1, green: 2.1, blue: 3.0, white: 3.0 };
export const photoOhms = (light: number) => 200000 * Math.pow(500 / 200000, light); // 200 kilo-ohms dark, 500 ohms bright
const BETA = 100;
export const degrees = (state: number) => -10 + 60 * state; // temperature slider, in degrees Celsius
const SEG = ["e", "d", "", "c", "dot", "g", "f", "", "a", "b"];
export type Solution = { v: (terminal: string) => number; amps: Record<string, number>; volts: Record<string, number>; pinAmps: Record<string, number>; supplyAmps: number };

export function solve(c: Circuit, drives: Drives, leakTo = 0): Solution {
  const node = nodesOf(c), idx = new Map<string, number>();
  const gndKey = node("pin:" + c.board.pins.find((p) => p.net === "GND")!.id);
  const I = (key: string) => { if (key === gndKey) return -1; let i = idx.get(key); if (i === undefined) idx.set(key, (i = idx.size)); return i; };
  const T = (t: string) => I(node(t));
  type R = [number, number, number, string?]; // node, node, ohms, name
  const res: R[] = [], src: { n: number; v: number; r: number; name: string }[] = [], dio: { a: number; k: number; vf: number; r: number; id: string; on: boolean }[] = [];
  // Little powered sensors that push out a voltage of their own.
  const act: { p: number; g: number; o: number; r: number; need: number; volts: (supply: number) => number; on: boolean }[] = [];
  const bjt: { e: number; b: number; c: number; id: string; s: 0 | 1 | 2 }[] = [];
  for (const [net, v] of [["5V", 5], ["3V3", 3.3]] as const) { const p = c.board.pins.find((q) => q.net === net); if (p) { const n = T("pin:" + p.id); src.push({ n, v, r: 0.2, name: "net:" + net }); } }
  for (const id in drives) {
    const d = drives[id], n = T("pin:" + id);
    if (d.mode === "out") src.push({ n, v: d.v, r: c.board.volts === 5 ? 25 : 30, name: "pin:" + id });
    else if (d.mode === "pullup") src.push({ n, v: c.board.volts, r: 35000, name: "pull" });
    else if (d.mode === "pulldown") src.push({ n, v: 0, r: 45000, name: "pull" });
  }
  for (const k of c.comps) {
    const l = legHoles(k).map(T);
    if (k.type === "resistor") res.push([l[0], l[1], +k.value, k.id]);
    else if (k.type === "button") { if (k.state > 0.5) res.push([l[0], l[1], 0.1, k.id]); }
    else if (k.type === "pot") res.push([l[0], l[1], 10 + 9980 * k.state], [l[1], l[2], 10 + 9980 * (1 - k.state)]);
    else if (k.type === "photo") res.push([l[0], l[1], photoOhms(k.state), k.id]);
    else if (k.type === "motor") res.push([l[0], l[1], 30, k.id]);
    else if (k.type === "servo") res.push([l[0], l[1], 500, k.id]);
    else if (k.type === "sonar") res.push([l[0], l[3], 330, k.id]);
    else if (k.type === "buzzer") res.push([l[0], l[1], 2000, k.id]);
    else if (k.type === "switch") res.push(k.state > 0.5 ? [l[1], l[2], 0.1, k.id] : [l[0], l[1], 0.1, k.id]);
    else if (k.type === "joystick") { const y = k.state2 ?? 0.5; res.push([l[0], l[2], 10 + 9980 * k.state], [l[2], l[1], 10 + 9980 * (1 - k.state)], [l[0], l[3], 10 + 9980 * y], [l[3], l[1], 10 + 9980 * (1 - y)], [l[1], l[0], 1e6, k.id]); if (k.press) res.push([l[4], l[0], 0.1]); }
    else if (k.type === "temp") { res.push([l[0], l[2], 100000, k.id]); act.push({ p: l[0], g: l[2], o: l[1], r: 100, need: 2.6, volts: () => 0.5 + 0.01 * degrees(k.state), on: false }); }
    else if (k.type === "motion") { res.push([l[0], l[2], 80000, k.id]); act.push({ p: l[0], g: l[2], o: l[1], r: 1000, need: 4.4, volts: () => (k.state > 0.5 ? 3.3 : 0), on: false }); }
    else if (k.type === "strip") res.push([l[0], l[2], 600, k.id]);
    else if (k.type === "screen") res.push([l[1], l[0], 330, k.id]);
    else if (k.type === "rgb") for (const [i, c1] of [[0, "red"], [2, "green"], [3, "blue"]] as const) dio.push({ a: l[i], k: l[1], vf: i ? 3 : 2, r: 10, id: `${k.id}.${c1}`, on: false });
    else if (k.type === "digit") { res.push([l[2], l[7], 0.05]); SEG.forEach((s, i) => { if (s) dio.push({ a: l[i], k: l[2], vf: 2, r: 10, id: `${k.id}.${s}`, on: false }); }); }
    else if (k.type === "led") dio.push({ a: l[0], k: l[1], vf: LED_V[k.value], r: 10, id: k.id, on: false });
    else if (k.type === "diode") dio.push({ a: l[0], k: l[1], vf: 0.7, r: 0.5, id: k.id, on: false });
    else if (k.type === "npn") bjt.push({ e: l[0], b: l[1], c: l[2], id: k.id, s: 0 });
  }
  const N = idx.size; let V = new Float64Array(N);
  const at = (i: number) => (i < 0 ? 0 : V[i]);
  for (let iter = 0; iter < 60; iter++) {
    const A = Array.from({ length: N }, () => new Float64Array(N + 1));
    const g = (a: number, b: number, G: number) => { if (a >= 0) A[a][a] += G; if (b >= 0) A[b][b] += G; if (a >= 0 && b >= 0) { A[a][b] -= G; A[b][a] -= G; } };
    const cur = (a: number, b: number, i: number) => { if (a >= 0) A[a][N] -= i; if (b >= 0) A[b][N] += i; }; // i flows a to b inside the part
    for (let i = 0; i < N; i++) { A[i][i] += 1e-9; A[i][N] += 1e-9 * leakTo * c.board.volts; }
    for (const [a, b, r] of res) g(a, b, 1 / r);
    for (const s of src) { g(s.n, -1, 1 / s.r); if (s.n >= 0) A[s.n][N] += s.v / s.r; }
    for (const d of dio) if (d.on) { g(d.a, d.k, 1 / d.r); cur(d.a, d.k, -d.vf / d.r); }
    for (const x of act) if (x.on) { g(x.o, x.g, 1 / x.r); cur(x.o, x.g, -x.volts(at(x.p) - at(x.g)) / x.r); }
    for (const q of bjt) if (q.s) {
      const G = 1 / 5; g(q.b, q.e, G); cur(q.b, q.e, -0.7 * G);
      if (q.s === 1) { // active: collector current is 100 times base current
        const m = BETA * G, st = (r: number, s: number) => { if (r < 0) return; if (q.b >= 0) A[r][q.b] += s * m; if (q.e >= 0) A[r][q.e] -= s * m; A[r][N] += s * m * 0.7; };
        st(q.c, 1); st(q.e, -1);
      } else { g(q.c, q.e, 1); cur(q.c, q.e, -0.1); } // saturated: about 0.1 volts across it
    }
    // Gaussian elimination with pivoting
    for (let i = 0; i < N; i++) { let p = i; for (let r = i + 1; r < N; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; const d = A[i][i] || 1e-12; for (let r = i + 1; r < N; r++) { const f = A[r][i] / d; if (f) for (let k = i; k <= N; k++) A[r][k] -= f * A[i][k]; } }
    V = new Float64Array(N);
    for (let i = N - 1; i >= 0; i--) { let s = A[i][N]; for (let k = i + 1; k < N; k++) s -= A[i][k] * V[k]; V[i] = s / (A[i][i] || 1e-12); }
    let changed = false;
    for (const d of dio) { const v = at(d.a) - at(d.k), on = d.on ? (v - d.vf) / d.r > -1e-9 : v > d.vf + 1e-6; if (on !== d.on) { d.on = on; changed = true; if (iter > 20) break; } }
    for (const x of act) { const on = at(x.p) - at(x.g) >= x.need; if (on !== x.on) { x.on = on; changed = true; } }
    for (const q of bjt) {
      const vb = at(q.b) - at(q.e), vc = at(q.c) - at(q.e), ib = (vb - 0.7) / 5, ic = vc - 0.1; let s = q.s;
      if (q.s === 0) { if (vb > 0.7 + 1e-6) s = 1; } else if (ib < 0) s = 0; else if (q.s === 1 && vc < 0.1) s = 2; else if (q.s === 2 && ic > BETA * ib) s = 1;
      if (s !== q.s) { q.s = s; changed = true; }
    }
    if (!changed) break;
  }
  const amps: Record<string, number> = {}, volts: Record<string, number> = {}, pinAmps: Record<string, number> = {}; let supply = 0;
  for (const [a, b, r, id] of res) if (id) { volts[id] = at(a) - at(b); amps[id] = volts[id] / r; }
  for (const d of dio) { volts[d.id] = at(d.a) - at(d.k); amps[d.id] = d.on ? Math.max(0, (volts[d.id] - d.vf) / d.r) : 0; }
  for (const q of bjt) amps[q.id] = q.s === 0 ? 0 : q.s === 1 ? (BETA * (at(q.b) - at(q.e) - 0.7)) / 5 : at(q.c) - at(q.e) - 0.1;
  for (const s of src) { const i = (s.v - at(s.n)) / s.r; if (s.name.startsWith("pin:")) pinAmps[s.name.slice(4)] = i; else if (s.name.startsWith("net:")) supply = Math.max(supply, i); }
  return { v: (t) => { const k = node(t); return k === gndKey ? 0 : idx.has(k) ? V[idx.get(k)!] : leakTo * c.board.volts; }, amps, volts, pinAmps, supplyAmps: supply };
}

export const usedPins = (c: Circuit): PinDef[] => {
  const s = new Set(c.wires.flatMap((w) => [w.a, w.b]).filter((t) => t.startsWith("pin:")).map((t) => t.slice(4)));
  return c.board.pins.filter((p) => s.has(p.id));
};
export type Warning = { id: string; level: "stop" | "care"; text: string };

/** Looks for mistakes before anything runs, by asking "what if each wired pin switched on?" */
export function inspect(c: Circuit): Warning[] {
  const out = new Map<string, Warning>(), add = (id: string, level: Warning["level"], text: string) => { if (!out.has(id)) out.set(id, { id, level, text }); };
  const node = nodesOf(c), n = (net: string) => { const p = c.board.pins.find((q) => q.net === net); return p ? node("pin:" + p.id) : net + "?"; };
  const G = n("GND");
  if (n("5V") === G || n("3V3") === G) { add("short", "stop", "Power is wired straight to ground. That is a short circuit. Remove one of those wires."); return [...out.values()]; }
  if (n("5V") === n("3V3")) { add("rails", "stop", "The 5 volt and 3.3 volt supplies are joined together. Keep them apart."); return [...out.values()]; }
  const pins = usedPins(c).filter((p) => p.num !== undefined && !p.net), outs = pins.filter((p) => !p.inputOnly);
  // Pins that listen to a button, dial or sensor are inputs, so they are not judged as outputs.
  const ears = new Set(c.comps.flatMap((k) => { const l = legHoles(k).map(node); return k.type === "button" ? l : k.type === "pot" ? [l[1]] : k.type === "photo" ? l   : k.type === "sonar" ? [l[2]] : k.type === "switch" ? l : k.type === "joystick" ? l.slice(2) : k.type === "temp" || k.type === "motion" ? [l[1]] : []; }));
  // Test every wired pin on its own, with buttons both up and down.
  const runs: Drives[] = [{}, ...outs.map((p) => ({ [p.id]: { mode: "out", v: c.board.volts } as Drive }))];
  for (const p of outs) for (const q of outs) if (p !== q) runs.push({ [p.id]: { mode: "out", v: c.board.volts }, [q.id]: { mode: "out", v: 0 } });
  const down: Circuit = { ...c, comps: c.comps.map((k) => (k.type === "button" ? { ...k, state: 1 } : k)) };
  for (const cc of c.comps.some((k) => k.type === "button") ? [c, down] : [c]) for (const d of runs) {
    const s = solve(cc, d), solo = Object.keys(d).length < 2;
    if (s.supplyAmps > 1.5) add("short", "stop", "Something connects power to ground with almost nothing in between. That is a short circuit.");
    for (const k of c.comps) if (["led", "rgb", "digit"].includes(k.type)) for (const id in s.amps) if ((id === k.id || id.startsWith(k.id + ".")) && s.amps[id] > 0.025) add("led" + k.id, "stop", `This would burn out your ${k.type === "led" ? k.value + " light" : COMPS[k.type].name.toLowerCase()}: about ${Math.round(s.amps[id] * 1000)} milliamps would rush through. Add a 220 ohm resistor in its path.`);
    if (solo) for (const id in s.pinAmps) if (!ears.has(node("pin:" + id)) && s.pinAmps[id] > c.board.maxPinCurrent * 1.02) {
      const mot = c.comps.find((k) => k.type === "motor" && Math.abs(s.amps[k.id] ?? 0) > 0.02);
      if (mot) add("motor", "stop", `Pin ${id} is feeding the motor directly. A pin can only give about ${Math.round(c.board.maxPinCurrent * 1000)} milliamps, and the motor wants far more. Let a transistor do the heavy lifting.`);
      else add("pin" + id, "care", `Pin ${id} would push out ${Math.round(s.pinAmps[id] * 1000)} milliamps. Its limit is about ${Math.round(c.board.maxPinCurrent * 1000)}. Use a bigger resistor.`);
    }
  }
  const idle = solve(c, {});
  // Turn every dial and stick all the way up, to find the highest voltage a pin could ever see.
  const most = solve({ ...c, comps: c.comps.map((k) => (["pot", "joystick", "motion", "photo", "switch"].includes(k.type) ? { ...k, state: 1, state2: 1 } : k)) }, {}), least = solve({ ...c, comps: c.comps.map((k) => (k.type === "pot" || k.type === "switch" ? { ...k, state: 0 } : k)) }, {});
  if (c.board.volts === 3.3) for (const p of pins) {
    const top = Math.max(...[idle, most, least].map((x) => x.v("pin:" + p.id))); if (top > 3.7) add("over" + p.id, "stop", `Pin ${p.id} could get ${top.toFixed(1)} volts. This board's pins only survive 3.3 volts.`);
    for (const k of c.comps) if (k.type === "sonar" && node(legHoles(k)[2]) === node("pin:" + p.id) && idle.v(legHoles(k)[0]) > 4) add("echo" + p.id, "stop", "The echo leg sends 5 volts, but this board's pins only survive 3.3 volts. Add two resistors to bring it down.");
  }
  for (const k of c.comps) {
    const L = legHoles(k).map((h) => node(h));
    if (L.length === 2 && L[0] === L[1]) add("same" + k.id, "care", `Both ends of the ${COMPS[k.type].name.toLowerCase()} are in the same strip, so electricity skips right past it.`);
    if (k.type === "npn" && L[0] === L[2]) add("same" + k.id, "care", "Two transistor legs share a strip.");
    if (k.type === "led" && outs.length) { const s = solve(c, Object.fromEntries(outs.map((p) => [p.id, { mode: "out", v: c.board.volts } as Drive]))); if (s.volts[k.id] < -1) add("back" + k.id, "care", `The ${k.value} light is in backwards. Flip it so the long leg faces power.`); }
    if (k.type === "servo" && idle.volts[k.id] > 1) add("srv" + k.id, "stop", "The servo's power and ground are swapped.");
    if ((k.type === "temp" || k.type === "motion" || k.type === "strip" || k.type === "screen" || k.type === "joystick") && idle.volts[k.id] < -1) add("rev" + k.id, "stop", `The ${COMPS[k.type].name.toLowerCase()}'s power and ground are swapped. That can destroy a real one.`);
    if (k.type === "sonar" && idle.volts[k.id] < -1) add("snr" + k.id, "stop", "The distance sensor's power and ground are swapped.");
  }
  const list = [...out.values()];
  // The burn-out message already explains an overloaded pin, so do not say it twice.
  return list.some((w) => w.id.startsWith("led")) ? list.filter((w) => !w.id.startsWith("pin")) : list;
}
