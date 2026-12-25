"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { boards } from "@/data/boards";
import { activeProject, makeProject, PROJECTS, whyNot } from "@/data/projects";
import { solderJoints, solderSide } from "@/models/board";
import { COMPS, LED_COLOR, type CompType } from "@/models/components";
import { buildPart } from "@/models/parts";
import { buildComp } from "@/models/components";
import type { BoardDef } from "@/models/types";
import { benchOf, clearBench, codeKey, doStep, go, markDone, openProject, patchComp, playShot, remove, setUpFault, slot, stepDone, stopShot, useLab, type LayerKey, type Shot } from "@/lib/store";
import { degrees, inspect } from "@/sim/circuit";
import { Fixer, Puzzles, Quiz, Share, SharedNote } from "./Learn";
import { activeFault } from "@/data/faults";
import { Heart, Spark } from "../Icons";
import Thumb from "../Thumb";
import { placePart, pointer } from "./BuildScene";
import { press, runCode, stopCode } from "./WireScene";

const set = useLab.setState;
export { Heart, Spark };

export function Tooltip() {
  const tip = useLab((s) => s.tip), ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const f = (e: PointerEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; const d = ref.current; if (useLab.getState().tip && !(e.target as Element).closest?.("canvas")) set({ tip: null }); if (d) { const w = d.offsetWidth || 260, h = d.offsetHeight || 100; d.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, e.clientX + 18))}px, ${e.clientY + 20 + h > innerHeight ? e.clientY - h - 16 : e.clientY + 20}px)`; } }; window.addEventListener("pointermove", f); window.addEventListener("pointerdown", f); return () => { window.removeEventListener("pointermove", f); window.removeEventListener("pointerdown", f); }; }, []);
  return (<div ref={ref} role="status" className={`pointer-events-none fixed left-0 top-0 z-50 w-[270px] rounded-xl border border-line bg-[#1c122c] p-3 shadow-2xl ${tip ? "" : "invisible"}`}>
    {tip && <><p className="flex items-baseline justify-between gap-2"><b className="text-[15px] font-semibold">{tip.title}</b><span className="text-[11px] text-rose">{tip.tag}</span></p><p className="mt-1 text-[13px] leading-snug text-[#dccfe6]">{tip.text}</p>{tip.live && <p className="mt-2 border-t border-line/70 pt-1.5 font-mono text-[12.5px] text-[#8ff0b4]">{tip.live}</p>}</>}
  </div>);
}

export function PickPanel({ b }: { b: BoardDef }) {
  const mode = useLab((s) => s.mode), i = boards.indexOf(b), move = (d: number) => set({ boardId: boards[(i + d + boards.length) % boards.length].id });
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  return (<div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-3 pb-5">
    <div className="panel w-full max-w-[380px] px-5 py-4 text-center">
      <p className="text-[12px] font-medium text-rose">{b.type}</p><h2 className="text-[26px] leading-tight">{b.name}</h2><p className="small mt-1">{b.blurb}</p>
      <div className="mt-3 flex justify-center gap-2"><button className="pill !px-3" aria-label="Previous board" onClick={() => move(-1)}>←</button><button className="pill-pink" onClick={() => go({ view: "work" })}>{mode === "explore" ? "Explore this board" : mode === "build" ? "Build this board" : "Wire this board"}</button><button className="pill !px-3" aria-label="Next board" onClick={() => move(1)}>→</button></div>
    </div>
    <div className="flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1">{boards.map((x) => <button key={x.id} aria-pressed={x === b} onClick={() => set({ boardId: x.id })} className={`chip shrink-0 ${x === b ? "border-pink bg-pink text-white" : "border-line bg-plum/90 text-mauve hover:text-paper"}`}>{x.short}</button>)}</div>
  </div>);
}

const LAYERS: [LayerKey, string, string][] = [["silk", "Printed labels", "#f4f1ec"], ["names", "Pin names", "#f4f1ec"], ["power", "Power", "#ff4d5e"], ["ground", "Ground", "#0c0a10"], ["gpio", "General pins", "#ff6fae"], ["analog", "Analog", "#b26bff"], ["comms", "Data buses", "#4b8dff"]];
export function ExplorePanel({ b }: { b: BoardDef }) {
  const layers = useLab((s) => s.layers), tour = useLab((s) => s.tour), looked = useLab((s) => !!s.tip), [open, setOpen] = useState(false), general = b.pins.filter((p) => p.layers.includes("gpio")).length;
  useEffect(() => { setOpen(innerWidth > 1000); }, []);
  useEffect(() => { if (looked && !useLab.getState().rec) markDone("explore", b.id, b.id); }, [looked, b.id]); // reading one pin or part counts as exploring the board
  const rows = [["Main chip", b.chip], ["Speed", b.clock], ["Pin voltage", `${b.volts} volts`], ["Digital", b.digital], ["Analog", b.analog], ["Good for", b.goodFor]];
  return (<>
    <div className="absolute right-3 top-[60px] flex flex-col items-end gap-2 sm:right-5">
      <div className="flex gap-2"><button className="pill" onClick={() => set((s) => ({ focus: null, camKey: s.camKey + 1 }))}>Reset view</button><button className={open ? "pill-pink" : "pill"} aria-expanded={open} onClick={() => setOpen(!open)}>Board facts</button></div>
      {open && <div className="panel pop w-[270px] p-4"><h2 className="text-[22px] leading-tight">{b.name}</h2><dl className="mt-2 space-y-1.5">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[82px_1fr] gap-2 text-[13px] leading-snug"><dt className="text-mauve">{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="small mt-3 border-t border-line/70 pt-3">{b.type === "Single-board computer" ? "This is a whole computer. It runs an operating system and many programs at once. An Arduino runs one program, over and over." : "This is a microcontroller: one small chip that runs one program, over and over. A Raspberry Pi 4 is a whole computer with an operating system."}</p></div>}
    </div>
    <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-3 pb-4">
      {tour && <div className="panel pop max-w-[460px] p-4 text-center"><h2 className="text-[20px]">General-purpose pins</h2><p className="small mt-1">The {general} glowing pins are yours to control. Your code can switch each one on or off, or listen to it. That is how a program touches the real world.</p></div>}
      <div className="panel flex max-w-full items-center gap-1.5 overflow-x-auto p-2">
        <button className={`${tour ? "pill-pink" : "pill"} shrink-0`} aria-pressed={tour} onClick={() => set({ tour: !tour })}>Show general pins</button>
        {LAYERS.map(([k, n, c]) => <button key={k} aria-pressed={layers[k]} onClick={() => set({ layers: { ...layers, [k]: !layers[k] } })} className={`chip shrink-0 ${layers[k] ? "border-line bg-[#33224a] text-paper" : "border-transparent text-mauve/70"}`}><i className="h-2.5 w-2.5 rounded-full ring-1 ring-white/40" style={{ background: c, opacity: layers[k] ? 1 : 0.35 }} />{n}</button>)}
      </div>
      <p className="hidden text-[12px] text-mauve sm:block">Drag to orbit. Scroll to zoom. Hover any pin or part. Double-click to get close.</p>
    </div>
  </>);
}

export function BuildPanel({ b }: { b: BoardDef }) {
  const placed = useLab((s) => s.placed[b.id]) ?? [], joints = useLab((s) => s.joints[b.id]) ?? {}, solder = useLab((s) => s.solder), drag = useLab((s) => s.drag), card = useLab((s) => s.card), hint = useLab((s) => s.hint), auto = useLab((s) => s.autoSolder);
  const total = useMemo(() => solderJoints(b).length, [b]), good = Object.values(joints).filter((v) => v === "good").length, left = b.parts.filter((p) => !placed.includes(p.id)), all = left.length === 0, done = all && good === total;
  useEffect(() => { if (done) markDone("build", b.id, b.id); }, [done, b.id]);
  const restart = () => set((s) => ({ placed: { ...s.placed, [b.id]: [] }, joints: { ...s.joints, [b.id]: {} }, solder: false, autoSolder: false, card: null, hint: null, camKey: s.camKey + 1 }));
  return (<>
    <aside className="panel absolute inset-x-2 bottom-2 flex max-h-[34vh] flex-col p-3 md:inset-x-auto md:bottom-auto md:right-5 md:top-[60px] md:max-h-[calc(100%-80px)] md:w-[276px] md:p-4">
      {!solder && !done && <><div className="flex items-baseline justify-between"><h2 className="text-[22px]">Parts tray</h2><span className="text-[13px] text-mauve">{placed.length} of {b.parts.length}</span></div>
        <p className="small hidden md:block">{all ? "Every part is in place." : "Drag a part onto the board. It snaps in when you find its spot."}</p>
        <div className="scroll mt-2 flex gap-2 overflow-x-auto md:grid md:grid-cols-2 md:overflow-y-auto md:overflow-x-hidden md:pr-1">
          {left.map((p) => <button key={p.id} style={{ touchAction: "pan-x" }} aria-label={`${p.name}. Drag onto the board, or press Enter to place it.`}
            onPointerDown={(e) => { if (e.button) return; (e.target as Element).releasePointerCapture?.(e.pointerId); pointer.x = e.clientX; pointer.y = e.clientY; set({ drag: p.id, hint: null, card: null }); }} onKeyDown={(e) => { if (e.key === "Enter") placePart(b, p.id); }}
            className={`w-[104px] shrink-0 cursor-grab select-none rounded-xl border border-line/80 bg-[#271a3b] p-2 text-center transition-colors hover:border-rose md:w-auto ${drag === p.id ? "opacity-30" : ""}`}><Thumb id={b.id + p.id} make={() => buildPart(p)} className="mx-auto w-full max-w-[96px]" /><span className="mt-1 block text-[12px] leading-tight">{p.name}</span></button>)}
        </div>
        {all && <button className="pill-pink mt-3" onClick={() => set((s) => ({ solder: true, card: null, hint: null, camKey: s.camKey + 1 }))}>Pick up the soldering iron</button>}</>}
      {solder && <><h2 className="text-[22px]">Solder time</h2><p className="small mt-1">{solderSide(b) === "bottom" ? "The board is flipped over, because these legs are soldered from below. " : ""}Hold the iron on a pink ring until the metal flows into a shiny cone. Let go too early and you get a dull, cold joint.</p>
        <p className="mt-3 text-[15px] font-semibold">{good} of {total} joints soldered</p><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#33224a]"><div className="h-full rounded-full bg-pink transition-[width]" style={{ width: `${(good / total) * 100}%` }} /></div>
        <p className="small mt-3 hidden md:block">Tip: keep holding and slide to the next ring to do a whole row.</p>
        <div className="mt-3 flex flex-wrap gap-2"><button className="pill" disabled={auto} onClick={() => set({ autoSolder: true })}>Finish the rest for me</button><button className="pill" onClick={() => set((s) => ({ solder: false, autoSolder: false, camKey: s.camKey + 1 }))}>Put the iron down</button></div></>}
      {done && !solder && <><h2 className="text-[22px]">All built!</h2><p className="small mt-1">{b.parts.length} parts, {total} joints, one working board. Now give it something to do.</p><div className="mt-3 flex flex-wrap gap-2"><button className="pill-pink" onClick={() => go({ mode: "wire", view: "work" })}>Wire it up</button><button className="pill" onClick={restart}>Build it again</button></div></>}
      {!done && placed.length > 0 && !solder && <button className="mt-3 self-start text-[12px] text-mauve underline underline-offset-2 hover:text-paper" onClick={restart}>Start over</button>}
    </aside>
    {(card || hint) && <div key={(card?.title ?? "") + hint} className="panel pop pointer-events-none absolute left-3 top-[104px] w-[260px] p-4 md:left-5" role="status">{hint ? <p className="text-[14px] leading-snug">{hint}</p> : <><h2 className="flex items-center gap-1.5 text-[20px] leading-tight">{card!.title}<Spark /></h2><p className="small mt-1">{card!.text}</p></>}</div>}
  </>);
}

const PARTS = Object.keys(COMPS) as CompType[], GROUPS = ["Lights and displays", "Controls", "Sensors", "Movement and sound", "Building blocks"] as const;
const SLIDE: Partial<Record<CompType, string>> = { pot: "Turn the dial", photo: "Room light", sonar: "Distance to your hand", temp: "Room temperature", joystick: "Joystick, left to right" };
export function WirePanel({ b }: { b: BoardDef }) {
  const s = useLab(), bench = benchOf(s), project = useMemo(() => activeProject(b, s.projectId), [b, s.projectId]), [tab, setTab] = useState<"parts" | "code">("parts"), [pick, setPick] = useState<"projects" | "puzzles" | null>(null), fault = activeFault(b, s.projectId);
  useEffect(() => { setUpFault(); }, [b.id, s.projectId]);
  const key = codeKey(b.id, slot(b.id, s.projectId)), code = s.code[key] ?? project?.code ?? makeProject(b, "blink").code, warns = useMemo(() => inspect({ board: b, ...bench }), [b, bench.comps, bench.wires]); // eslint-disable-line react-hooks/exhaustive-deps
  const steps = project?.steps ?? [], flags = steps.map((t) => stepDone(t, bench)), next = flags.indexOf(false), sel = bench.comps.find((c) => c.id === s.selected), selWire = bench.wires.find((w) => w.id === s.selected), info = s.tool && s.tool !== "wire" ? COMPS[s.tool] : null;
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("textarea,input")) return; if (e.key === "Escape") set({ pending: null, tool: "wire", selected: null }); if ((e.key === "Delete" || e.key === "Backspace") && useLab.getState().selected) remove(useLab.getState().selected!); if (e.key.toLowerCase() === "f" && useLab.getState().tool !== "wire") set((x) => ({ flip: !x.flip })); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const wired = !!project && !s.demo && steps.length > 0 && next < 0;
  useEffect(() => { if (wired) markDone("wire", project!.id, b.id); }, [wired, project?.id, b.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const lines = code.split("\n").length, gutter = useRef<HTMLPreElement>(null);
  return (<>
    <div className="absolute inset-x-2 bottom-[calc(43vh+12px)] flex gap-2 lg:hidden"><button className={tab === "parts" ? "pill-pink" : "pill"} onClick={() => setTab("parts")}>Wiring</button><button className={tab === "code" ? "pill-pink" : "pill"} onClick={() => setTab("code")}>Code</button></div>
    <aside className={`panel scroll absolute inset-x-2 bottom-2 h-[43vh] overflow-y-auto p-3 lg:inset-x-auto lg:bottom-5 lg:left-5 lg:top-[104px] lg:h-auto lg:w-[288px] lg:p-4 ${tab === "code" ? "max-lg:hidden" : ""}`}>
      <div className="grid grid-cols-2 gap-2">{(["projects", "puzzles"] as const).map((k) => <button key={k} className={`${pick === k || (!pick && k === "projects" && !fault) || (!pick && k === "puzzles" && fault) ? "pill-pink" : "pill"} !px-2`} aria-expanded={pick === k} onClick={() => setPick(pick === k ? null : k)}>{pick === k ? "Close" : k === "projects" ? "Projects" : "Fix-it puzzles"}</button>)}</div>
      {pick === "puzzles" && <Puzzles b={b} onPick={() => setPick(null)} />}
      {pick === "projects" && <div className="mt-2 space-y-1">{PROJECTS.map((p) => { const no = whyNot(b, p.id); return <button key={p.id} disabled={!!no} onClick={() => { openProject(p.id); setPick(null); }} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[#33224a] disabled:hover:bg-transparent"><span className={`block text-[14px] font-medium ${no ? "text-mauve" : ""}`}>{p.title}</span><span className="block text-[12px] leading-snug text-mauve">{no ?? p.idea}{!no && s.results["quiz:" + p.id]?.best !== undefined && <span className="ml-1 text-rose">Quiz: {s.results["quiz:" + p.id]!.best} of 3</span>}</span></button>; })}{(project || fault) && <button className="px-3 py-2 text-[13px] text-mauve underline" onClick={() => { openProject(null); setPick(null); }}>Leave the project and tinker freely</button>}</div>}
      {project && !pick && <section className="mt-3"><h2 className="text-[21px] leading-tight">{project.title}</h2>
        <ol className="mt-2 space-y-1">{steps.map((t, i) => <li key={i} className={`flex gap-2 text-[13px] leading-snug ${i === next ? "rounded-lg bg-[#33224a] p-2" : flags[i] ? "text-mauve" : "text-mauve/70"}`}><span className={`mt-[1px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[11px] ${flags[i] ? "bg-pink text-white" : "border border-line"}`} aria-hidden>{flags[i] ? "✓" : i + 1}</span><span>{i === next || !flags[i] ? t.text : t.text.split(". ")[0].replace(/\.$/, "") + "."}</span></li>)}</ol>
        {next >= 0 ? <div className="mt-3 flex flex-wrap gap-2"><button className="pill" onClick={() => doStep(steps[next])}>Place it for me</button><button className="pill" onClick={() => steps.forEach((t, i) => { if (!flags[i]) doStep(t); })}>Wire it all</button></div> : <div className="mt-3 rounded-lg bg-[#33224a] p-3 text-[13px] leading-snug"><p className="font-medium">Wiring done. {project.tryIt}</p><p className="mt-1.5 text-mauve">{project.learn}</p></div>}
        {next < 0 && <Quiz key={project.id} id={project.id} />}
      </section>}
      {fault && !pick && <Fixer key={b.id + fault.id} b={b} f={fault} code={code} />}
      {!pick && <SharedNote />}
      {!fault && warns.map((w) => <p key={w.id} role="alert" className={`mt-3 rounded-lg p-3 text-[13px] leading-snug ${w.level === "stop" ? "bg-[#6b1730] text-white" : "bg-[#4d3a16] text-[#ffeec7]"}`}>{w.text}</p>)}
      {!fault && [...s.notes].map((n) => <p key={n} className="mt-3 rounded-lg bg-[#4d3a16] p-3 text-[13px] leading-snug text-[#ffeec7]">{n}</p>)}
      {s.hint && <p role="status" className="mt-3 rounded-lg bg-[#33224a] p-3 text-[13px] leading-snug">{s.hint}</p>}
      {(sel || selWire) && <section className="mt-3 rounded-lg border border-line p-3"><p className="text-[14px] font-medium">{sel ? COMPS[sel.type].name : "Wire"}</p>
        {sel && COMPS[sel.type].variants && <div className="mt-2 flex flex-wrap gap-1">{COMPS[sel.type].variants!.map((v) => <button key={v.v} onClick={() => patchComp(sel.id, { value: v.v })} className={`chip ${sel.value === v.v ? "border-pink bg-pink text-white" : "border-line"}`}>{v.name}</button>)}</div>}
        <div className="mt-2 flex gap-2">{sel && !COMPS[sel.type].cross && !COMPS[sel.type].dip && <button className="pill" onClick={() => patchComp(sel.id, { flip: !sel.flip })}>Flip</button>}<button className="pill" onClick={() => remove(s.selected!)}>Remove</button></div></section>}
      {bench.comps.map((c) => {
        const hold = (label: string, on: () => void, off: () => void) => <button className="pill w-full select-none active:bg-pink" onPointerDown={on} onPointerUp={off} onPointerLeave={off} onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) on(); }} onKeyUp={off}>{label}</button>;
        if (c.type === "button") return <section key={c.id} className="mt-3">{hold("Hold to press the button", () => press(c.id, true), () => press(c.id, false))}</section>;
        if (c.type === "motion") return <section key={c.id} className="mt-3">{hold("Hold to wave at the sensor", () => patchComp(c.id, { state: 1 }), () => c.state > 0.5 && patchComp(c.id, { state: 0 }))}</section>;
        if (c.type === "switch") return <section key={c.id} className="mt-3"><button className="pill w-full" aria-pressed={c.state > 0.5} onClick={() => patchComp(c.id, { state: c.state > 0.5 ? 0 : 1 })}>Slide the switch {c.state > 0.5 ? "left" : "right"}</button></section>;
        const name = SLIDE[c.type]; if (!name) return null;
        const far = c.type === "sonar", shown = far ? `${s.distance} centimetres` : c.type === "temp" ? `${Math.round(degrees(c.state))} degrees Celsius` : `${Math.round(c.state * 100)}%`;
        const slide = (label: string, value: string, v: number, max: number, f: (n: number) => void) => <label className="block text-[13px]"><span className="flex justify-between"><span>{label}</span><span className="text-mauve">{value}</span></span><input type="range" min={far ? 2 : 0} max={max} value={v} onChange={(e) => f(+e.target.value)} /></label>;
        return <section key={c.id} className="mt-3">{far ? slide(name, shown, s.distance, 200, (n) => set({ distance: n })) : slide(name, shown, Math.round(c.state * 100), 100, (n) => patchComp(c.id, { state: n / 100 }))}
          {c.type === "joystick" && <>{slide("Joystick, down to up", `${Math.round((c.state2 ?? 0.5) * 100)}%`, Math.round((c.state2 ?? 0.5) * 100), 100, (n) => patchComp(c.id, { state2: n / 100 }))}<div className="flex gap-2">{hold("Hold to press down", () => patchComp(c.id, { press: true }), () => c.press && patchComp(c.id, { press: false }))}<button className="pill shrink-0 whitespace-nowrap" onClick={() => patchComp(c.id, { state: 0.5, state2: 0.5 })}>Let go</button></div></>}</section>;
      })}
      <section className="mt-4 border-t border-line/70 pt-3"><div className="flex items-baseline justify-between"><h2 className="text-[19px]">Parts</h2><button className="text-[12px] text-mauve underline underline-offset-2 hover:text-paper" onClick={clearBench}>Clear the breadboard</button></div>
        <Share key={key} b={b} code={code} />
        <button className={`${s.tool === "wire" ? "pill-pink" : "pill"} mt-2 w-full`} aria-pressed={s.tool === "wire"} onClick={() => set({ tool: "wire", hint: null })}>{s.pending ? "Now click where it ends" : "Draw a wire"}</button>
        {info && <div className="pop mt-2 rounded-xl border border-pink/60 p-3 text-[13px] leading-snug"><p className="text-[#dccfe6]">{info.what} Click a hole to place it.</p>{info.variants && <div className="mt-2 flex flex-wrap gap-1">{info.variants.map((v) => <button key={v.v} onClick={() => set({ value: v.v })} className={`chip ${s.value === v.v ? "border-pink bg-[#4a2140]" : "border-line"}`}>{s.tool === "led" && <i className="h-2.5 w-2.5 rounded-full" style={{ background: LED_COLOR[v.v] }} />}{v.name}</button>)}</div>}{!info.dip && !info.cross && <button className="pill mt-2" onClick={() => set({ flip: !s.flip })}>Flip direction</button>}</div>}
        {GROUPS.map((g) => <div key={g} className="mt-3"><h3 className="font-body text-[12px] font-medium text-mauve">{g}</h3><div className="mt-1.5 grid grid-cols-3 gap-1.5">{PARTS.filter((t) => COMPS[t].group === g).map((t) => <button key={t} aria-pressed={s.tool === t} onClick={() => set({ tool: s.tool === t ? "wire" : t, value: COMPS[t].def ?? "", flip: false, pending: null, hint: null, selected: null })} className={`rounded-lg border p-1.5 text-center text-[11.5px] leading-tight transition-colors ${s.tool === t ? "border-pink bg-pink text-white" : "border-line/80 bg-[#271a3b] hover:border-rose"}`}><Thumb id={"c-" + t} make={() => buildComp(t, COMPS[t].def ?? "")} dir={[0.45, 0.6, 1.1]} className="mx-auto w-full max-w-[72px]" />{COMPS[t].name}</button>)}</div></div>)}
      </section>
    </aside>
    <aside className={`panel absolute inset-x-2 bottom-2 flex h-[43vh] flex-col p-3 lg:inset-x-auto lg:bottom-5 lg:right-5 lg:top-[60px] lg:h-auto lg:w-[368px] lg:p-4 ${tab === "parts" ? "max-lg:hidden" : ""}`}>
      <div className="flex items-center justify-between gap-2"><h2 className="text-[21px]">{b.language === "arduino" ? "Arduino code" : b.language === "gpiozero" ? "Python code" : "MicroPython code"}</h2><div className="flex gap-2">{project && s.code[key] !== undefined && s.code[key] !== project.code && <button className="pill !px-3" onClick={() => { const c = { ...s.code }; delete c[key]; set({ code: c, error: null }); }}>Undo edits</button>}{s.running ? <button className="pill-pink" onClick={stopCode}>Stop</button> : <button className="pill-pink" onClick={() => runCode(code)}>Run</button>}</div></div>
      <div className="mt-2 flex min-h-0 flex-1 overflow-hidden rounded-xl border border-line/80 bg-[#120a1d] font-mono text-[12.5px] leading-[1.6]">
        <pre ref={gutter} aria-hidden className="select-none overflow-hidden py-3 pl-2 pr-2 text-right text-[#6d5a80]">{Array.from({ length: lines }, (_, i) => <span key={i} className={`block ${s.error?.line === i + 1 ? "rounded bg-pink px-1 text-white" : "px-1"}`}>{i + 1}</span>)}<span className="block h-8" /></pre>
        <textarea aria-label="Program" spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off" value={code} onChange={(e) => set({ code: { ...s.code, [key]: e.target.value }, error: null })} onScroll={(e) => { if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop; }} onKeyDown={(e) => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); document.execCommand("insertText", false, b.language === "arduino" ? "  " : "    "); } }} className="scroll min-w-0 flex-1 resize-none bg-transparent py-3 pr-3 text-[#f3e8fa] outline-none" />
      </div>
      {s.error && <p role="alert" className="mt-2 rounded-lg bg-[#6b1730] p-3 text-[13px] leading-snug">{s.error.line > 0 && <b className="font-semibold">Line {s.error.line}. </b>}{s.error.message}</p>}
      <p className="mt-3 flex items-center justify-between text-[13px] font-medium">Messages from the board{bench.comps.some((c) => c.type === "buzzer") && <button className="chip border-line" aria-pressed={s.sound} onClick={() => set({ sound: !s.sound })}>{s.sound ? "Sound is on" : "Sound is off"}</button>}</p>
      <Serial text={s.serial} running={s.running} />
    </aside>
  </>);
}
function Serial({ text, running }: { text: string; running: boolean }) {
  const r = useRef<HTMLPreElement>(null); useEffect(() => { if (r.current) r.current.scrollTop = 1e6; }, [text]);
  return <pre ref={r} tabIndex={0} className="scroll mt-1.5 h-[64px] overflow-y-auto rounded-xl border border-line/80 bg-[#120a1d] whitespace-pre-wrap p-2.5 font-mono text-[12px] leading-snug text-[#8ff0b4] lg:h-[104px]">{text || <span className="text-mauve">{running ? "Running. This program has not printed anything." : "Press Run to start."}</span>}</pre>;
}

const SHOTS: [Shot, string][] = [["chip", "Chip drop"], ["solder", "Solder joint"], ["blink", "Light blink"], ["motor", "Motor spin"], ["carousel", "Board parade"]];
export function RecordPanel() {
  const { rec, clean, cinematic, vertical, shot } = useLab();
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key !== "Escape") return; const s = useLab.getState(); if (s.shot) stopShot(); else if (s.clean) set({ clean: false }); else if (s.rec) set({ rec: false, cinematic: false, vertical: false }); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  if (!rec) return null;
  return (<>
    {vertical && <div className="pointer-events-none absolute inset-0 flex justify-center" aria-hidden><div className="flex-1 bg-black/75" /><div className="h-full max-w-full" style={{ aspectRatio: "9/16", boxShadow: "inset 0 0 0 2px rgba(255,127,174,.6)" }} /><div className="flex-1 bg-black/75" /></div>}
    {(clean || shot) && <button aria-label="Bring the controls back" className="absolute inset-x-0 bottom-0 z-20 h-16 cursor-default opacity-0" onClick={() => (shot ? stopShot() : set({ clean: false }))} />}
    {!clean && !shot && <div className="panel pop absolute bottom-4 left-1/2 z-20 w-[min(94vw,560px)] -translate-x-1/2 p-3">
      <div className="flex flex-wrap items-center justify-center gap-2"><button className="pill-pink" onClick={() => set({ clean: true })}>Hide everything</button><button className={cinematic ? "pill-pink" : "pill"} aria-pressed={cinematic} onClick={() => set({ cinematic: !cinematic })}>Slow orbit</button><button className={vertical ? "pill-pink" : "pill"} aria-pressed={vertical} onClick={() => set({ vertical: !vertical })}>Vertical frame</button><button className="pill" onClick={() => set({ rec: false, cinematic: false, vertical: false })}>Done</button></div>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">{SHOTS.map(([k, n]) => <button key={k} className="chip border-line hover:border-rose" onClick={() => playShot(k)}>{n}</button>)}</div>
      <p className="mt-2 text-center text-[12px] text-mauve">Each close-up lasts about three seconds. Press Escape, or click the bottom edge, to bring this bar back.</p>
    </div>}
  </>);
}
