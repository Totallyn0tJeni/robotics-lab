"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { boardLift, buildBoard, pinLabelPlane, pinTop, THICK, toLocal } from "@/models/board";
import { BB, buildBreadboard, buildComp, buildLead, buildWire, COMPS, holeById, holes, LED_COLOR, type CompType } from "@/models/components";
import { canvas, rrect, tex } from "@/models/kit";
import type { BoardDef } from "@/models/types";
import { addComp, addWire, benchOf, canPlace, doStep, occupied, patchComp, stepDone, useLab } from "@/lib/store";
import { activeProject, makeProject } from "@/data/projects";
import { inspect, legHoles, type Comp } from "@/sim/circuit";
import { Runtime, type Readout } from "@/sim/runtime";
import { pinTag, pinTitle } from "./ExploreScene";
import { CameraRig, ShotCam, standMat } from "./World";

const clearMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const ghostMat = new THREE.MeshBasicMaterial({ color: "#ff5fa2", transparent: true, opacity: 0.55, toneMapped: false }), badMat = new THREE.MeshBasicMaterial({ color: "#8b8494", transparent: true, opacity: 0.4 });
const ghost = (o: THREE.Object3D, m: THREE.Material) => { o.traverse((x) => { if ((x as THREE.Mesh).isMesh) { (x as THREE.Mesh).material = m; x.castShadow = false; } x.raycast = () => {}; }); return o; };
let haloMap: THREE.Texture | null = null;
/** Soft round glow, drawn once on a canvas. */
function haloTex() { if (haloMap) return haloMap; const [c, x] = canvas(128, 128), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.25, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (haloMap = tex(c)); }
export let runtime: Runtime | null = null;
/** Runs the code on screen, unless the wiring would damage something. */
export function runCode(code: string) { const s = useLab.getState(); if (!runtime) return; const bad = inspect(runtime.getCircuit()).filter((w) => w.level === "stop"); if (bad.length) { s.set({ error: { message: "Fix the red wiring warning first. Then press Run.", line: 0 }, running: false }); return; } s.set({ serial: "", error: null, notes: [] }); runtime.start(code); s.set({ running: !runtime.error, error: runtime.error }); }
export function stopCode() { runtime?.stop(); useLab.setState({ running: false }); }

const OFF: Partial<Record<CompType, number>> = { motor: 1, servo: 1 };
type V3 = [number, number, number];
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
  const legs = legHoles(c), a = layout.pos(c.flip ? legs[legs.length - 1] : legs[0]), light = useRef<THREE.PointLight>(null), halo = useRef<THREE.SpriteMaterial>(null), spin = useRef(0), isOff = !!OFF[c.type], home: V3 = c.type === "motor" ? [a[0], 5, BB.d / 2 + 18] : [a[0] + 4, 0, BB.d / 2 + 18];
  const ends: V3[] = c.type === "motor" ? [[home[0] - 3, 14, home[2] - 14], [home[0] + 3, 14, home[2] - 14]] : [[home[0] - 11, 5, home[2] - 2], [home[0] - 11, 5, home[2]], [home[0] - 11, 5, home[2] + 2]];
  const lead = useMemo(() => { if (!isOff) return null; const g = new THREE.Group(), cols = c.type === "motor" ? ["#e0394a", "#22222a"] : ["#7a4a2a", "#e0394a", "#f0872c"]; legs.forEach((h, i) => g.add(buildLead(ends[i], layout.pos(h), cols[i]))); if (look) ghost(g, look); return g; }, [c.hole, c.flip, c.type, look, layout]); // eslint-disable-line react-hooks/exhaustive-deps
  const bits = useMemo(() => { const r: Record<string, THREE.Object3D> = {}; obj.traverse((o) => { for (const k of ["lens", "knob", "rotor", "horn", "cap"]) if (o.userData[k]) r[k] = o; }); return r; }, [obj]);
  useEffect(() => { if (bits.cap) bits.cap.position.y = 4.4 - (c.state > 0.5 ? 0.9 : 0); if (bits.knob) bits.knob.rotation.y = 2.3 - c.state * 4.6; }, [bits, c.state]);
  useFrame((_, dt) => {
    if (look) return; const r = out.current; if (!r) return;
    if (bits.lens) { const v = r.led[c.id] ?? 0; ((bits.lens as THREE.Mesh).material as THREE.MeshPhysicalMaterial).emissiveIntensity = v * 1.5; if (light.current) light.current.intensity = v * 7; if (halo.current) halo.current.opacity = v * 0.85; }
    if (bits.rotor) { spin.current += ((r.motor[c.id] ?? 0) * 26 - spin.current) * (1 - Math.exp(-dt * 3)); bits.rotor.rotation.z += spin.current * Math.min(dt, 0.05); }
    if (bits.horn && r.servo[c.id] != null) { const g = ((r.servo[c.id]! - 90) * Math.PI) / 180, d = g - bits.horn.rotation.y; bits.horn.rotation.y += Math.sign(d) * Math.min(Math.abs(d), dt * 10); }
  });
  const ev = onPick ? {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => { if (c.type === "button") { e.stopPropagation(); press(c.id, true); } },
    onClick: (e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); onPick(); },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); useLab.setState({ tip: { title: COMPS[c.type].name, text: COMPS[c.type].what, tag: c.type === "button" ? "Hold to press" : "Click to change" } }); },
  } : {};
  return (<group {...ev}>
    <group position={isOff ? home : a} rotation-y={c.flip && !isOff ? Math.PI : 0}><primitive object={obj} />{c.type === "led" && !look && <pointLight ref={light} position={[1.27, 13, 0]} color={LED_COLOR[c.value]} intensity={0} distance={9} decay={2} />}{c.type === "led" && !look && <sprite position={[1.27, 11.5, 0]} scale={26} raycast={() => null}><spriteMaterial ref={halo} map={haloTex()} color={LED_COLOR[c.value]} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>}</group>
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
  const layout = useLayout(b, tool === "motor" || tool === "servo" || projectId === "motor" || projectId === "servo" || bench.comps.some((c) => OFF[c.type]));
  const [hot, setHot] = useState<string | null>(null), pinHits = useRef<THREE.InstancedMesh>(null), holeHits = useRef<THREE.InstancedMesh>(null), out = useRef<Readout | null>(null), dirty = useRef(true), rt = useMemo(() => new Runtime(() => ({ board: b, ...benchOf(useLab.getState()) }), (t) => useLab.setState((s) => ({ serial: (s.serial + t).slice(-1600) }))), [b]);
  useEffect(() => { runtime = rt; dirty.current = true; return () => { rt.stop(); runtime = null; }; }, [rt]);
  useEffect(() => { dirty.current = true; }, [bench, running]);
  useEffect(() => { if (demo && shot) rt.start(makeProject(b, shot === "motor" ? "motor" : "blink").code); }, [demo, shot, rt, b]);
  useEffect(() => { if (!running) rt.stop(); }, [running, rt]);
  useEffect(() => { m.glows.forEach((g) => (g.emissiveIntensity = 3)); }, [m]);
  useEffect(() => { const up = () => { if (pressed) press(pressed, false); if (controls) controls.enabled = true; }; window.addEventListener("pointerup", up); return () => window.removeEventListener("pointerup", up); }, [controls]);
  useEffect(() => { const t = new THREE.Matrix4(); b.pins.forEach((p, i) => { const q = layout.pos("pin:" + p.id); pinHits.current!.setMatrixAt(i, t.makeTranslation(...q)); }); holes.forEach((h, i) => holeHits.current!.setMatrixAt(i, t.makeTranslation(h.x, BB.h + 0.3, h.z))); for (const r of [pinHits, holeHits]) { r.current!.instanceMatrix.needsUpdate = true; r.current!.computeBoundingSphere(); } }, [b, layout]);
  const lastNote = useRef(0);
  useFrame((_, dt) => {
    if (running) { rt.distance = useLab.getState().distance; rt.tick(dt * 1000); if (rt.error) useLab.setState({ error: rt.error, running: false }); if (rt.done) { rt.done = false; } if (rt.notes.size !== lastNote.current) { lastNote.current = rt.notes.size; useLab.setState({ notes: [...rt.notes] }); } }
    if (running || dirty.current) { dirty.current = false; out.current = rt.read(); m.builtin.forEach((g) => (g.emissiveIntensity = out.current!.builtin * 5)); }
  });
  const project = useMemo(() => (demo ? null : activeProject(b, projectId)), [b, projectId, demo]), next = project?.steps.find((s) => !stepDone(s, bench)) ?? null;
  const comp = tool && tool !== "wire" ? tool : null, ghostHole = comp && hot && !hot.startsWith("pin:") ? hot : null, plan = ghostHole ? { type: comp!, hole: COMPS[comp!].cross ? "e" + ghostHole.replace(/\D/g, "") : ghostHole, flip } : null, okay = plan ? canPlace(bench, plan) : false;
  const inBoard = plan && legHoles(plan).every((h) => holeById.has(h)) && !/^[TB]/.test(plan.hole);
  const strip = hot && !hot.startsWith("pin:") ? holeById.get(hot)!.strip : null;

  const over = (t: string) => { setHot(t); if (t.startsWith("pin:")) { const p = b.pins.find((q) => q.id === t.slice(4))!; useLab.setState({ tip: { title: pinTitle(p), text: p.desc, tag: pinTag(p) } }); } else { const h = holeById.get(t)!, rail = /^[TB]/.test(t); useLab.setState({ tip: { title: rail ? (h.strip.endsWith("+") ? "Red plus rail" : "Blue minus rail") : `Hole ${t}`, text: rail ? "The whole long row is joined inside. Perfect for sharing power or ground." : "These five glowing holes are joined by a metal strip inside.", tag: "Breadboard" } }); } };
  const click = (t: string) => {
    const s = useLab.getState(); if (s.demo) return;
    if (comp) { if (plan && okay) { addComp(comp, value || COMPS[comp].def || "", plan.hole, flip); s.set({ hint: null }); } else s.set({ hint: COMPS[comp].cross ? "The button sits across the middle gap and needs four free holes." : "That spot is taken or too close to the edge. Try another hole." }); return; }
    if (tool !== "wire") return;
    if (!s.pending) { if (!t.startsWith("pin:") && occupied(bench).has(t)) { s.set({ hint: "That hole is already full. Use another hole in the same glowing strip." }); return; } const p = b.pins.find((q) => "pin:" + q.id === t); if (p?.noUse && !p.layers.includes("comms") && !p.layers.includes("power")) { s.set({ hint: `${pinTitle(p)}: ${p.desc}` }); return; } s.set({ pending: t, hint: null, selected: null }); }
    else { const ok = addWire(s.pending, t); s.set({ pending: ok || s.pending === t ? null : s.pending, hint: ok || s.pending === t ? null : "That hole is already full. Pick another one." }); }
  };
  const mv = (list: string[]) => ({ onPointerMove: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); const t = list[e.instanceId!]; if (t !== hot) over(t); }, onPointerOut: () => { setHot(null); useLab.setState({ tip: null }); }, onClick: (e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); click(list[e.instanceId!]); } });
  const pinIds = useMemo(() => b.pins.map((p) => "pin:" + p.id), [b]), holeIds = useMemo(() => holes.map((h) => h.id), []);
  const slab = useMemo(() => { const g = new THREE.ExtrudeGeometry(rrect(layout.w, layout.z1 - layout.z0, 9), { depth: 4, bevelEnabled: true, bevelSize: 0.7, bevelThickness: 0.7, bevelSegments: 4, curveSegments: 24 }); g.rotateX(-Math.PI / 2); return g; }, [layout]);
  const mid = (layout.z0 + layout.z1) / 2, focusComp = bench.comps.find((c) => c.type === (shot === "motor" ? "motor" : "led")), fp = focusComp ? layout.pos(legHoles(focusComp)[0]) : ([0, 0, 0] as V3);
  const at: V3 = shot === "motor" ? [fp[0] / 10, 0.9, (BB.d / 2 + 24 - mid) / 10] : [fp[0] / 10, 1.6, (fp[2] - mid) / 10];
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
      {bench.wires.map((w, i) => <WireMesh key={w.id} {...w} layout={layout} bulge={((i % 3) - 1) * 1.6} selected={w.id === selected} onPick={demo ? undefined : () => useLab.setState({ selected: w.id })} />)}
      {plan && inBoard && <Part key={comp! + value + plan.hole + flip + okay} c={{ id: "ghost", value: value || COMPS[comp!].def || "", state: 0.5, ...plan }} layout={layout} out={out} look={okay ? ghostMat : badMat} />}
      {pending && hot && hot !== pending && <WireMesh a={pending} b={hot} color="#ff5fa2" layout={layout} look={ghostMat} />}
      {next && !comp && !pending && (next.kind === "part" ? <Part c={{ id: "next", type: next.type, value: next.value, hole: next.hole, state: 0.5 }} layout={layout} out={out} look={ghostMat} /> : <WireMesh a={next.a} b={next.b} color="" layout={layout} look={ghostMat} />)}
    </group>
  </>);
}
export { doStep };
