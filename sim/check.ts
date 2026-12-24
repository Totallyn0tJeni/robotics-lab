// Decides whether a circuit and its code really do the job, by running them and watching what happens.
// It never compares against one fixed answer, so any repair that works is accepted.
import type { BoardDef } from "@/models/types";
import { inspect, type Circuit, type Comp, type Wire } from "./circuit";
import { Runtime } from "./runtime";

export type Verdict = { ok: boolean; why: string };
const DIGITS = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];

export function behaves(goal: string, board: BoardDef, bench: { comps: Comp[]; wires: Wire[] }, code: string): Verdict {
  const c: Circuit = { board, comps: bench.comps.map((k) => ({ ...k, state: k.type === "button" ? 0 : k.state })), wires: bench.wires };
  const no = (why: string): Verdict => ({ ok: false, why }), yes: Verdict = { ok: true, why: "" };
  const danger = inspect(c).find((w) => w.level === "stop"); if (danger) return no(danger.text);
  let text = ""; const rt = new Runtime(() => c, (s) => (text = (text + s).slice(-4000)));
  rt.start(code); const step = (ms: number, look?: () => void) => { for (let t = 0; t < ms && !rt.error; t += 20) { rt.tick(20); look?.(); } };
  const part = (t: Comp["type"]) => c.comps.find((k) => k.type === t), glow = () => { const l = part("led"); return l ? rt.read().led[l.id] ?? 0 : 0; };
  const need = (...t: Comp["type"][]) => t.every((x) => part(x)), bad = () => (rt.error ? no(`The code stops on line ${rt.error.line}. ${rt.error.message}`) : null);
  if (goal === "blink") { if (!need("led")) return no("The light is missing."); let hi = 0, lo = 1; step(4200, () => { const g = glow(); hi = Math.max(hi, g); lo = Math.min(lo, g); }); return bad() ?? (hi < 0.2 ? no("The light never comes on.") : lo > 0.05 ? no("The light comes on but never goes off.") : yes); }
  if (goal === "button") {
    if (!need("led", "button")) return no("The light or the button is missing."); step(300); const up = glow(); part("button")!.state = 1; step(300); const down = glow(); part("button")!.state = 0; step(300); const again = glow();
    return bad() ?? (up > 0.05 || again > 0.05 ? no(down > 0.2 ? "The light stays on even when nobody presses." : "The light is on when it should be off.") : down < 0.2 ? no("Pressing the button does nothing.") : yes);
  }
  if (goal === "dimmer") { if (!need("led", "pot")) return no("The light or the dial is missing."); const at = (v: number) => { part("pot")!.state = v; step(300); return glow(); }, a = at(0.02), b = at(0.4), d = at(1); return bad() ?? (Math.max(a, b, d) < 0.15 ? no("The light never comes on.") : (a < b && b < d) || (a > b && b > d) ? yes : no("Turning the dial does not change the light smoothly.")); }
  if (goal === "night") { if (!need("led", "photo")) return no("The light or the sensor is missing."); part("photo")!.state = 0.95; step(400); const day = glow(); part("photo")!.state = 0.1; step(400); const dark = glow(); return bad() ?? (day > 0.05 ? no("The light is on in broad daylight.") : dark < 0.1 ? no("It is dark and the light stays off.") : yes); }
  if (goal === "tune") { if (!need("buzzer")) return no("The buzzer is missing."); const heard = new Set<number>(); step(3500, () => { const t = rt.read().tone; if (t) heard.add(Math.round(t)); }); return bad() ?? (heard.size < 3 ? no(heard.size ? "It makes a sound, but not a tune." : "Not a peep.") : yes); }
  if (goal === "motor") { if (!need("motor")) return no("The motor is missing."); let top = 0; step(4000, () => { top = Math.max(top, Math.abs(Object.values(rt.read().motor)[0] ?? 0)); }); return bad() ?? (top === 0 ? no("The motor does not move.") : top < 0.6 ? no("The motor crawls instead of spinning.") : yes); }
  if (goal === "thermo") { if (!need("temp")) return no("The temperature sensor is missing."); const at = (s: number) => { part("temp")!.state = s; text = ""; step(2600); const n = [...text.matchAll(/-?\d+(\.\d+)?/g)].map((m) => +m[0]).slice(-2); return n; }, a = at(0.5), b = at(0.8); return bad() ?? (!a.length ? no("Nothing is printed.") : a.every((x) => Math.abs(x - 20) < 2) && b.every((x) => Math.abs(x - 38) < 2) ? yes : no("The numbers do not match the room.")); }
  if (goal === "count") {
    const d = part("digit"); if (!d) return no("The number display is missing."); const seen = new Set<string>();
    step(9000, () => { const l = rt.read().led, on = [..."abcdefg"].filter((s) => (l[`${d.id}.${s}`] ?? 0) > 0.05).join(""); if (on) seen.add(on); });
    const n = DIGITS.filter((x) => seen.has(x)).length; return bad() ?? (n === 10 ? yes : no(seen.size ? `Only ${n} of the ten numbers look right.` : "The display stays dark."));
  }
  if (goal === "hello") { const s = part("screen"); if (!s) return no("The screen is missing."); let ok = false; step(1600, () => { ok ||= !!rt.read().screen[s.id]?.length; }); return bad() ?? (ok ? yes : no("The screen stays black.")); }
  return yes;
}
