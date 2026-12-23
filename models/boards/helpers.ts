import type { Layer, PinDef } from "../types";

type Extra = Partial<PinDef>;

export const gnd = (id: string, x: number, y: number): PinDef => ({
  id, label: "GND", x, y, layers: ["ground"], net: "GND",
  desc: "Ground. This is 0 volts, where every circuit ends. Every loop needs a way back here.",
});
export const p5 = (id: string, label: string, x: number, y: number, desc?: string): PinDef => ({
  id, label, x, y, layers: ["power"], net: "5V",
  desc: desc ?? "Power, 5 volts. Use it to feed sensors, servos and motors.",
});
export const p3 = (id: string, label: string, x: number, y: number): PinDef => ({
  id, label, x, y, layers: ["power"], net: "3V3",
  desc: "Power, 3.3 volts. A gentler supply for small sensors.",
});
export const misc = (id: string, label: string, x: number, y: number, desc: string, extra: Extra = {}): PinDef => ({
  id, label, x, y, layers: [], noUse: true, desc, ...extra,
});
export const io = (id: string, label: string, x: number, y: number, num: number, volts: string, note = "", extra: Extra = {}): PinDef => {
  const layers: Layer[] = ["gpio"];
  if (extra.analog) layers.push("analog");
  if (extra.layers) layers.push(...extra.layers);
  let desc = extra.inputOnly
    ? "An input-only pin. It can listen, but it cannot switch things on."
    : `A general-purpose digital pin. It can be ON (${volts}) or OFF (0 volts).`;
  if (extra.pwm) desc += " It can also fade lights by pulsing very fast.";
  if (extra.analog) desc += " It can also measure a voltage, not just on or off.";
  if (note) desc += " " + note;
  return { id, label, x, y, num, desc, ...extra, layers };
};
/** Evenly spaced x positions, 2.54 millimetres apart. */
export const at = (x0: number, i: number) => +(x0 + i * 2.54).toFixed(3);
