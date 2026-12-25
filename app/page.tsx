import Link from "next/link";
import HeroLoader from "@/components/HeroLoader";
import { Heart } from "@/components/Icons";

const MODES = [
  { k: "explore", t: "Explore", d: "Spin fourteen real boards. Point at any pin and read what it does, in plain words.", go: "Meet the boards" },
  { k: "build", t: "Build", d: "Start with a bare board. Snap in every part, then solder the joints yourself.", go: "Pick up a part" },
  { k: "wire", t: "Wire", d: "Plug in lights, sensors, even a tiny screen. Run real code, then try to repair 13 broken circuits.", go: "Wire a light" },
];
export default function Home() {
  return (<div className="lab-bg min-h-screen">
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5"><span className="flex items-center gap-1.5 whitespace-nowrap font-heading text-[22px]">Robotics Lab <Heart /></span><nav className="flex items-center gap-3 whitespace-nowrap text-[14px] sm:gap-5"><Link href="/parts" className="text-mauve hover:text-paper">Parts</Link><Link href="/learn" className="text-mauve hover:text-paper">Learn</Link><Link href="/progress" className="hidden text-mauve hover:text-paper sm:inline">Progress</Link><Link href="/lab" className="pill">Open the lab</Link></nav></header>
    <main className="mx-auto max-w-6xl px-5">
      <section className="grid items-center gap-4 pb-10 pt-4 md:grid-cols-[1fr_1.15fr] md:pt-8">
        <div><h1 className="text-[clamp(2.7rem,5.6vw,4.4rem)] leading-[1.02] tracking-[-0.01em]">A robotics lab in your <em className="text-rose">browser tab</em></h1>
          <p className="mt-5 max-w-[44ch] text-[17px] leading-relaxed text-[#d9cbe4]">Never touched hardware? Good, this is for you. Meet the boards, put one together and wire your first circuit. You do not need to buy a thing.</p>
          <div className="mt-7 flex flex-wrap gap-2.5">{MODES.map((m, i) => <Link key={m.k} href={`/lab?mode=${m.k}`} className={`${i ? "pill" : "pill-pink"} !min-h-[46px] !px-6 !text-[15px]`}>{m.t}</Link>)}</div></div>
        <div className="h-[320px] sm:h-[420px] md:h-[500px]"><HeroLoader /></div>
      </section>
      <section className="grid gap-px overflow-hidden rounded-2xl border border-line/80 bg-line/80 md:grid-cols-3">{MODES.map((m) => <Link key={m.k} href={`/lab?mode=${m.k}`} className="group bg-[#1f1431] p-6 transition-colors hover:bg-[#2a1b41]"><h2 className="text-[28px]">{m.t}</h2><p className="mt-1.5 text-[15px] leading-relaxed text-mauve">{m.d}</p><p className="mt-4 text-[14px] font-medium text-rose">{m.go} →</p></Link>)}</section>
    </main>
    <footer className="mx-auto max-w-6xl px-5 py-10 text-[13px] text-mauve">Every 3D model on this site was generated in code.</footer>
  </div>);
}
