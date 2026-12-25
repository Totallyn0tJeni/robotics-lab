"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import { hasGraphics, NoGraphics } from "../NoGraphics";
import * as THREE from "three";
import { boardById, boards } from "@/data/boards";
import { FAULTS, FIX } from "@/data/faults";
import { PROJECTS } from "@/data/projects";
import { unpack } from "@/lib/share";
import { go, openShared, useLab, type Mode } from "@/lib/store";
import { Effects, Lights, useLite, Watch } from "./World";
import Carousel from "./Carousel";
import ExploreScene from "./ExploreScene";
import BuildScene from "./BuildScene";
import WireScene from "./WireScene";
import { BuildPanel, ExplorePanel, Heart, PickPanel, RecordPanel, Spark, Tooltip, WirePanel } from "./Panels";

const MODES: [Mode, string][] = [["explore", "Explore"], ["build", "Build"], ["wire", "Wire"]];
export default function Lab() {
  const mode = useLab((s) => s.mode), view = useLab((s) => s.view), b = boardById(useLab((s) => s.boardId)), ready = useLab((s) => s.ready), rec = useLab((s) => s.rec), brokenLink = useLab((s) => s.hint), [boot, setBoot] = useState(false), [lite, setLite] = useLite(), [low, setLow] = useState(false), [ok] = useState(hasGraphics), [w, setW] = useState({ w: 1280, h: 800 });
  useEffect(() => {
    const q = new URLSearchParams(location.search), m = q.get("mode") as Mode, id = q.get("board"), pr = q.get("project");
    const link = /^#circuit=([\w-]+)$/.exec(location.hash)?.[1];
    Promise.all([useLab.persist.rehydrate(), link ? unpack(link) : null]).then(([, got]) => { useLab.setState({ mode: MODES.some((x) => x[0] === m) ? m : "explore", view: id ? "work" : "pick", rec: false, clean: false, shot: null, ...(boards.some((x) => x.id === id) ? { boardId: id! } : {}), ...(pr && (PROJECTS.some((x) => x.id === pr) || FAULTS.some((x) => FIX + x.id === pr)) ? { projectId: pr } : {}) }); if (got) { useLab.setState({ mode: "wire", view: "work" }); openShared(got.board.id, got.bench, got.code); } else if (link) useLab.setState({ mode: "wire", view: "pick", hint: "That circuit link is damaged or incomplete. Ask for it again, or start your own." }); setBoot(true); });
    const f = () => setW({ w: innerWidth, h: innerHeight }); f(); addEventListener("resize", f); if (q.has("debug")) (window as any).lab = useLab; return () => removeEventListener("resize", f);
  }, []);
  useEffect(() => { if (!boot) return; const q = new URLSearchParams(location.search); q.set("mode", mode); q.delete("project"); if (view === "work") q.set("board", b.id); else q.delete("board"); history.replaceState(null, "", "?" + q); document.title = `${view === "work" ? b.name : "The lab"} · Robotics Lab`; }, [boot, mode, view, b]);
  // Space taken by panels, so the 3D subject sits in the middle of what is left.
  const wide = w.w >= 1024, mid = w.w >= 768, pad: [number, number, number, number] = view === "pick" ? [0, 0, 132, 200] : mode === "explore" ? [0, wide ? 270 : 0, 60, 96] : mode === "build" ? (mid ? [0, 290, 56, 10] : [0, 0, 100, w.h * 0.34]) : wide ? [300, 380, 56, 10] : [0, 0, 100, w.h * 0.43 + 50];
  if (!ok) return <main className="lab-bg fixed inset-0 grid place-items-center p-6"><NoGraphics /></main>;
  return (<main className="lab-bg fixed inset-0 overflow-hidden">
    {boot && <Canvas shadows={{ type: THREE.PCFSoftShadowMap }} dpr={low ? 1 : [1, 1.5]} gl={{ antialias: false, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }} camera={{ fov: 32, near: 0.3, far: 160, position: [0, 12, 24] }} aria-label={`3D view of the ${b.name}`} onPointerMissed={() => useLab.setState({ selected: null, pending: null })}>
      <Watch onSlow={() => (lite ? setLow(true) : setLite(true))} />
      <Lights size={view === "pick" ? 13 : 9.5} />
      {view === "pick" ? <Carousel pad={pad} /> : mode === "explore" ? <ExploreScene key={b.id} b={b} pad={pad} /> : mode === "build" ? <BuildScene key={b.id} b={b} pad={pad} /> : <WireScene key={b.id} b={b} pad={pad} />}
      <Effects lite={lite} />
    </Canvas>}
    {!ready && <p className="absolute inset-0 grid place-items-center font-heading text-2xl"><span className="flex items-center gap-2">Laying out the boards <Heart /></span></p>}
    {!rec && <>
      <header className="absolute inset-x-0 top-0 flex items-center gap-2 p-3 sm:px-5">
        <Link href="/" className="mr-1 hidden items-center gap-1.5 font-heading text-[20px] sm:flex">Robotics Lab <Heart /></Link>
        <button className="pill" onClick={() => useLab.setState((s) => ({ rec: true, tip: null, camKey: s.camKey + 1 }))}><i className="h-2 w-2 rounded-full bg-pink" />Record</button>
        <Link href="/progress" className="pill max-sm:!px-3" aria-label="Your progress"><Spark /><span className="max-sm:hidden">Progress</span></Link>
        <nav aria-label="Lab modes" className="ml-auto flex rounded-full border border-line bg-plum/90 p-1 lg:absolute lg:left-1/2 lg:ml-0 lg:-translate-x-1/2">{MODES.map(([k, n]) => <button key={k} aria-pressed={mode === k} onClick={() => go({ mode: k })} className={`min-h-[32px] rounded-full px-4 text-[13px] font-medium ${mode === k ? "bg-pink text-white" : "text-mauve hover:text-paper"}`}>{n}</button>)}</nav>
      </header>
      {view === "work" && <button className="pill absolute left-3 top-[60px] sm:left-5" onClick={() => go({ view: "pick" })}>← All boards</button>}
      {view === "pick" && brokenLink && <p role="alert" className="panel absolute inset-x-0 top-[112px] z-10 mx-auto w-fit max-w-[90vw] px-4 py-3 text-[14px]">{brokenLink}</p>}
      {view === "pick" ? <><p className="pointer-events-none absolute inset-x-0 top-[66px] flex items-center justify-center gap-2 font-heading text-[24px]">Pick a board to meet <Spark /></p><PickPanel b={b} /></> : mode === "explore" ? <ExplorePanel b={b} /> : mode === "build" ? <BuildPanel b={b} /> : <WirePanel b={b} />}
      <Tooltip />
    </>}
    <RecordPanel />
  </main>);
}
