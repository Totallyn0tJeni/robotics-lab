import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, p3, p5 } from "./helpers";

const V = "3.3 volts", X0 = 2.9, LO = 1.28, HI = 16.52;
const d = (n: number, chip: number, i: number, y: number, note = "", comms = false): PinDef =>
  io(`D${n}`, `${n}`, at(X0, i), y, chip, V, `In code it is pin ${chip}. ` + note, { pwm: true, analog: n < 4, layers: comms ? ["comms"] : [] });
const low = [d(0, 26, 0, LO), d(1, 27, 1, LO), d(2, 28, 2, LO), d(3, 29, 3, LO), d(4, 6, 4, LO, "Data line of the two-wire bus.", true), d(5, 7, 5, LO, "Clock line of the two-wire bus.", true), d(6, 0, 6, LO, "Sends serial messages.", true)];
const high = [p5("5V", "5V", at(X0, 0), HI, "5 volts straight from the USB cable."), gnd("GND", at(X0, 1), HI), p3("3V3", "3V3", at(X0, 2), HI),
  d(10, 3, 3, HI, "Data-out of the serial peripheral bus.", true), d(9, 4, 4, HI, "Data-in of the serial peripheral bus.", true), d(8, 2, 5, HI, "Clock of the serial peripheral bus.", true), d(7, 1, 6, HI, "Receives serial messages.", true)];
export const xiao: BoardDef = {
  id: "xiao", name: "Seeed Studio XIAO RP2040", short: "XIAO", type: "Microcontroller board", chip: "RP2040", clock: "133 megahertz, 2 cores", volts: 3.3,
  digital: "11 digital pins, all can fade", analog: "4 analog inputs", goodFor: "Rings, badges and anything tiny", blurb: "Smaller than a postage stamp, with the same chip as the Pico.",
  language: "micropython", w: 21, d: 17.8, corner: 2, holes: [], mask: "#1a1a22", pinStyle: "down", pins: [...low, ...high], maxPinCurrent: 0.016, adcMax: 65535,
  twoWire: [["D4", "D5"]], source: "Seeed Studio pinout diagram and wiki page for the XIAO RP2040",
  parts: [
    { id: "mcu", name: "Main chip", kind: "shield", x: 12.6, y: 8.9, o: { w: 10, d: 10.4, h: 1.6, plain: true }, what: "Under this metal lid sits an RP2040, the chip that powers the Raspberry Pi Pico." },
    { id: "usb", name: "USB-C port", kind: "usbC", x: 2.3, y: 8.9, rot: -90, what: "Power and code come in here." },
    { id: "boot", name: "Boot button", kind: "button", x: 19.4, y: 12.9, o: { s: 1.9, cap: "#f4f4f4" }, what: "Hold it while plugging in to load new firmware." },
    { id: "reset", name: "Restart button", kind: "button", x: 19.4, y: 4.9, o: { s: 1.9, cap: "#f4f4f4" }, what: "Restarts your program." },
    { id: "hLow", name: "Pins 0 to 6", kind: "headerDown", x: at(X0, 3), y: LO, o: { cols: 7, castellated: true }, pins: low.map((p) => p.id), what: "Seven legs, four of which can measure voltage." },
    { id: "hHigh", name: "Power and pins 7 to 10", kind: "headerDown", x: at(X0, 3), y: HI, o: { cols: 7, castellated: true }, pins: high.map((p) => p.id), what: "Power, ground and four more pins." },
  ],
};
