"use client";
import * as THREE from "three";
import { uno } from "@/models/boards/uno";
import { pi4 } from "@/models/boards/pi4";
import { buildBoard } from "@/models/board";
import { buildBreadboard, buildComp, buildWire } from "@/models/components";
import { box, cyl, group, mat, mesh } from "@/models/kit";
import Thumb from "./Thumb";

const pink = () => mat("#ff5fa2", 0.35, 0, { emissive: "#ff2d86", emissiveIntensity: 0.5 }), gray = () => mat("#4b3a5e", 0.6), blue = () => mat("#6aa8ff", 0.3, 0, { transparent: true, opacity: 0.9 });
const part = (id: string) => () => { const b = buildBoard(uno); return b.parts.get(id)!; };
const lit = (v: number, x: number) => { const o = buildComp("led", "red"); o.position.x = x; o.traverse((m) => { if (m.userData.lens) ((m as THREE.Mesh).material as THREE.MeshPhysicalMaterial).emissiveIntensity = v; }); return o; };
const bars = (h: number[]) => () => group(...h.map((v, i) => box(5, Math.max(0.8, v), 6, v > 1 ? pink() : gray(), i * 5.6, 0, 0, 0.4)));
type D = [number, number, number];
const T: { t: string; d: string; e: string; make: () => THREE.Object3D; dir?: D }[] = [
  { t: "Microcontroller", d: "One small chip that runs one program, over and over, the moment it gets power.", e: "The long black chip on an Arduino Uno is one.", make: part("mcu") },
  { t: "Single-board computer", d: "A whole computer on one card, with an operating system, memory and ports for a screen.", e: "Choose a Raspberry Pi 4 for cameras and websites. Choose an Arduino for lights and motors.", make: () => buildBoard(pi4).root },
  { t: "General-purpose pin", d: "A metal contact your code controls. It can switch something on or off, or listen for a signal.", e: "Boards often print this as GPIO, short for general-purpose input and output.", make: part("hTop1") },
  { t: "Digital", d: "Only two answers: on or off. Like a light switch.", e: "A push button is digital. It is pressed or it is not.", make: bars([18, 0, 18, 18, 0, 18]) },
  { t: "Analog", d: "Any value in between. Like a dimmer.", e: "A light sensor is analog. A room can be a little bit dark.", make: bars([4, 7, 11, 15, 18, 16, 12, 7]) },
  { t: "Pulse-width modulation", d: "Faking in-between values by switching on and off very fast. More time on looks brighter.", e: "Pins that can do it have a ~ next to their number on an Arduino.", make: () => group(lit(0.15, 0), lit(1, 11), lit(3.5, 22)) },
  { t: "Voltage", d: "The push behind electricity. Measured in volts.", e: "Think of a water tank. The higher it stands, the harder the water pushes.", make: () => group(cyl(6, 16, blue(), 0, 14), cyl(6.5, 1.4, gray(), 0, 12.6), cyl(1.2, 13, gray(), -4), cyl(1.2, 13, gray(), 4), box(22, 1.4, 14, gray(), 0, -1.4, 0, 0.5)) },
  { t: "Current", d: "How much electricity actually flows. Measured in amps.", e: "A small light needs about one hundredth of an amp.", make: () => { const p = cyl(4, 40, blue()); p.rotation.z = Math.PI / 2; const g = group(p); for (let i = 0; i < 3; i++) { const c = mesh(new THREE.ConeGeometry(3, 7, 24), pink(), -30 + i * 11, 9, 0); c.rotation.z = -Math.PI / 2; g.add(c); } return g; } },
  { t: "Resistance", d: "How hard it is for current to get through. Measured in ohms.", e: "Ohm's law ties it together: voltage = current × resistance.", make: () => buildComp("resistor", "220") },
  { t: "Ground", d: "The zero-volt end of every circuit. Current leaves from power and comes home here.", e: "If nothing works, check the ground wire first. It is usually the ground wire.", make: () => group(cyl(1, 12, pink(), 0, 6), box(18, 1.6, 2.4, pink(), 0, 5, 0, 0.5), box(11, 1.6, 2.4, pink(), 0, 1.6, 0, 0.5), box(4.6, 1.6, 2.4, pink(), 0, -1.8, 0, 0.5)), dir: [0.3, 0.25, 1] },
  { t: "Breadboard", d: "A plastic board full of holes, with metal strips hidden inside. Push parts in, no soldering.", e: "Each short column of five holes is joined. So is each long side rail.", make: () => { const b = buildBreadboard(), l = lit(3, 1.27); l.position.z = -8.89; return group(b, l, buildWire([-20, 0, -14], [1.27, 0, -14], "#ffd23f")); }, dir: [0.4, 1, 0.9] },
];
export default function Glossary() {
  return (<dl className="grid gap-x-10 gap-y-9 md:grid-cols-2">{T.map((x) => <div key={x.t} className="grid grid-cols-[116px_1fr] items-center gap-4 sm:grid-cols-[150px_1fr]"><Thumb id={"g-" + x.t} make={x.make} dir={x.dir} className="w-full" /><div><dt className="font-heading text-[25px] leading-tight">{x.t}</dt><dd className="mt-1 text-[15px] leading-relaxed text-[#dccfe6]">{x.d}</dd><dd className="mt-1.5 text-[14px] leading-relaxed text-mauve">{x.e}</dd></div></div>)}</dl>);
}
