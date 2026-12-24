import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, misc, p3, p5 } from "./helpers";

const V = "3.3 volts", X0 = 6.2, LO = 1.37, HI = 24.23;
const flash = "Wired to the board's own storage. Leave it alone or the board may crash.";
const map: Record<number, number> = { 0: 16, 1: 5, 2: 4, 3: 0, 4: 2, 5: 14, 6: 12, 7: 13, 8: 15 };
const extra: Record<number, string> = { 0: "It cannot fade.", 1: "Usual clock line of the two-wire bus.", 2: "Usual data line of the two-wire bus.", 3: "Checked at start-up.", 4: "Checked at start-up. The module's light is wired here.", 5: "Clock of the serial peripheral bus.", 6: "Data-in of the serial peripheral bus.", 7: "Data-out of the serial peripheral bus.", 8: "Checked at start-up. Must stay low." };
const d = (n: number, i: number) => io(`D${n}`, `D${n}`, at(X0, i), HI, map[n], V, `Its real chip number is ${map[n]}. ` + extra[n], { pwm: n !== 0, layers: [1, 2, 5, 6, 7, 8].includes(n) ? ["comms"] : [] });
const low: PinDef[] = [
  { id: "A0", label: "A0", x: at(X0, 0), y: LO, num: 17, analog: true, inputOnly: true, layers: ["analog"], desc: "The only analog input. The board scales it so you can feed it 0 to 3.3 volts." },
  misc("RSV1", "RSV", at(X0, 1), LO, "Reserved. Leave it empty."), misc("RSV2", "RSV", at(X0, 2), LO, "Reserved. Leave it empty."),
  misc("SD3", "SD3", at(X0, 3), LO, flash), misc("SD2", "SD2", at(X0, 4), LO, flash), misc("SD1", "SD1", at(X0, 5), LO, flash),
  misc("CMD", "CMD", at(X0, 6), LO, flash), misc("SD0", "SD0", at(X0, 7), LO, flash), misc("CLK", "CLK", at(X0, 8), LO, flash),
  gnd("GND1", at(X0, 9), LO), p3("3V3-1", "3V3", at(X0, 10), LO), misc("EN", "EN", at(X0, 11), LO, "Connect to ground to switch the chip off."),
  misc("RST", "RST", at(X0, 12), LO, "Connect to ground for a moment to restart."), gnd("GND2", at(X0, 13), LO),
  p5("VIN", "VIN", at(X0, 14), LO, "About 5 volts when plugged into USB. You can also feed power in here."),
];
const high: PinDef[] = [
  d(0, 0), d(1, 1), d(2, 2), d(3, 3), d(4, 4), p3("3V3-2", "3V3", at(X0, 5), HI), gnd("GND3", at(X0, 6), HI), d(5, 7), d(6, 8), d(7, 9), d(8, 10),
  io("RX", "RX", at(X0, 11), HI, 3, V, "Receives messages from your computer.", { layers: ["comms"] }),
  io("TX", "TX", at(X0, 12), HI, 1, V, "Sends messages to your computer.", { layers: ["comms"] }),
  gnd("GND4", at(X0, 13), HI), p3("3V3-3", "3V3", at(X0, 14), HI),
];
export const nodemcu: BoardDef = {
  id: "nodemcu", name: "NodeMCU ESP8266", short: "NodeMCU", type: "Microcontroller board", chip: "ESP8266 (ESP-12E module)", clock: "80 megahertz", volts: 3.3,
  digital: "11 usable digital pins", analog: "1 analog input", goodFor: "Cheap wireless sensors", blurb: "A low-cost wireless board with one analog pin.",
  language: "arduino", w: 48.3, d: 25.6, corner: 1.4, holes: [[2.2, 2.2, 1.3], [2.2, 23.4, 1.3], [46.1, 2.2, 1.3], [46.1, 23.4, 1.3]],
  mask: "#1c1f2b", pinStyle: "down", pins: [...low, ...high], maxPinCurrent: 0.012, adcMax: 1023, twoWire: [["D2", "D1"]], builtin: { pin: "D4", low: true },
  source: "NodeMCU DevKit 1.0 definition and the ESP8266EX datasheet", silk: [["NodeMCU", 33, 20.6, 1.6]],
  parts: [
    { id: "mcu", name: "Wireless brain module", kind: "module", x: 13, y: 12.8, rot: 90, o: { w: 16, d: 24, label: "ESP-12E" }, what: "The chip, its storage and an antenna in one metal can." },
    { id: "usbchip", name: "USB helper chip", kind: "chip", x: 34, y: 12.8, o: { w: 5, d: 5, h: 0.9, label: "CP2102" }, what: "A translator between your computer and the main chip." },
    { id: "reg", name: "Voltage regulator", kind: "sot223", x: 33.5, y: 5.8, rot: 90, what: "Turns 5 volts into a steady 3.3 volts." },
    { id: "usb", name: "Micro USB port", kind: "usbMicro", x: 46.4, y: 12.8, rot: 90, what: "Power and code come in here." },
    { id: "rst", name: "Restart button", kind: "button", x: 40.6, y: 6.6, o: { s: 3.4, cap: "#e8e8ee" }, what: "Restarts your program." },
    { id: "boot", name: "Flash button", kind: "button", x: 40.6, y: 19, o: { s: 3.4, cap: "#e8e8ee" }, what: "Hold it to load new firmware." },
    { id: "ledL", name: "Built-in light", kind: "led", x: 28.3, y: 17.4, o: { c: "#5aa9ff", power: true }, what: "A small light your program can use." },
    { id: "hLow", name: "Analog side pins", kind: "headerDown", x: at(X0, 7), y: LO, o: { cols: 15 }, pins: low.map((p) => p.id), what: "Power, analog and reserved pins." },
    { id: "hHigh", name: "Digital side pins", kind: "headerDown", x: at(X0, 7), y: HI, o: { cols: 15 }, pins: high.map((p) => p.id), what: "The digital pins, D0 to D8." },
  ],
};
