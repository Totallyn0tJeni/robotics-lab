"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { beadGeo, boardLift, buildBoard, LAYER_COLOR, pinLabelPlane, pinPos, THICK } from "@/models/board";
import type { BoardDef, Layer, PinDef } from "@/models/types";
import { useLab } from "@/lib/store";
import { CameraRig, Pedestal } from "./World";

const ORDER: Layer[] = ["power", "ground", "comms", "analog", "gpio"];
const NAME: Record<Layer, string> = { power: "Power", ground: "Ground", gpio: "General pin", analog: "Analog", comms: "Data bus" };
const hidden = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
export const pinTitle = (p: PinDef) => (p.net === "GND" ? "Ground" : p.id.startsWith("GPIO") ? `Pin ${p.num}` : p.label.replace("~", "") ? (p.net ? p.label : /^\d+$/.test(p.label.replace("~", "")) ? p.id : p.label.replace("~", "")) : "Empty socket");
export const pinTag = (p: PinDef) => ORDER.filter((l) => p.layers.includes(l)).map((l) => NAME[l]).join(" · ") || "Special";

export default function ExploreScene({ b, pad }: { b: BoardDef; pad: [number, number, number, number] }) {
  const m = useMemo(() => buildBoard(b), [b]), layers = useLab((s) => s.layers), tour = useLab((s) => s.tour);
  const names = useMemo(() => pinLabelPlane(b), [b]), beads = useRef<THREE.InstancedMesh>(null), hits = useRef<THREE.InstancedMesh>(null), geo = useMemo(beadGeo, []);
  const [hot, setHot] = useState<{ c: THREE.Vector3; s: THREE.Vector3 } | null>(null), pinGeo = useMemo(() => new THREE.BoxGeometry(2.1, 3.4, 2.1), []);
  const pos = useMemo(() => b.pins.map((p) => pinPos(b, p)), [b]), lift = boardLift(b) + THICK;
  useEffect(() => { m.setSilk(layers.silk); }, [m, layers.silk]);
  useEffect(() => { m.glows.forEach((g) => (g.emissiveIntensity = 2.6)); }, [m]);
  useEffect(() => {
    const h = hits.current!, c = beads.current!, t = new THREE.Matrix4(), col = new THREE.Color();
    b.pins.forEach((p, i) => { h.setMatrixAt(i, t.makeTranslation(...pos[i])); const l = ORDER.find((k) => p.layers.includes(k) && layers[k]); c.setColorAt(i, col.set(tour ? "#ff5fa2" : l ? LAYER_COLOR[l] : "#000")); });
    h.instanceMatrix.needsUpdate = true; h.computeBoundingSphere(); c.instanceColor!.needsUpdate = true;
  }, [b, layers, tour, pos]);
  useFrame(({ clock }) => {
    const c = beads.current; if (!c) return; const t = new THREE.Matrix4();
    b.pins.forEach((p, i) => { let s = ORDER.some((k) => p.layers.includes(k) && layers[k]) ? 1 : 0; if (tour) s = p.layers.includes("gpio") ? 1.25 + 0.55 * Math.sin(clock.elapsedTime * 5 - i * 0.25) : 0; t.makeScale(s, s, s).setPosition(pos[i][0], pos[i][1] + 0.7, pos[i][2]); c.setMatrixAt(i, t); });
    c.instanceMatrix.needsUpdate = true;
  });
  const tip = (e: ThreeEvent<PointerEvent>) => {
    const o = e.object;
    if (o === hits.current) { const p = b.pins[e.instanceId!]; e.stopPropagation(); setHot(null); useLab.setState({ tip: { title: pinTitle(p), text: p.desc, tag: pinTag(p) } }); return; }
    const id = o.userData.part, part = b.parts.find((q) => q.id === id); e.stopPropagation();
    if (!part) { setHot(null); if (useLab.getState().tip) useLab.setState({ tip: null }); return; }
    const box = new THREE.Box3(), root = m.root, inv = root.matrixWorld.clone().invert(); box.setFromObject(m.parts.get(id)!).applyMatrix4(inv);
    setHot({ c: box.getCenter(new THREE.Vector3()), s: box.getSize(new THREE.Vector3()).addScalar(0.6) }); useLab.setState({ tip: { title: part.name, text: part.what, tag: "Part" } });
  };
  return (<>
    <CameraRig home={{ pos: [0, Math.max(b.w, 52) * 0.152 + lift / 10, Math.max(b.w, 52) * 0.142], at: [0, lift / 10, 0] }} pad={pad} />
    <Pedestal r={Math.max(4.4, Math.hypot(b.w, b.d) * 0.062)} />
    <group scale={0.1} position-y={lift / 10} onPointerMove={tip} onClick={tip as any} onPointerLeave={() => { setHot(null); useLab.setState({ tip: null }); }}
      onDoubleClick={(e) => { e.stopPropagation(); useLab.setState({ focus: { at: e.point.toArray() as any, dist: 4 } }); }}>
      <primitive object={m.root} />
      <instancedMesh key={b.id + "h"} ref={hits} args={[pinGeo, hidden, b.pins.length]} />
      <instancedMesh key={b.id + "b"} ref={beads} args={[geo, undefined, b.pins.length]} raycast={() => null} frustumCulled={false}><meshPhysicalMaterial roughness={0.3} clearcoat={1} /></instancedMesh>
      {layers.names && <primitive object={names} />}
      {hot && <lineSegments position={hot.c} raycast={() => null}><edgesGeometry args={[new THREE.BoxGeometry(...hot.s.toArray())]} /><lineBasicMaterial color="#ff7fae" toneMapped={false} /></lineSegments>}
    </group>
  </>);
}
