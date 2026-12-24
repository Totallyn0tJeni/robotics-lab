import type { BoardDef, PinDef } from "../types";
import { io } from "./helpers";

const V = "3.3 volts", Y = 2.6;
// Edge connector, left to right with the lights facing you. Big pads are the five crocodile-clip rings.
// Forty strips, 1.27 millimetres apart and centred on the board. Each big ring covers four of them.
const at = (i: number) => +(1.035 + i * 1.27).toFixed(3);
const matrix = "Shared with the light grid. Turn the display off before using it.";
const small = (n: number, x: number, note = "", extra: Partial<PinDef> = {}) => io(`P${n}`, `${n}`, x, Y - 0.6, n, V, note, { pwm: true, ...extra });
const g = (id: string, x: number, y = Y - 0.6): PinDef => ({ id, label: "GND", x, y, layers: ["ground"], net: "GND", desc: "Ground. This is 0 volts, where every circuit ends." });
const v = (id: string, x: number, y = Y - 0.6): PinDef => ({ id, label: "3V", x, y, layers: ["power"], net: "3V3", desc: "Power, about 3 volts. Use it for small parts only." });
const pins: PinDef[] = [
  small(3, at(0), matrix, { analog: true }), io("P0", "0", at(2.5), Y + 1.4, 0, V, "A big ring for crocodile clips. It can also feel your touch.", { analog: true, pwm: true }),
  small(4, at(5), matrix, { analog: true }), small(5, at(6), "Shared with button A."), small(6, at(7), matrix), small(7, at(8), matrix),
  io("P1", "1", at(10.5), Y + 1.4, 1, V, "A big ring for crocodile clips.", { analog: true, pwm: true }),
  small(8, at(13)), small(9, at(14)), small(10, at(15), matrix, { analog: true }), small(11, at(16), "Shared with button B."), small(12, at(17), "Reserved for accessibility add-ons.", { noUse: true }),
  io("P2", "2", at(19.5), Y + 1.4, 2, V, "A big ring for crocodile clips.", { analog: true, pwm: true }),
  small(13, at(22), "Clock of the serial peripheral bus.", { layers: ["comms"] }), small(14, at(23), "Data-in of the serial peripheral bus.", { layers: ["comms"] }), small(15, at(24), "Data-out of the serial peripheral bus.", { layers: ["comms"] }), small(16, at(25)),
  v("3V-1", at(26)), v("3V", at(28.5), Y + 1.4), v("3V-2", at(31)),
  small(19, at(32), "Clock line of the two-wire bus. The motion sensor uses it.", { layers: ["comms"], noUse: true }), small(20, at(33), "Data line of the two-wire bus. The motion sensor uses it.", { layers: ["comms"], noUse: true }),
  g("GND1", at(34)), g("GND", at(36.5), Y + 1.4), g("GND2", at(39)),
];
const btn: [number, number][] = [[-3.2, -2.2], [3.2, -2.2], [-3.2, 2.2], [3.2, 2.2]];
export const microbit: BoardDef = {
  id: "microbit", name: "BBC micro:bit V2", short: "micro:bit", type: "Microcontroller board", chip: "Nordic nRF52833", clock: "64 megahertz", volts: 3.3,
  digital: "25 pads on the edge connector", analog: "6 analog inputs, 3 on big rings", goodFor: "Classrooms, games and wearables",
  blurb: "Lights, buttons, sound and motion, all built in.",
  language: "microbit", w: 51.6, d: 42, corner: 3, holes: [2.5, 10.5, 19.5, 28.5, 36.5].map((i): [number, number, number] => [at(i), 6.9, 2]),
  mask: "#1a1a20", pinStyle: "edge", pins, maxPinCurrent: 0.015, adcMax: 1023,
  source: "tech.microbit.org edge connector page", silk: [["A", 6, 27.6, 2.2], ["B", 45.6, 27.6, 2.2]],
  parts: [
    { id: "matrix", name: "Light grid, 5 by 5", kind: "matrix", x: 25.8, y: 21, what: "Twenty-five lights that show pictures, letters and scores.", joints: [[-9, -9], [9, -9], [-9, 9], [9, 9]] },
    { id: "btnA", name: "Button A", kind: "button", x: 6, y: 21, o: { s: 6, cap: "#17171b" }, what: "Press it and your program can react.", joints: btn },
    { id: "btnB", name: "Button B", kind: "button", x: 45.6, y: 21, o: { s: 6, cap: "#17171b" }, what: "The second button, for two-player ideas.", joints: btn },
    { id: "logo", name: "Touch logo", kind: "touch", x: 25.8, y: 36.6, what: "A gold pad that feels your finger, new in version 2.", joints: [[-3.6, 0], [3.6, 0]] },
    { id: "usb", name: "Micro USB port", kind: "usbMicro", x: 25.8, y: 40.4, rot: 180, what: "Power and code come in here. On the real board it sits on the back.", joints: [[-3.6, -1.6], [3.6, -1.6]] },
    { id: "battery", name: "Battery socket", kind: "jst", x: 9.6, y: 38.4, rot: 180, what: "Clip in a small battery pack and go wireless. On the real board it sits on the back.", joints: [[-1, -3.4], [1, -3.4]] },
    { id: "mic", name: "Microphone light", kind: "led", x: 33.6, y: 36.4, o: { c: "#ff5a5a", power: true }, what: "Lights up while the microphone is listening." },
  ],
};
