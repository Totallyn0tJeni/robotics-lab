// Packs a circuit into a link and safely unpacks it again. Nothing is uploaded: the circuit travels inside the address.
import { boards } from "@/data/boards";
import { COMPS, holeById, type CompType } from "@/models/components";
import type { BoardDef } from "@/models/types";
import { filledHoles, type Comp, type Wire } from "@/sim/circuit";

type Bench = { comps: Comp[]; wires: Wire[] };
export type Shared = { board: BoardDef; bench: Bench; code: string };
const TYPES = Object.keys(COMPS), MAX = 60000;
const b64 = (u: Uint8Array) => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function pump(data: Uint8Array, t: CompressionStream | DecompressionStream) {
  const r = new Blob([data as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader(), out: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX) { await r.cancel(); throw new Error("too big"); } out.push(value); }
  const all = new Uint8Array(n); let i = 0; for (const p of out) { all.set(p, i); i += p.length; } return all;
}
export async function pack(board: string, bench: Bench, code: string) {
  const data = { v: 1, b: board, c: bench.comps.map((k) => [k.type, k.value, k.hole, k.flip ? 1 : 0, +k.state.toFixed(2), +(k.state2 ?? 0.5).toFixed(2)]), w: bench.wires.map((w) => [w.a, w.b, w.color]), s: code };
  return b64(await pump(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream("deflate-raw")));
}
/** Links can come from anyone, so every value is checked and anything odd is dropped. */
export function clean(d: any): Shared | null {
  const board = boards.find((b) => b.id === d?.b); if (!board || d.v !== 1 || !Array.isArray(d.c) || !Array.isArray(d.w)) return null;
  const used = new Set<string>(), comps: Comp[] = [], wires: Wire[] = [], part = (n: unknown) => (typeof n === "number" && n >= 0 && n <= 1 ? n : 0.5);
  for (const k of d.c.slice(0, 60)) {
    if (!Array.isArray(k) || !TYPES.includes(k[0]) || typeof k[2] !== "string" || !/^[a-j]\d{1,2}$/.test(k[2])) continue;
    const type = k[0] as CompType, info = COMPS[type], value = info.variants ? (info.variants.some((v) => v.v === k[1]) ? k[1] : info.def!) : "", c: Comp = { id: "s" + comps.length, type, value, hole: k[2], flip: k[3] === 1, state: type === "button" ? 0 : part(k[4]), state2: part(k[5]) };
    if ((info.cross && c.hole[0] !== "e") || (info.dip && c.hole[0] !== "g")) continue;
    const h = filledHoles(c); if (h.some((x) => !holeById.has(x) || used.has(x))) continue; h.forEach((x) => used.add(x)); comps.push(c);
  }
  const end = (t: unknown): t is string => typeof t === "string" && (t.startsWith("pin:") ? board.pins.some((p) => p.id === t.slice(4)) : holeById.has(t) && !used.has(t));
  for (const w of d.w.slice(0, 120)) { if (!Array.isArray(w) || !end(w[0]) || !end(w[1]) || w[0] === w[1]) continue; for (const t of [w[0], w[1]]) if (!t.startsWith("pin:")) used.add(t); wires.push({ id: "sw" + wires.length, a: w[0], b: w[1], color: /^#[0-9a-f]{6}$/i.test(w[2]) ? w[2] : "#ff4d8d" }); }
  return { board, bench: { comps, wires }, code: typeof d.s === "string" ? d.s.slice(0, 8000) : "" };
}
export async function unpack(text: string): Promise<Shared | null> {
  try { if (text.length > 20000) return null; return clean(JSON.parse(new TextDecoder().decode(await pump(un64(text), new DecompressionStream("deflate-raw"))))); } catch { return null; }
}
