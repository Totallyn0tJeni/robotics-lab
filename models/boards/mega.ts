import type { BoardDef, PinDef } from "../types";
import { at, gnd, io, p5 } from "./helpers";
import { digital, powerRow, topLeft, uno } from "./uno";

const V = "5 volts";
const pwm = (n: number) => (n >= 2 && n <= 13) || (n >= 44 && n <= 46);
const serial: Record<number, string> = {
  14: "Sends on serial port 3.", 15: "Receives on serial port 3.", 16: "Sends on serial port 2.", 17: "Receives on serial port 2.",
  18: "Sends on serial port 1.", 19: "Receives on serial port 1.", 20: "Data line of the two-wire bus.", 21: "Clock line of the two-wire bus.",
};
const bus: Record<number, string> = {
  50: "Data-in line of the serial peripheral bus.", 51: "Data-out line of the serial peripheral bus.",
  52: "Clock line of the serial peripheral bus.", 53: "Chip select line of the serial peripheral bus.",
};
// On the Mega the serial peripheral bus lives on 50 to 53, not 10 to 13.
const fix = (p: PinDef): PinDef => {
  const n = p.num ?? -1;
  if (n < 2 || n > 13) return p;
  return io(p.id, `~${n}`, p.x, p.y, n, V, n === 13 ? "The built-in light is wired here." : "", { pwm: true });
};
const top = [...topLeft(), ...[7, 6, 5, 4, 3, 2, 1, 0].map((n, i) => digital(n, at(45.72, i), 50.8))].map(fix);
const comm = [14, 15, 16, 17, 18, 19, 20, 21].map((n, i) => io(`D${n}`, `${n}`, at(68.58, i), 50.8, n, V, serial[n], { layers: ["comms"] }));
const analog = Array.from({ length: 16 }, (_, n) => io(`A${n}`, `A${n}`, n < 8 ? at(50.8, n) : at(73.66, n - 8), 2.54, 54 + n, V, "", { analog: true }));
const dbl: PinDef[] = [];
for (let r = 0; r < 18; r++) {
  const y = +(50.8 - r * 2.54).toFixed(2);
  if (r === 0) dbl.push(p5("5V2", "5V", 93.98, y), p5("5V3", "5V", 96.52, y));
  else if (r === 17) dbl.push(gnd("GND4", 93.98, y), gnd("GND5", 96.52, y));
  else [0, 1].forEach((c) => {
    const n = 22 + (r - 1) * 2 + c;
    dbl.push(io(`D${n}`, `${n}`, c ? 96.52 : 93.98, y, n, V, bus[n] ?? "", { pwm: pwm(n), layers: bus[n] ? ["comms"] : [] }));
  });
}
const power = powerRow();
const keep = (id: string) => uno.parts.find((p) => p.id === id)!;

export const mega: BoardDef = {
  ...uno, id: "mega", name: "Arduino Mega 2560", short: "Mega", chip: "ATmega2560",
  digital: "54 digital pins, 15 can fade", analog: "16 analog inputs",
  goodFor: "Big builds with lots of parts", blurb: "An Uno with way more pins. For big, busy projects.",
  w: 101.6, d: 53.34,
  outline: [[0, 0], [96.52, 0], [99.06, 2.54], [99.06, 5.08], [101.6, 7.62], [101.6, 37.85], [99.06, 40.39], [99.06, 51.82], [97.54, 53.34], [0, 53.34]],
  holes: [[13.97, 2.54, 1.6], [15.24, 50.8, 1.6], [90.17, 50.8, 1.6], [66.04, 7.62, 1.6], [66.04, 35.56, 1.6]],
  pins: [...top, ...comm, ...power, ...analog, ...dbl],
  twoWire: [["SDA", "SCL"], ["D20", "D21"]],
  source: "Arduino's Mega 2560 pinout diagram, datasheet A000067 and the ATmega2560 datasheet",
  silk: [["MEGA", 78, 30, 5], ["2560", 78, 25.5, 3], ["PWM~", 46, 46.4, 1.7], ["COMMUNICATION", 77, 46.4, 1.7], ["DIGITAL", 89.8, 28, 1.7, 90], ["POWER", 37, 7.2, 1.7], ["ANALOG IN", 73, 7.2, 1.7], ["L", 26, 38.6, 1.3], ["ON", 81, 37, 1.3], ["RESET", 9, 44, 1.2]],
  parts: [
    { id: "mcu", name: "Main chip", kind: "qfp", x: 52, y: 23, rot: 45, o: { s: 14, n: 25, label: "ATMEGA2560" }, what: "The brain. The same idea as the Uno, with far more pins and memory." },
    ...["usb", "jack", "usbchip", "xtal", "reg", "cap1", "cap2", "ledL", "reset"].map(keep),
    { ...keep("ledOn"), x: 78.2, y: 37 },
    { ...keep("icsp") },
    { id: "hTop1", name: "Digital header, 8 to 13", kind: "headerFemale", x: at(18.796, 4.5), y: 50.8, o: { cols: 10 }, pins: top.slice(0, 10).map((p) => p.id), what: "Sockets for digital pins 8 to 13." },
    { id: "hTop2", name: "Digital header, 0 to 7", kind: "headerFemale", x: at(45.72, 3.5), y: 50.8, o: { cols: 8 }, pins: top.slice(10).map((p) => p.id), what: "Sockets for digital pins 0 to 7." },
    { id: "hCom", name: "Communication header", kind: "headerFemale", x: at(68.58, 3.5), y: 50.8, o: { cols: 8 }, pins: comm.map((p) => p.id), what: "Three extra serial ports, for talking to other gadgets." },
    { id: "hPow", name: "Power header", kind: "headerFemale", x: at(27.94, 3.5), y: 2.54, o: { cols: 8 }, pins: power.map((p) => p.id), what: "Where your circuits get power and ground." },
    { id: "hAna1", name: "Analog header, 0 to 7", kind: "headerFemale", x: at(50.8, 3.5), y: 2.54, o: { cols: 8 }, pins: analog.slice(0, 8).map((p) => p.id), what: "Pins that measure in-between voltages." },
    { id: "hAna2", name: "Analog header, 8 to 15", kind: "headerFemale", x: at(73.66, 3.5), y: 2.54, o: { cols: 8 }, pins: analog.slice(8).map((p) => p.id), what: "Eight more measuring pins." },
    { id: "hDbl", name: "Double digital header", kind: "headerFemale", x: 95.25, y: 29.21, rot: 90, o: { cols: 18, rows: 2 }, pins: dbl.map((p) => p.id), what: "Thirty-two more digital pins, in two neat rows." },
  ],
};
