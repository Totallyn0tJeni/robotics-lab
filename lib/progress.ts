// The learner's progress. Every feature that finishes something reports it here with saveResult, and the progress page reads it back.
// Kinds in use: "explore" (id = board), "build" (id = board), "wire" (id = project), "quiz" (id = project), "fix" (id = puzzle).
// A new feature picks its own kind, for example "quiz" with id "explore-uno", or "timing" with id "blink". Nothing else needs changing to save it.

export type Result = {
  /** True once it has been finished at least once. A later failed try never undoes it. */
  done: boolean;
  /** Best score so far, if this kind is scored. */
  best?: number;
  outOf?: number;
  /** Score from the most recent try. */
  last?: number;
  tries: number;
  /** Boards it was done on. */
  boards: string[];
  /** When it was first and most recently reported, in milliseconds since 1970. */
  first: number;
  at: number;
};
export type Results = Record<string, Result>;
export type Report = { kind: string; id: string; board?: string; score?: number; outOf?: number; done?: boolean };

export const keyOf = (kind: string, id: string) => `${kind}:${id}`;
/** A quiz counts towards the learning path from this many right answers. */
export const PASS = 2;

/** Folds one new report into what was saved before. Pure, so it is easy to test. */
export function merge(prev: Result | undefined, r: Report, now: number): Result {
  const done = (prev?.done ?? false) || (r.done ?? true), boards = prev?.boards ?? [];
  const best = r.score === undefined ? prev?.best : Math.max(prev?.best ?? r.score, r.score);
  return {
    done, tries: (prev?.tries ?? 0) + 1, first: prev?.first ?? now, at: now,
    boards: r.board && !boards.includes(r.board) ? [...boards, r.board] : boards,
    ...(best !== undefined ? { best, last: r.score ?? prev?.last, outOf: r.outOf ?? prev?.outOf } : {}),
  };
}
export const isDone = (rs: Results, kind: string, id: string) => !!rs[keyOf(kind, id)]?.done;
/** How many different ids of one kind are finished. */
export const countDone = (rs: Results, kind: string) => Object.entries(rs).filter(([k, v]) => v.done && k.startsWith(kind + ":")).length;

// ---------- the learning path ----------
/** Where a goal sends the learner. The page picks a board that can do it. */
export type Open = { mode: "explore" | "build" | "wire"; project?: string };
export type Goal = {
  key: string; title: string; text: string;
  /** The kind of result that counts. */
  kind: string;
  /** Which ids count. Leave it out to accept any id of this kind. */
  ids?: string[];
  /** How many must be finished. Defaults to all of ids, or 1. */
  need?: number;
  /** Also needs a quiz of the same id with at least PASS right answers. */
  quiz?: boolean;
  open: Open;
};
export type Stage = { title: string; text: string; goals: Goal[] };
export type GoalState = { goal: Goal; got: number; need: number; met: boolean; left: string[] };

export function goalState(rs: Results, g: Goal): GoalState {
  const need = g.need ?? g.ids?.length ?? 1, ok = (id: string) => isDone(rs, g.kind, id) && (!g.quiz || (rs[keyOf("quiz", id)]?.best ?? 0) >= PASS);
  const ids = g.ids ?? Object.keys(rs).filter((k) => k.startsWith(g.kind + ":")).map((k) => k.slice(g.kind.length + 1));
  const got = Math.min(need, ids.filter(ok).length);
  return { goal: g, got, need, met: got >= need, left: (g.ids ?? []).filter((id) => !ok(id)) };
}
export function pathState(rs: Results, stages: Stage[]) {
  const all = stages.map((s) => ({ stage: s, goals: s.goals.map((g) => goalState(rs, g)) })), flat = all.flatMap((s) => s.goals);
  return { stages: all, met: flat.filter((g) => g.met).length, total: flat.length, next: flat.find((g) => !g.met) ?? null };
}
