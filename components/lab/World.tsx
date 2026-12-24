"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Bloom, EffectComposer, FXAA, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { pedestalGeo } from "@/models/components";
import { useLab } from "@/lib/store";

/** Studio lighting made in code: a virtual room for reflections, plus one soft key light. */
export function Lights({ size = 12 }: { size?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => { const p = new THREE.PMREMGenerator(gl), t = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = t; scene.environmentIntensity = 0.62; return () => { scene.environment = null; t.dispose(); p.dispose(); }; }, [gl, scene]);
  return (<>
    <directionalLight position={[-7, 15, 8]} intensity={2.1} color="#fff3ea" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.025} shadow-radius={5}>
      <orthographicCamera attach="shadow-camera" args={[-size, size, size, -size, 1, 45]} />
    </directionalLight>
    <directionalLight position={[10, 5, -9]} intensity={0.9} color="#b28cff" />
    <hemisphereLight args={["#d9c4ff", "#3a1c2b", 0.35]} />
  </>);
}
export const standMat = new THREE.MeshPhysicalMaterial({ color: "#6d4a7e", roughness: 0.62, clearcoat: 0.15 });
export function Pedestal({ r }: { r: number }) { const g = useMemo(() => pedestalGeo(r), [r]); return <mesh geometry={g} material={standMat} receiveShadow castShadow />; }

/**
 * light: glow and smooth edges only. full: adds soft contact shadows.
 * Light is the default because it has less to prepare on a first visit, when the graphics card is still compiling shaders.
 */
export function Effects({ lite }: { lite: boolean }) {
  return lite
    ? <EffectComposer multisampling={0}><Bloom mipmapBlur luminanceThreshold={1.7} intensity={0.9} /><ToneMapping mode={ToneMappingMode.ACES_FILMIC} /><FXAA /></EffectComposer>
    : <EffectComposer multisampling={0}><N8AO halfRes aoRadius={0.9} intensity={2.2} distanceFalloff={0.6} quality="performance" /><Bloom mipmapBlur luminanceThreshold={1.7} intensity={0.9} /><ToneMapping mode={ToneMappingMode.ACES_FILMIC} /><FXAA /></EffectComposer>;
}
/** Marks the lab ready once something is on screen, and drops to light effects if frames are slow. */
export function Watch({ onSlow }: { onSlow: () => void }) {
  const n = useRef(0), t = useRef(0), told = useRef(false);
  useFrame(() => {
    n.current++; if (n.current === 3) useLab.setState({ ready: true });
    if (performance.now() < 20000) { n.current = Math.min(n.current, 5); return; } // the first visit is slow while shaders compile, so do not judge it
    if (n.current === 6) t.current = performance.now(); // ignore the first frames, which compile shaders
    if (n.current > 6 && !told.current) { const ms = performance.now() - t.current, f = n.current - 6; if (ms > 1500) { if (ms / f > 34 && document.visibilityState === "visible") { told.current = true; onSlow(); } n.current = 5; } }
  });
  return null;
}

type Home = { pos: [number, number, number]; at: [number, number, number] };
/** Glides to the scene's home view, to a double-clicked part, or along a recording path. */
export function CameraRig({ home, pad, min = 2, max = 60, ratio = 1.32 }: { ratio?: number; home: Home; pad: [number, number, number, number]; min?: number; max?: number }) {
  const { camera, size, controls } = useThree() as any;
  const camKey = useLab((s) => s.camKey), focus = useLab((s) => s.focus), cine = useLab((s) => s.cinematic), rec = useLab((s) => s.rec), shot = useLab((s) => s.shot);
  const goal = useRef<{ p: THREE.Vector3; t: THREE.Vector3 } | null>(null), first = useRef(true);
  // Keep the subject centred in the space the panels leave free: left, right, top, bottom.
  const [l, r, t, b] = rec ? [0, 0, 0, 0] : pad, fw = size.width - l - r, fh = size.height - t - b, key = JSON.stringify([home, l, r, t, b]);
  useEffect(() => { camera.setViewOffset(size.width, size.height, (r - l) / 2, (b - t) / 2, size.width, size.height); camera.updateProjectionMatrix(); }, [camera, size, l, r, t, b]);
  useEffect(() => {
    if (shot) { goal.current = null; return; }
    const at = new THREE.Vector3(...home.at), p = new THREE.Vector3(...home.pos).sub(at), fit = Math.max(size.height / fh, (size.height / fw) * ratio) ;
    goal.current = { p: p.multiplyScalar(Math.max(1, fit)).add(at), t: at };
    if (first.current) { first.current = false; camera.position.copy(goal.current.p).multiplyScalar(1.25); controls?.target.copy(at); }
  }, [camKey, key, size.width, size.height, shot]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!focus || !controls) return; const at = new THREE.Vector3(...focus.at), d = camera.position.clone().sub(controls.target).normalize(); goal.current = { p: at.clone().addScaledVector(d, focus.dist), t: at }; }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!controls) return; const stop = () => { goal.current = null; }; controls.addEventListener("start", stop); return () => controls.removeEventListener("start", stop); }, [controls]);
  useFrame((_, dt) => {
    if (!controls) return; const g = goal.current;
    if (g) { const k = 1 - Math.exp(-Math.min(dt, 0.1) * 4.2); camera.position.lerp(g.p, k); controls.target.lerp(g.t, k); if (camera.position.distanceTo(g.p) < 0.02) goal.current = null; }
    controls.autoRotate = cine && !shot; controls.autoRotateSpeed = 1.6; controls.update();
  });
  return <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={min} maxDistance={max} maxPolarAngle={1.5} enablePan={false} />;
}
/** Slow push-in used by the preset close-ups. */
export function ShotCam({ at, from, to }: { at: [number, number, number]; from: [number, number, number]; to: [number, number, number] }) {
  const { camera, controls, size } = useThree() as any, t = useRef(0); const wide = Math.max(1, (size.height / size.width) * 1.1);
  useEffect(() => { t.current = 0; }, []);
  useFrame((_, dt) => { t.current = Math.min(1, t.current + dt / 3.2); const e = t.current * t.current * (3 - 2 * t.current); camera.position.set(...(from.map((v, i) => at[i] + (v + (to[i] - v) * e) * wide) as [number, number, number])); controls?.target.set(...at); });
  return null;
}
/** Light effects are the default. Add ?full to the address to try the heavier ones. */
export function useLite() { return useState(() => typeof window === "undefined" || !location.search.includes("full")); }
