"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { pi4 } from "@/models/boards/pi4";
import { uno } from "@/models/boards/uno";
import { buildBoard } from "@/models/board";
import { Lights, Pedestal } from "./lab/World";

function Pair() {
  const g = useRef<THREE.Group>(null), [a, b] = useMemo(() => [buildBoard(pi4), buildBoard(uno)], []); useMemo(() => [a, b].forEach((m) => m.glows.forEach((x) => (x.emissiveIntensity = 2.5))), [a, b]);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += Math.min(dt, 0.1) * 0.22; });
  return (<group ref={g} rotation-y={-0.45}><Pedestal r={8.2} /><group scale={0.1}><primitive object={a.root} position={[4, 5, 29]} rotation={[0, 0.12, 0]} /><primitive object={b.root} position={[-6, 5, -31]} rotation={[0, -0.18, 0]} /></group></group>);
}
export default function Hero() {
  return (<Canvas shadows={{ type: THREE.PCFSoftShadowMap }} dpr={[1, 1.75]} camera={{ fov: 30, position: [0, 15, 23] }} gl={{ toneMapping: THREE.ACESFilmicToneMapping }} aria-label="A Raspberry Pi 4 and an Arduino Uno turning slowly on a stand" style={{ touchAction: "pan-y" }}>
    <Lights size={10} /><Pair /><OrbitControls enableZoom={false} enablePan={false} minPolarAngle={0.5} maxPolarAngle={1.35} target={[0, 0, 0]} />
  </Canvas>);
}
