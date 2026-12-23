"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { boardLift, buildBoard, partRot, solderGeo, solderJoints, solderSide, THICK, toLocal } from "@/models/board";
import { buildIron } from "@/models/components";
import { buildPart } from "@/models/parts";
import type { BoardDef } from "@/models/types";
import { useLab } from "@/lib/store";
import { CameraRig, Pedestal, ShotCam } from "./World";

const HOLD = 0.5, tin = () => new THREE.MeshPhysicalMaterial({ color: "#c3c7cf", metalness: 1, roughness: 0.3, clearcoat: 0.4 });
const bounce = (t: number) => { if (t >= 1) return 1; const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
const NONE: string[] = [], NOJ: Record<number, "good" | "cold"> = {};
/** Position of the pointer in the canvas, tracked for drags that start in the parts tray. */
export const pointer = { x: 0, y: 0 };

export function setJoint(id: string, i: number, v: "good" | "cold") { useLab.setState((s) => ({ joints: { ...s.joints, [id]: { ...s.joints[id], [i]: v } } })); }
export function placePart(b: BoardDef, id: string) {
  const p = b.parts.find((q) => q.id === id)!; useLab.setState((s) => ({ placed: { ...s.placed, [b.id]: [...(s.placed[b.id] ?? []).filter((x) => x !== id), id] }, card: { title: p.name, text: p.what }, hint: null, drag: null }));
}

function DragPart({ b, id, lift }: { b: BoardDef; id: string; lift: number }) {
  const { camera, gl } = useThree(), g = useRef<THREE.Group>(null), ring = useRef<THREE.Mesh>(null), def = b.parts.find((p) => p.id === id)!;
  const obj = useMemo(() => { const o = buildPart(def); o.rotation.y = partRot(def); return o; }, [def]), size = useMemo(() => new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()), [obj]);
  const [tx, tz] = toLocal(b, def.x, def.y), tmp = useMemo(() => ({ ray: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -(lift + 9) / 10), v: new THREE.Vector3(), out: null as number | null, start: new THREE.Vector3() }), [lift]);
  useEffect(() => {
    const up = () => {
      const p = g.current?.position; if (!p) return; const near = Math.hypot(p.x - tx, p.z - tz) < Math.max(9, Math.min(size.x, size.z) * 0.8), r = gl.domElement.getBoundingClientRect(), over = pointer.x > r.left && pointer.x < r.right;
      if (near) placePart(b, id); else { tmp.out = 0; tmp.start.copy(p); if (over) useLab.setState({ hint: `Not quite. The ${def.name.toLowerCase()} belongs on the glowing pink spot.` }); setTimeout(() => useLab.setState((s) => (s.drag === id ? { drag: null } : {})), 380); }
    };
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up); return () => { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, [b, id]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ clock }, dt) => {
    if (!g.current) return; const p = g.current.position;
    if (tmp.out !== null) { tmp.out = Math.min(1, tmp.out + dt / 0.36); const e = tmp.out; p.set(tmp.start.x + (60 - tmp.start.x) * e * e, 9 + Math.sin(e * Math.PI) * 14, tmp.start.z); g.current.scale.setScalar(Math.max(0.01, 1 - e)); return; }
    const r = gl.domElement.getBoundingClientRect(); tmp.ray.setFromCamera(new THREE.Vector2(((pointer.x - r.left) / r.width) * 2 - 1, -((pointer.y - r.top) / r.height) * 2 + 1), camera);
    if (tmp.ray.ray.intersectPlane(tmp.plane, tmp.v)) { tmp.v.multiplyScalar(10); const d = Math.hypot(tmp.v.x - tx, tmp.v.z - tz), pull = d < 8 ? 0.6 : 0; p.set(tmp.v.x + (tx - tmp.v.x) * pull, 9 - pull * 6, tmp.v.z + (tz - tmp.v.z) * pull); }
    if (ring.current) (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.25 * Math.sin(clock.elapsedTime * 7);
  });
  return (<><group ref={g} position={[0, 9, 0]}><primitive object={obj} /></group>
    <mesh ref={ring} position={[tx, 0.12, tz]} rotation-x={-Math.PI / 2} renderOrder={2}><planeGeometry args={[size.x + 1.4, size.z + 1.4]} /><meshBasicMaterial color="#ff4d94" transparent depthWrite={false} toneMapped={false} /></mesh></>);
}

function Smoke({ at, dir }: { at: React.RefObject<{ on: boolean; p: THREE.Vector3 }>; dir: number }) {
  const N = 26, ref = useRef<THREE.InstancedMesh>(null), ps = useMemo(() => Array.from({ length: N }, () => ({ life: 1, p: new THREE.Vector3(), v: new THREE.Vector3() })), []), n = useRef(0), t = useMemo(() => new THREE.Matrix4(), []);
  useFrame((_, dt) => {
    if (at.current.on && (n.current += dt) > 0.05) { n.current = 0; const q = ps.find((x) => x.life >= 1); if (q) { q.life = 0; q.p.copy(at.current.p); q.v.set((Math.random() - 0.5) * 4, dir * (9 + Math.random() * 5), (Math.random() - 0.5) * 4); } }
    ps.forEach((q, i) => { q.life = Math.min(1, q.life + dt / 1.1); q.p.addScaledVector(q.v, dt); const s = q.life >= 1 ? 0 : (0.5 + q.life * 2.6) * (1 - q.life); t.makeScale(s, s, s).setPosition(q.p); ref.current!.setMatrixAt(i, t); }); ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false} raycast={() => null}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#e9dcf5" transparent opacity={0.16} depthWrite={false} /></instancedMesh>;
}
function Confetti() {
  const N = 140, ref = useRef<THREE.InstancedMesh>(null), t = useRef(0), o = useMemo(() => new THREE.Object3D(), []);
  const ps = useMemo(() => Array.from({ length: N }, () => ({ v: [(Math.random() - 0.5) * 9, 6 + Math.random() * 7, (Math.random() - 0.5) * 9], r: Math.random() * 9 })), []);
  useEffect(() => { const c = new THREE.Color(), pal = ["#ff4d94", "#ffd23f", "#8f6bff", "#4fd18b", "#fce4ec"]; ps.forEach((_, i) => ref.current!.setColorAt(i, c.set(pal[i % 5]))); ref.current!.instanceColor!.needsUpdate = true; }, [ps]);
  useFrame((_, dt) => { t.current += dt; const s = t.current; ps.forEach((p, i) => { o.position.set(p.v[0] * s * 0.7, 1 + p.v[1] * s - 6.5 * s * s, p.v[2] * s * 0.7); o.rotation.set(p.r + s * 5, p.r * 2 + s * 3, s * 4); o.scale.setScalar(s < 2.6 ? 1 : 0); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); }); ref.current!.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false} raycast={() => null}><planeGeometry args={[0.2, 0.12]} /><meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} /></instancedMesh>;
}

export default function BuildScene({ b, pad }: { b: BoardDef; pad: [number, number, number, number] }) {
  const m = useMemo(() => buildBoard(b), [b]), shot = useLab((s) => s.shot), realPlaced = useLab((s) => s.placed[b.id]) ?? NONE, done = useLab((s) => s.joints[b.id]) ?? NOJ, soldering = useLab((s) => s.solder), drag = useLab((s) => s.drag), auto = useLab((s) => s.autoSolder);
  const joints = useMemo(() => solderJoints(b), [b]), side = solderSide(b), all = useMemo(() => b.parts.map((p) => p.id), [b]);
  const placed = shot ? all : realPlaced, work = soldering || shot === "solder", complete = !shot && realPlaced.length === all.length && joints.every((_, i) => done[i] === "good"), powered = complete && !soldering;
  const flip = useRef<THREE.Group>(null), controls = useThree((s) => s.controls) as any, lift = boardLift(b) + THICK, drops = useRef(new Map<string, number>()), seen = useRef(new Set(realPlaced)), shotT = useRef(0);
  const pads = useMemo(() => joints.map((j) => { const [x, z] = toLocal(b, j.x, j.y); return new THREE.Vector3(x, side === "bottom" ? -THICK : 0, z); }), [b, joints, side]);
  const good = useRef<THREE.InstancedMesh>(null), cold = useRef<THREE.InstancedMesh>(null), rings = useRef<THREE.InstancedMesh>(null), hits = useRef<THREE.InstancedMesh>(null), iron = useRef<THREE.Group>(null), ironObj = useMemo(buildIron, []), geo = useMemo(() => [solderGeo(false), solderGeo(true)], []), live = useRef(new Map<number, number>());
  const heat = useRef({ i: -1, t: 0, down: false, at: 0 }), smoke = useRef({ on: false, p: new THREE.Vector3() }), hover = useRef(new THREE.Vector3(0, 0, 0)), shown = useRef(false), sg = side === "bottom" ? -1 : 1;
  const shotJoint = Math.floor(joints.length * 0.55);

  useEffect(() => { for (const id of realPlaced) if (!seen.current.has(id)) { seen.current.add(id); drops.current.set(id, 0); } seen.current = new Set(realPlaced); }, [realPlaced]);
  useEffect(() => { m.parts.forEach((o, id) => (o.visible = placed.includes(id))); }, [m, placed]);
  useEffect(() => { m.glows.forEach((g) => (g.emissiveIntensity = powered || shot === "chip" ? 5 : 0)); }, [m, powered, shot]);
  useEffect(() => { shotT.current = 0; }, [shot]);
  useEffect(() => { const up = () => { const h = heat.current; if (h.down && h.i >= 0 && done[h.i] !== "good") { const held = (performance.now() - h.at) / 1000; if (held >= HOLD) setJoint(b.id, h.i, "good"); else if (held > 0.06) { setJoint(b.id, h.i, "cold"); useLab.setState({ hint: "That one is a cold joint: dull and weak. Hold a little longer to melt it again." }); } } heat.current = { i: -1, t: 0, down: false, at: 0 }; smoke.current.on = false; if (controls) controls.enabled = true; }; window.addEventListener("pointerup", up); return () => window.removeEventListener("pointerup", up); }, [b, done, controls]);
  useEffect(() => { if (soldering && complete) { const t = setTimeout(() => useLab.setState((s) => ({ solder: false, autoSolder: false, card: { title: "It powers on!", text: `You just built a ${b.name}. Every part placed, every joint shiny.` }, hint: null, camKey: s.camKey + 1 })), 700); return () => clearTimeout(t); } }, [soldering, complete, b]);

  const mat = useMemo(() => new THREE.Matrix4(), []), q0 = useMemo(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), side === "bottom" ? Math.PI : 0), [side]), sc = useMemo(() => new THREE.Vector3(), []), autoN = useRef(0);
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05), el = clock.elapsedTime;
    if (flip.current) { const goal = work && side === "bottom" ? Math.PI : 0; flip.current.rotation.x += (goal - flip.current.rotation.x) * (shot ? 1 : 1 - Math.exp(-dt * 5)); flip.current.position.y = lift / 10 + Math.sin(flip.current.rotation.x) * (b.d / 20) + (flip.current.rotation.x / Math.PI) * 1.1; }
    drops.current.forEach((t, id) => { t += dt / 0.5; m.parts.get(id)!.position.y = 14 * (1 - bounce(t)); if (t >= 1) drops.current.delete(id); else drops.current.set(id, t); });
    if (shot === "chip") { shotT.current += dt; const t = Math.max(0, (shotT.current - 0.5) / 0.9); m.parts.get("mcu")?.position.setY(28 * (1 - bounce(Math.min(1, t)))); const mx = m.parts.get("matrix"); if (mx) mx.position.y = 28 * (1 - bounce(Math.min(1, t))); }
    if (!good.current) return;
    const h = heat.current;
    if (shot === "solder") { shotT.current += dt; h.i = shotJoint; h.t = Math.max(0, (shotT.current - 0.9) / 1.6) * HOLD; h.down = h.t > 0 && shotT.current < 2.8; }
    else if (h.down && h.i >= 0 && done[h.i] !== "good") { h.t += dt; if (h.t >= HOLD) { setJoint(b.id, h.i, "good"); useLab.setState({ hint: null }); } }
    if (auto && soldering) { autoN.current += dt * Math.max(24, joints.length / 2.5); while (autoN.current > 1) { autoN.current--; const cur = useLab.getState().joints[b.id] ?? NOJ, i = joints.findIndex((_, k) => cur[k] !== "good"); if (i < 0) break; hover.current.copy(pads[i]); setJoint(b.id, i, "good"); } }
    pads.forEach((p, i) => {
      const st = shot === "solder" ? (i < shotJoint ? "good" : undefined) : done[i], heating = h.i === i && h.down, target = st === "good" ? 1 : heating || (shot === "solder" && i === shotJoint) ? Math.min(1, h.t / HOLD) * 0.98 : 0, cur = live.current.get(i) ?? 0, v = cur + (target - cur) * (1 - Math.exp(-dt * 16)); live.current.set(i, v);
      const show = work || (side === "top" && st === "good"); mat.compose(p, q0, sc.setScalar(show ? Math.max(0.0001, v) : 0.0001)); good.current!.setMatrixAt(i, mat); mat.compose(p, q0, sc.setScalar(show && st === "cold" && !heating ? 1 : 0.0001)); cold.current!.setMatrixAt(i, mat);
      const need = work && st !== "good" && !shot, s = need ? 1 + 0.12 * Math.sin(el * 5 + i * 0.4) : 0.0001; mat.compose(sc.copy(p).setY(p.y + sg * 0.12), q0, new THREE.Vector3(s, s, s)); rings.current!.setMatrixAt(i, mat);
    });
    for (const r of [good, cold, rings]) r.current!.instanceMatrix.needsUpdate = true;
    if (iron.current) { const tgt = shot === "solder" ? pads[shotJoint] : h.i >= 0 ? pads[h.i] : hover.current, up = h.down || auto ? 1.2 : 6; const y = tgt.y + sg * up; iron.current.position.lerp(sc.set(tgt.x + 0.5, y, tgt.z), 1 - Math.exp(-dt * 20)); iron.current.visible = work && (shown.current || !!shot || auto);
      ironObj.traverse((o) => { if (o.userData.tip) ((o as THREE.Mesh).material as THREE.MeshPhysicalMaterial).emissiveIntensity = h.down ? 3.4 : 0.7; }); }
    smoke.current.on = h.down && h.t > 0.1; smoke.current.p.set(tgtOr(h.i, pads).x, pads[0] ? pads[0].y + sg * 2 : 0, tgtOr(h.i, pads).z);
  });
  const [mx, mz] = (() => { const p = b.parts.find((q) => q.id === "mcu") ?? b.parts[0]; return toLocal(b, p.x, p.y); })(), sj = pads[shotJoint];
  const solderAt: [number, number, number] = side === "bottom" ? [sj.x / 10, (lift + 11 + THICK) / 10, -sj.z / 10] : [sj.x / 10, lift / 10, sj.z / 10];
  return (<>
    <CameraRig home={{ pos: [0, Math.max(b.w, 60) * 0.145, Math.max(b.w, 60) * 0.1], at: [0, 0.5, 0] }} pad={pad} />
    {shot === "chip" && <ShotCam at={[mx / 10, lift / 10 + 0.2, mz / 10]} from={[2.4, 3.4, 4.6]} to={[-0.6, 2.4, 3.8]} />}
    {shot === "solder" && <ShotCam at={solderAt} from={[-1.2, 1.7, 2.5]} to={[-0.7, 1.1, 1.8]} />}
    <Pedestal r={Math.max(4.4, Math.hypot(b.w, b.d) * 0.062)} />
    <group ref={flip} position-y={lift / 10}><group scale={0.1}>
      <primitive object={m.root} />
      {drag && !shot && <DragPart key={drag} b={b} id={drag} lift={lift} />}
      <instancedMesh key={b.id + "g"} ref={good} args={[geo[0], undefined, joints.length]} frustumCulled={false} raycast={() => null}><primitive object={useMemo(tin, [])} attach="material" /></instancedMesh>
      <instancedMesh key={b.id + "c"} ref={cold} args={[geo[1], undefined, joints.length]} frustumCulled={false} raycast={() => null}><meshStandardMaterial color="#77777d" roughness={0.95} metalness={0.2} /></instancedMesh>
      <instancedMesh key={b.id + "r"} ref={rings} args={[undefined, undefined, joints.length]} frustumCulled={false} raycast={() => null}><torusGeometry args={[1.15, 0.13, 6, 24]} onUpdate={(g: THREE.TorusGeometry) => { if (!g.userData.f) { g.rotateX(Math.PI / 2); g.userData.f = 1; } }} /><meshBasicMaterial color="#ff5fa2" toneMapped={false} /></instancedMesh>
      {soldering && <instancedMesh key={b.id + "h" + joints.length} args={[undefined, undefined, joints.length]} frustumCulled={false}
        ref={(o: THREE.InstancedMesh | null) => { hits.current = o; if (o) { pads.forEach((p, i) => o.setMatrixAt(i, mat.makeTranslation(p.x, p.y + sg * 0.6, p.z))); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); } }}
        onPointerDown={(e) => { e.stopPropagation(); if (controls) controls.enabled = false; heat.current = { i: e.instanceId!, t: 0, down: true, at: performance.now() }; shown.current = true; }}
        onPointerMove={(e) => { e.stopPropagation(); shown.current = true; hover.current.copy(pads[e.instanceId!]); const h = heat.current; if (h.down && h.i !== e.instanceId) heat.current = { i: e.instanceId!, t: 0, down: true, at: performance.now() }; }}
      ><boxGeometry args={[2.4, 2.2, 2.4]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></instancedMesh>}
      <group ref={iron} visible={false}><group rotation-x={side === "bottom" ? Math.PI : 0}><primitive object={ironObj} /></group></group>
      <Smoke at={smoke} dir={sg} />
    </group></group>
    {powered && <Confetti />}
  </>);
}
const tgtOr = (i: number, p: THREE.Vector3[]) => p[Math.max(0, i)] ?? new THREE.Vector3();
