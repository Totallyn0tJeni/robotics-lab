import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, misc, p3, p5 } from "./helpers";

const V = "3.3 volts", X0 = 2.37, LO = 3.81, HI = 19.05;
const FADE = new Set(["A0", "A1", "A2", "A3", "A6", "A7", "A8", "A9", "A10", "B0", "B1", "B6", "B7", "B8", "B9"]), MEASURE = new Set(["A0", "A1", "A2", "A3", "A4", "A5", "A6", "A7", "B0", "B1"]);
const note: Record<string, string> = { A9: "Sends serial messages.", A10: "Receives serial messages.", A11: "Shared with the USB port.", A12: "Shared with the USB port.", B6: "Clock line of the two-wire bus.", B7: "Data line of the two-wire bus.", A5: "Clock of the serial peripheral bus.", A6: "Data-in of the serial peripheral bus.", A7: "Data-out of the serial peripheral bus." };
let k = 0;
const g = (n: string, i: number, y: number) => io(`P${n}`, n, at(X0, i), y, k++, V, `In code it is P${n}. ` + (note[n] ?? ""), { pwm: FADE.has(n), analog: MEASURE.has(n), layers: note[n] ? ["comms"] : [], noUse: n === "A11" || n === "A12" });
const low: PinDef[] = [...["B12", "B13", "B14", "B15", "A8", "A9", "A10", "A11", "A12", "A15", "B3", "B4", "B5", "B6", "B7", "B8", "B9"].map((n, i) => g(n, i, LO)), p5("5V", "5V", at(X0, 17), LO, "5 volts straight from the USB cable."), gnd("GND1", at(X0, 18), LO), p3("3V3-1", "3.3", at(X0, 19), LO)];
const high: PinDef[] = [gnd("GND2", at(X0, 0), HI), gnd("GND3", at(X0, 1), HI), p3("3V3-2", "3.3", at(X0, 2), HI), misc("RESET", "R", at(X0, 3), HI, "Connect to ground for a moment to restart the board."),
  ...["B11", "B10", "B1", "B0", "A7", "A6", "A5", "A4", "A3", "A2", "A1", "A0"].map((n, i) => g(n, 4 + i, HI)),
  misc("PC15", "C15", at(X0, 16), HI, "Usually used by the tiny clock crystal. Leave it empty."), misc("PC14", "C14", at(X0, 17), HI, "Usually used by the tiny clock crystal. Leave it empty."),
  io("PC13", "C13", at(X0, 18), HI, k++, V, "The built-in light is wired here. It glows when the pin is off, and it can only move a trickle of current."), misc("VBAT", "VB", at(X0, 19), HI, "Backup battery input that keeps the clock ticking.", { layers: ["power"] })];
export const bluepill: BoardDef = {
  id: "bluepill", name: "STM32 Blue Pill", short: "Blue Pill", type: "Microcontroller board", chip: "STM32F103C8T6", clock: "72 megahertz", volts: 3.3,
  digital: "Plenty of digital pins, 15 can fade", analog: "10 analog inputs", goodFor: "Seeing the chips real products use", blurb: "A bargain board with the kind of chip found inside real gadgets.",
  language: "arduino", w: 53, d: 22.86, corner: 0.6, holes: [], mask: "#1a4fa0", pinStyle: "down", pins: [...low, ...high], maxPinCurrent: 0.02, adcMax: 1023,
  twoWire: [["PB7", "PB6"]], builtin: { pin: "PC13", low: true }, source: "stm32-base.org page for the Blue Pill",
  parts: [
    { id: "mcu", name: "Main chip", kind: "qfp", x: 27, y: 11.4, rot: 45, o: { s: 7, n: 12, label: "STM32F103" }, what: "The brain. The same family of chip drives drones, printers and toothbrushes." },
    { id: "usb", name: "Micro USB port", kind: "usbMicro", x: 2.2, y: 11.4, rot: -90, what: "Power comes in here." },
    { id: "xtal", name: "Main crystal", kind: "shield", x: 17.6, y: 11.4, rot: 90, o: { w: 8, d: 3.4, h: 2.6, plain: true }, what: "The heartbeat. It ticks 8 million times a second, and the chip multiplies that by nine." },
    { id: "reset", name: "Reset button", kind: "button", x: 11, y: 15, o: { s: 3.4, cap: "#f2f2f2" }, what: "Restarts your program." },
    { id: "jumpers", name: "Boot jumpers", kind: "headerMale", x: 38, y: 11.4, rot: 90, o: { cols: 2, rows: 3 }, what: "Two yellow caps choose whether the board runs your program or waits for a new one." },
    { id: "ledOn", name: "Power light", kind: "led", x: 43.6, y: 14.4, o: { c: "#ff5a5a", power: true }, what: "Glows when the board has power." },
    { id: "ledL", name: "Built-in light", kind: "led", x: 43.6, y: 8.4, o: { c: "#6dff9b" }, what: "Your code can blink this one on pin C13." },
    { id: "debug", name: "Programming pins", kind: "headerMale", x: 50.4, y: 11.4, rot: 90, o: { cols: 4, rows: 1 }, what: "Most people load code through these four pins with a small adapter." },
    { id: "hLow", name: "Front side pins", kind: "headerDown", x: at(X0, 9.5), y: LO, o: { cols: 20 }, pins: low.map((p) => p.id), what: "Twenty legs for a breadboard." },
    { id: "hHigh", name: "Back side pins", kind: "headerDown", x: at(X0, 9.5), y: HI, o: { cols: 20 }, pins: high.map((p) => p.id), what: "Twenty more legs, with most of the measuring pins." },
  ],
};
