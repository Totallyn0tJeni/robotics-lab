"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { boardLift, buildBoard, pinLabelPlane, pinTop, THICK, toLocal } from "@/models/board";
import { BB, buildBreadboard, buildComp, buildLead, buildWire, COMPS, holeById, holes, LED_COLOR, OFFBOARD, type CompType } from "@/models/components";
import { canvas, rrect, tex } from "@/models/kit";
import type { BoardDef } from "@/models/types";
import { addComp, addWire, benchOf, canPlace, doStep, occupied, patchComp, stepDone, useLab } from "@/lib/store";
import { activeProject, makeProject } from "@/data/projects";
import { inspect, legHoles, type Comp } from "@/sim/circuit";
import { Runtime, type Readout } from "@/sim/runtime";
import type { DrawOp } from "@/sim/interpreter";
import { playNote, wakeSound } from "@/lib/sound";
import { pinTag, pinTitle } from "./ExploreScene";
import { CameraRig, ShotCam, standMat } from "./World";

const clearMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const ghostMat = new THREE.MeshBasicMaterial({ color: "#ff5fa2", transparent: true, opacity: 0.5, toneMapped: false }), badMat = new THREE.MeshBasicMaterial({ color: "#8b8494", transparent: true, opacity: 0.4 });
const ghost = (o: THREE.Object3D, m: THREE.Material) => { o.traverse((x) => { if ((x as THREE.Mesh).isMesh) { (x as THREE.Mesh).material = m; x.castShadow = false; } x.raycast = () => {}; }); return o; };
let haloMap: THREE.Texture | null = null;
/** Soft round glow, drawn once on a canvas. */
function haloTex() { if (haloMap) return haloMap; const [c, x] = canvas(128, 128), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.25, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (haloMap = tex(c)); }
export let runtime: Runtime | null = null;
/** Runs the code on screen, unless the wiring would damage something. */
export function runCode(code: string) { const s = useLab.getState(); wakeSound(); if (!runtime) return; const bad = inspect(runtime.getCircuit()).filter((w) => w.level === "stop"); if (bad.length) { s.set({ error: { message: "Fix the red wiring warning first. Then press Run.", line: 0 }, running: false }); return; } s.set({ serial: "", error: null, notes: [] }); runtime.start(code); s.set({ running: !runtime.error, error: runtime.error }); }
export function stopCode() { runtime?.stop(); useLab.setState({ running: false }); }

type V3 = [number, number, number];
/** Draws the program's picture onto the little screen, dot for dot. */
function paint(x: CanvasRenderingContext2D, ops: DrawOp[]) {
  const K = 4; x.fillStyle = "#04050a"; x.fillRect(0, 0, 512, 256); x.textBaseline = "top";
  for (const o of ops) {
    x.fillStyle = x.strokeStyle = o.on ? "#bfe6ff" : "#04050a"; x.lineWidth = K; const X = o.x * K, Y = o.y * K;
    if (o.k === "text") { const z = (o.size ?? 1) * K; x.font = `600 ${8.6 * z}px 'IBM Plex Mono', monospace`; for (const [i, c] of [...(o.s ?? "")].entries()) x.fillText(c, X + i * 6 * z * (o.size ? 1 : 1), Y - z, 6 * z); }
    else if (o.k === "fill") x.fillRect(X, Y, o.w! * K, o.h! * K); else if (o.k === "rect") x.strokeRect(X + K / 2, Y + K / 2, o.w! * K - K, o.h! * K - K); else if (o.k === "dot") x.fillRect(X, Y, K, K);
    else if (o.k === "line") { x.beginPath(); x.moveTo(X + 2, Y + 2); x.lineTo(o.w! * K + 2, o.h! * K + 2); x.stroke(); } else { x.beginPath(); x.arc(X, Y, o.r! * K, 0, 7); if (o.k === "disc") x.fill(); else x.stroke(); }
  }
}
/** Where the loose end of each wire leaves a part that lies beside the breadboard. */
const LEADS: Partial<Record<CompType, { home: V3; ends: V3[]; colors: string[] }>> = {
  motor: { home: [0, 5, 18], ends: [[-3, 9, -14], [3, 9, -14]], colors: ["#e0394a", "#22222a"] },
  servo: { home: [4, 0, 18], ends: [[-11, 5, -2], [-11, 5, 0], [-11, 5, 2]], colors: ["#7a4a2a", "#e0394a", "#f0872c"] },
  strip: { home: [0, 0, 20], ends: [[-24, 2, -3], [-24, 2, 0], [-24, 2, 3]], colors: ["#e0394a", "#4fd18b", "#22222a"] },
  joystick: { home: [4, 0, 21], ends: [-2, -1, 0, 1, 2].map((i) => [i * 2.54, 6, -16] as V3), colors: ["#22222a", "#e0394a", "#ffd23f", "#4fd18b", "#58a6ff"] },
};
function useLayout(b: BoardDef, extra: boolean) {
  return useMemo(() => {
    const gap = 9, zb = -(BB.d / 2 + gap + b.d / 2), top = boardLift(b) + THICK, front = extra ? 40 : 9;
    const pos = (t: string): V3 => { if (t.startsWith("pin:")) { const p = b.pins.find((q) => q.id === t.slice(4))!, [x, z] = toLocal(b, p.x, p.y); return [x, top + pinTop(b), z + zb]; } const h = holeById.get(t)!; return [h.x, BB.h, h.z]; };
    const z0 = zb - b.d / 2 - 12, z1 = BB.d / 2 + front, w = Math.max(b.w, BB.w) + 18; return { zb, top, pos, z0, z1, w };
  }, [b, extra]);
}
type L = ReturnType<typeof useLayout>;

/** One part on the breadboard. Its lights and moving pieces follow the simulator. */
function Part({ c, layout, out, look, onPick, selected }: { c: Comp; layout: L; out: React.RefObject<Readout | null>; look?: THREE.Material; onPick?: () => void; selected?: boolean }) {
  const obj = useMemo(() => { const o = buildComp(c.type, c.value); if (look) ghost(o, look); return o; }, [c.type, c.value, look]);
  const legs = legHoles(c), a = layout.pos(c.flip ? legs[legs.length - 1] : legs[0]), light = useRef<THREE.PointLight>(null), halo = useRef<THREE.SpriteMaterial>(null), spin = useRef(0), lay = LEADS[c.type], isOff = !!lay, home: V3 = lay ? [a[0] + lay.home[0], lay.home[1], BB.d / 2 + lay.home[2]] : a, spun = c.flip && !isOff && !COMPS[c.type].dip;
  const lead = useMemo(() => { if (!lay) return null; const g = new THREE.Group(); legs.forEach((h, i) => g.add(buildLead([home[0] + lay.ends[i][0], home[1] + lay.ends[i][1], home[2] + lay.ends[i][2]], layout.pos(h), lay.colors[i]))); if (look) ghost(g, look); return g; }, [c.hole, c.flip, c.type, look, layout]); // eslint-disable-line react-hooks/exhaustive-deps
  const bits = useMemo(() => { const r: Record<string, THREE.Object3D> = {}; obj.traverse((o) => { for (const k of ["lens", "knob", "rotor", "horn", "cap", "rgb", "wave", "alert", "nub", "stick", "screen"]) if (o.userData[k]) r[k] = o; if (o.userData.seg) r["seg." + o.userData.seg] = o; if (o.userData.pixel !== undefined) r["px." + o.userData.pixel] = o; }); return r; }, [obj]);
  const painted = useRef<unknown>(null), glowMat = (o: THREE.Object3D) => (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
  useEffect(() => { if (bits.cap) bits.cap.position.y = 4.4 - (c.state > 0.5 ? 0.9 : 0); if (bits.knob) bits.knob.rotation.y = 2.3 - c.state * 4.6; if (bits.nub) bits.nub.position.x = 2.54 + (c.state > 0.5 ? 1.3 : -1.3); if (bits.stick) { bits.stick.rotation.z = -(c.state - 0.5) * 0.8; bits.stick.rotation.x = -((c.state2 ?? 0.5) - 0.5) * 0.8; bits.stick.position.y = c.press ? 11 : 12; } if (bits.alert) (glowMat(bits.alert) as unknown as THREE.MeshBasicMaterial).opacity = c.state > 0.5 ? 0.9 : 0; }, [bits, c.state, c.state2, c.press]);
  useFrame(({ clock }, dt) => {
    if (look) return; const r = out.current; if (!r) return;
    if (bits.lens) { const v = r.led[c.id] ?? 0; ((bits.lens as THREE.Mesh).material as THREE.MeshPhysicalMaterial).emissiveIntensity = v * 1.5; if (light.current) light.current.intensity = v * 7; if (halo.current) halo.current.opacity = v * 0.85; }
    if (bits.rgb) {
      const v = ["red", "green", "blue"].map((k) => r.led[`${c.id}.${k}`] ?? 0), top = Math.max(...v), m = glowMat(bits.rgb); m.color.setScalar(1 - top * 0.92); m.emissive.setRGB(v[0], v[1] * 0.8, v[2]); m.emissiveIntensity = 0.9;
      if (light.current) { light.current.color.setRGB(v[0], v[1], v[2]); light.current.intensity = top * 7; } if (halo.current) { halo.current.color.setRGB(v[0], v[1], v[2]); halo.current.opacity = top * 0.85; }
    }
    for (const k in bits) if (k.startsWith("seg.")) { const v = r.led[`${c.id}.${k.slice(4)}`] ?? 0, m = glowMat(bits[k]); m.emissiveIntensity = v * 2.4; }
    if (c.type === "strip") for (let i = 0; i < 8; i++) { const v = r.pixels[c.id]?.[i] ?? 0, m = glowMat(bits["px." + i]); m.color.setScalar(v ? 0.03 : 0.85); m.emissive.setRGB(((v >> 16) & 255) / 130, ((v >> 8) & 255) / 130, (v & 255) / 130); }
    if (bits.wave) { const on = r.buzz[c.id], t = (clock.elapsedTime * 2.2) % 1; bits.wave.scale.setScalar(1 + t * 0.7); (glowMat(bits.wave) as unknown as THREE.MeshBasicMaterial).opacity = on ? 0.9 * (1 - t) : 0; }
    if (bits.screen) { const ops = r.screen[c.id] ?? null; if (ops !== painted.current) { painted.current = ops; const u = bits.screen.userData.screen; paint(u.x, ops ?? []); u.t.needsUpdate = true; } }
    if (bits.rotor) { spin.current += ((r.motor[c.id] ?? 0) * 26 - spin.current) * (1 - Math.exp(-dt * 3)); bits.rotor.rotation.z += spin.current * Math.min(dt, 0.05); }
    if (bits.horn && r.servo[c.id] != null) { const g = ((r.servo[c.id]! - 90) * Math.PI) / 180, d = g - bits.horn.rotation.y; bits.horn.rotation.y += Math.sign(d) * Math.min(Math.abs(d), dt * 10); }
  });
  const ev = onPick ? {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => { if (c.type === "button") { e.stopPropagation(); press(c.id, true); } },
    onClick: (e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); onPick(); },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); useLab.setState({ tip: { title: COMPS[c.type].name, text: COMPS[c.type].what, tag: c.type === "button" ? "Hold to press" : ["pot", "photo", "temp", "joystick", "sonar", "motion", "switch"].includes(c.type) ? "Use its slider" : "Click to change" } }); },
  } : {};
  return (<group {...ev}>
    <group position={home} rotation-y={spun ? Math.PI : 0}><primitive object={obj} />{(c.type === "led" || c.type === "rgb") && !look && <pointLight ref={light} position={[c.type === "rgb" ? 3.81 : 1.27, 14, 0]} color={LED_COLOR[c.value] ?? "#000"} intensity={0} distance={9} decay={2} />}{(c.type === "led" || c.type === "rgb") && !look && <sprite position={[c.type === "rgb" ? 3.81 : 1.27, 12, 0]} scale={26} raycast={() => null}><spriteMaterial ref={halo} map={haloTex()} color={LED_COLOR[c.value] ?? "#000"} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>}</group>
    {lead && <primitive object={lead} />}
    {selected && legs.map((h) => { const p = layout.pos(h); return <mesh key={h} position={[p[0], p[1] + 0.15, p[2]]} rotation-x={-Math.PI / 2} raycast={() => null}><ringGeometry args={[1.1, 1.6, 20]} /><meshBasicMaterial color="#ff5fa2" toneMapped={false} /></mesh>; })}
  </group>);
}
let pressed: string | null = null;
export function press(id: string, on: boolean) { pressed = on ? id : null; patchComp(id, { state: on ? 1 : 0 }); }

function WireMesh({ a, b, color, layout, look, bulge = 0, onPick, selected }: { a: string; b: string; color: string; layout: L; look?: THREE.Material; bulge?: number; onPick?: () => void; selected?: boolean }) {
  const o = useMemo(() => { const w = buildWire(layout.pos(a), layout.pos(b), selected ? "#ffffff" : color, bulge); return look ? ghost(w, look) : w; }, [a, b, color, layout, look, bulge, selected]);
  return <primitive object={o} onClick={onPick && ((e: ThreeEvent<MouseEvent>) => { if (e.delta > 6 || useLab.getState().pending) return; e.stopPropagation(); onPick(); })} />;
}

export default function WireScene({ b, pad }: { b: BoardDef; pad: [number, number, number, number] }) {
  const m = useMemo(() => buildBoard(b), [b]), bb = useMemo(buildBreadboard, []), names = useMemo(() => pinLabelPlane(b), [b]);
  const bench = useLab(benchOf), demo = useLab((s) => !!s.demo), tool = useLab((s) => s.tool), value = useLab((s) => s.value), flip = useLab((s) => s.flip), pending = useLab((s) => s.pending), selected = useLab((s) => s.selected), projectId = useLab((s) => s.projectId), running = useLab((s) => s.running), shot = useLab((s) => s.shot), controls = useThree((s) => s.controls) as any;
  const layout = useLayout(b, OFFBOARD.has(tool as CompType) || ["motor", "servo", "rainbow", "stick"].includes(projectId ?? "") || bench.comps.some((c) => OFFBOARD.has(c.type)));
  const [hot, setHot] = useState<string | null>(null), pinHits = useRef<THREE.InstancedMesh>(null), holeHits = useRef<THREE.InstancedMesh>(null), out = useRef<Readout | null>(null), dirty = useRef(true), rt = useMemo(() => new Runtime(() => ({ board: b, ...benchOf(useLab.getState()) }), (t) => useLab.setState((s) => ({ serial: (s.serial + t).slice(-1600) }))), [b]);
  useEffect(() => { runtime = rt; dirty.current = true; return () => { rt.stop(); runtime = null; playNote(0); }; }, [rt]);
  useEffect(() => { dirty.current = true; }, [bench, running]);
  useEffect(() => { if (demo && shot) rt.start(makeProject(b, shot === "motor" ? "motor" : "blink").code); }, [demo, shot, rt, b]);
  useEffect(() => { if (!running) rt.stop(); }, [running, rt]);
  useEffect(() => { m.glows.forEach((g) => (g.emissiveIntensity = 3)); }, [m]);
  useEffect(() => { const up = () => { if (pressed) press(pressed, false); if (controls) controls.enabled = true; }; window.addEventListener("pointerup", up); return () => window.removeEventListener("pointerup", up); }, [controls]);
  useEffect(() => { const t = new THREE.Matrix4(); b.pins.forEach((p, i) => { const q = layout.pos("pin:" + p.id); pinHits.current!.setMatrixAt(i, t.makeTranslation(...q)); }); holes.forEach((h, i) => holeHits.current!.setMatrixAt(i, t.makeTranslation(h.x, BB.h + 0.3, h.z))); for (const r of [pinHits, holeHits]) { r.current!.instanceMatrix.needsUpdate = true; r.current!.computeBoundingSphere(); } }, [b, layout]);
  const lastNote = useRef(0), meter = useRef(0);
  useFrame((_, dt) => {
    if (running) { rt.distance = useLab.getState().distance; rt.tick(dt * 1000); if (rt.error) useLab.setState({ error: rt.error, running: false }); if (rt.done) { rt.done = false; } if (rt.notes.size !== lastNote.current) { lastNote.current = rt.notes.size; useLab.setState({ notes: [...rt.notes] }); } }
    if (hot && (meter.current += dt) > 0.12) { // the pointer doubles as a voltage meter
      meter.current = 0; const tip = useLab.getState().tip, v = rt.voltage(hot), live = v === null ? "Nothing holds this steady" : `${Math.abs(v) < 0.005 ? "0.00" : v.toFixed(2)} volts right now`; if (tip && tip.live !== live) useLab.setState({ tip: { ...tip, live } });
    }
    if (running || dirty.current) { dirty.current = false; out.current = rt.read(); playNote(running && useLab.getState().sound && document.visibilityState === "visible" ? out.current.tone : 0); m.builtin.forEach((g) => (g.emissiveIntensity = out.current!.builtin * 5)); }
  });
  const project = useMemo(() => (demo ? null : activeProject(b, projectId)), [b, projectId, demo]), next = project?.steps.find((s) => !stepDone(s, bench)) ?? null;
  const comp = tool && tool !== "wire" ? tool : null, ghostHole = comp && hot && !hot.startsWith("pin:") ? hot : null, plan = ghostHole ? { type: comp!, hole: (COMPS[comp!].cross ? "e" : COMPS[comp!].dip ? "g" : ghostHole.replace(/\d+$/, "")) + /\d+$/.exec(ghostHole)![0], flip } : null, okay = plan ? canPlace(bench, plan) : false;
  const inBoard = plan && legHoles(plan).every((h) => holeById.has(h)) && !/^[TB]/.test(plan.hole);
  const strip = hot && !hot.startsWith("pin:") ? holeById.get(hot)!.strip : null;

  const over = (t: string) => { setHot(t); meter.current = 1; if (t.startsWith("pin:")) { const p = b.pins.find((q) => q.id === t.slice(4))!; useLab.setState({ tip: { title: pinTitle(p), text: p.desc, tag: pinTag(p) } }); } else { const h = holeById.get(t)!, rail = /^[TB]/.test(t); useLab.setState({ tip: { title: rail ? (h.strip.endsWith("+") ? "Red plus rail" : "Blue minus rail") : `Hole ${t}`, text: rail ? "The whole long row is joined inside. Perfect for sharing power or ground." : "These five glowing holes are joined by a metal strip inside.", tag: "Breadboard" } }); } };
  const click = (t: string) => {
    const s = useLab.getState(); if (s.demo) return;
    if (comp) { if (plan && okay) { addComp(comp, value || COMPS[comp].def || "", plan.hole, flip); s.set({ hint: null }); } else s.set({ hint: COMPS[comp].dip ? "The display sits across the middle gap and needs five free columns." : COMPS[comp].cross ? "The button sits across the middle gap and needs four free holes." : "That spot is taken or too close to the edge. Try another hole." }); return; }
    if (tool !== "wire") return;
    if (!s.pending) { if (!t.startsWith("pin:") && occupied(bench).has(t)) { s.set({ hint: "That hole is already full. Use another hole in the same glowing strip." }); return; } const p = b.pins.find((q) => "pin:" + q.id === t); if (p?.noUse && !p.layers.includes("comms") && !p.layers.includes("power")) { s.set({ hint: `${pinTitle(p)}: ${p.desc}` }); return; } s.set({ pending: t, hint: null, selected: null }); }
    else { const ok = addWire(s.pending, t); s.set({ pending: ok || s.pending === t ? null : s.pending, hint: ok || s.pending === t ? null : "That hole is already full. Pick another one." }); }
  };
  const mv = (list: string[]) => ({ onPointerMove: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); const t = list[e.instanceId!]; if (t !== hot) over(t); }, onPointerOut: () => { setHot(null); useLab.setState({ tip: null }); }, onClick: (e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); click(list[e.instanceId!]); } });
  const pinIds = useMemo(() => b.pins.map((p) => "pin:" + p.id), [b]), holeIds = useMemo(() => holes.map((h) => h.id), []);
  const slab = useMemo(() => { const g = new THREE.ExtrudeGeometry(rrect(layout.w, layout.z1 - layout.z0, 9), { depth: 4, bevelEnabled: true, bevelSize: 0.7, bevelThickness: 0.7, bevelSegments: 4, curveSegments: 24 }); g.rotateX(-Math.PI / 2); return g; }, [layout]);
  const mid = (layout.z0 + layout.z1) / 2, focusComp = bench.comps.find((c) => c.type === (shot === "motor" ? "motor" : "led")), fp = focusComp ? layout.pos(legHoles(focusComp)[0]) : ([0, 0, 0] as V3);
  const at: V3 = shot === "motor" ? [fp[0] / 10, 0.9, (BB.d / 2 + 24 - mid) / 10] : [fp[0] / 10, 1.6, (fp[2] - mid) / 10];
  // Swing long wires around the number display, so the digits stay in view.
  const face = bench.comps.find((c) => c.type === "digit"), col = face ? +face.hole.slice(1) : 0;
  const sweep = (a: string, z: string) => { const end = [a, z].find((t) => /^[g-j]\d/.test(t)), n = end ? +end.slice(1) : 0; if (!face || !end || n < col || n > col + 4 || !(a + z).includes("pin:")) return 0; return (n < col + 2 ? 26 : -26) * (z === end ? 1 : -1); };
  const dots = [pending, ...(next && !comp ? (next.kind === "wire" ? [next.a, next.b] : []) : [])].filter(Boolean) as string[], span = layout.z1 - layout.z0;
  return (<>
    <CameraRig home={{ pos: [0, Math.max(span, layout.w) * 0.136, Math.max(span, layout.w) * 0.098], at: [0, 0, 0.3] }} pad={pad} ratio={1.02} />
    {shot && shot !== "carousel" && <ShotCam at={at} from={shot === "motor" ? [2.8, 2.2, 5.6] : [1.6, 1.9, 4.2]} to={shot === "motor" ? [-1.4, 1.6, 4.6] : [-0.5, 1.1, 3]} />}
    <group scale={0.1} position-z={-mid / 10}>
      <mesh geometry={slab} material={standMat} position={[0, -4.7, mid]} receiveShadow castShadow />
      <group position={[0, layout.top, layout.zb]}><primitive object={m.root} /><group position-y={0}><primitive object={names} visible={!shot} /></group></group>
      <primitive object={bb} position={[0, BB.h, 0]} />
      <instancedMesh key={b.id} ref={pinHits} args={[undefined, clearMat, b.pins.length]} {...mv(pinIds)}><boxGeometry args={[2.3, 3, 2.3]} /></instancedMesh>
      <instancedMesh ref={holeHits} args={[undefined, clearMat, holes.length]} {...mv(holeIds)}><boxGeometry args={[2.4, 0.8, 2.4]} /></instancedMesh>
      {strip && holes.filter((h) => h.strip === strip).map((h) => <mesh key={h.id} position={[h.x, BB.h + 0.08, h.z]} rotation-x={-Math.PI / 2} raycast={() => null}><planeGeometry args={[2, 2]} /><meshBasicMaterial color={h.id === hot ? "#e8447a" : "#ff9cc4"} transparent opacity={0.75} toneMapped={false} /></mesh>)}
      {dots.map((t, i) => { const p = layout.pos(t); return <mesh key={t + i} position={[p[0], p[1] + 0.4, p[2]]} rotation-x={-Math.PI / 2} raycast={() => null}><ringGeometry args={[1.2, 1.9, 24]} /><meshBasicMaterial color="#ff4d94" toneMapped={false} /></mesh>; })}
      {bench.comps.map((c) => <Part key={c.id} c={c} layout={layout} out={out} selected={c.id === selected} onPick={demo ? undefined : () => useLab.setState({ selected: c.id })} />)}
      {bench.wires.map((w, i) => <WireMesh key={w.id} {...w} layout={layout} bulge={sweep(w.a, w.b) || ((i % 3) - 1) * 1.6} selected={w.id === selected} onPick={demo ? undefined : () => useLab.setState({ selected: w.id })} />)}
      {plan && inBoard && <Part key={comp! + value + plan.hole + flip + okay} c={{ id: "ghost", value: value || COMPS[comp!].def || "", state: 0.5, ...plan }} layout={layout} out={out} look={okay ? ghostMat : badMat} />}
      {pending && hot && hot !== pending && <WireMesh a={pending} b={hot} color="#ff5fa2" layout={layout} look={ghostMat} />}
      {next && !comp && !pending && (next.kind === "part" ? <Part c={{ id: "next", type: next.type, value: next.value, hole: next.hole, state: 0.5 }} layout={layout} out={out} look={ghostMat} /> : <WireMesh a={next.a} b={next.b} color="" layout={layout} look={ghostMat} bulge={sweep(next.a, next.b)} />)}
    </group>
  </>);
}
export { doStep };
