// Shared shapes for every board. All measurements are millimetres, measured
// from the lower-left corner of the board as seen from above.
export type Layer = "power" | "ground" | "gpio" | "analog" | "comms";

export type PinDef = {
  id: string; // unique on the board, for example "D13" or "GND2"
  label: string; // what is printed on the board
  x: number;
  y: number;
  layers: Layer[];
  desc: string;
  net?: "GND" | "5V" | "3V3"; // supply rails the simulator knows about
  num?: number; // number used in code
  pwm?: boolean; // can fade using fast pulses
  analog?: boolean; // can read analog voltage
  inputOnly?: boolean;
  noUse?: boolean; // reserved or not safe for beginners
};

export type PartDef = {
  id: string;
  name: string;
  kind: string;
  x: number;
  y: number;
  rot?: number; // degrees, counter-clockwise from above
  o?: Record<string, any>; // options for the geometry builder
  what: string; // plain English explanation
  joints?: [number, number][]; // solder joints, relative to the part
  pins?: string[]; // header parts: the pins they carry
};

export type BoardDef = {
  id: string;
  name: string;
  short: string;
  type: "Microcontroller board" | "Single-board computer";
  chip: string;
  clock: string;
  volts: 5 | 3.3;
  digital: string;
  analog: string;
  goodFor: string;
  blurb: string;
  language: "arduino" | "micropython" | "microbit" | "gpiozero";
  w: number;
  d: number;
  outline?: [number, number][];
  corner: number;
  holes: [number, number, number][]; // x, y, radius
  mask: string; // solder mask colour
  pinStyle: "female" | "up" | "down" | "edge";
  pins: PinDef[];
  parts: PartDef[];
  silk?: [string, number, number, number, number?][]; // text, x, y, size, rotation
  maxPinCurrent: number; // amps, the maker's limit for one pin, used for warnings
  adcMax: number; // largest number analog reading returns
  source: string;
  twoWire?: [string, string][]; // data and clock pin pairs of the main two-wire bus
  builtin?: { pin: string; low?: boolean }; // light the code can blink; low means it glows when the pin is off
};
