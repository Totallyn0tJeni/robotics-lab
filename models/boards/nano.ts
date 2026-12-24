import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, misc, p3, p5 } from "./helpers";

const V = "5 volts";
const PWM = [3, 5, 6, 9, 10, 11];
const X0 = 4.72, LO = 1.27, HI = 16.51;
const d = (n: number, i: number, y: number) =>
  io(`D${n}`, `D${n}`, at(X0, i), y, n, V, n === 13 ? "The built-in light is wired here." : n < 2 ? "Also used to talk to your computer." : "", { pwm: PWM.includes(n), layers: n < 2 || n > 9 ? ["comms"] : [] });
const a = (n: number, i: number): PinDef => n < 6
  ? io(`A${n}`, `A${n}`, at(X0, i), LO, 14 + n, V, n > 3 ? "Shared with the two-wire bus." : "", { analog: true, layers: n > 3 ? ["comms"] : [] })
  : { id: `A${n}`, label: `A${n}`, x: at(X0, i), y: LO, num: 14 + n, analog: true, inputOnly: true, layers: ["analog"], desc: "Analog input only. It measures a voltage, but it cannot switch things on or off." };
const low: PinDef[] = [
  d(13, 0, LO), p3("3V3", "3V3", at(X0, 1), LO), misc("REF", "REF", at(X0, 2), LO, "Sets the top of the scale for analog readings."),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => a(n, 3 + n)),
  p5("5V", "5V", at(X0, 11), LO), misc("RST1", "RST", at(X0, 12), LO, "Connect to ground for a moment to restart your program."),
  gnd("GND1", at(X0, 13), LO), misc("VIN", "VIN", at(X0, 14), LO, "Raw input voltage, 7 to 12 volts, before the regulator.", { layers: ["power"] }),
];
const high: PinDef[] = [
  ...[12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map((n, i) => d(n, i, HI)),
  gnd("GND2", at(X0, 11), HI), misc("RST2", "RST", at(X0, 12), HI, "Connect to ground for a moment to restart your program."),
  d(0, 13, HI), d(1, 14, HI),
];
export const nano: BoardDef = {
  id: "nano", name: "Arduino Nano", short: "Nano", type: "Microcontroller board", chip: "ATmega328P", clock: "16 megahertz", volts: 5,
  digital: "14 digital pins, 6 can fade", analog: "8 analog inputs", goodFor: "Tiny projects on a breadboard",
  blurb: "An Uno that shrank in the wash. Fits right on a breadboard.",
  language: "arduino", w: 45, d: 17.78, corner: 0.5, holes: [[1.5, 1.5, 0.8], [1.5, 16.28, 0.8], [43.5, 1.5, 0.8], [43.5, 16.28, 0.8]],
  mask: "#0c4f8a", pinStyle: "down", pins: [...low, ...high], maxPinCurrent: 0.02, adcMax: 1023, twoWire: [["A4", "A5"]], builtin: { pin: "D13" },
  source: "Arduino's Nano pinout diagram and datasheet A000005", silk: [["NANO", 35.6, 8.9, 1.4, 90]],
  parts: [
    { id: "mcu", name: "Main chip", kind: "qfp", x: 16.3, y: 8.9, rot: 45, o: { s: 7, n: 8, label: "328P" }, what: "The brain. The same chip family as the Uno, in a smaller shell." },
    { id: "usb", name: "Mini USB port", kind: "usbMini", x: 2.5, y: 8.9, rot: -90, what: "Plugs into your computer for power and code." },
    { id: "xtal", name: "Resonator", kind: "ceramic", x: 20.6, y: 13.2, rot: 45, o: { w: 3.2, d: 1.4, h: 0.9, c: "#cbb27a" }, what: "The heartbeat. It ticks 16 million times a second." },
    { id: "reset", name: "Reset button", kind: "button", x: 25.4, y: 8.9, o: { s: 3.4, cap: "#f2f2f2" }, what: "Restarts your program from the first line." },
    { id: "ledL", name: "Built-in light", kind: "led", x: 30, y: 4.3, o: { c: "#ffb347" }, what: "Wired to pin 13." },
    { id: "ledOn", name: "Power light", kind: "led", x: 30, y: 7.3, o: { c: "#4dff88", power: true }, what: "Glows when the board has power." },
    { id: "icsp", name: "Programming header", kind: "headerMale", x: 41.3, y: 8.9, rot: 90, o: { cols: 3, rows: 2 }, what: "A back door for loading code straight onto the chip.", joints: [[-2.54, -1.27], [0, -1.27], [2.54, -1.27], [-2.54, 1.27], [0, 1.27], [2.54, 1.27]] },
    { id: "hLow", name: "Analog side pins", kind: "headerDown", x: at(X0, 7), y: LO, o: { cols: 15 }, pins: low.map((p) => p.id), what: "Fifteen legs that press into a breadboard." },
    { id: "hHigh", name: "Digital side pins", kind: "headerDown", x: at(X0, 7), y: HI, o: { cols: 15 }, pins: high.map((p) => p.id), what: "Fifteen legs that press into a breadboard." },
  ],
};
