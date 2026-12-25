"use client";
// The progress page: what the learner has finished, the suggested path, and the next thing to try.
import { useEffect, useState } from "react";
import Link from "next/link";
import { boardById, boards } from "@/data/boards";
import { canFix, FAULTS, FIX } from "@/data/faults";
import { PATH } from "@/data/path";
import { PROJECTS, whyNot } from "@/data/projects";
import { countDone, isDone, keyOf, pathState, PASS, type GoalState, type Results } from "@/lib/progress";
import type { BoardDef } from "@/models/types";
import { resetProgress, useLab } from "@/lib/store";
import { Spark } from "./Icons";

/** Boards to suggest exploring first: one of each kind, then the rest in shelf order. */
const FIRST = ["uno", "pi4", "pico"];

/** Builds the lab address for a goal, on a board that can actually do it. */
function linkFor(g: GoalState, rs: Results, current: BoardDef) {
  const o = g.goal.open, on = (ok: (b: BoardDef) => boolean) => (ok(current) ? current : boards.find(ok) ?? current);
  if (o.mode === "explore") { const b = [...FIRST.map(boardById), ...boards].find((x) => !isDone(rs, "explore", x.id)) ?? current; return `/lab?mode=explore&board=${b.id}`; }
  if (o.mode === "build") return `/lab?mode=build&board=${on((b) => !isDone(rs, "build", b.id)).id}`;
  // Fix-it goals open the first puzzle still to solve.
  const project = g.goal.kind === "fix" ? FIX + (g.left[0] ?? g.goal.ids![0]) : o.project ?? "", fault = FAULTS.find((f) => FIX + f.id === project);
  const b = on((x) => (fault ? canFix(x, fault) : !whyNot(x, project)));
  return `/lab?mode=wire&board=${b.id}&project=${encodeURIComponent(project)}`;
}

function status(g: GoalState, rs: Results) {
  const { goal, got, need } = g;
  if (goal.quiz) {
    const id = goal.ids![0], quiz = rs[keyOf("quiz", id)]?.best;
    return `${isDone(rs, goal.kind, id) ? "Wired" : "Not wired yet"}. ${quiz === undefined ? "Quiz not taken" : `Quiz best: ${quiz} of 3${quiz < PASS ? `, aim for ${PASS}` : ""}`}.`;
  }
  return goal.kind === "fix" ? `${got} of ${need} solved.` : `${got} of ${need} done.`;
}

export default function Progress() {
  const [ready, setReady] = useState(false), rs = useLab((s) => s.results), current = boardById(useLab((s) => s.boardId));
  useEffect(() => { Promise.resolve(useLab.persist.rehydrate()).then(() => setReady(true)); }, []);
  if (!ready) return <p className="text-mauve">Opening your notebook</p>;
  const path = pathState(rs, PATH), fresh = Object.keys(rs).length === 0;
  const tiles: [string, number, number][] = [["Boards explored", countDone(rs, "explore"), boards.length], ["Boards built", countDone(rs, "build"), boards.length], ["Projects wired", PROJECTS.filter((p) => isDone(rs, "wire", p.id)).length, PROJECTS.length], ["Puzzles solved", FAULTS.filter((f) => isDone(rs, "fix", f.id)).length, FAULTS.length]];
  const clear = () => { if (confirm("Start your progress over? Your path, quiz scores and solved puzzles are cleared. Your circuits and code stay.")) resetProgress(); };
  return (<>
    <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line/80 bg-line/80 md:grid-cols-4">{tiles.map(([t, n, of]) => <div key={t} className="bg-[#1f1431] p-5"><p className="font-heading text-[40px] leading-none">{n}<span className="text-[20px] text-mauve"> of {of}</span></p><p className="mt-2 text-[14px] text-mauve">{t}</p></div>)}</section>

    {path.next ? <section className="panel mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div><p className="flex items-center gap-1.5 text-[13px] font-medium text-rose">{fresh ? "Start here" : "Next up"} <Spark /></p><h2 className="mt-1 text-[28px] leading-tight">{path.next.goal.title}</h2><p className="mt-1 max-w-[60ch] text-[15px] leading-relaxed text-[#dccfe6]">{path.next.goal.text}</p></div>
      <Link href={linkFor(path.next, rs, current)} className="pill-pink shrink-0 !min-h-[44px] !px-6 !text-[15px]">{fresh ? "Start" : "Keep going"}</Link>
    </section> : <section className="panel mt-6 p-5"><p className="flex items-center gap-1.5 font-heading text-[28px]">You finished the whole path <Spark /></p><p className="mt-1 text-[15px] text-[#dccfe6]">Every project wired, every quiz passed, every puzzle fixed. Try the projects on a different board, or build your own circuit.</p></section>}

    <div className="mt-10 flex items-baseline justify-between gap-4"><h2 className="text-[32px]">Your learning path</h2><p className="text-[14px] text-mauve">{path.met} of {path.total} steps</p></div>
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#33224a]" role="progressbar" aria-label="Learning path" aria-valuemin={0} aria-valuemax={path.total} aria-valuenow={path.met}><div className="h-full rounded-full bg-pink transition-[width]" style={{ width: `${(path.met / path.total) * 100}%` }} /></div>
    <ol className="mt-6 space-y-8">{path.stages.map(({ stage, goals }, i) => { const all = goals.every((g) => g.met); return (
      <li key={stage.title}><h3 className="flex items-center gap-2 text-[24px] leading-tight"><span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-body text-[13px] ${all ? "bg-pink text-white" : "border border-line text-mauve"}`} aria-hidden>{all ? "✓" : i + 1}</span>{stage.title}{all && <span className="sr-only">, finished</span>}</h3><p className="mt-1 text-[14px] text-mauve">{stage.text}</p>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">{goals.map((g) => { const isNext = g === path.next; return (
          <li key={g.goal.key} className={`flex items-start gap-3 rounded-xl border p-3 ${isNext ? "border-pink bg-[#2a1b41]" : "border-line/70 bg-[#1f1431]"}`}>
            <span aria-hidden className={`mt-0.5 grid h-[20px] w-[20px] shrink-0 place-items-center rounded-full text-[11px] ${g.met ? "bg-pink text-white" : "border border-line"}`}>{g.met ? "✓" : ""}</span>
            <div className="min-w-0 flex-1"><p className="text-[15px] font-medium">{g.goal.title}{g.met && <span className="sr-only">, done</span>}</p><p className="mt-0.5 text-[13px] leading-snug text-mauve">{status(g, rs)}</p></div>
            <Link href={linkFor(g, rs, current)} className="shrink-0 text-[13px] text-rose underline underline-offset-2 hover:text-paper" aria-label={`${g.met ? "Open again" : "Open"}: ${g.goal.title}`}>{g.met ? "Again" : "Open"}</Link>
          </li>); })}</ul>
      </li>); })}</ol>

    <section className="mt-12 border-t border-line/70 pt-6 text-[14px] leading-relaxed text-mauve"><p>Your progress is saved in this browser only. Another browser or device starts fresh, and so does clearing your browsing data.</p>{!fresh && <button className="mt-3 underline underline-offset-2 hover:text-paper" onClick={clear}>Start my progress over</button>}</section>
  </>);
}
