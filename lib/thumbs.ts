// Renders small still pictures of any model, one at a time, using a single hidden renderer.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const cache = new Map<string, string>();
let r: THREE.WebGLRenderer | null = null, scene: THREE.Scene, idle: ReturnType<typeof setTimeout>;
let chain: Promise<unknown> = Promise.resolve();
function setup() {
  r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  scene = new THREE.Scene(); const p = new THREE.PMREMGenerator(r); scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.7;
  const d = new THREE.DirectionalLight("#fff", 2); d.position.set(3, 6, 4); scene.add(d);
}
export function thumb(key: string, make: () => THREE.Object3D, w = 160, h = 120, dir: [number, number, number] = [0.7, 0.9, 1.1]): Promise<string> {
  const hit = cache.get(key); if (hit) return Promise.resolve(hit);
  const job = chain.then(() => new Promise<string>((ok) => setTimeout(() => {
    try {
      if (!r) setup(); clearTimeout(idle);
      const o = make(); scene.add(o); o.updateMatrixWorld(true);
      const s = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()), cam = new THREE.PerspectiveCamera(28, w / h, 1, 2000);
      const dist = (s.radius / Math.sin((14 * Math.PI) / 180)) * 0.92 / Math.min(1, w / h); cam.position.copy(s.center).add(new THREE.Vector3(...dir).normalize().multiplyScalar(dist)); cam.lookAt(s.center);
      r!.setSize(w * 2, h * 2, false); r!.render(scene, cam); const url = r!.domElement.toDataURL(); scene.remove(o); cache.set(key, url); ok(url);
      idle = setTimeout(() => { r?.dispose(); r?.forceContextLoss(); r = null; }, 8000);
    } catch { ok(""); }
  }, 0)));
  chain = job; return job;
}
