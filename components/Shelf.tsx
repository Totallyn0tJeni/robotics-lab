"use client";
import Link from "next/link";
import { boards } from "@/data/boards";
import { PROJECTS, whyNot } from "@/data/projects";
import { buildBoard } from "@/models/board";
import { buildComp, COMPS, type CompType } from "@/models/components";
import Thumb from "./Thumb";

const USED: Partial<Record<CompType, string>> = { led: "blink", resistor: "blink", button: "button", pot: "dimmer", photo: "night", sonar: "distance", motor: "motor", npn: "motor", diode: "motor", servo: "servo", buzzer: "tune", rgb: "colours", temp: "thermo", motion: "alarm", digit: "count", joystick: "stick", strip: "rainbow", screen: "hello" };
const GROUPS = ["Lights and displays", "Controls", "Sensors", "Movement and sound", "Building blocks"] as const, KEYS = Object.keys(COMPS) as CompType[];
const free = (id: string) => PROJECTS.filter((p) => !whyNot(boards.find((b) => b.id === id)!, p.id)).length;

export default function Shelf() {
  return (<>
    <section><h2 className="text-[32px]">Boards</h2>
      <ul className="mt-4 grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">{boards.map((b) => <li key={b.id}><Link href={`/lab?mode=explore&board=${b.id}`} className="group grid grid-cols-[112px_1fr] items-center gap-4"><Thumb id={"s-" + b.id} make={() => buildBoard(b).root} dir={[0.35, 1, 0.9]} className="w-full" /><span><span className="block font-heading text-[21px] leading-tight group-hover:text-rose">{b.name}</span><span className="mt-1 block text-[13.5px] leading-snug text-mauve">{b.blurb}</span><span className="mt-1 block text-[12.5px] text-rose">{free(b.id)} guided projects</span></span></Link></li>)}</ul></section>
    {GROUPS.map((g) => <section key={g} className="mt-14"><h2 className="text-[32px]">{g}</h2>
      <ul className="mt-4 grid gap-x-10 gap-y-8 md:grid-cols-2">{KEYS.filter((k) => COMPS[k].group === g).map((k) => { const c = COMPS[k], p = PROJECTS.find((x) => x.id === USED[k]); return <li key={k} className="grid grid-cols-[112px_1fr] items-center gap-4"><Thumb id={"c-" + k} make={() => buildComp(k, c.def ?? "")} dir={[0.45, 0.6, 1.1]} className="w-full" /><div><h3 className="text-[23px] leading-tight">{c.name}</h3><p className="mt-1 text-[14.5px] leading-relaxed text-[#dccfe6]">{c.what}</p>{p && <Link href={`/lab?mode=wire&board=uno&project=${p.id}`} className="mt-1.5 inline-block text-[13.5px] font-medium text-rose hover:text-paper">Use it in “{p.title}” →</Link>}</div></li>; })}</ul></section>)}
  </>);
}
