import type { BoardDef } from "../types";
import { pico } from "./pico";

// Same pins in the same places as the first Pico, with a newer chip.
export const pico2: BoardDef = {
  ...pico, id: "pico2", name: "Raspberry Pi Pico 2", short: "Pico 2", chip: "RP2350", clock: "150 megahertz, 2 cores",
  goodFor: "Faster Python, sound and motor control", blurb: "The Pico, upgraded. Twice the memory and drops into the same spot.",
  mask: "#0f7a58", source: "Raspberry Pi's own pinout diagram for Pico 1 and Pico 2",
  silk: [["Raspberry Pi Pico 2", 38, 4.6, 1.3], ["BOOTSEL", 11.7, 4, 1]],
  parts: pico.parts.map((p) => p.id === "mcu" ? { ...p, o: { ...p.o, label: "RP2350" }, what: "The brain. Two cores that are quicker at maths than the first Pico." } : p.id === "flash" ? { ...p, o: { ...p.o, label: "4 MB" }, what: "Keeps your program safe when the power is off. Double the room of the first Pico." } : p),
};
