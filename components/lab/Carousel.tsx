"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { boards } from "@/data/boards";
import { boardLift, buildBoard, THICK } from "@/models/board";
import type { BoardDef } from "@/models/types";
import { go, useLab } from "@/lib/store";
import { CameraRig, Pedestal } from "./World";

const R = 25.5, NEAR = 4, STEP = (Math.PI * 2) / boards.length;
const away = (x: number, i: number) => { const n = boards.length; return Math.min((x - i + n) % n, (i - x + n) % n); };
function Spinner({ b, active }: { b: BoardDef; active: boolean }) {
  const m = useMemo(() => buildBoard(b), [b]), g = useRef<THREE.Group>(null), pr = Math.max(4, Math.hypot(b.w, b.d) * 0.056);
  useEffect(() => () => m.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose()), [m]); // textures are kept, shapes are freed
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += Math.min(dt, 0.1) * (active ? 0.35 : 0.12); });
  return (<group ref={g} rotation-y={0.5}><Pedestal r={pr} /><group scale={0.1} position-y={(boardLift(b) + THICK) / 10}><primitive object={m.root} /></group></group>);
}
export default function Carousel({ pad }: { pad: [number, number, number, number] }) {
  const id = useLab((s) => s.boardId), shot = useLab((s) => s.shot === "carousel"), i = boards.findIndex((b) => b.id === id);
  const ring = useRef<THREE.Group>(null), angle = useRef(-i * STEP), [n, setN] = useState(1);
  // Build boards one per frame, nearest first, so the page never freezes for long.
  const order = useMemo(() => boards.map((_, k) => k).sort((a, b) => { const d = (x: number) => away(x, i); return d(a) - d(b); }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (n < boards.length) { const t = setTimeout(() => setN(n + 1), 60); return () => clearTimeout(t); } }, [n]);
  useFrame((_, dt) => {
    if (shot) angle.current -= dt * STEP * 0.9;
    else { let d = -i * STEP - angle.current; d = Math.atan2(Math.sin(d), Math.cos(d)); angle.current += d * (1 - Math.exp(-Math.min(dt, 0.1) * 5)); }
    if (ring.current) ring.current.rotation.y = angle.current;
  });
  return (<>
    <CameraRig home={{ pos: [0, 8.6, 19], at: [0, 0.2, 0] }} pad={pad} min={8} max={40} />
    <group position-z={-R}><group ref={ring}>
      {boards.map((b, k) => away(k, i) > NEAR ? null : (
        <group key={b.id} rotation-y={k * STEP}><group position-z={R}
          onClick={(e) => { e.stopPropagation(); if (e.delta > 6) return; if (b.id === id) go({ view: "work" }); else useLab.setState({ boardId: b.id }); }}
          onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
          {away(k, i) === 0 || order.indexOf(k) < n ? <Spinner b={b} active={b.id === id} /> : <Pedestal r={4.5} />}
        </group></group>))}
    </group></group>
  </>);
}
