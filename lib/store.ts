import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { boardById } from "@/data/boards";
import { activeProject, makeProject, type Project, type ProjectStep } from "@/data/projects";
import { activeFault, breakIt, FIX } from "@/data/faults";
import { COMPS, holeById, type CompType } from "@/models/components";
import { filledHoles, strip, type Comp, type Wire } from "@/sim/circuit";
import { solderJoints } from "@/models/board";
import { keyOf, merge, type Report, type Results } from "./progress";

export type Mode = "explore" | "build" | "wire";
export type LayerKey = "silk" | "names" | "power" | "ground" | "gpio" | "analog" | "comms";
export type Bench = { comps: Comp[]; wires: Wire[] };
export type Tip = { title: string; text: string; tag?: string; live?: string } | null;
export type Shot = "chip" | "solder" | "blink" | "motor" | "carousel";
const EMPTY: Bench = { comps: [], wires: [] };

type State = {
  mode: Mode; boardId: string; view: "pick" | "work"; ready: boolean;
  layers: Record<LayerKey, boolean>; tour: boolean; tip: Tip; focus: { at: [number, number, number]; dist: number } | null; camKey: number;
  placed: Record<string, string[]>; joints: Record<string, Record<number, "good" | "cold">>; solder: boolean; drag: string | null; card: Tip; hint: string | null; autoSolder: boolean;
  benches: Record<string, Bench>; demo: Bench | null; tool: "wire" | CompType | null; value: string; flip: boolean; pending: string | null; selected: string | null;
  /** Everything the learner has finished, saved by saveResult. See lib/progress.ts. */
  results: Results;
  projectId: string | null; code: Record<string, string>; running: boolean; serial: string; error: { message: string; line: number } | null; notes: string[]; distance: number; sound: boolean;
  rec: boolean; clean: boolean; cinematic: boolean; vertical: boolean; shot: Shot | null;
  set: (p: Partial<State> | ((s: State) => Partial<State>)) => void;
};
export const useLab = create<State>()(persist((set) => ({
  mode: "explore", boardId: "uno", view: "pick", ready: false,
  layers: { silk: true, names: false, power: true, ground: true, gpio: true, analog: true, comms: true }, tour: false, tip: null, focus: null, camKey: 0,
  placed: {}, joints: {}, solder: false, drag: null, card: null, hint: null, autoSolder: false,
  benches: {}, demo: null, tool: "wire", value: "", flip: false, pending: null, selected: null,
  results: {},
  projectId: null, code: {}, running: false, serial: "", error: null, notes: [], distance: 25, sound: true,
  rec: false, clean: false, cinematic: false, vertical: false, shot: null,
  set,
}), {
  name: "robotics-lab", version: 2, skipHydration: true,
  migrate: (old, version) => (version < 2 ? fromVersion1(old as Old) : old) as State,
  storage: createJSONStorage(() => ({ // storage can be blocked, so every call is guarded
    getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    setItem: (k, v) => { try { localStorage.setItem(k, v); } catch { /* progress just will not be saved */ } },
    removeItem: (k) => { try { localStorage.removeItem(k); } catch { /* same */ } },
  })),
  partialize: (s) => ({ placed: s.placed, joints: s.joints, benches: s.benches, code: s.code, boardId: s.boardId, projectId: s.projectId, results: s.results }) as State,
}));
const get = useLab.getState, set = (p: Parameters<State["set"]>[0]) => get().set(p);

export const board = () => boardById(get().boardId);

// ---------- progress ----------
/** Saves one finished (or tried) activity. Keeps the best score and counts every try. */
export function saveResult(r: Report) { const k = keyOf(r.kind, r.id); set((s) => ({ results: { ...s.results, [k]: merge(s.results[k], r, Date.now()) } })); }
/** Like saveResult, for things that are simply done or not, such as exploring a board. Saves nothing new on a repeat visit. */
export function markDone(kind: string, id: string, boardId?: string) { const r = get().results[keyOf(kind, id)]; if (!r?.done || (boardId && !r.boards.includes(boardId))) saveResult({ kind, id, board: boardId }); }
export const resetProgress = () => set({ results: {} });
/** Version 1 kept quiz scores and solved puzzles in their own lists. Carry them, and finished boards, into the results. */
type Old = Partial<State> & { scores?: Record<string, number>; fixed?: Record<string, true> };
function fromVersion1(old: Old) {
  const { scores = {}, fixed = {}, ...rest } = old, rs: Results = {}, now = Date.now(), add = (r: Report) => { rs[keyOf(r.kind, r.id)] = merge(rs[keyOf(r.kind, r.id)], r, now); };
  // A quiz only appears once the wiring is done, so a score also means the project was wired.
  for (const [id, n] of Object.entries(scores)) { add({ kind: "wire", id }); add({ kind: "quiz", id, score: n, outOf: 3 }); }
  for (const id of Object.keys(fixed)) add({ kind: "fix", id });
  for (const [id, parts] of Object.entries(old.placed ?? {})) {
    const b = boardById(id), joints = Object.values(old.joints?.[id] ?? {});
    if (b.id === id && b.parts.every((p) => parts.includes(p.id)) && joints.filter((j) => j === "good").length === solderJoints(b).length) add({ kind: "build", id });
  }
  return { ...rest, results: rs };
}
/** Every project keeps its own breadboard, and so does free tinkering. */
export const SHARED = "shared";
export const slot = (boardId: string, id: string | null) => { const b = boardById(boardId); return id === SHARED || (id && (activeProject(b, id) || activeFault(b, id))) ? id : null; };
const benchKey = (s: State) => { const k = slot(s.boardId, s.projectId); return k ? `${s.boardId}/${k}` : s.boardId; };
const saved = (s: State) => s.benches[benchKey(s)] ?? EMPTY;
export const benchOf = (s: State) => s.demo ?? saved(s);
export const uid = () => Math.random().toString(36).slice(2, 9);
const saveBench = (f: (b: Bench) => Bench) => set((s) => ({ benches: { ...s.benches, [benchKey(s)]: f(saved(s)) } }));

export function go(p: { mode?: Mode; boardId?: string; view?: "pick" | "work" }) {
  set((s) => ({ ...p, solder: false, tour: false, tip: null, focus: null, card: null, hint: null, drag: null, running: false, pending: null, selected: null, serial: "", error: null, notes: [], demo: null, autoSolder: false, camKey: s.camKey + 1, projectId: p.boardId && p.boardId !== s.boardId ? null : s.projectId }));
}
// ---------- wiring ----------
export function occupied(b: Bench) { return new Set([...b.comps.flatMap(filledHoles), ...b.wires.flatMap((w) => [w.a, w.b])]); }
export function canPlace(b: Bench, c: Pick<Comp, "type" | "hole" | "flip">) {
  const row = c.hole[0]; if (row === "T" || row === "B") return false; if (COMPS[c.type].cross && row !== "e") return false; if (COMPS[c.type].dip && row !== "g") return false;
  const o = occupied(b); return filledHoles(c).every((h) => holeById.has(h) && !o.has(h));
}
export function addComp(type: CompType, value: string, hole: string, flip = false) {
  const b = saved(get()); if (!canPlace(b, { type, hole, flip })) return false;
  saveBench((x) => ({ ...x, comps: [...x.comps, { id: uid(), type, value, hole, flip, state: ["button", "motion", "switch"].includes(type) ? 0 : 0.5, state2: 0.5 }] })); return true;
}
export function addWire(a: string, b: string, color?: string) {
  const cur = saved(get()), o = occupied(cur); if (a === b || (!a.startsWith("pin:") && o.has(a)) || (!b.startsWith("pin:") && o.has(b))) return false;
  const pal = ["#ff4d8d", "#ffd23f", "#4fd18b", "#58a6ff", "#ff8a3d", "#c58bff"], bd = board(), n = strip(a, bd) + strip(b, bd);
  saveBench((x) => ({ ...x, wires: [...x.wires, { id: uid(), a, b, color: color ?? (/net:GND|T-|B-/.test(n) ? "#3a3a46" : /net:5V|net:3V3|T\+|B\+/.test(n) ? "#ff4d5e" : pal[x.wires.length % pal.length]) }] })); return true;
}
export const remove = (id: string) => { saveBench((b) => ({ comps: b.comps.filter((c) => c.id !== id), wires: b.wires.filter((w) => w.id !== id) })); set({ selected: null }); };
export const patchComp = (id: string, p: Partial<Comp>) => { if (get().demo) return; saveBench((b) => ({ ...b, comps: b.comps.map((c) => (c.id === id ? { ...c, ...p } : c)) })); };
export const clearBench = () => { saveBench(() => EMPTY); set({ running: false, selected: null, pending: null }); };

export const stepDone = (st: ProjectStep, b: Bench): boolean => {
  const bd = board();
  if (st.kind === "part") return b.comps.some((c) => c.type === st.type && c.hole === st.hole && c.value === st.value && (!c.flip || ["resistor", "photo", "button", "pot", "digit"].includes(c.type)));
  const k = (x: string, y: string) => [strip(x, bd), strip(y, bd)].sort().join("|"); return b.wires.some((w) => k(w.a, w.b) === k(st.a, st.b));
};
/** Adds one guided step. Moves anything that is in the way. */
export function doStep(st: ProjectStep) {
  const need = new Set(st.kind === "part" ? filledHoles({ type: st.type, hole: st.hole }) : [st.a, st.b].filter((h) => !h.startsWith("pin:")));
  saveBench((b) => ({ comps: b.comps.filter((c) => !filledHoles(c).some((h) => need.has(h))), wires: b.wires.filter((w) => !need.has(w.a) && !need.has(w.b)) }));
  if (st.kind === "part") addComp(st.type, st.value, st.hole); else addWire(st.a, st.b, st.color);
}
export const codeKey = (b: string, p: string | null) => `${b}/${p ?? "free"}`;
export function openProject(id: string | null) { set({ projectId: id, running: false, error: null, serial: "", notes: [], pending: null, selected: null, tool: "wire" }); }
export function demoBench(p: Project): Bench {
  return { comps: p.steps.flatMap((s, i) => (s.kind === "part" ? [{ id: "d" + i, type: s.type, value: s.value, hole: s.hole, state: 0.5 }] : [])), wires: p.steps.flatMap((s, i) => (s.kind === "wire" ? [{ id: "d" + i, a: s.a, b: s.b, color: s.color }] : [])) };
}
// ---------- recording ----------
let timer: ReturnType<typeof setTimeout> | undefined;
export function playShot(shot: Shot) {
  clearTimeout(timer); const s = get(), bd = board(); let boardId = s.boardId;
  if (shot === "motor" && bd.id === "microbit") boardId = "uno";
  const mode: Mode = shot === "chip" || shot === "solder" ? "build" : shot === "carousel" ? s.mode : "wire";
  go({ mode, boardId, view: shot === "carousel" ? "pick" : "work" });
  if (shot === "blink" || shot === "motor") set({ demo: demoBench(makeProject(boardById(boardId), shot)), running: true });
  set({ shot, rec: true, cinematic: false }); timer = setTimeout(stopShot, 3400);
}
export function stopShot() { clearTimeout(timer); set((s) => ({ shot: null, demo: null, running: false, camKey: s.camKey + 1 })); }
// ---------- broken circuits ----------
/** Lays out a puzzle. Keeps the learner's progress unless they ask to start again. */
export function setUpFault(again = false) {
  const s = get(), f = activeFault(boardById(s.boardId), s.projectId); if (!f) return; const key = `${s.boardId}/${FIX}${f.id}`; if (s.benches[key] && !again) return;
  const x = breakIt(f, boardById(s.boardId)); set((o) => ({ running: false, error: null, notes: [], selected: null, benches: { ...o.benches, [key]: { comps: x.comps, wires: x.wires } }, code: { ...o.code, [key]: x.code } }));
}
/** Opens a circuit that came in a link, on a breadboard of its own. */
export function openShared(boardId: string, bench: Bench, code: string) { const key = `${boardId}/${SHARED}`; set((s) => ({ boardId, projectId: SHARED, benches: { ...s.benches, [key]: bench }, code: { ...s.code, [key]: code } })); }
