"use client";
// The learning extras in Wire mode: quizzes, broken circuits to repair, and links to share a circuit.
import { useMemo, useState } from "react";
import Link from "next/link";
import { canFix, FAULTS, FIX, type Fault } from "@/data/faults";
import { QUIZ } from "@/data/quiz";
import type { BoardDef } from "@/models/types";
import { seeded } from "@/models/kit";
import { benchOf, openProject, saveResult, setUpFault, SHARED, useLab } from "@/lib/store";
import { pack } from "@/lib/share";
import { behaves, type Verdict } from "@/sim/check";
import { Spark } from "../Icons";

const box = "mt-3 rounded-lg bg-[#33224a] p-3 text-[13px] leading-snug";

export function Quiz({ id }: { id: string }) {
  const best = useLab((s) => s.results["quiz:" + id]?.best), [round, setRound] = useState(0), [at, setAt] = useState(-1), [picked, setPicked] = useState<string | null>(null), [right, setRight] = useState(0);
  // Shuffled the same way on every render, differently on every new attempt.
  const list = useMemo(() => { const r = seeded(id + round); return QUIZ[id].map((q) => ({ ...q, good: q.options[0], options: [...q.options].map((o) => [r(), o] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]) })); }, [id, round]);
  const start = () => { setRound(round + 1); setAt(0); setPicked(null); setRight(0); };
  if (at < 0) return <button className="pill mt-3 w-full" onClick={start}>{best === undefined ? "Take the 3-question quiz" : `Quiz again (best: ${best} of 3)`}</button>;
  if (at >= list.length) return <div className={box} role="status"><p className="flex items-center gap-1.5 font-heading text-[19px]">{right} of 3 right {right === 3 && <Spark />}</p><p className="mt-1 text-[#dccfe6]">{right === 3 ? "Perfect. You could teach this one." : right ? "Nice work. The explanations are worth a second look." : "That is what practice is for. Try once more."}</p><div className="mt-2 flex flex-wrap items-center gap-3"><button className="pill" onClick={start}>Try again</button><Link href="/progress" className="text-[12.5px] text-mauve underline underline-offset-2 hover:text-paper">See your learning path</Link></div></div>;
  const q = list[at], choose = (o: string) => { if (picked) return; setPicked(o); if (o === q.good) setRight(right + 1); };
  const next = () => { if (at + 1 === list.length) saveResult({ kind: "quiz", id, board: useLab.getState().boardId, score: right, outOf: list.length }); setAt(at + 1); setPicked(null); };
  return (<div className={box}><p className="text-[12px] text-mauve">Question {at + 1} of 3</p><p className="mt-1 text-[14px] font-medium">{q.q}</p>
    <div className="mt-2 space-y-1.5">{q.options.map((o) => { const good = picked && o === q.good, bad = picked === o && o !== q.good; return <button key={o} disabled={!!picked} onClick={() => choose(o)} className={`block w-full rounded-lg border px-3 py-2 text-left transition-colors ${good ? "border-[#4fd18b] bg-[#1f4a37]" : bad ? "border-pink bg-[#6b1730]" : "border-line bg-[#271a3b] enabled:hover:border-rose"}`}>{o}{good && <span className="ml-1 text-[#8ff0b4]">Correct</span>}{bad && <span className="ml-1 text-[#ffc2d5]">Not this one</span>}</button>; })}</div>
    {picked && <div role="status"><p className="mt-2 text-[#dccfe6]">{q.why}</p><button autoFocus className="pill-pink mt-2" onClick={next}>{at + 1 === list.length ? "See my score" : "Next question"}</button></div>}</div>);
}

export function Puzzles({ b, onPick }: { b: BoardDef; onPick: () => void }) {
  const results = useLab((s) => s.results), solved = (f: Fault) => !!results["fix:" + f.id]?.done, able = FAULTS.filter((f) => canFix(b, f)), done = able.filter(solved).length;
  return (<div className="mt-2"><p className="px-3 py-1 text-[12.5px] leading-snug text-mauve">Each circuit has one thing wrong with it. Find it and fix it. {done} of {able.length} solved.</p>
    {(["Gentle", "Tricky", "Tough"] as const).map((l) => <div key={l} className="mt-1.5"><h3 className="px-3 font-body text-[12px] font-medium text-rose">{l}</h3>{able.filter((f) => f.level === l).map((f) => <button key={f.id} onClick={() => { openProject(FIX + f.id); onPick(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[14px] hover:bg-[#33224a]"><span aria-hidden className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[11px] ${solved(f) ? "bg-pink" : "border border-line"}`}>{solved(f) ? "✓" : ""}</span>{f.title}{solved(f) && <span className="sr-only">, solved</span>}</button>)}</div>)}</div>);
}

export function Fixer({ b, f, code }: { b: BoardDef; f: Fault; code: string }) {
  const [hints, setHints] = useState(0), [said, setSaid] = useState<Verdict | null>(null), bench = useLab(benchOf), solved = useLab((s) => !!s.results["fix:" + f.id]?.done);
  const after = FAULTS.filter((x) => canFix(b, x)), next = after[after.indexOf(f) + 1];
  const test = () => { const v = behaves(f.project, b, bench, code); setSaid(v); saveResult({ kind: "fix", id: f.id, board: b.id, done: v.ok }); };
  return (<section className="mt-3"><p className="text-[12px] text-rose">{f.level} puzzle{solved ? ", solved" : ""}</p><h2 className="text-[21px] leading-tight">{f.title}</h2><p className="mt-1.5 text-[14px] italic leading-snug text-[#dccfe6]">“{f.story}”</p>
    <p className="small mt-2">Press Run and look around. Point at any hole or pin to read its voltage. Click a part or wire to change or remove it.</p>
    {said?.ok ? <div className={box} role="status"><p className="flex items-center gap-1.5 font-heading text-[19px]">Fixed it! <Spark /></p><p className="mt-1 text-[#dccfe6]">{f.answer}</p><div className="mt-2 flex flex-wrap gap-2">{next && <button className="pill-pink" onClick={() => openProject(FIX + next.id)}>Next puzzle</button>}<button className="pill" onClick={() => { setUpFault(true); setSaid(null); setHints(0); }}>Break it again</button></div></div>
      : <><button className="pill-pink mt-3 w-full" onClick={test}>Test my repair</button>
        {said && <p role="alert" className="mt-2 rounded-lg bg-[#4d3a16] p-3 text-[13px] leading-snug text-[#ffeec7]">Not yet. {said.why}</p>}
        {f.hints.slice(0, hints).map((h, i) => <p key={h} className={box}><b className="font-medium text-rose">Hint {i + 1}.</b> {h}</p>)}
        <div className="mt-2 flex flex-wrap gap-2">{hints < 2 && <button className="pill" onClick={() => setHints(hints + 1)}>{hints ? "One more hint" : "Give me a hint"}</button>}<button className="pill" onClick={() => { setUpFault(true); setSaid(null); }}>Start again</button></div></>}
  </section>);
}

export function Share({ b, code }: { b: BoardDef; code: string }) {
  const bench = useLab(benchOf), [link, setLink] = useState(""), [note, setNote] = useState(""), empty = !bench.comps.length && !bench.wires.length;
  const share = async () => {
    try {
      const url = `${location.origin}/lab#circuit=${await pack(b.id, bench, code)}`; if (url.length > 12000) { setNote("This program is too long to fit in a link. Trim the code and try again."); setLink(""); return; }
      setLink(url); try { await navigator.clipboard.writeText(url); setNote("Link copied. Anyone who opens it gets their own copy of this circuit and code."); } catch { setNote("Copy this link. Anyone who opens it gets their own copy."); }
    } catch { setNote("This browser cannot make a link. Try a newer one."); }
  };
  return (<div className="mt-2"><button className="pill w-full" disabled={empty} onClick={share}>Share this circuit</button>{note && <p role="status" className="mt-1.5 text-[12.5px] leading-snug text-[#dccfe6]">{note}</p>}{link && <input readOnly aria-label="Link to this circuit" value={link} onFocus={(e) => e.target.select()} className="mt-1.5 w-full rounded-lg border border-line bg-[#120a1d] px-2.5 py-1.5 font-mono text-[11px] text-mauve" />}</div>);
}
export function SharedNote() {
  if (useLab((s) => s.projectId) !== SHARED) return null;
  return <div className={box}><p className="font-heading text-[19px]">A shared circuit</p><p className="mt-1 text-[#dccfe6]">Someone sent you this one. Read the code, press Run, and change anything you like. This is your own copy.</p><button className="pill mt-2" onClick={() => openProject(null)}>Back to my breadboard</button></div>;
}
