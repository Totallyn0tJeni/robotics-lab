import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, p3, p5 } from "./helpers";

const V = "3.3 volts";
// Physical pin order, 1 to 40. Numbers are Broadcom pin numbers.
const order: (number | "3" | "5" | "G" | "ID0" | "ID1")[] = [
  "3", "5", 2, "5", 3, "G", 4, 14, "G", 15, 17, 18, 27, "G", 22, 23, "3", 24, 10, "G",
  9, 25, 11, 8, "G", 7, "ID0", "ID1", 5, "G", 6, 12, 13, "G", 19, 16, 26, 20, "G", 21,
];
const bus: Record<number, string> = {
  2: "Data line of the two-wire bus.", 3: "Clock line of the two-wire bus.", 14: "Sends serial messages.", 15: "Receives serial messages.",
  7: "Chip select 1 of the serial peripheral bus.", 8: "Chip select 0 of the serial peripheral bus.", 9: "Data-in of the serial peripheral bus.", 10: "Data-out of the serial peripheral bus.", 11: "Clock of the serial peripheral bus.",
};
/** The 40-pin header is the same on every modern Raspberry Pi. x0 and y0 locate pin 1. */
export function header40(x0: number, y0: number): PinDef[] {
  const count: Record<string, number> = {};
  return order.map((o, i) => {
  const x = at(x0, Math.floor(i / 2)), y = i % 2 ? y0 + 2.54 : y0;
  const uid = (s: string) => `${s}${(count[s] = (count[s] ?? 0) + 1)}`;
  let p: PinDef;
  if (o === "G") p = gnd(uid("GND"), x, y);
  else if (o === "3") p = p3(uid("3V3-"), "3V3", x, y);
  else if (o === "5") p = p5(uid("5V-"), "5V", x, y);
  else if (o === "ID0" || o === "ID1") p = { id: o, label: o === "ID0" ? "0" : "1", x, y, layers: ["comms"], noUse: true, desc: "Reserved. Add-on boards use it to introduce themselves." };
  else p = io(`GPIO${o}`, `${o}`, x, y, o, V, bus[o] ?? "", { pwm: true, layers: bus[o] ? ["comms"] : [] });
  p.desc = `Physical pin ${i + 1}. ` + p.desc;
  return p;
  });
}
const pins = header40(8.37, 51.23);
export const pi4: BoardDef = {
  id: "pi4", name: "Raspberry Pi 4 Model B", short: "Pi 4", type: "Single-board computer", chip: "Broadcom BCM2711", clock: "1.8 gigahertz, 4 cores", volts: 3.3,
  digital: "26 general pins on a 40-pin header", analog: "No analog inputs", goodFor: "Cameras, servers, screens and robots that think",
  blurb: "A real computer the size of a card. Runs Linux.",
  language: "gpiozero", w: 85, d: 56, corner: 3, holes: [[3.5, 3.5, 1.35], [61.5, 3.5, 1.35], [3.5, 52.5, 1.35], [61.5, 52.5, 1.35]],
  mask: "#1d8a4c", pinStyle: "up", pins, maxPinCurrent: 0.016, adcMax: 0,
  source: "Raspberry Pi 4 Model B product brief and the Raspberry Pi pinout documentation",
  silk: [["Raspberry Pi 4 Model B", 33, 47.2, 2], ["HDMI0", 26, 8.8, 1.3], ["HDMI1", 39.5, 8.8, 1.3], ["POWER IN", 11.2, 9.6, 1.2], ["CAMERA", 49.6, 21, 1.2, 90], ["DISPLAY", 6.4, 28, 1.2, 90]],
  parts: [
    { id: "mcu", name: "Main processor", kind: "metalChip", x: 29.3, y: 32.5, o: { s: 15, label: "BROADCOM", label2: "BCM2711" }, what: "Four processor cores and the graphics, all under one metal lid." },
    { id: "ram", name: "Memory chip", kind: "chip", x: 44.3, y: 32.5, o: { w: 10, d: 14, h: 1, label: "LPDDR4", label2: "4 GB" }, what: "Short-term memory. It holds whatever the computer is doing right now." },
    { id: "wifi", name: "Wireless module", kind: "shield", x: 11, y: 42.5, o: { w: 12, d: 10, h: 1.6 }, what: "Connects to wireless networks and Bluetooth." },
    { id: "ethchip", name: "Network chip", kind: "chip", x: 58, y: 41.5, o: { w: 7, d: 7, h: 0.9, label: "54213" }, what: "Handles the wired network port." },
    { id: "usbchip", name: "USB controller", kind: "chip", x: 58.2, y: 27.5, o: { w: 7, d: 7, h: 0.9, label: "VL805" }, what: "Runs the four large USB ports." },
    { id: "pmic", name: "Power manager", kind: "chip", x: 11, y: 19, o: { w: 5, d: 5, h: 0.8, label: "PMIC" }, what: "Splits 5 volts into all the smaller voltages the chips need." },
    { id: "usbc", name: "USB-C power port", kind: "usbC", x: 11.2, y: 3, what: "Power comes in here. It needs 5 volts at 3 amps." },
    { id: "hdmi0", name: "Micro display port 0", kind: "hdmi", x: 26, y: 2.9, what: "Plug in your main screen here." },
    { id: "hdmi1", name: "Micro display port 1", kind: "hdmi", x: 39.5, y: 2.9, what: "A second screen, because why not." },
    { id: "audio", name: "Headphone jack", kind: "audio", x: 54, y: 6.4, what: "Sound out, plus old-style composite video." },
    { id: "csi", name: "Camera connector", kind: "fpc", x: 46.5, y: 11.5, rot: 90, what: "A ribbon cable from a camera slots in here." },
    { id: "dsi", name: "Display connector", kind: "fpc", x: 3.4, y: 28, rot: 90, what: "A ribbon cable from a small screen slots in here." },
    { id: "eth", name: "Wired network port", kind: "ethernet", x: 77.4, y: 45.75, rot: 90, what: "Fast, steady internet through a cable.", joints: [[-4.4, -5], [-3.2, -7.5], [-1.9, -5], [-0.6, -7.5], [0.6, -5], [1.9, -7.5], [3.2, -5], [4.4, -7.5]] },
    { id: "usb3", name: "Fast USB ports, blue", kind: "usbA", x: 78.6, y: 27, rot: 90, o: { c: "#2b6bff" }, what: "USB 3. About ten times faster than the black pair.", joints: [[-3.5, -7], [-1, -7], [1, -7], [3.5, -7], [-3.5, -5], [-1, -5], [1, -5], [3.5, -5]] },
    { id: "usb2", name: "Standard USB ports, black", kind: "usbA", x: 78.6, y: 9, rot: 90, o: { c: "#1b1b1f" }, what: "USB 2. Perfect for a mouse and keyboard.", joints: [[-3.5, -7], [-1, -7], [1, -7], [3.5, -7], [-3.5, -5], [-1, -5], [1, -5], [3.5, -5]] },
    { id: "ledOn", name: "Power light", kind: "led", x: 1.8, y: 9, rot: 90, o: { c: "#ff4d4d", power: true }, what: "Red means the board has power." },
    { id: "hMain", name: "40-pin header", kind: "headerMale", x: 32.5, y: 52.5, o: { cols: 20, rows: 2 }, pins: pins.map((p) => p.id), what: "How this computer touches the real world: lights, buttons and sensors." },
  ],
};
