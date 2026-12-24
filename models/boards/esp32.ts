import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, misc, p3, p5 } from "./helpers";

const V = "3.3 volts", X0 = 4.3, LO = 1.25, HI = 26.65;
const flash = "Wired to the board's own storage. Leave it alone or the board may crash.";
const g = (n: number, i: number, y: number, note = "", extra: Partial<PinDef> = {}, label = `${n}`) => io(`GPIO${n}`, label, at(X0, i), y, n, V, note, { pwm: true, ...extra });
const low: PinDef[] = [ // connector J2, antenna end first
  p3("3V3", "3V3", at(X0, 0), LO), misc("EN", "EN", at(X0, 1), LO, "Connect to ground for a moment to restart the board."),
  g(36, 2, LO, "", { analog: true, inputOnly: true, pwm: false }, "VP"), g(39, 3, LO, "", { analog: true, inputOnly: true, pwm: false }, "VN"),
  g(34, 4, LO, "", { analog: true, inputOnly: true, pwm: false }), g(35, 5, LO, "", { analog: true, inputOnly: true, pwm: false }),
  g(32, 6, LO, "", { analog: true }), g(33, 7, LO, "", { analog: true }),
  ...[25, 26, 27, 14, 12].map((n, i) => g(n, 8 + i, LO, "Analog reading here stops while wireless is on.", { analog: true })),
  gnd("GND1", at(X0, 13), LO), g(13, 14, LO, "Analog reading here stops while wireless is on.", { analog: true }),
  misc("SD2", "D2", at(X0, 15), LO, flash), misc("SD3", "D3", at(X0, 16), LO, flash), misc("CMD", "CMD", at(X0, 17), LO, flash),
  p5("5V", "5V", at(X0, 18), LO),
];
const high: PinDef[] = [ // connector J3, antenna end first
  gnd("GND2", at(X0, 0), HI), g(23, 1, HI, "Data-out of the serial peripheral bus.", { layers: ["comms"] }), g(22, 2, HI, "Clock line of the two-wire bus.", { layers: ["comms"] }),
  g(1, 3, HI, "Sends messages to your computer.", { layers: ["comms"] }, "TX"), g(3, 4, HI, "Receives messages from your computer.", { layers: ["comms"] }, "RX"),
  g(21, 5, HI, "Data line of the two-wire bus.", { layers: ["comms"] }), gnd("GND3", at(X0, 6), HI),
  g(19, 7, HI, "Data-in of the serial peripheral bus.", { layers: ["comms"] }), g(18, 8, HI, "Clock of the serial peripheral bus.", { layers: ["comms"] }), g(5, 9, HI, "Chip select of the serial peripheral bus.", { layers: ["comms"] }),
  g(17, 10, HI), g(16, 11, HI), g(4, 12, HI, "", { analog: true }), g(0, 13, HI, "Held low at start-up, it puts the board in loading mode.", { analog: true }),
  g(2, 14, HI, "Checked at start-up.", { analog: true }), g(15, 15, HI, "Checked at start-up.", { analog: true }),
  misc("SD1", "D1", at(X0, 16), HI, flash), misc("SD0", "D0", at(X0, 17), HI, flash), misc("CLK", "CLK", at(X0, 18), HI, flash),
];
export const esp32: BoardDef = {
  id: "esp32", name: "ESP32 DevKitC", short: "ESP32", type: "Microcontroller board", chip: "ESP32-WROOM-32", clock: "240 megahertz, 2 cores", volts: 3.3,
  digital: "General pins with fading on most", analog: "Analog input on many pins", goodFor: "Gadgets that go online",
  blurb: "Wireless and Bluetooth built in. For connected projects.",
  language: "arduino", w: 54.4, d: 27.9, corner: 0.6, holes: [], mask: "#1b1b22", pinStyle: "down", pins: [...low, ...high], maxPinCurrent: 0.04, adcMax: 4095, twoWire: [["GPIO21", "GPIO22"]],
  source: "Espressif ESP32-DevKitC V4 user guide, headers J2 and J3", silk: [["ESP32-DevKitC", 33.5, 5.2, 1.5], ["EN", 45, 3.6, 1.1], ["BOOT", 45, 24.4, 1.1]],
  parts: [
    { id: "mcu", name: "Wireless brain module", kind: "module", x: 12.6, y: 13.95, rot: 90, o: { w: 18, d: 25.5, label: "ESP32-WROOM-32" }, what: "The chip, its storage and an antenna, all in one metal can. The zigzag is the antenna." },
    { id: "usbchip", name: "USB helper chip", kind: "chip", x: 40, y: 10, o: { w: 5, d: 5, h: 0.9, label: "CP2102" }, what: "A translator between your computer and the main chip." },
    { id: "reg", name: "Voltage regulator", kind: "sot223", x: 33.5, y: 18.5, what: "Turns 5 volts into a steady 3.3 volts." },
    { id: "usb", name: "Micro USB port", kind: "usbMicro", x: 52, y: 13.95, rot: 90, what: "Power and code come in here." },
    { id: "en", name: "Restart button", kind: "button", x: 46, y: 6.8, o: { s: 3.6, cap: "#22222a" }, what: "Restarts your program." },
    { id: "boot", name: "Boot button", kind: "button", x: 46, y: 21.1, o: { s: 3.6, cap: "#22222a" }, what: "Hold it to load new code if the board is being stubborn." },
    { id: "cap1", name: "Smoothing capacitor", kind: "ceramic", x: 40, y: 18.5, o: { w: 3.2, d: 1.6, h: 1.6, c: "#b98d4a" }, what: "Smooths bumps in the power line." },
    { id: "ledOn", name: "Power light", kind: "led", x: 40, y: 22.5, o: { c: "#ff5a5a", power: true }, what: "Glows when the board has power." },
    { id: "hLow", name: "Left side pins", kind: "headerDown", x: at(X0, 9), y: LO, o: { cols: 19 }, pins: low.map((p) => p.id), what: "Power plus most of the measuring pins." },
    { id: "hHigh", name: "Right side pins", kind: "headerDown", x: at(X0, 9), y: HI, o: { cols: 19 }, pins: high.map((p) => p.id), what: "Mostly digital and communication pins." },
  ],
};
