// A tiny interpreter for beginner Arduino C++ and beginner Python.
// Both languages become the same tree, then a generator walks it so delays can pause the program.
import type { BoardDef } from "@/models/types";

type Ex = { k: string; line: number; [x: string]: any };
type St = { k: string; line: number; [x: string]: any };
export class CodeError extends Error { constructor(msg: string, public line: number) { super(msg); } }
type Tok = { t: "num" | "str" | "id" | "op" | "nl" | "in" | "out" | "eof"; v: string; line: number };

const OPS = ["<<=", ">>=", "**", "//", "==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=", "<<", ">>", "+", "-", "*", "/", "%", "<", ">", "=", "!", "(", ")", "{", "}", "[", "]", ",", ";", ":", ".", "?", "&", "|", "~"];
function lex(src: string, py: boolean): Tok[] {
  const out: Tok[] = [], ind = [0]; let i = 0, line = 1, depth = 0, bol = true;
  while (i < src.length) {
    if (py && bol && depth === 0) {
      let n = 0; while (src[i] === " " || src[i] === "\t") { n += src[i] === "\t" ? 4 : 1; i++; }
      if (src[i] === "\n" || src[i] === "\r" || src[i] === "#" || i >= src.length) { while (i < src.length && src[i] !== "\n") i++; i++; line++; continue; }
      if (n > ind[ind.length - 1]) { ind.push(n); out.push({ t: "in", v: "", line }); }
      while (n < ind[ind.length - 1]) { ind.pop(); out.push({ t: "out", v: "", line }); }
      if (n !== ind[ind.length - 1]) throw new CodeError("The spaces at the start of this line do not line up with the lines above.", line);
      bol = false;
    }
    const c = src[i];
    if (c === "\n") { if (py && depth === 0) { out.push({ t: "nl", v: "", line }); bol = true; } line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (py && c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (!py && src.startsWith("//", i)) { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (!py && src.startsWith("/*", i)) { while (i < src.length && !src.startsWith("*/", i)) { if (src[i] === "\n") line++; i++; } i += 2; continue; }
    if (!py && c === "#") {
      let s = ""; while (i < src.length && src[i] !== "\n") s += src[i++];
      const m = /^#define\s+(\w+)\s+(.+?)(\/\/.*)?$/.exec(s.trim()); if (m) out.push({ t: "id", v: "int", line }, { t: "id", v: m[1], line }, { t: "op", v: "=", line }, ...lex(m[2], false).slice(0, -1).map((t) => ({ ...t, line })), { t: "op", v: ";", line });
      else if (!s.startsWith("#include")) throw new CodeError("This lab does not know that instruction starting with #.", line); continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) { const m = /^(0x[\da-fA-F]+|\d[\d_]*\.?\d*(e-?\d+)?|\.\d+)[uUlLfF]*/.exec(src.slice(i))!; out.push({ t: "num", v: m[1].replace(/_/g, ""), line }); i += m[0].length; continue; }
    if (/[A-Za-z_]/.test(c)) { const m = /^\w+/.exec(src.slice(i))![0]; i += m.length; out.push({ t: "id", v: m, line }); continue; }
    if (c === '"' || c === "'") { let s = "", j = i + 1; while (j < src.length && src[j] !== c && src[j] !== "\n") { if (src[j] === "\\") { j++; s += src[j] === "n" ? "\n" : src[j] === "t" ? "\t" : src[j]; } else s += src[j]; j++; } if (src[j] !== c) throw new CodeError("This text is missing its closing quote mark.", line); out.push({ t: "str", v: s, line }); i = j + 1; continue; }
    const op = OPS.find((o) => src.startsWith(o, i) && !(py && (o === "&&" || o === "||" || o === "++" || o === "--")) && !(!py && (o === "**" || o === "//")));
    if (!op) throw new CodeError(`Unexpected character "${c}".`, line);
    if ("([{".includes(op)) depth++; if (")]}".includes(op)) depth--;
    out.push({ t: "op", v: op, line }); i += op.length;
  }
  if (py) { out.push({ t: "nl", v: "", line }); while (ind.length > 1) { ind.pop(); out.push({ t: "out", v: "", line }); } }
  out.push({ t: "eof", v: "", line }); return out;
}

const TYPES = new Set(["int", "long", "float", "double", "bool", "boolean", "byte", "char", "unsigned", "const", "static", "void", "uint8_t", "uint16_t", "uint32_t", "int16_t", "word", "String", "volatile", "constexpr"]);
const PREC: Record<string, number> = { "||": 1, or: 1, "&&": 2, and: 2, "|": 3, "&": 4, "==": 5, "!=": 5, "<": 6, ">": 6, "<=": 6, ">=": 6, "<<": 7, ">>": 7, "+": 8, "-": 8, "*": 9, "/": 9, "//": 9, "%": 9 };
const CLASSES = new Set(["Adafruit_NeoPixel", "Adafruit_SSD1306"]);
class Parser {
  i = 0; constructor(public T: Tok[], public py: boolean) {}
  get p() { return this.T[this.i]; }
  is(v: string) { return this.p.v === v && (this.p.t === "op" || this.p.t === "id"); }
  eat(v: string) { if (this.is(v)) { this.i++; return true; } return false; }
  need(v: string) { if (!this.eat(v)) { const prev = this.T[this.i - 1] ?? this.p, line = v === ";" || v === ")" ? prev.line : this.p.line; throw new CodeError(v === ";" ? "This line is missing a semicolon at the end." : `Expected "${v}" ${this.p.v ? `before "${this.p.v}"` : "here"}.`, line); } }
  name() { if (this.p.t !== "id") throw new CodeError("Expected a name here.", this.p.line); return this.T[this.i++].v; }
  expr(): Ex {
    const line = this.p.line, a = this.bin(0);
    if (!this.py && this.eat("?")) { const b = this.expr(); this.need(":"); return { k: "cond", line, c: a, a: b, b: this.expr() }; }
    if (this.py && this.is("if")) { this.i++; const c = this.bin(0); this.need("else"); return { k: "cond", line, c, a, b: this.expr() }; }
    return a;
  }
  bin(min: number): Ex {
    let a = this.unary();
    for (;;) { const o = this.p.v, pr = this.p.t === "op" || this.p.t === "id" ? PREC[o] : undefined; if (!pr || pr <= min) return a; const line = this.p.line; this.i++; a = { k: "bin", line, op: o, a, b: this.bin(pr) }; }
  }
  unary(): Ex {
    const line = this.p.line;
    if (this.eat("-")) return { k: "neg", line, a: this.unary() }; if (this.eat("+")) return this.unary(); if (!this.py && this.eat("&")) return this.unary();
    if (this.eat("!") ) return { k: "not", line, a: this.unary() }; if (this.py && this.eat("not")) return { k: "not", line, a: this.bin(2) };
    if (!this.py && (this.is("++") || this.is("--"))) { const op = this.T[this.i++].v; const a = this.unary(); return { k: "inc", line, a, d: op === "++" ? 1 : -1, pre: true }; }
    if (!this.py && this.is("(") && this.T[this.i + 1].t === "id" && TYPES.has(this.T[this.i + 1].v)) { this.i++; const ty = this.type(); this.need(")"); return { k: "cast", line, ty, a: this.unary() }; }
    return this.post(this.atom());
  }
  post(a: Ex): Ex {
    for (;;) {
      const line = this.p.line;
      if (this.eat(".")) a = { k: "mem", line, a, n: this.name() };
      else if (this.eat("(")) {
        const args: Ex[] = [], kw: Record<string, Ex> = {};
        while (!this.is(")")) { if (this.py && this.p.t === "id" && this.T[this.i + 1].v === "=" ) { const n = this.name(); this.i++; kw[n] = this.expr(); } else args.push(this.expr()); if (!this.eat(",")) break; }
        this.need(")"); a = { k: "call", line, f: a, args, kw };
      } else if (this.eat("[")) { const x = this.expr(); this.need("]"); a = { k: "idx", line, a, x }; }
      else if (!this.py && (this.is("++") || this.is("--"))) a = { k: "inc", line, a, d: this.T[this.i++].v === "++" ? 1 : -1 };
      else return a;
    }
  }
  atom(): Ex {
    const t = this.p; this.i++;
    if (t.t === "num") return { k: "lit", line: t.line, v: Number(t.v), fl: /[.]/.test(t.v) }; if (t.t === "str") { let v = t.v; while (this.p.t === "str") v += this.T[this.i++].v; return { k: "lit", line: t.line, v }; }
    if (t.v === "(" ) { const e = this.expr(); if (this.is(",")) { const l = [e]; while (this.eat(",")) if (!this.is(")")) l.push(this.expr()); this.need(")"); return { k: "list", line: t.line, l }; } this.need(")"); return e; }
    if (t.v === "[" || (t.v === "{" && !this.py)) { const end = t.v === "[" ? "]" : "}", l: Ex[] = []; while (!this.is(end)) { l.push(this.expr()); if (!this.eat(",")) break; } this.need(end); return { k: "list", line: t.line, l }; }
    if (t.t === "id") { if (["true", "True"].includes(t.v)) return { k: "lit", line: t.line, v: this.py ? true : 1 }; if (["false", "False"].includes(t.v)) return { k: "lit", line: t.line, v: this.py ? false : 0 }; if (t.v === "None") return { k: "lit", line: t.line, v: null }; return { k: "var", line: t.line, n: t.v }; }
    throw new CodeError(t.v ? `Did not expect "${t.v}" here.` : "This line ends too early.", t.line);
  }
  type() { const w: string[] = []; while (this.p.t === "id" && TYPES.has(this.p.v)) w.push(this.T[this.i++].v); return w.join(" "); }
  // --- C++ ---
  block(): St[] { if (this.eat("{")) { const l: St[] = []; while (!this.is("}")) { if (this.p.t === "eof") throw new CodeError("A curly bracket was opened but never closed.", this.p.line); l.push(...this.stmt()); } this.i++; return l; } return this.stmt(); }
  decl(): St[] {
    const line = this.p.line, ty = this.type(), out: St[] = [];
    do { const n = this.name(); let init: Ex | null = null, arr = false; while (this.eat("[")) { arr = true; if (!this.is("]")) this.expr(); this.need("]"); }
      if (this.is("(")) { this.i++; const ps: string[] = []; while (!this.is(")")) { this.type(); ps.push(this.name()); if (!this.eat(",")) break; } this.need(")"); return [{ k: "fn", line, n, ps, body: this.block() }]; }
      if (this.eat("=")) init = this.expr(); out.push({ k: "let", line, n, ty: arr ? "" : ty, e: init }); } while (this.eat(","));
    this.need(";"); return out;
  }
  simple(): St { const line = this.p.line, e = this.expr(), m = /^([-+*/%]?)=$/.exec(this.p.v); if (m && this.p.t === "op") { this.i++; return { k: "set", line, to: e, op: m[1], e: this.expr() }; } return { k: "ex", line, e }; }
  stmt(): St[] {
    const line = this.p.line;
    if (this.eat(";")) return [];
    if (this.is("{")) return this.block();
    if (this.p.t === "id" && TYPES.has(this.p.v)) return this.decl();
    if (CLASSES.has(this.p.v) && this.T[this.i + 1].t === "id") { const cls = this.name(), n = this.name(), args: Ex[] = []; if (this.eat("(")) { while (!this.is(")")) { args.push(this.expr()); if (!this.eat(",")) break; } this.need(")"); } this.need(";"); return [{ k: "obj", line, cls, n, args }]; }
    if (this.p.v === "Servo" && this.T[this.i + 1].t === "id") { this.i++; const n = this.name(); this.need(";"); return [{ k: "servo", line, n }]; }
    if (this.eat("if")) { this.need("("); const c = this.expr(); this.need(")"); const a = this.block(); return [{ k: "if", line, c, a, b: this.eat("else") ? this.block() : [] }]; }
    if (this.eat("while")) { this.need("("); const c = this.expr(); this.need(")"); return [{ k: "while", line, c, body: this.block() }]; }
    if (this.eat("for")) { this.need("("); const init = this.is(";") ? (this.i++, []) : TYPES.has(this.p.v) ? this.decl() : [this.simple()]; if (init.length && init[0].k !== "let") this.need(";"); const c = this.is(";") ? null : this.expr(); this.need(";"); const step = this.is(")") ? [] : [this.simple()]; this.need(")"); return [...init, { k: "while", line, c: c ?? { k: "lit", v: 1, line }, body: this.block(), step }]; }
    if (this.eat("return")) { const e = this.is(";") ? null : this.expr(); this.need(";"); return [{ k: "ret", line, e }]; }
    if (this.eat("break")) { this.need(";"); return [{ k: "brk", line }]; } if (this.eat("continue")) { this.need(";"); return [{ k: "cont", line }]; }
    if (["switch", "do", "struct", "class", "goto"].includes(this.p.v)) throw new CodeError(`"${this.p.v}" is real Arduino code, but this lab does not support it yet. Try "if" or "while".`, line);
    const s = this.simple(); this.need(";"); return [s];
  }
  // --- Python ---
  pyBlock(): St[] { this.need(":"); if (this.p.t !== "nl") return this.pyStmt(); this.i++; if ((this.p.t as string) !== "in") throw new CodeError("The lines after a colon need spaces at the start.", this.p.line); this.i++; const l: St[] = []; const more = () => (this.p.t as string) !== "out" && (this.p.t as string) !== "eof"; while (more()) l.push(...this.pyStmt()); if ((this.p.t as string) === "out") this.i++; return l; }
  pyStmt(): St[] {
    const line = this.p.line, end = () => { if (this.eat(";")) return; if (this.p.t !== "nl") throw new CodeError(`Did not expect "${this.p.v}" here.`, line); this.i++; };
    if (this.p.t === "nl") { this.i++; return []; }
    if (this.p.t === "in") throw new CodeError("This line has extra spaces at the start.", line);
    if (this.eat("import")) { const l = [this.name()]; while (this.eat(",")) l.push(this.name()); end(); return [{ k: "imp", line, l }]; }
    if (this.eat("from")) { let m = this.name(); while (this.eat(".")) m += "." + this.name(); this.need("import"); const l: string[] = []; if (this.eat("*")) l.push("*"); else do l.push(this.name()); while (this.eat(",")); end(); return [{ k: "from", line, m, l }]; }
    if (this.eat("if")) { const go = (): St[] => { const c = this.expr(), a = this.pyBlock(); return [{ k: "if", line, c, a, b: this.eat("elif") ? go() : this.eat("else") ? this.pyBlock() : [] }]; }; return go(); }
    if (this.eat("while")) { const c = this.expr(); return [{ k: "while", line, c, body: this.pyBlock() }]; }
    if (this.eat("for")) { const n = this.name(); this.need("in"); const e = this.expr(); return [{ k: "each", line, n, e, body: this.pyBlock() }]; }
    if (this.eat("def")) { const n = this.name(); this.need("("); const ps: string[] = []; while (!this.is(")")) { ps.push(this.name()); if (!this.eat(",")) break; } this.need(")"); return [{ k: "fn", line, n, ps, body: this.pyBlock() }]; }
    if (this.eat("return")) { const e = (this.p.t as string) === "nl" ? null : this.expr(); end(); return [{ k: "ret", line, e }]; }
    if (this.eat("global")) { this.name(); while (this.eat(",")) this.name(); end(); return []; }
    if (this.eat("pass")) { end(); return []; } if (this.eat("break")) { end(); return [{ k: "brk", line }]; } if (this.eat("continue")) { end(); return [{ k: "cont", line }]; }
    if (["class", "try", "with", "lambda", "async"].includes(this.p.v)) throw new CodeError(`"${this.p.v}" is real Python, but this lab does not support it yet.`, line);
    const s = this.simple(); end(); return [s];
  }
}

// ---------- what the program can touch ----------
export type DrawOp = { k: "text" | "rect" | "fill" | "line" | "dot" | "ring" | "disc"; x: number; y: number; w?: number; h?: number; r?: number; s?: string; size?: number; on: boolean };
export interface Hardware {
  board: BoardDef;
  mode(pin: string, m: "in" | "pullup" | "pulldown" | "out"): void;
  write(pin: string, volts: number): void;
  pwm(pin: string, duty: number, freq?: number): void;
  servo(pin: string, angle: number | null): void;
  digital(pin: string): number;
  analog(pin: string): number; // 0 to 1
  pulse(pin: string): number; // echo time in microseconds, 0 when nothing came back
  tone(pin: string, hertz: number, ms?: number): void; // 0 hertz means silence
  pixels(pin: string, colours: number[]): void;
  draw(data: string, clock: string, ops: DrawOp[]): void;
  print(s: string): void;
  now(): number; // milliseconds
}
type Step = Generator<number, any, void>; // yields milliseconds to wait
const isGen = (x: any): x is Step => x && typeof x.next === "function" && typeof x[Symbol.iterator] === "function" && typeof x !== "string";
class Flow { constructor(public t: "brk" | "cont" | "ret", public v?: any) {} }
type Scope = Map<string, any>;
type Fn = (args: any[], kw: Record<string, any>, line: number) => any;

function pinFinder(hw: Hardware) {
  const b = hw.board;
  return (n: any, line: number, need?: "out" | "analog" | "pwm") => {
    const p = b.pins.find((q) => (typeof n === "string" ? q.id === n || q.id === `GPIO${n}` || q.id === `GP${n}` : q.num === Number(n)) && q.num !== undefined && q.num >= 0);
    if (!p) throw new CodeError(`This board has no pin called ${n}.`, line);
    if (p.noUse) throw new CodeError(`Pin ${p.id} is reserved on this board. Pick another one.`, line);
    if (need === "out" && p.inputOnly) throw new CodeError(`Pin ${p.id} can only listen. It cannot switch things on.`, line);
    if (need === "analog" && !p.analog) throw new CodeError(`Pin ${p.id} cannot measure voltage. Use an analog pin.`, line);
    if (need === "pwm" && !p.pwm) throw new CodeError(`Pin ${p.id} cannot fade. Pick a pin marked with ~ or listed as fading.`, line);
    return p.id;
  };
}
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function arduinoLib(hw: Hardware, vars: Scope) {
  const pin = pinFinder(hw), b = hw.board, seen = new Set<string>(), res = 255;
  for (const [k, v] of Object.entries({ HIGH: 1, LOW: 0, INPUT: "in", OUTPUT: "out", INPUT_PULLUP: "pullup", PI: Math.PI })) vars.set(k, v);
  if (b.builtin) vars.set("LED_BUILTIN", b.builtin.pin);
  for (const p of b.pins) if (/^P[ABC]\d+$/.test(p.id)) vars.set(p.id, p.id);
  for (const [k, v] of Object.entries({ SSD1306_SWITCHCAPVCC: 2, SSD1306_WHITE: 1, WHITE: 1, SSD1306_BLACK: 0, BLACK: 0, NEO_GRB: 82, NEO_KHZ800: 0 })) vars.set(k, v);
  vars.set("Wire", { begin: () => {}, setClock: () => {} });
  for (const p of b.pins) if (p.num !== undefined && p.num >= 0 && /^[AD]\d+$/.test(p.id) && !(p.id[0] === "D" && b.id !== "nodemcu")) vars.set(p.id, p.num);
  const f: Record<string, Fn> = {
    pinMode: ([p, m], _k, l) => { const id = pin(p, l, m === "out" ? "out" : undefined); if (!["in", "out", "pullup"].includes(m)) throw new CodeError("The second value should be INPUT, OUTPUT or INPUT_PULLUP.", l); if (m === "pullup" && b.pins.find((q) => q.id === id)!.inputOnly) throw new CodeError(`Pin ${id} has no built-in pull-up.`, l); seen.add(id); hw.mode(id, m); },
    digitalWrite: ([p, v], _k, l) => { const id = pin(p, l, "out"); if (!seen.has(id)) throw new CodeError(`Tell the board that pin ${id} is an output first, with pinMode.`, l); hw.write(id, v ? b.volts : 0); },
    digitalRead: ([p], _k, l) => hw.digital(pin(p, l)),
    analogRead: ([p], _k, l) => Math.round(hw.analog(pin(typeof p === "number" && b.volts === 5 && !b.pins.some((q) => q.num === p && q.analog) ? `A${p}` : p, l, "analog")) * b.adcMax),
    analogWrite: ([p, v], _k, l) => hw.pwm(pin(p, l, "pwm"), clamp(v / res, 0, 1), 490),
    tone: ([p, hz, ms], _k, l) => { const id = pin(p, l, "out"); hw.mode(id, "out"); hw.tone(id, hz, ms); }, noTone: ([p], _k, l) => hw.tone(pin(p, l), 0),
    delay: function* ([ms]) { yield Math.max(0, ms); }, delayMicroseconds: function* ([us]) { yield Math.max(0, us / 1000); },
    millis: () => Math.floor(hw.now()), micros: () => Math.floor(hw.now() * 1000),
    map: ([x, a, c, d, e]) => Math.trunc(((x - a) * (e - d)) / (c - a) + d), constrain: ([x, a, c]) => clamp(x, a, c),
    abs: ([x]) => Math.abs(x), min: ([a, c]) => Math.min(a, c), max: ([a, c]) => Math.max(a, c), random: ([a, c]) => (c === undefined ? Math.floor(Math.random() * a) : a + Math.floor(Math.random() * (c - a))),
    pulseIn: function* ([p], _k, l) { const us = hw.pulse(pin(p, l)); yield us ? us / 1000 : 60; return us; },
  };
  const Serial = { begin: () => {}, print: ([s = ""]: any[]) => hw.print(fmtC(s)), println: ([s = ""]: any[]) => hw.print(fmtC(s) + "\n") };
  vars.set("Serial", Serial); return f;
}
/** The small screen, shared by the Arduino and Python versions. Dots are collected, then shown in one go. */
function screenCore(hw: Hardware, wires: () => [string, string]) {
  let ops: DrawOp[] = [], cx = 0, cy = 0, size = 1; const add = (o: DrawOp) => { if (ops.length > 600) ops = ops.slice(-300); ops.push(o); };
  const text = (s: string, x: number, y: number, on = true, z = 1) => add({ k: "text", x, y, s, size: z, on });
  return { add, text, clear: () => { ops = []; cx = cy = 0; }, show: () => hw.draw(...wires(), [...ops]), at: (x: number, y: number) => { cx = x; cy = y; }, size: (z: number) => { size = clamp(Math.round(z), 1, 8); },
    write: (s: string) => { for (const [i, line] of s.split("\n").entries()) { if (i) { cx = 0; cy += 8 * size; } let rest = line; while (rest) { const room = Math.max(1, Math.floor((128 - cx) / (6 * size))), bit = rest.slice(0, room); text(bit, cx, cy, true, size); cx += bit.length * 6 * size; rest = rest.slice(room); if (rest) { cx = 0; cy += 8 * size; } } } } };
}
function arduinoObject(hw: Hardware, cls: string, args: any[], line: number) {
  const pin = pinFinder(hw), b = hw.board;
  if (cls === "Adafruit_NeoPixel") {
    const n = clamp(Math.round(args[0] ?? 8), 1, 60), px = new Array(n).fill(0), id = pin(args[1], line, "out"); let level = 1;
    const Color = (r: number, g: number, bl: number) => ((r & 255) << 16) | ((g & 255) << 8) | (bl & 255), hsv = (h: number, s = 255, v = 255) => { const f = (o: number) => { const k = (o + (h / 65536) * 6) % 6; return Math.round(v - v * (s / 255) * Math.max(0, Math.min(k, 4 - k, 1))); }; return Color(f(5), f(3), f(1)); };
    return { begin: () => hw.mode(id, "out"), show: () => hw.pixels(id, px.map((c) => Color(((c >> 16) & 255) * level, ((c >> 8) & 255) * level, (c & 255) * level))), clear: () => { px.fill(0); }, numPixels: () => n, setBrightness: ([v]: any[]) => { level = clamp(v, 0, 255) / 255; }, Color: ([r, g, l]: any[]) => Color(r, g, l), ColorHSV: ([h, s, v]: any[]) => hsv(((h % 65536) + 65536) % 65536, s, v), gamma32: ([c]: any[]) => c, fill: ([c = 0]: any[]) => { px.fill(c); }, setPixelColor: ([i, c, g, l]: any[]) => { if (i >= 0 && i < n) px[i] = g === undefined ? c : Color(c, g, l); } };
  }
  if (!b.twoWire) throw new CodeError("This board has no two-wire bus in this lab.", line);
  const s = screenCore(hw, () => b.twoWire![0]), on = (c: any) => c !== 0;
  return { begin: () => 1, clearDisplay: () => s.clear(), display: () => s.show(), setTextSize: ([z]: any[]) => s.size(z), setTextColor: () => {}, setCursor: ([x, y]: any[]) => s.at(x, y), print: ([t = ""]: any[]) => s.write(fmtC(t)), println: ([t = ""]: any[]) => s.write(fmtC(t) + "\n"),
    drawPixel: ([x, y, c]: any[]) => s.add({ k: "dot", x, y, on: on(c) }), drawLine: ([x, y, w, h, c]: any[]) => s.add({ k: "line", x, y, w, h, on: on(c) }), drawRect: ([x, y, w, h, c]: any[]) => s.add({ k: "rect", x, y, w, h, on: on(c) }), fillRect: ([x, y, w, h, c]: any[]) => s.add({ k: "fill", x, y, w, h, on: on(c) }), drawCircle: ([x, y, r, c]: any[]) => s.add({ k: "ring", x, y, r, on: on(c) }), fillCircle: ([x, y, r, c]: any[]) => s.add({ k: "disc", x, y, r, on: on(c) }) };
}
const fmtC = (s: any) => (s && s.fl ? (+s).toFixed(2) : typeof s === "number" && !Number.isInteger(s) ? s.toFixed(2) : String(s));
const servoAt = (ms: number) => clamp(((ms - 0.5) / 2) * 180, 0, 180);

function pyModules(hw: Hardware): Record<string, any> {
  const pin = pinFinder(hw), b = hw.board;
  const wait = (scale: number): Fn => function* ([t]) { yield Math.max(0, t * scale); };
  const time = { sleep: wait(b.language === "microbit" ? 1000 : 1000), sleep_ms: wait(1), sleep_us: wait(0.001), ticks_ms: () => Math.floor(hw.now()), ticks_us: () => Math.floor(hw.now() * 1000), ticks_diff: ([x, y]: any[]) => x - y, time: () => hw.now() / 1000 };
  if (b.language === "gpiozero") {
    const out = (id: string) => ({ on: () => hw.write(id, 3.3), off: () => hw.write(id, 0) });
    const LED: Fn = ([n], _k, l) => { const id = pin(n, l, "out"); hw.mode(id, "out"); hw.write(id, 0); let on = false; return { ...out(id), on: () => { on = true; hw.write(id, 3.3); }, off: () => { on = false; hw.write(id, 0); }, toggle: () => { on = !on; hw.write(id, on ? 3.3 : 0); } }; };
    const PWMLED: Fn = ([n], _k, l) => { const id = pin(n, l, "pwm"); hw.mode(id, "out"); let v = 0; return { get value() { return v; }, set value(x: number) { if (x < 0 || x > 1) throw new CodeError("value must be between 0 and 1.", l); v = x; hw.pwm(id, x, 100); }, on: () => hw.pwm(id, 1, 100), off: () => hw.pwm(id, 0, 100) }; };
    const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const hertz = (t: any, l: number) => { if (t && t.frequency) return t.frequency; if (typeof t === "number") return t < 128 ? 440 * 2 ** ((t - 69) / 12) : t; const m = /^([A-G])(#?)(\d)$/.exec(String(t)); if (!m) throw new CodeError(`"${t}" is not a note name. Try C4 or A4.`, l); return 440 * 2 ** ((NOTE[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1) - 69) / 12); };
    return { time, "gpiozero.tones": { Tone: (([t], kw, l) => ({ frequency: kw.frequency ?? hertz(t, l) })) as Fn }, gpiozero: {
      TonalBuzzer: (([n], _k, l) => { const id = pin(n, l, "pwm"); hw.mode(id, "out"); return { play: ([t]: any[], _q: any, ln: number) => { if (t == null) return hw.tone(id, 0); const f = hertz(t, ln); if (f < 219 || f > 881) throw new CodeError("This buzzer only plays notes from A3 to A5.", ln); hw.tone(id, f); }, stop: () => hw.tone(id, 0) }; }) as Fn,
      RGBLED: (([r, g, bl], kw, l) => { const ids = [r ?? kw.red, g ?? kw.green, bl ?? kw.blue].map((n) => pin(n, l, "pwm")); ids.forEach((i) => hw.mode(i, "out")); let c = [0, 0, 0]; const set = (v: number[]) => { if (v.some((x) => x < 0 || x > 1)) throw new CodeError("Colour values must be between 0 and 1.", l); c = v; ids.forEach((i, k) => hw.pwm(i, v[k], 100)); }; set(c); return { get color() { return c; }, set color(v: number[]) { set(v); }, on: () => set([1, 1, 1]), off: () => set([0, 0, 0]) }; }) as Fn,
      MotionSensor: (([n], _k, l) => { const id = pin(n, l); hw.mode(id, "in"); return { get motion_detected() { return !!hw.digital(id); } }; }) as Fn,
      LED, OutputDevice: LED, PWMLED, PWMOutputDevice: PWMLED,
      Button: (([n], _k, l) => { const id = pin(n, l); hw.mode(id, "pullup"); return { get is_pressed() { return !hw.digital(id); } }; }) as Fn,
      AngularServo: (([n], kw, l) => { const id = pin(n, l, "pwm"), lo = kw.min_angle ?? -90, hi = kw.max_angle ?? 90; hw.mode(id, "out"); let v = lo; return { get angle() { return v; }, set angle(x: number) { v = x; const a = kw.min_pulse_width ?? 0.001, z = kw.max_pulse_width ?? 0.002; hw.servo(id, servoAt((a + ((x - lo) / (hi - lo)) * (z - a)) * 1000)); } }; }) as Fn,
      DistanceSensor: (([e, t], kw, l) => { const ec = pin(kw.echo ?? e, l), tr = pin(kw.trigger ?? t, l, "out"); hw.mode(ec, "in"); hw.mode(tr, "out"); return { get distance() { hw.write(tr, 3.3); hw.write(tr, 0); const us = hw.pulse(ec); return us ? Math.min(1, us * 0.0001715) : 1; } }; }) as Fn,
    } };
  }
  if (b.language === "microbit") {
    const m: Record<string, any> = { sleep: wait(1), running_time: () => Math.floor(hw.now()), display: { off: () => {}, on: () => {}, show: () => {}, scroll: () => {}, clear: () => {} } };
    for (const p of b.pins) if (p.num !== undefined && !p.noUse) {
      const id = p.id, chk = (need: any, l: number) => pin(id, l, need);
      m["pin" + p.num] = { PULL_UP: "pullup", PULL_DOWN: "pulldown", NO_PULL: "in", write_digital: ([v]: any[]) => { hw.mode(id, "out"); hw.write(id, v ? 3.3 : 0); }, read_digital: () => { return hw.digital(id); }, set_pull: ([v]: any[]) => hw.mode(id, v), write_analog: ([v]: any[], _k: any, l: number) => { chk("pwm", l); hw.mode(id, "out"); hw.pwm(id, clamp(v / 1023, 0, 1), 50); }, read_analog: (_a: any[], _k: any, l: number) => { chk("analog", l); return Math.round(hw.analog(id) * 1023); } };
    }
    const p0 = "P0"; return { microbit: m, time, music: { pitch: function* ([f, ms = -1]: any[]) { hw.mode(p0, "out"); hw.tone(p0, f); if (ms >= 0) { yield ms; hw.tone(p0, 0); } }, stop: () => hw.tone(p0, 0) } };
  }
  const PinC: Fn = ([n, mode, pull], kw, l) => {
    const id = pin(n, l, mode === "out" ? "out" : undefined); let v = 0; hw.mode(id, mode === "out" ? "out" : pull ?? "in"); const set = (x: any) => { v = x ? 1 : 0; hw.write(id, v ? 3.3 : 0); }; if (kw.value !== undefined) set(kw.value);
    return { __pin: id, value: ([x]: any[]) => (x === undefined ? (mode === "out" ? v : hw.digital(id)) : set(x)), on: () => set(1), off: () => set(0), high: () => set(1), low: () => set(0), toggle: () => set(!v) };
  };
  Object.assign(PinC, { OUT: "out", IN: "in", PULL_UP: "pullup", PULL_DOWN: "pulldown" });
  const I2C: Fn = (_a, kw, l) => { const f = (p: any, what: string) => { if (!p?.__pin) throw new CodeError(`Tell the bus which pin is ${what}.`, l); return p.__pin as string; }; return { wires: [f(kw.sda, "sda"), f(kw.scl, "scl")] as [string, string] }; };
  const SSD: Fn = ([w, h, bus], _k, l) => { if (!bus?.wires) throw new CodeError("The screen needs the two-wire bus you made with I2C.", l); if (w !== 128 || h !== 64) throw new CodeError("This screen is 128 dots wide and 64 tall.", l); const s = screenCore(hw, () => bus.wires), on = (c: any) => c !== 0; return { fill: ([c]: any[]) => { s.clear(); if (c) s.add({ k: "fill", x: 0, y: 0, w: 128, h: 64, on: true }); }, text: ([t, x, y, c]: any[], _q: any, ln: number) => { if (typeof t !== "string") throw new CodeError("The screen can only draw text. Wrap the number in str().", ln); s.text(t, x, y, on(c)); }, pixel: ([x, y, c]: any[]) => s.add({ k: "dot", x, y, on: on(c) }), line: ([x, y, a, b2, c]: any[]) => s.add({ k: "line", x, y, w: a, h: b2, on: on(c) }), rect: ([x, y, a, b2, c]: any[]) => s.add({ k: "rect", x, y, w: a, h: b2, on: on(c) }), fill_rect: ([x, y, a, b2, c]: any[]) => s.add({ k: "fill", x, y, w: a, h: b2, on: on(c) }), show: () => s.show() }; };
  return { time, utime: time, ssd1306: { SSD1306_I2C: SSD }, machine: {
    I2C, SoftI2C: I2C,
    Pin: PinC,
    PWM: (([p], _k, l) => { const id = pin(p.__pin ?? p, l, "pwm"); hw.mode(id, "out"); let f = 1000, d = 0; const up = () => { if (f > 60 && d > 0 && Math.abs(d - 0.5) < 0.02) hw.tone(id, f); else hw.pwm(id, d, f); if (f === 50 && d > 0) hw.servo(id, servoAt(d * 20)); }; return { freq: ([x]: any[]) => { if (x === undefined) return f; f = x; up(); }, duty_u16: ([x]: any[]) => { d = clamp(x / 65535, 0, 1); up(); }, deinit: () => hw.pwm(id, 0, f), duty_ns: ([x]: any[]) => { d = clamp((x * f) / 1e9, 0, 1); up(); } }; }) as Fn,
    ADC: (([p], _k, l) => { const id = pin(p?.__pin ?? p, l, "analog"); return { read_u16: () => Math.round(hw.analog(id) * 65535) }; }) as Fn,
    time_pulse_us: function* ([p]: any[], _k: any, l: number) { const us = hw.pulse(pin(p.__pin, l)); yield us ? us / 1000 : 60; return us || -1; },
  } };
}

export function compile(src: string, hw: Hardware) {
  const py = hw.board.language !== "arduino", P = new Parser(lex(src, py), py), prog: St[] = [];
  while (P.p.t !== "eof") {
    if (py) prog.push(...P.pyStmt());
    else { const ok = TYPES.has(P.p.v) || CLASSES.has(P.p.v) || P.p.v === "Servo"; if (!ok) throw new CodeError(P.is("}") ? "There is an extra closing curly bracket here." : `"${P.p.v}" is outside of setup and loop. Move it inside one of them.`, P.p.line); prog.push(...P.stmt()); }
  }
  const globals: Scope = new Map(), fns = new Map<string, St>(), lib: Record<string, Fn> = py ? {} : arduinoLib(hw, globals), mods = py ? pyModules(hw) : {};
  if (py) Object.assign(lib, { print: (a: any[], kw: any) => hw.print(a.map(str).join(" ") + (kw.end ?? "\n")), int: ([x]: any[]) => Math.trunc(Number(x)), float: ([x]: any[]) => Number(x), str: ([x]: any[]) => str(x), abs: ([x]: any[]) => Math.abs(x), round: ([x, n = 0]: any[]) => Math.round(x * 10 ** n) / 10 ** n, min: (a: any[]) => Math.min(...a.flat()), max: (a: any[]) => Math.max(...a.flat()), len: ([x]: any[]) => x.length, range: ([a, b, s = 1]: any[], _k: any, l: number) => { if (b === undefined) { b = a; a = 0; } if (!s) throw new CodeError("The step cannot be zero.", l); const o = []; for (let i = a; s > 0 ? i < b : i > b; i += s) o.push(i); return o; } });
  function str(x: any): string { return x === true ? "True" : x === false ? "False" : x === null || x === undefined ? "None" : typeof x === "number" && !Number.isInteger(x) ? String(+x.toFixed(6)) : String(x); }
  const isInt = (ty: string) => /int|long|byte|word|unsigned|char/.test(ty), types = new Map<any, string>();
  let ops = 0;
  const look = (sc: Scope[], n: string) => { for (let i = sc.length - 1; i >= 0; i--) if (sc[i].has(n)) return sc[i]; return null; };
  function* call(fn: any, args: any[], kw: any, line: number): Step { const r = fn(args, kw, line); return isGen(r) ? yield* r : r; }
  function* user(f: St, args: any[]): Step { if (args.length !== f.ps.length) throw new CodeError(`${f.n} needs ${f.ps.length} values.`, f.line); const s: Scope = new Map(f.ps.map((p: string, i: number) => [p, args[i]])); const r = yield* run(f.body, [globals, s]); return r?.t === "ret" ? r.v : py ? null : 0; }
  // floats in C++ are tracked so that 5 / 2 is 2, exactly like the real thing
  const isFl = (e: Ex, sc: Scope[]): boolean => e.k === "lit" ? !!e.fl : e.k === "var" ? /float|double/.test(types.get(e.n) ?? "") : e.k === "bin" ? isFl(e.a, sc) || isFl(e.b, sc) : e.k === "neg" ? isFl(e.a, sc) : e.k === "cast" ? /float|double/.test(e.ty) : e.k === "cond" ? isFl(e.a, sc) || isFl(e.b, sc) : false;
  function* ev(e: Ex, sc: Scope[]): Step {
    if (++ops % 400 === 0) yield 0.02;
    switch (e.k) {
      case "lit": return e.v;
      case "var": { const s = look(sc, e.n); if (s) return s.get(e.n); if (fns.has(e.n)) { const f = fns.get(e.n)!; return (a: any[]) => user(f, a); } if (lib[e.n]) return lib[e.n]; throw new CodeError(`"${e.n}" is not something this lab knows. Check the spelling and the capital letters.`, e.line); }
      case "list": { const o = []; for (const x of e.l) o.push(yield* ev(x, sc)); return o; }
      case "idx": { const a = yield* ev(e.a, sc), i = yield* ev(e.x, sc), v = a[i < 0 && py ? a.length + i : i]; if (v === undefined) throw new CodeError("That position does not exist in the list.", e.line); return v; }
      case "mem": { const a = yield* ev(e.a, sc); if (py && Array.isArray(a)) { if (e.n === "append") return ([v]: any[]) => { a.push(v); }; if (e.n === "pop") return () => a.pop(); if (e.n === "clear") return () => { a.length = 0; }; } if (a === null || a === undefined || !(e.n in Object(a))) throw new CodeError(`This lab does not know ".${e.n}" here.`, e.line); return a[e.n]; }
      case "call": { const f = yield* ev(e.f, sc), args = [], kw: any = {}; if (typeof f !== "function") throw new CodeError("This is not something you can call.", e.line); for (const x of e.args) { let v = yield* ev(x, sc); if (!py && e.f.k === "mem" && typeof v === "number" && isFl(x, sc)) v = v.toFixed(2); args.push(v); } for (const k in e.kw) kw[k] = yield* ev(e.kw[k], sc); return yield* call(f, args, kw, e.line); }
      case "neg": return -(yield* ev(e.a, sc)); case "not": { const v = !(yield* ev(e.a, sc)); return py ? v : +v; }
      case "cond": return (yield* ev(e.c, sc)) ? yield* ev(e.a, sc) : yield* ev(e.b, sc);
      case "cast": { const v = yield* ev(e.a, sc); return isInt(e.ty) ? Math.trunc(v) : v; }
      case "inc": { const v = yield* ev(e.a, sc); yield* assign(e.a, v + e.d, sc, e.line); return e.pre ? v + e.d : v; }
      case "bin": {
        const a = yield* ev(e.a, sc); if (e.op === "&&" || e.op === "and") return a ? (py ? yield* ev(e.b, sc) : +!!(yield* ev(e.b, sc))) : py ? a : 0; if (e.op === "||" || e.op === "or") return a ? (py ? a : 1) : py ? yield* ev(e.b, sc) : +!!(yield* ev(e.b, sc));
        const b = yield* ev(e.b, sc), t = (v: boolean) => (py ? v : +v);
        switch (e.op) {
          case "+": if (py && (typeof a === "string") !== (typeof b === "string")) throw new CodeError("You cannot add text and a number. Wrap the number in str().", e.line); return a + b; case "-": return a - b; case "*": return a * b;
          case "/": case "//": case "%": if (b === 0) throw new CodeError("You cannot divide by zero.", e.line); if (e.op === "%") return py ? ((a % b) + b) % b : a % b; if (e.op === "//") return Math.floor(a / b); return !py && !isFl(e.a, sc) && !isFl(e.b, sc) ? Math.trunc(a / b) : a / b;
          case "<": return t(a < b); case ">": return t(a > b); case "<=": return t(a <= b); case ">=": return t(a >= b); case "==": return t(a == b); case "!=": return t(a != b); case "&": return a & b; case "|": return a | b; case "<<": return a << b; case ">>": return a >> b;
        }
      }
    }
    throw new CodeError("This lab does not understand this line.", e.line);
  }
  function* assign(to: Ex, v: any, sc: Scope[], line: number): Step {
    if (to.k === "var") { const s = look(sc, to.n); if (!s && !py) throw new CodeError(`"${to.n}" was never created. Add a type in front, such as int.`, line); (s ?? sc[sc.length - 1]).set(to.n, !py && isInt(types.get(to.n) ?? "") && typeof v === "number" ? Math.trunc(v) : v); }
    else if (to.k === "mem") { const a = yield* ev(to.a, sc); if (!a || !(to.n in Object(a))) throw new CodeError(`This lab does not know ".${to.n}" here.`, line); a[to.n] = v; }
    else if (to.k === "idx") { const a = yield* ev(to.a, sc); a[yield* ev(to.x, sc)] = v; } else throw new CodeError("You cannot store a value here. Did you mean == ?", line);
  }
  function* run(l: St[], sc: Scope[]): Generator<number, Flow | undefined, void> {
    for (const s of l) {
      if (++ops % 400 === 0) yield 0.02;
      switch (s.k) {
        case "ex": yield* ev(s.e, sc); break;
        case "let": { types.set(s.n, s.ty); const v = s.e ? yield* ev(s.e, sc) : 0; sc[sc.length - 1].set(s.n, isInt(s.ty) && typeof v === "number" ? Math.trunc(v) : v); break; }
        case "set": { let v = yield* ev(s.e, sc); if (s.op) v = yield* ev({ k: "bin", op: s.op, line: s.line, a: s.to, b: { k: "lit", v, line: s.line, fl: isFl(s.e, sc) } }, sc); yield* assign(s.to, v, sc, s.line); break; }
        case "fn": fns.set(s.n, s); break;
        case "servo": { const pin = pinFinder(hw); let id: string | null = null, a = 90; const need = (ln: number) => { if (!id) throw new CodeError(`Use ${s.n}.attach with a pin number first.`, ln); return id; }; globals.set(s.n, { attach: ([p]: any[], _k: any, ln: number) => { id = pin(p, ln, "out"); hw.mode(id, "out"); hw.servo(id, a); }, write: ([x]: any[], _k: any, ln: number) => { a = clamp(x, 0, 180); hw.servo(need(ln), a); }, read: () => a, detach: () => { if (id) hw.servo(id, null); id = null; } }); break; }
        case "obj": { const args = []; for (const a of s.args) args.push(yield* ev(a, sc)); globals.set(s.n, arduinoObject(hw, s.cls, args, s.line)); break; }
        case "imp": for (const m of s.l) { if (!mods[m]) throw new CodeError(`This lab does not have a library called "${m}" for this board.`, s.line); sc[sc.length - 1].set(m, mods[m]); } break;
        case "from": { const m = mods[s.m]; if (!m) throw new CodeError(`This lab does not have a library called "${s.m}" for this board.`, s.line); for (const n of s.l[0] === "*" ? Object.keys(m) : s.l) { if (!(n in m)) throw new CodeError(`"${n}" is not supported in this lab yet.`, s.line); sc[0].set(n, m[n]); } break; }
        case "if": { const r = yield* run((yield* ev(s.c, sc)) ? s.a : s.b, sc); if (r) return r; break; }
        case "while": { let n = 0; while (yield* ev(s.c, sc)) { if (++n % 50 === 0) yield 0.05; const r = yield* run(s.body, sc); if (r?.t === "brk") break; if (r?.t === "ret") return r; if (s.step) yield* run(s.step, sc); } break; }
        case "each": for (const v of yield* ev(s.e, sc)) { sc[sc.length - 1].set(s.n, v); const r = yield* run(s.body, sc); if (r?.t === "brk") break; if (r?.t === "ret") return r; } break;
        case "ret": return new Flow("ret", s.e ? yield* ev(s.e, sc) : null);
        case "brk": return new Flow("brk"); case "cont": return new Flow("cont");
      }
    }
  }
  if (!py) for (const need of ["setup", "loop"]) if (!prog.some((s) => s.k === "fn" && s.n === need)) throw new CodeError(`Every Arduino program needs a "${need}" part.`, 1);
  return (function* (): Step { yield* run(prog, [globals]); if (!py) { yield* user(fns.get("setup")!, []); for (;;) { yield* user(fns.get("loop")!, []); yield 0.05; } } })();
}
