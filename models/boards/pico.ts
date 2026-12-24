import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, misc, p3, p5 } from "./helpers";

const V = "3.3 volts", X0 = 1.37, LO = 1.61, HI = 19.39;
const gp = (n: number, i: number, y: number) =>
  io(`GP${n}`, `${n}`, at(X0, i), y, n, V, n === 0 ? "Sends serial messages by default." : n === 1 ? "Receives serial messages by default." : n === 4 ? "Default data line of the two-wire bus." : n === 5 ? "Default clock line of the two-wire bus." : n >= 16 && n <= 19 ? "Default serial peripheral bus pin." : "", { pwm: true, analog: n >= 26, layers: [0, 1, 4, 5, 16, 17, 18, 19].includes(n) ? ["comms"] : [] });
let g = 0;
const side = (list: (number | "G")[], y: number): PinDef[] => list.map((n, i) => (n === "G" ? gnd(`GND${++g}`, at(X0, i), y) : gp(n, i, y)));
const low = side([0, 1, "G", 2, 3, 4, 5, "G", 6, 7, 8, 9, "G", 10, 11, 12, 13, "G", 14, 15], LO); // pins 1 to 20
const high: PinDef[] = [ // pins 40 down to 21
  p5("VBUS", "VBUS", at(X0, 0), HI, "5 volts straight from the USB cable."),
  misc("VSYS", "VSYS", at(X0, 1), HI, "Main power input, 1.8 to 5.5 volts. Handy for batteries.", { layers: ["power"] }),
  gnd("GND20", at(X0, 2), HI),
  misc("EN", "3V3EN", at(X0, 3), HI, "Connect to ground to switch the 3.3 volt supply off."),
  p3("3V3", "3V3", at(X0, 4), HI),
  misc("VREF", "VREF", at(X0, 5), HI, "Sets the top of the scale for analog readings.", { layers: ["analog"] }),
  gp(28, 6, HI), gnd("AGND", at(X0, 7), HI), gp(27, 8, HI), gp(26, 9, HI),
  misc("RUN", "RUN", at(X0, 10), HI, "Connect to ground for a moment to restart the board."),
  gp(22, 11, HI), gnd("GND21", at(X0, 12), HI), gp(21, 13, HI), gp(20, 14, HI), gp(19, 15, HI), gp(18, 16, HI), gnd("GND22", at(X0, 17), HI), gp(17, 18, HI), gp(16, 19, HI),
];
export const pico: BoardDef = {
  id: "pico", name: "Raspberry Pi Pico", short: "Pico", type: "Microcontroller board", chip: "RP2040", clock: "133 megahertz, 2 cores", volts: 3.3,
  digital: "26 general pins, all can fade", analog: "3 analog inputs", goodFor: "Learning Python on real hardware",
  blurb: "Tiny, cheap and speaks Python. Not a full computer like the Pi 4.",
  language: "micropython", w: 51, d: 21, corner: 0.6, holes: [[2, 4.8, 1.05], [2, 16.2, 1.05], [49, 4.8, 1.05], [49, 16.2, 1.05]],
  mask: "#15803f", pinStyle: "down", pins: [...low, ...high], maxPinCurrent: 0.016, adcMax: 65535, twoWire: [["GP4", "GP5"]],
  source: "Raspberry Pi's own Pico pinout diagram and datasheet", silk: [["Raspberry Pi Pico", 37, 4.6, 1.3], ["BOOTSEL", 11.7, 4, 1]],
  parts: [
    { id: "mcu", name: "Main chip", kind: "chip", x: 24.5, y: 10.5, o: { w: 7, d: 7, h: 0.9, label: "RP2-B2" }, what: "The brain. Two small cores running side by side." },
    { id: "flash", name: "Storage chip", kind: "chip", x: 18.7, y: 6.6, o: { w: 3, d: 2, h: 0.6, label: "2 MB" }, what: "Keeps your program safe when the power is off." },
    { id: "xtal", name: "Crystal oscillator", kind: "shield", x: 34.5, y: 8, o: { w: 3.2, d: 2.5, h: 0.8, plain: true }, what: "The heartbeat that keeps everything in time." },
    { id: "usb", name: "Micro USB port", kind: "usbMicro", x: 1.7, y: 10.5, rot: -90, what: "Power and code come in here." },
    { id: "boot", name: "Boot button", kind: "button", x: 11.7, y: 7, o: { s: 3.4, cap: "#f4f4f4" }, what: "Hold it while plugging in to load new firmware." },
    { id: "reg", name: "Voltage regulator", kind: "chip", x: 10.6, y: 13.3, o: { w: 2.4, d: 2.4, h: 0.8, label: "" }, what: "Makes a steady 3.3 volts from whatever you feed it." },
    { id: "ledL", name: "Built-in light", kind: "led", x: 4.8, y: 4.6, o: { c: "#6dff9b", power: true }, what: "Your program can blink this one. It is on internal pin 25." },
    { id: "debug", name: "Debug header", kind: "headerMale", x: 48.6, y: 10.5, rot: 90, o: { cols: 3, rows: 1 }, what: "For advanced fault finding, step by step.", joints: [[-2.54, 0], [0, 0], [2.54, 0]] },
    { id: "hLow", name: "Pins 1 to 20", kind: "headerDown", x: at(X0, 9.5), y: LO, o: { cols: 20, castellated: true }, pins: low.map((p) => p.id), what: "Twenty legs for a breadboard." },
    { id: "hHigh", name: "Pins 21 to 40", kind: "headerDown", x: at(X0, 9.5), y: HI, o: { cols: 20, castellated: true }, pins: high.map((p) => p.id), what: "Twenty more legs, including power." },
  ],
};
