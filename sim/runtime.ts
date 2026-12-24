// Connects running code to the circuit. The 3D scene calls tick() once per frame.
import { CodeError, compile, type DrawOp, type Hardware } from "./interpreter";
import { legHoles, nodesOf, solve, type Circuit, type Drives, type Solution } from "./circuit";

type PinState = { mode: "in" | "pullup" | "pulldown" | "out"; v: number; duty?: number; servo?: number | null; tone?: number; until?: number; pixels?: number[] };
export type Readout = { led: Record<string, number>; amps: Record<string, number>; servo: Record<string, number | null>; motor: Record<string, number>; builtin: number; tone: number; buzz: Record<string, boolean>; pixels: Record<string, number[]>; screen: Record<string, DrawOp[] | null> };

export class Runtime {
  pins: Record<string, PinState> = {}; time = 0; sleep = 0; gen: Generator<number, any, void> | null = null;
  error: { message: string; line: number } | null = null; notes = new Set<string>(); distance = 25; done = false;
  shown: { data: string; clock: string; ops: DrawOp[] } | null = null;
  constructor(public getCircuit: () => Circuit, public onPrint: (s: string) => void) {}
  drives(phase = 0): Drives { const d: Drives = {}; for (const id in this.pins) { const p = this.pins[id]; d[id] = p.mode === "out" ? { mode: "out", v: p.duty === undefined ? p.v : phase < p.duty ? this.getCircuit().board.volts : 0 } : { mode: p.mode }; } return d; }
  start(src: string) {
    this.stop(); this.error = null; this.time = this.sleep = 0; this.done = false; this.notes.clear(); this.shown = null;
    const c = this.getCircuit, self = this, get = (id: string) => (self.pins[id] ??= { mode: "in", v: 0 });
    const read = (id: string) => { const a = solve(c(), self.drives(), 0).v("pin:" + id), b = solve(c(), self.drives(), 1).v("pin:" + id); if (Math.abs(a - b) > 0.25 * c().board.volts) { self.notes.add(`Pin ${id} is floating. Nothing holds it high or low, so its readings are random.`); return Math.random() * c().board.volts; } return a; };
    const hw: Hardware = {
      board: c().board,
      mode: (id, m) => { const p = get(id); p.mode = m; if (m !== "out") p.duty = p.servo = p.tone = undefined; },
      write: (id, v) => { const p = get(id); p.v = v; p.duty = p.tone = undefined; },
      pwm: (id, d) => { const p = get(id); p.mode = "out"; p.duty = d; p.tone = undefined; },
      tone: (id, hz, ms) => { const p = get(id); p.mode = "out"; p.tone = hz > 0 ? hz : undefined; p.duty = hz > 0 ? 0.5 : 0; p.until = hz > 0 && ms ? self.time + ms : undefined; },
      pixels: (id, c1) => { get(id).pixels = c1; },
      draw: (data, clock, ops) => { self.shown = { data, clock, ops }; self.checkScreen(); },
      servo: (id, a) => { const p = get(id); p.servo = a; if (p.duty === undefined) p.duty = 0.075; },
      digital: (id) => (read(id) > c().board.volts / 2 ? 1 : 0),
      analog: (id) => Math.min(1, Math.max(0, read(id) / c().board.volts)),
      pulse: (id) => self.echo(id),
      print: (s) => self.onPrint(s), now: () => self.time,
    };
    try { this.gen = compile(src, hw); } catch (e) { this.fail(e); }
  }
  /** A pulse only comes back if a powered sensor is wired to a trigger pin and to this echo pin. */
  echo(id: string) {
    const c = this.getCircuit(), node = nodesOf(c), s = solve(c, this.drives());
    for (const k of c.comps) if (k.type === "sonar") {
      const [vcc, trig, ech, gnd] = legHoles(k);
      if (s.v(vcc) - s.v(gnd) < 4.5) { this.notes.add("The distance sensor needs 5 volts of power."); continue; }
      if (!Object.keys(this.pins).some((p) => this.pins[p].mode === "out" && node("pin:" + p) === node(trig))) { this.notes.add("The trigger leg is not connected to a pin that your code switches."); continue; }
      // Raise the echo leg to 5 volts and see whether the listening pin notices.
      const probe = "echo-probe", cc: Circuit = { ...c, comps: c.comps.filter((x) => x !== k), wires: [...c.wires] };
      const v = solveWithSource(cc, this.drives(), ech, 5, probe, id); if (v > c.board.volts * 0.6) return this.distance > 400 ? 0 : this.distance * 58.3;
    }
    this.notes.add("No echo came back. Check the distance sensor's wires."); return 0;
  }
  /** Two pins on the same two-wire bus count as one, as on the Uno, where the bus also reaches A4 and A5. */
  private onBus(terminal: string, pin: string, which: 0 | 1) { const c = this.getCircuit(), node = nodesOf(c), pair = c.board.twoWire?.find((p) => p[which] === pin) ? c.board.twoWire!.map((p) => p[which]) : [pin]; return pair.some((p) => node("pin:" + p) === node(terminal)); }
  private checkScreen() { const c = this.getCircuit(), s = c.comps.filter((k) => k.type === "screen"); if (s.length && !s.some((k) => { const l = legHoles(k); return this.onBus(l[3], this.shown!.data, 0) && this.onBus(l[2], this.shown!.clock, 1); })) this.notes.add(`The screen hears nothing. Its data leg goes to ${this.shown!.data} and its clock leg goes to ${this.shown!.clock}.`); }
  fail(e: any) { this.gen = null; this.error = e instanceof CodeError ? { message: e.message, line: e.line } : { message: "Something went wrong while running this code.", line: 1 }; if (!(e instanceof CodeError)) console.warn(e); }
  stop() { this.gen = null; this.pins = {}; }
  tick(ms: number) {
    for (const id in this.pins) { const p = this.pins[id]; if (p.until !== undefined && this.time >= p.until) { p.until = p.tone = undefined; p.duty = 0; } }
    if (!this.gen) return; const end = this.time + Math.min(ms, 100); let guard = 0;
    try { while (this.gen && guard++ < 4000) { if (this.sleep > 0) { const room = end - this.time; if (this.sleep > room) { this.sleep -= room; this.time = end; return; } this.time += this.sleep; this.sleep = 0; } const r = this.gen.next(); if (r.done) { this.gen = null; this.done = true; return; } this.sleep = r.value || 0; } } catch (e) { this.fail(e); }
  }
  /** The voltage at one hole or pin right now, averaged over fast pulses. Null means nothing holds it, so a meter would show noise. */
  voltage(t: string): number | null {
    const c = this.getCircuit(), cuts = [0, 1]; for (const id in this.pins) { const d = this.pins[id].duty; if (d !== undefined && d > 0 && d < 1) cuts.push(d); } cuts.sort((a, b) => a - b); let v = 0;
    for (let i = 0; i + 1 < cuts.length; i++) { const w = cuts[i + 1] - cuts[i]; if (w < 1e-6) continue; const d = this.drives((cuts[i] + cuts[i + 1]) / 2), a = solve(c, d, 0).v(t); if (i === 0 && Math.abs(a - solve(c, d, 1).v(t)) > 0.2 * c.board.volts) return null; v += a * w; }
    return v;
  }
  /** Average over one fast-pulse cycle, splitting it at each pin's switching moment. */
  read(): Readout {
    const c = this.getCircuit(), cuts = [0, 1]; for (const id in this.pins) { const d = this.pins[id].duty; if (d !== undefined && d > 0 && d < 1) cuts.push(d); } cuts.sort((a, b) => a - b);
    const amps: Record<string, number> = {}; let last: Solution | null = null;
    for (let i = 0; i + 1 < cuts.length; i++) { const w = cuts[i + 1] - cuts[i]; if (w < 1e-6) continue; const s = solve(c, this.drives((cuts[i] + cuts[i + 1]) / 2)); last ??= s; for (const k in s.amps) amps[k] = (amps[k] ?? 0) + s.amps[k] * w; }
    const led: Record<string, number> = {}, servo: Record<string, number | null> = {}, motor: Record<string, number> = {}, node = nodesOf(c);
    const glow = (a: number) => Math.min(1, Math.sqrt(Math.max(0, a) / 0.013)), pixels: Record<string, number[]> = {}, screen: Record<string, DrawOp[] | null> = {}, buzz: Record<string, boolean> = {}; let tone = 0;
    const pinAt = (hole: string, f: (p: PinState) => boolean) => Object.keys(this.pins).find((q) => f(this.pins[q]) && node("pin:" + q) === node(hole));
    for (const id in amps) if (id.includes(".")) led[id] = glow(amps[id]);
    for (const k of c.comps) {
      if (k.type === "led") led[k.id] = glow(amps[k.id] ?? 0);
      if (k.type === "buzzer") { const l = legHoles(k), p = pinAt(l[0], (x) => !!x.tone) ?? pinAt(l[1], (x) => !!x.tone); buzz[k.id] = !!p && Math.abs(amps[k.id] ?? 0) > 0.0002; if (buzz[k.id]) tone = this.pins[p!].tone!; }
      if (k.type === "strip") { const l = legHoles(k), p = pinAt(l[1], (x) => !!x.pixels), ok = last && last.v(l[0]) - last.v(l[2]) > 3.6; pixels[k.id] = p && ok ? this.pins[p].pixels! : []; }
      if (k.type === "screen") { const l = legHoles(k), s = this.shown; screen[k.id] = s && last && last.v(l[1]) - last.v(l[0]) > 2.9 && this.onBus(l[3], s.data, 0) && this.onBus(l[2], s.clock, 1) ? s.ops : null; }
      if (k.type === "motor") { const v = (amps[k.id] ?? 0) * 30; motor[k.id] = Math.abs(v) < 0.8 ? 0 : v / 5; }
      if (k.type === "servo") { const l = legHoles(k), p = Object.keys(this.pins).find((q) => this.pins[q].servo != null && node("pin:" + q) === node(l[2])); servo[k.id] = p && last && last.v(l[1]) - last.v(l[0]) > 4.4 ? this.pins[p].servo! : null; }
    }
    const bi = c.board.builtin, b = bi && this.pins[bi.pin]; let on = b?.mode === "out" ? b.duty ?? (b.v > 0 ? 1 : 0) : 0; if (bi?.low && b?.mode === "out") on = 1 - on;
    return { led, amps, servo, motor, builtin: on, tone, buzz, pixels, screen };
  }
}
function solveWithSource(c: Circuit, d: Drives, hole: string, v: number, probe: string, pin: string) {
  const board = { ...c.board, pins: [...c.board.pins, { id: probe, label: "", x: 0, y: 0, layers: [], desc: "" }] };
  return solve({ board, comps: c.comps, wires: [...c.wires, { id: probe, a: "pin:" + probe, b: hole, color: "" }] }, { ...d, [probe]: { mode: "out", v } }).v("pin:" + pin);
}
