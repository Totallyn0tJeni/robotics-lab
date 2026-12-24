import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, misc, p3, p5 } from "./helpers";

const V = "5 volts";
const PWM = [3, 5, 6, 9, 10, 11];
const note: Record<number, string> = {
  0: "Also receives serial messages from your computer, so leave it free if you can.",
  1: "Also sends serial messages to your computer, so leave it free if you can.",
  10: "Also the chip select line of the serial peripheral bus.",
  11: "Also the data-out line of the serial peripheral bus.",
  12: "Also the data-in line of the serial peripheral bus.",
  13: "The built-in light is wired here. Also the clock of the serial peripheral bus.",
};
export const digital = (n: number, x: number, y: number, pwm = PWM.includes(n)): PinDef =>
  io(`D${n}`, `${pwm ? "~" : ""}${n}`, x, y, n, V, note[n] ?? "", {
    pwm, layers: n < 2 || (n >= 10 && n <= 13) ? ["comms"] : [],
  });
export const powerRow = (y = 2.54): PinDef[] => [
  misc("NC", "", at(27.94, 0), y, "Not connected. Reserved for the future."),
  misc("IOREF", "IOREF", at(27.94, 1), y, "Tells add-on boards which voltage this board uses. Here it is 5 volts."),
  misc("RESET", "RST", at(27.94, 2), y, "Connect to ground for a moment to restart your program."),
  p3("3V3", "3.3V", at(27.94, 3), y),
  p5("5V", "5V", at(27.94, 4), y),
  gnd("GND1", at(27.94, 5), y),
  gnd("GND2", at(27.94, 6), y),
  misc("VIN", "VIN", at(27.94, 7), y, "The raw voltage from the barrel jack, before the regulator tames it.", { layers: ["power"] }),
];
export const topLeft = (y = 50.8): PinDef[] => [
  io("SCL", "SCL", at(18.796, 0), y, -1, V, "Clock line of the two-wire bus that many sensors use.", { layers: ["comms"], noUse: true }),
  io("SDA", "SDA", at(18.796, 1), y, -1, V, "Data line of the two-wire bus that many sensors use.", { layers: ["comms"], noUse: true }),
  misc("AREF", "AREF", at(18.796, 2), y, "Sets the top of the scale for analog readings."),
  gnd("GND3", at(18.796, 3), y),
  ...[13, 12, 11, 10, 9, 8].map((n, i) => digital(n, at(18.796, 4 + i), y)),
];

const pins: PinDef[] = [
  ...topLeft(),
  ...[7, 6, 5, 4, 3, 2, 1, 0].map((n, i) => digital(n, at(45.72, i), 50.8)),
  ...powerRow(),
  ...[0, 1, 2, 3, 4, 5].map((n) =>
    io(`A${n}`, `A${n}`, at(50.8, n), 2.54, 14 + n, V, n > 3 ? "Shared with the two-wire bus." : "", { analog: true, layers: n > 3 ? ["comms"] : [] })),
];
export const unoOutline: [number, number][] = [
  [0, 0], [66.04, 0], [66.04, 2.54], [68.58, 5.08], [68.58, 37.85], [66.04, 40.39], [66.04, 51.82], [64.52, 53.34], [0, 53.34],
];

export const uno: BoardDef = {
  id: "uno", name: "Arduino Uno R3", short: "Uno", type: "Microcontroller board",
  chip: "ATmega328P", clock: "16 megahertz", volts: 5,
  digital: "14 digital pins, 6 can fade", analog: "6 analog inputs",
  goodFor: "Your very first projects", blurb: "The classic first board. Friendly, forgiving, 5 volts.",
  language: "arduino", w: 68.58, d: 53.34, outline: unoOutline, corner: 0.6,
  holes: [[13.97, 2.54, 1.6], [15.24, 50.8, 1.6], [66.04, 7.62, 1.6], [66.04, 35.56, 1.6]],
  mask: "#0b6f86", pinStyle: "female", pins,
  maxPinCurrent: 0.02, adcMax: 1023, twoWire: [["SDA", "SCL"], ["A4", "A5"]], builtin: { pin: "D13" },
  source: "Arduino's Uno R3 pinout diagram, datasheet A000066 and the ATmega328P datasheet",
  silk: [["UNO", 52, 34, 5], ["DIGITAL (PWM~)", 46, 44.6, 1.7], ["POWER", 37, 7.6, 1.7], ["ANALOG IN", 57, 7.6, 1.7], ["ON", 60.6, 40, 1.3], ["L", 26, 38.6, 1.3], ["TX", 26, 34.7, 1.3], ["RX", 26, 32, 1.3], ["RESET", 9, 44, 1.2]],
  parts: [
    { id: "mcu", name: "Main chip", kind: "dip", x: 47, y: 16.5, rot: 180, o: { n: 28, label: "ATMEGA328P-PU", socket: true }, what: "The brain. It runs your program, one tiny step at a time.", joints: Array.from({ length: 28 }, (_, i) => [(i % 14) * 2.54 - 16.51, i < 14 ? -3.81 : 3.81] as [number, number]) },
    { id: "usb", name: "Square USB port", kind: "usbB", x: 2.6, y: 38, rot: -90, what: "Plugs into your computer for power and to load new code.", joints: [[-1.25, -7], [1.25, -7], [-1.25, -5], [1.25, -5], [-6, -2.3], [6, -2.3]] },
    { id: "jack", name: "Barrel power jack", kind: "barrel", x: 5.5, y: 7.6, rot: -90, what: "Takes a 7 to 12 volt adapter when there is no computer nearby.", joints: [[0, -6], [0, 0], [4.7, -3]] },
    { id: "usbchip", name: "USB helper chip", kind: "qfn", x: 18.5, y: 38.5, o: { s: 5, label: "16U2" }, what: "A translator between your computer and the main chip." },
    { id: "xtal", name: "Crystal oscillator", kind: "crystal", x: 17, y: 31.5, what: "The heartbeat. It ticks 16 million times a second.", joints: [[-2.44, 0], [2.44, 0]] },
    { id: "reg", name: "Voltage regulator", kind: "sot223", x: 9, y: 20.5, rot: 90, what: "Turns a higher input voltage into a steady 5 volts." },
    { id: "cap1", name: "Smoothing capacitor 1", kind: "can", x: 16.5, y: 10.5, o: { label: "47" }, what: "A tiny water tank for electricity. It smooths out bumps." },
    { id: "cap2", name: "Smoothing capacitor 2", kind: "can", x: 23.8, y: 10.5, o: { label: "47" }, what: "Works with its twin to keep the 5 volt line calm." },
    { id: "reset", name: "Reset button", kind: "button", x: 6, y: 48.6, o: { s: 6, cap: "#c9424a" }, what: "Restarts your program from the first line.", joints: [[-3.25, -2.25], [3.25, -2.25], [-3.25, 2.25], [3.25, 2.25]] },
    { id: "ledL", name: "Built-in light", kind: "led", x: 28.6, y: 38.6, o: { c: "#ffb347" }, what: "Wired to pin 13, so you can blink something without any wiring." },
    { id: "ledOn", name: "Power light", kind: "led", x: 57.8, y: 40, o: { c: "#4dff88", power: true }, what: "Glows when the board has power." },
    { id: "icsp", name: "Programming header", kind: "headerMale", x: 64.9, y: 27.9, rot: 90, o: { cols: 3, rows: 2 }, what: "A back door for loading code straight onto the chip.", joints: [[-2.54, -1.27], [0, -1.27], [2.54, -1.27], [-2.54, 1.27], [0, 1.27], [2.54, 1.27]] },
    { id: "hTop1", name: "Digital header, 8 to 13", kind: "headerFemale", x: at(18.796, 4.5), y: 50.8, o: { cols: 10 }, pins: pins.slice(0, 10).map((p) => p.id), what: "Sockets for digital pins 8 to 13." },
    { id: "hTop2", name: "Digital header, 0 to 7", kind: "headerFemale", x: at(45.72, 3.5), y: 50.8, o: { cols: 8 }, pins: pins.slice(10, 18).map((p) => p.id), what: "Sockets for digital pins 0 to 7." },
    { id: "hPow", name: "Power header", kind: "headerFemale", x: at(27.94, 3.5), y: 2.54, o: { cols: 8 }, pins: pins.slice(18, 26).map((p) => p.id), what: "Where your circuits get power and ground." },
    { id: "hAna", name: "Analog header", kind: "headerFemale", x: at(50.8, 2.5), y: 2.54, o: { cols: 6 }, pins: pins.slice(26).map((p) => p.id), what: "Pins that measure in-between voltages, like a dimmer knob." },
  ],
};
