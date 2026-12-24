// Guided projects. Pin choices change per board, so every sketch is right for the board on the desk.
import type { CompType } from "@/models/components";
import type { BoardDef } from "@/models/types";

type Pins = { led: string; btn: string; fade: string; ana?: string; ana2?: string; trig?: string; echo?: string; motor?: string; servo?: string; buzz: string; rgb: [string, string, string]; seg?: string[]; pir?: string; strip?: string };
const G = (...n: number[]) => n.map((x) => `GPIO${x}`), GP = (...n: number[]) => n.map((x) => `GP${x}`), D = (...n: number[]) => n.map((x) => `D${x}`);
const UNO: Pins = { led: "D13", btn: "D2", fade: "D9", ana: "A0", ana2: "A1", trig: "D7", echo: "D6", motor: "D3", servo: "D9", buzz: "D8", rgb: ["D9", "D10", "D11"], seg: D(2, 3, 4, 5, 6, 7, 8), pir: "D2", strip: "D6" };
const PI: Pins = { led: "GPIO17", btn: "GPIO27", fade: "GPIO18", trig: "GPIO23", echo: "GPIO24", motor: "GPIO18", servo: "GPIO18", buzz: "GPIO18", rgb: ["GPIO17", "GPIO27", "GPIO22"], seg: G(5, 6, 13, 19, 26, 16, 20), pir: "GPIO4" };
const PICO: Pins = { led: "GP15", btn: "GP14", fade: "GP15", ana: "GP26", ana2: "GP27", trig: "GP17", echo: "GP16", motor: "GP15", servo: "GP15", buzz: "GP15", rgb: ["GP13", "GP14", "GP15"], seg: GP(2, 3, 4, 5, 6, 7, 8), pir: "GP16" };
export const PINS: Record<string, Pins> = {
  uno: UNO, unor4: UNO, mega: UNO, nano: UNO, pi4: PI, pi5: PI, zero2w: PI, pico: PICO, pico2: PICO,
  xiao: { led: "D10", btn: "D9", fade: "D10", ana: "D0", ana2: "D1", trig: "D7", echo: "D8", motor: "D10", servo: "D10", buzz: "D10", rgb: ["D8", "D9", "D10"], seg: D(0, 1, 2, 3, 4, 5, 6), pir: "D7" },
  esp32: { led: "GPIO26", btn: "GPIO27", fade: "GPIO26", ana: "GPIO34", ana2: "GPIO35", trig: "GPIO25", echo: "GPIO33", motor: "GPIO26", servo: "GPIO18", buzz: "GPIO26", rgb: ["GPIO25", "GPIO26", "GPIO27"], seg: G(13, 14, 27, 26, 25, 33, 32), pir: "GPIO27" },
  nodemcu: { led: "D1", btn: "D2", fade: "D1", ana: "A0", trig: "D5", echo: "D6", motor: "D1", servo: "D1", buzz: "D1", rgb: ["D1", "D2", "D5"], pir: "D5" },
  bluepill: { led: "PB12", btn: "PB13", fade: "PA8", ana: "PA0", ana2: "PA1", trig: "PB14", echo: "PB15", motor: "PA8", servo: "PA8", buzz: "PA8", rgb: ["PA8", "PA9", "PA10"], seg: ["PB12", "PB13", "PB14", "PB15", "PA8", "PA9", "PA10"], pir: "PB12" },
  microbit: { led: "P0", btn: "P1", fade: "P0", ana: "P1", ana2: "P2", buzz: "P0", rgb: ["P0", "P8", "P13"], seg: ["P0", "P1", "P2", "P8", "P13", "P14", "P15"] },
};
export type PartStep = { kind: "part"; type: CompType; value: string; hole: string; text: string };
export type WireStep = { kind: "wire"; a: string; b: string; color: string; text: string };
export type ProjectStep = PartStep | WireStep;
export type Project = { id: string; title: string; idea: string; steps: ProjectStep[]; code: string; tryIt: string; learn: string };
export const PROJECTS: { id: string; title: string; idea: string }[] = [
  { id: "blink", title: "Blink a light", idea: "The hello of hardware." },
  { id: "button", title: "Button light", idea: "Press to glow." },
  { id: "dimmer", title: "Dimmer dial", idea: "Turn a dial, fade a light." },
  { id: "night", title: "Night light", idea: "Glows when it gets dark." },
  { id: "distance", title: "Distance sensor", idea: "Measure with sound." },
  { id: "motor", title: "Spin a motor", idea: "Small signal, big power." },
  { id: "servo", title: "Sweep a servo", idea: "Move to an exact angle." },
  { id: "tune", title: "Play a tune", idea: "Turn pulses into music." },
  { id: "colours", title: "Mix colours", idea: "One light, every colour." },
  { id: "thermo", title: "Thermometer", idea: "Read the room's warmth." },
  { id: "alarm", title: "Motion alarm", idea: "Catch someone sneaking in." },
  { id: "count", title: "Count to nine", idea: "Draw numbers with light bars." },
  { id: "stick", title: "Joystick colours", idea: "Steer a light with your thumb." },
  { id: "rainbow", title: "Rainbow strip", idea: "Eight smart lights, one wire." },
  { id: "hello", title: "Hello, screen", idea: "Write your name on a display." },
];
/** Returns a friendly reason when a board cannot do a project. */
export function whyNot(b: BoardDef, id: string): string | null {
  if (b.language === "gpiozero" && ["dimmer", "night", "thermo", "stick"].includes(id)) return `The ${b.short} has no analog inputs, so it needs an extra chip to read this part.`;
  if (b.id === "microbit" && ["distance", "motor", "servo", "alarm"].includes(id)) return "This needs a 5 volt supply, and the micro:bit only offers about 3 volts.";
  if (id === "rainbow" && b.volts !== 5) return "This strip wants a 5 volt signal, and this board's pins only reach 3.3. It would flicker without a helper chip. Try it on an Arduino Uno.";
  if (id === "hello" && (b.language === "gpiozero" || b.language === "microbit")) return "The screen code for this board needs an extra library that this lab does not have yet.";
  if (id === "stick" && b.id === "nodemcu") return "A joystick needs two analog inputs, and this board only has one.";
  if (id === "count" && b.id === "nodemcu") return "This needs seven spare pins. Several pins on this board must be left alone while it starts up.";
  return null;
}
const HOT = "#ff4d5e", GND = "#3a3a46", SIG = ["#ff4d8d", "#ffd23f", "#4fd18b", "#58a6ff"];

export function makeProject(b: BoardDef, id: string): Project {
  const P = PINS[b.id], num = (p: string) => b.pins.find((q) => q.id === p)!.num!, name = (p: string) => (/^[AD]\d/.test(p) && b.id !== "nodemcu" && b.id !== "xiao" ? p.replace("D", "") : p);
  const pin = (n: string) => b.pins.find((q) => q.net === n), gnd = "pin:" + b.pins.find((q) => q.net === "GND" && (b.pinStyle !== "edge" || q.id === "GND"))!.id;
  const logic = "pin:" + (b.volts === 5 ? pin("5V")! : b.pins.find((q) => q.net === "3V3" && (b.pinStyle !== "edge" || q.id === "3V"))!).id, five = "pin:" + (pin("5V")?.id ?? ""), vName = b.volts === 5 ? "5 volts" : "3.3 volts";
  // In code: Arduino boards use the plain number, NodeMCU uses its printed name.
  const c = (p: string) => (b.id === "nodemcu" || /^A\d|^P[ABC]/.test(p) ? p : String(num(p)));
  const part = (type: CompType, hole: string, text: string, value = ""): PartStep => ({ kind: "part", type, value, hole, text });
  const wire = (a: string, z: string, color: string, text: string): WireStep => ({ kind: "wire", a, b: z, color, text });
  const lang = b.language, fadeMax = 255;
  const weak = b.maxPinCurrent < 0.01, ohms = weak ? "470" : "220"; // the Uno R4 needs gentler treatment
  const railG = wire(gnd, "T-1", GND, "Run a wire from ground to the blue minus rail. Now the whole rail is ground.");
  const railV = wire(logic, "T+1", HOT, `Run a wire from ${vName} to the red plus rail.`);
  const rail5 = wire(five, "T+1", HOT, "Run a wire from 5 volts to the red plus rail.");
  const ledAt = (col: number, p: string, color = "red"): ProjectStep[] => [
    part("resistor", `b${col}`, `Place a ${ohms} ohm resistor from column ${col} to column ${col + 4}. It protects the light.`, ohms),
    part("led", `c${col + 4}`, `Place the light with its long leg in column ${col + 4}, next to the resistor.`, color),
    wire("pin:" + p, `a${col}`, SIG[0], `Connect pin ${name(p)} to column ${col}, where the resistor starts.`),
  ];
  const rgbAt = (col: number): ProjectStep[] => [part("rgb", `c${col}`, `Place the colour light in columns ${col} to ${col + 3}. Red goes on the left.`),
    part("resistor", `b${col - 4}`, `Place a ${ohms} ohm resistor from column ${col - 4} to column ${col}, for red.`, ohms), part("resistor", `b${col + 2}`, `Place a ${ohms} ohm resistor from column ${col + 2} to column ${col + 6}, for green.`, ohms), part("resistor", `e${col + 3}`, `Place a ${ohms} ohm resistor from column ${col + 3} to column ${col + 7}, for blue.`, ohms)];
  const ard = (o: { top?: string; setup: string; loop: string }) => `${o.top ? o.top + "\n\n" : ""}void setup() {\n${o.setup}\n}\n\nvoid loop() {\n${o.loop}\n}\n`;
  const meta = PROJECTS.find((p) => p.id === id)!;
  const done = (steps: ProjectStep[], code: string, tryIt: string, learn: string): Project => ({ ...meta, steps, code, tryIt, learn });

  if (id === "blink") {
    const p = P.led, n = c(p);
    const code = lang === "arduino" ? ard({ top: `const int light = ${n};`, setup: "  pinMode(light, OUTPUT);", loop: "  digitalWrite(light, HIGH);  // on\n  delay(500);  // wait half a second\n  digitalWrite(light, LOW);  // off\n  delay(500);" })
      : lang === "micropython" ? `from machine import Pin\nfrom time import sleep\n\nlight = Pin(${n}, Pin.OUT)\n\nwhile True:\n    light.on()\n    sleep(0.5)\n    light.off()\n    sleep(0.5)\n`
      : lang === "microbit" ? `from microbit import *\n\nwhile True:\n    pin0.write_digital(1)\n    sleep(500)\n    pin0.write_digital(0)\n    sleep(500)\n`
      : `from gpiozero import LED\nfrom time import sleep\n\nlight = LED(${n})\n\nwhile True:\n    light.on()\n    sleep(0.5)\n    light.off()\n    sleep(0.5)\n`;
    return done([...ledAt(8, p), wire("a13", gnd, GND, "Connect column 13, the light's short leg, back to ground.")], code, "Change the wait time and press Run again.", "Electricity needs a full loop: out of the pin, through the resistor and light, back to ground.");
  }
  if (id === "button") {
    const p = P.led, q = P.btn, n = c(p), m = c(q);
    const code = lang === "arduino" ? ard({ top: `const int light = ${n};\nconst int button = ${m};`, setup: "  pinMode(light, OUTPUT);\n  pinMode(button, INPUT_PULLUP);  // reads HIGH until pressed", loop: "  if (digitalRead(button) == LOW) {\n    digitalWrite(light, HIGH);\n  } else {\n    digitalWrite(light, LOW);\n  }" })
      : lang === "micropython" ? `from machine import Pin\nfrom time import sleep\n\nlight = Pin(${n}, Pin.OUT)\nbutton = Pin(${m}, Pin.IN, Pin.PULL_UP)\n\nwhile True:\n    if button.value() == 0:\n        light.on()\n    else:\n        light.off()\n    sleep(0.01)\n`
      : lang === "microbit" ? `from microbit import *\n\npin1.set_pull(pin1.PULL_UP)\n\nwhile True:\n    if pin1.read_digital() == 0:\n        pin0.write_digital(1)\n    else:\n        pin0.write_digital(0)\n    sleep(10)\n`
      : `from gpiozero import LED, Button\nfrom time import sleep\n\nlight = LED(${n})\nbutton = Button(${m})\n\nwhile True:\n    if button.is_pressed:\n        light.on()\n    else:\n        light.off()\n    sleep(0.01)\n`;
    return done([railG, part("button", "e5", "Place the push button across the middle gap, at columns 5 and 7."), wire("pin:" + q, "a5", SIG[1], `Connect pin ${name(q)} to column 5, the left side of the button.`), wire("a7", "T-7", GND, "Connect column 7, the right side, to the minus rail."),
      ...ledAt(14, p), wire("a19", "T-19", GND, "Connect column 19, the light's short leg, to the minus rail.")], code, "Press Run, then click and hold the pink button.", "The pin rests at HIGH because of a hidden pull-up resistor. Pressing the button pulls it down to ground.");
  }
  if (id === "dimmer") {
    const p = P.fade, a = P.ana!, n = c(p), m = c(a);
    const code = lang === "arduino" ? ard({ top: `const int light = ${n};\nconst int dial = ${m};`, setup: "  pinMode(light, OUTPUT);\n  Serial.begin(9600);", loop: `  int reading = analogRead(dial);  // 0 to ${b.adcMax}\n  int glow = map(reading, 0, ${b.adcMax}, 0, ${fadeMax});  // 0 to ${fadeMax}\n  analogWrite(light, glow);\n  Serial.println(glow);\n  delay(50);` })
      : lang === "micropython" ? `from machine import Pin, PWM, ADC\nfrom time import sleep\n\nlight = PWM(Pin(${n}))\nlight.freq(1000)\ndial = ADC(Pin(${m}))\n\nwhile True:\n    reading = dial.read_u16()\n    light.duty_u16(reading)\n    print(reading)\n    sleep(0.05)\n`
      : `from microbit import *\n\nwhile True:\n    reading = pin1.read_analog()\n    pin0.write_analog(reading)\n    print(reading)\n    sleep(50)\n`;
    return done([railG, railV, part("pot", "c4", "Place the dial in columns 4, 5 and 6."), wire("a4", "T-4", GND, "Connect the first outer leg to the minus rail."), wire("a6", "T+7", HOT, "Connect the other outer leg to the plus rail."), wire("pin:" + a, "a5", SIG[3], `Connect the middle leg to pin ${name(a)}.`), ...ledAt(14, p, "yellow"), wire("a19", "T-19", GND, "Connect the light's short leg to the minus rail.")], code, "Press Run, then move the dial slider.", "The light is not really dimmer. It switches on and off so fast that your eyes see an average.");
  }
  if (id === "night") {
    const p = P.led, a = P.ana!, n = c(p), m = c(a), half = Math.round(b.adcMax * 0.5);
    const code = lang === "arduino" ? ard({ top: `const int light = ${n};\nconst int sensor = ${m};\nconst int dark = ${half};  // below this counts as dark`, setup: "  pinMode(light, OUTPUT);\n  Serial.begin(9600);", loop: "  int reading = analogRead(sensor);\n  Serial.println(reading);\n  if (reading < dark) {\n    digitalWrite(light, HIGH);\n  } else {\n    digitalWrite(light, LOW);\n  }\n  delay(100);" })
      : lang === "micropython" ? `from machine import Pin, ADC\nfrom time import sleep\n\nlight = Pin(${n}, Pin.OUT)\nsensor = ADC(Pin(${m}))\ndark = ${half}\n\nwhile True:\n    reading = sensor.read_u16()\n    print(reading)\n    if reading < dark:\n        light.on()\n    else:\n        light.off()\n    sleep(0.1)\n`
      : `from microbit import *\n\ndark = ${half}\n\nwhile True:\n    reading = pin1.read_analog()\n    print(reading)\n    if reading < dark:\n        pin0.write_digital(1)\n    else:\n        pin0.write_digital(0)\n    sleep(100)\n`;
    return done([railG, railV, part("photo", "c3", "Place the light sensor in columns 3 and 5."), wire("a3", "T+3", HOT, "Connect column 3 to the plus rail."), part("resistor", "b5", "Place a 10,000 ohm resistor from column 5 to column 9.", "10000"), wire("a9", "T-9", GND, "Connect column 9 to the minus rail."), wire("pin:" + a, "a5", SIG[3], `Connect column 5, where the sensor and resistor meet, to pin ${name(a)}.`),
      ...ledAt(15, p, "white"), wire("a20", "T-20", GND, "Connect the light's short leg to the minus rail.")], code, "Press Run, then lower the room light slider.", "The sensor and resistor share the voltage between them. When it gets dark, less reaches the pin.");
  }
  if (id === "distance") {
    const t = P.trig!, e = P.echo!, n = c(t), m = c(e), low = b.volts === 3.3;
    const code = lang === "arduino" ? ard({ top: `const int trig = ${n};\nconst int echo = ${m};`, setup: "  pinMode(trig, OUTPUT);\n  pinMode(echo, INPUT);\n  Serial.begin(9600);", loop: "  digitalWrite(trig, LOW);\n  delayMicroseconds(2);\n  digitalWrite(trig, HIGH);  // send a short chirp\n  delayMicroseconds(10);\n  digitalWrite(trig, LOW);\n\n  long time = pulseIn(echo, HIGH);  // wait for the echo\n  float cm = time * 0.0343 / 2;  // there and back\n  Serial.print(cm);\n  Serial.println(\" cm\");\n  delay(200);" })
      : lang === "micropython" ? `from machine import Pin, time_pulse_us\nfrom time import sleep, sleep_us\n\ntrig = Pin(${n}, Pin.OUT)\necho = Pin(${m}, Pin.IN)\n\nwhile True:\n    trig.off()\n    sleep_us(2)\n    trig.on()\n    sleep_us(10)\n    trig.off()\n    time = time_pulse_us(echo, 1)\n    cm = time * 0.0343 / 2\n    print(round(cm, 1), "cm")\n    sleep(0.2)\n`
      : `from gpiozero import DistanceSensor\nfrom time import sleep\n\nsensor = DistanceSensor(echo=${m}, trigger=${n})\n\nwhile True:\n    cm = sensor.distance * 100\n    print(round(cm, 1), "cm")\n    sleep(0.2)\n`;
    const steps: ProjectStep[] = [railG, rail5, part("sonar", "j12", "Press the distance sensor into columns 12 to 15 on the front row, facing you."), wire("g12", "T+13", HOT, "Connect column 12, power, to the plus rail."), wire("g15", "T-15", GND, "Connect column 15, ground, to the minus rail."), wire("pin:" + t, "g13", SIG[1], `Connect column 13, trigger, to pin ${name(t)}.`)];
    if (!low) steps.push(wire("pin:" + e, "g14", SIG[2], `Connect column 14, echo, to pin ${name(e)}.`));
    else steps.push(wire("f14", "a18", SIG[2], "Carry the echo signal from column 14 across to column 18 on the back half."), part("resistor", "b18", "Place a 1,000 ohm resistor from column 18 to column 22.", "1000"), part("resistor", "c22", "Place a 2,000 ohm resistor from column 22 to column 26.", "2000"), wire("a26", "T-26", GND, "Connect column 26 to the minus rail."), wire("pin:" + e, "a22", SIG[2], `Connect column 22 to pin ${name(e)}. The two resistors turn 5 volts into a safe 3.3 volts.`));
    return done(steps, code, "Press Run, then move the distance slider and watch the numbers.", "Sound travels about 343 metres every second. Time the echo, halve it, and you have the distance.");
  }
  if (id === "motor") {
    const p = P.motor!, n = c(p);
    const code = lang === "arduino" ? ard({ top: `const int motor = ${n};`, setup: "  pinMode(motor, OUTPUT);", loop: "  digitalWrite(motor, HIGH);  // spin\n  delay(2000);\n  digitalWrite(motor, LOW);  // rest\n  delay(1000);" })
      : lang === "micropython" ? `from machine import Pin\nfrom time import sleep\n\nmotor = Pin(${n}, Pin.OUT)\n\nwhile True:\n    motor.on()\n    sleep(2)\n    motor.off()\n    sleep(1)\n`
      : `from gpiozero import OutputDevice\nfrom time import sleep\n\nmotor = OutputDevice(${n})\n\nwhile True:\n    motor.on()\n    sleep(2)\n    motor.off()\n    sleep(1)\n`;
    const base = weak ? "1000" : "330";
    return done([railG, rail5, part("npn", "c10", "Place the transistor in columns 10, 11 and 12, flat side toward you."), wire("a10", "T-10", GND, "Connect column 10, the emitter, to the minus rail."), part("resistor", "b7", `Place a ${base === "1000" ? "1,000" : base} ohm resistor from column 7 to column 11, the base.`, base), wire("pin:" + p, "a7", SIG[1], `Connect pin ${name(p)} to column 7.`),
      part("diode", "e12", "Place the diode from column 12 to column 15, stripe toward column 15.", ""), wire("a15", "T+15", HOT, "Connect column 15 to the plus rail."), { ...part("motor", "d15", "Plug in the motor: red wire in column 15, black wire in column 16."), }, wire("a16", "b12", SIG[3], "Connect column 16, the motor's black wire, to column 12, the collector.")], code, "Press Run and watch it spin.", "A pin can only push a trickle of current. The transistor uses that trickle to open the gate for the motor's big current.");
  }
  if (id === "tune") {
    const p = P.buzz, n = c(p);
    const code = lang === "arduino" ? ard({ top: `const int buzzer = ${n};\nint notes[] = {262, 294, 330, 349, 392, 440, 494, 523};  // C to C`, setup: "  pinMode(buzzer, OUTPUT);", loop: "  for (int i = 0; i < 8; i++) {\n    tone(buzzer, notes[i]);\n    delay(300);\n    noTone(buzzer);\n    delay(50);\n  }\n  delay(1000);" })
      : lang === "micropython" ? `from machine import Pin, PWM\nfrom time import sleep\n\nbuzzer = PWM(Pin(${n}))\nnotes = [262, 294, 330, 349, 392, 440, 494, 523]  # C to C\n\nwhile True:\n    for note in notes:\n        buzzer.freq(note)\n        buzzer.duty_u16(32768)  # on half the time\n        sleep(0.3)\n        buzzer.duty_u16(0)\n        sleep(0.05)\n    sleep(1)\n`
      : lang === "microbit" ? `from microbit import *\nimport music\n\nnotes = [262, 294, 330, 349, 392, 440, 494, 523]  # C to C\n\nwhile True:\n    for note in notes:\n        music.pitch(note, 300)\n        sleep(50)\n    sleep(1000)\n`
      : `from gpiozero import TonalBuzzer\nfrom time import sleep\n\nbuzzer = TonalBuzzer(${n})\nnotes = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"]\n\nwhile True:\n    for note in notes:\n        buzzer.play(note)\n        sleep(0.3)\n        buzzer.stop()\n        sleep(0.05)\n    sleep(1)\n`;
    return done([part("buzzer", "c10", "Place the buzzer in columns 10 and 13, plus side on the left."), wire("pin:" + p, "a10", SIG[1], `Connect pin ${name(p)} to column 10, the plus side.`), wire("a13", gnd, GND, "Connect column 13 back to ground.")], code, "Turn your sound on and press Run. Change the numbers to write your own tune.", "A note is just a fast wobble. Middle C is 262 wobbles every second.");
  }
  if (id === "colours") {
    const [R1, G1, B1] = P.rgb, pinsText = [R1, G1, B1].map(c);
    const code = lang === "arduino" ? ard({ top: `const int red = ${pinsText[0]};\nconst int green = ${pinsText[1]};\nconst int blue = ${pinsText[2]};\n\nvoid mix(int r, int g, int b) {  // each 0 to 255\n  analogWrite(red, r);\n  analogWrite(green, g);\n  analogWrite(blue, b);\n}`, setup: "  pinMode(red, OUTPUT);\n  pinMode(green, OUTPUT);\n  pinMode(blue, OUTPUT);", loop: "  mix(255, 0, 80);   // pink\n  delay(1000);\n  mix(90, 0, 255);   // purple\n  delay(1000);\n  mix(0, 255, 120);  // mint\n  delay(1000);" })
      : lang === "micropython" ? `from machine import Pin, PWM\nfrom time import sleep\n\nred = PWM(Pin(${pinsText[0]}))\ngreen = PWM(Pin(${pinsText[1]}))\nblue = PWM(Pin(${pinsText[2]}))\nfor colour in [red, green, blue]:\n    colour.freq(1000)\n\ndef mix(r, g, b):  # each 0 to 255\n    red.duty_u16(r * 257)\n    green.duty_u16(g * 257)\n    blue.duty_u16(b * 257)\n\nwhile True:\n    mix(255, 0, 80)   # pink\n    sleep(1)\n    mix(90, 0, 255)   # purple\n    sleep(1)\n    mix(0, 255, 120)  # mint\n    sleep(1)\n`
      : lang === "microbit" ? `from microbit import *\n\ndisplay.off()\n\ndef mix(r, g, b):  # each 0 to 255\n    pin0.write_analog(r * 4)\n    pin8.write_analog(g * 4)\n    pin13.write_analog(b * 4)\n\nwhile True:\n    mix(255, 0, 80)   # pink\n    sleep(1000)\n    mix(90, 0, 255)   # purple\n    sleep(1000)\n    mix(0, 255, 120)  # mint\n    sleep(1000)\n`
      : `from gpiozero import RGBLED\nfrom time import sleep\n\nlight = RGBLED(${pinsText.join(", ")})\n\nwhile True:\n    light.color = (1, 0, 0.3)    # pink\n    sleep(1)\n    light.color = (0.35, 0, 1)   # purple\n    sleep(1)\n    light.color = (0, 1, 0.5)    # mint\n    sleep(1)\n`;
    return done([...rgbAt(10), wire("a11", gnd, GND, "Connect column 11, the longest leg, back to ground."), wire("pin:" + R1, "a6", "#ff4d5e", `Connect pin ${name(R1)} to column 6, for red.`), wire("pin:" + G1, "a16", "#4fd18b", `Connect pin ${name(G1)} to column 16, for green.`), wire("pin:" + B1, "a17", "#58a6ff", `Connect pin ${name(B1)} to column 17, for blue.`)], code, "Press Run, then invent your own colour.", "Every colour on your phone is made this way: tiny red, green and blue lights at different strengths.");
  }
  if (id === "thermo") {
    const a = P.ana!, m = c(a), v = b.volts === 5 ? "5.0" : "3.3";
    const code = lang === "arduino" ? ard({ top: `const int sensor = ${m};`, setup: "  Serial.begin(9600);", loop: `  int reading = analogRead(sensor);\n  float volts = reading * ${v} / ${b.adcMax};\n  float celsius = (volts - 0.5) * 100;  // the sensor's own rule\n  Serial.print(celsius);\n  Serial.println(" degrees");\n  delay(500);` })
      : lang === "micropython" ? `from machine import Pin, ADC\nfrom time import sleep\n\nsensor = ADC(Pin(${m}))\n\nwhile True:\n    volts = sensor.read_u16() * 3.3 / 65535\n    celsius = (volts - 0.5) * 100  # the sensor's own rule\n    print(round(celsius, 1), "degrees")\n    sleep(0.5)\n`
      : `from microbit import *\n\nwhile True:\n    volts = pin1.read_analog() * 3.3 / 1023\n    celsius = (volts - 0.5) * 100  # the sensor's own rule\n    print(round(celsius, 1), "degrees")\n    sleep(500)\n`;
    return done([railG, railV, part("temp", "c10", "Place the temperature sensor in columns 10, 11 and 12, flat side toward you."), wire("a10", "T+10", HOT, "Connect column 10, power, to the plus rail."), wire("a12", "T-13", GND, "Connect column 12, ground, to the minus rail."), wire("pin:" + a, "a11", SIG[3], `Connect the middle leg to pin ${name(a)}.`)], code, "Press Run, then slide the temperature up and down.", "The sensor turns warmth into voltage: half a volt at freezing, then one hundredth of a volt more for every degree.");
  }
  if (id === "alarm") {
    const q = P.pir!, p = P.led, n = c(p), m = c(q);
    const code = lang === "arduino" ? ard({ top: `const int light = ${n};\nconst int sensor = ${m};`, setup: "  pinMode(light, OUTPUT);\n  pinMode(sensor, INPUT);\n  Serial.begin(9600);", loop: "  if (digitalRead(sensor) == HIGH) {\n    digitalWrite(light, HIGH);\n    Serial.println(\"Someone is here!\");\n  } else {\n    digitalWrite(light, LOW);\n  }\n  delay(200);" })
      : lang === "micropython" ? `from machine import Pin\nfrom time import sleep\n\nlight = Pin(${n}, Pin.OUT)\nsensor = Pin(${m}, Pin.IN)\n\nwhile True:\n    if sensor.value() == 1:\n        light.on()\n        print("Someone is here!")\n    else:\n        light.off()\n    sleep(0.2)\n`
      : `from gpiozero import LED, MotionSensor\nfrom time import sleep\n\nlight = LED(${n})\nsensor = MotionSensor(${m})\n\nwhile True:\n    if sensor.motion_detected:\n        light.on()\n        print("Someone is here!")\n    else:\n        light.off()\n    sleep(0.2)\n`;
    return done([railG, rail5, part("motion", "j8", "Press the motion sensor into columns 8, 9 and 10 on the front row."), wire("g8", "T+8", HOT, "Connect column 8, power, to the plus rail."), wire("g10", "T-10", GND, "Connect column 10, ground, to the minus rail."), wire("pin:" + q, "g9", SIG[1], `Connect column 9, the signal, to pin ${name(q)}.`), ...ledAt(17, p), wire("a22", "T-22", GND, "Connect the light's short leg to the minus rail.")], code, "Press Run, then hold the wave button.", "Warm bodies glow with light we cannot see. The sensor notices when that glow moves.");
  }
  if (id === "count") {
    const S = P.seg!, list = S.map(c).join(", ");
    const shapes = ["1, 1, 1, 1, 1, 1, 0", "0, 1, 1, 0, 0, 0, 0", "1, 1, 0, 1, 1, 0, 1", "1, 1, 1, 1, 0, 0, 1", "0, 1, 1, 0, 0, 1, 1", "1, 0, 1, 1, 0, 1, 1", "1, 0, 1, 1, 1, 1, 1", "1, 1, 1, 0, 0, 0, 0", "1, 1, 1, 1, 1, 1, 1", "1, 1, 1, 1, 0, 1, 1"];
    const py = shapes.map((x) => `    [${x}],`).join("\n");
    const code = lang === "arduino" ? ard({ top: `const int bars[7] = {${list}};  // a to g\nconst byte shapes[10][7] = {\n${shapes.map((x) => `  {${x}}`).join(",\n")}\n};`, setup: "  for (int i = 0; i < 7; i++) {\n    pinMode(bars[i], OUTPUT);\n  }", loop: "  for (int number = 0; number < 10; number++) {\n    for (int i = 0; i < 7; i++) {\n      digitalWrite(bars[i], shapes[number][i]);\n    }\n    delay(700);\n  }" })
      : lang === "micropython" ? `from machine import Pin\nfrom time import sleep\n\nbars = []  # a to g\nfor number in [${list}]:\n    bars.append(Pin(number, Pin.OUT))\n\nshapes = [\n${py}\n]\n\nwhile True:\n    for shape in shapes:\n        for i in range(7):\n            bars[i].value(shape[i])\n        sleep(0.7)\n`
      : lang === "microbit" ? `from microbit import *\n\ndisplay.off()\nbars = [${S.map((x) => "pin" + x.slice(1)).join(", ")}]  # a to g\n\nshapes = [\n${py}\n]\n\nwhile True:\n    for shape in shapes:\n        for i in range(7):\n            bars[i].write_digital(shape[i])\n        sleep(700)\n`
      : `from gpiozero import LED\nfrom time import sleep\n\nbars = []  # a to g\nfor number in [${list}]:\n    bars.append(LED(number))\n\nshapes = [\n${py}\n]\n\nwhile True:\n    for shape in shapes:\n        for i in range(7):\n            if shape[i] == 1:\n                bars[i].on()\n            else:\n                bars[i].off()\n        sleep(0.7)\n`;
    const spot: Record<string, string> = { a: "a13", b: "a14", c: "j13", d: "j11", e: "j10", f: "a11", g: "a10" };
    return done([part("digit", "g10", "Place the number display across the middle gap, starting at column 10."), part("resistor", "b12", `Place a ${ohms === "470" ? "470" : "220"} ohm resistor from column 12, the shared ground, to column 16.`, ohms), wire("a16", gnd, GND, "Connect column 16 back to ground."),
      ...["a", "b", "c", "d", "e", "f", "g"].map((q, i) => wire("pin:" + S[i], spot[q], ["#ff4d8d", "#ffd23f", "#4fd18b", "#58a6ff", "#ff8a3d", "#c58bff", "#f4f4f8"][i], `Connect pin ${name(S[i])} to column ${spot[q].slice(1)} on the ${spot[q][0] === "a" ? "back" : "front"} half. That is bar ${q}.`))], code, "Press Run and watch it count.", "Look closely: the 1 is brighter than the 8. All the bars share one resistor, so they share its current too. Real products give each bar its own.");
  }
  if (id === "stick") {
    const [R1, G1, B1] = P.rgb, x = c(P.ana!), y = c(P.ana2!); void G1;
    const code = lang === "arduino" ? ard({ top: `const int stickX = ${x};\nconst int stickY = ${y};\nconst int red = ${c(R1)};\nconst int blue = ${c(B1)};`, setup: "  pinMode(red, OUTPUT);\n  pinMode(blue, OUTPUT);", loop: `  int across = analogRead(stickX);  // 0 to ${b.adcMax}\n  int up = analogRead(stickY);\n  analogWrite(red, map(across, 0, ${b.adcMax}, 0, 255));\n  analogWrite(blue, map(up, 0, ${b.adcMax}, 0, 255));\n  delay(20);` })
      : lang === "micropython" ? `from machine import Pin, PWM, ADC\nfrom time import sleep\n\nstick_x = ADC(Pin(${x}))\nstick_y = ADC(Pin(${y}))\nred = PWM(Pin(${c(R1)}))\nblue = PWM(Pin(${c(B1)}))\nred.freq(1000)\nblue.freq(1000)\n\nwhile True:\n    red.duty_u16(stick_x.read_u16())\n    blue.duty_u16(stick_y.read_u16())\n    sleep(0.02)\n`
      : `from microbit import *\n\ndisplay.off()\n\nwhile True:\n    pin0.write_analog(pin1.read_analog())   # red\n    pin13.write_analog(pin2.read_analog())  # blue\n    sleep(20)\n`;
    return done([railG, railV, part("joystick", "c3", "Plug the joystick's five wires into columns 3 to 7."), wire("a3", "T-3", GND, "Connect column 3, ground, to the minus rail."), wire("a4", "T+4", HOT, "Connect column 4, power, to the plus rail."), wire("pin:" + P.ana, "a5", SIG[1], `Connect column 5, left and right, to pin ${name(P.ana!)}.`), wire("pin:" + P.ana2, "a6", SIG[2], `Connect column 6, up and down, to pin ${name(P.ana2!)}.`),
      part("rgb", "c18", "Place the colour light in columns 18 to 21."), part("resistor", "b14", `Place a ${ohms} ohm resistor from column 14 to column 18, for red.`, ohms), part("resistor", "b21", `Place a ${ohms} ohm resistor from column 21 to column 25, for blue.`, ohms), wire("a19", "T-19", GND, "Connect column 19, the longest leg, to the minus rail."), wire("pin:" + R1, "a14", "#ff4d5e", `Connect pin ${name(R1)} to column 14, for red.`), wire("pin:" + B1, "a25", "#58a6ff", `Connect pin ${name(B1)} to column 25, for blue.`)], code, "Press Run, then move both joystick sliders.", "A joystick is two dials in one. Game controllers read it exactly like this, hundreds of times a second.");
  }
  if (id === "rainbow") {
    const p = P.strip!, n = c(p);
    const code = ard({ top: `#include <Adafruit_NeoPixel.h>\n\nAdafruit_NeoPixel strip(8, ${n}, NEO_GRB + NEO_KHZ800);\nlong start = 0;`, setup: "  strip.begin();\n  strip.setBrightness(120);", loop: "  for (int i = 0; i < 8; i++) {\n    long hue = start + i * 8192;  // spread the rainbow out\n    strip.setPixelColor(i, strip.ColorHSV(hue));\n  }\n  strip.show();\n  start = start + 700;\n  delay(20);" });
    return done([railG, rail5, part("strip", "c14", "Plug the strip's three wires into columns 14, 15 and 16."), wire("a14", "T+14", HOT, "Connect column 14, power, to the plus rail."), wire("a16", "T-16", GND, "Connect column 16, ground, to the minus rail."), wire("pin:" + p, "a15", SIG[2], `Connect column 15, the data wire, to pin ${name(p)}.`)], code, "Press Run and enjoy. Change 700 to make it faster.", "Each light keeps the first colour it hears and passes the rest along, like a whispered message.");
  }
  if (id === "hello") {
    const [sda, scl] = b.twoWire![0], bus = b.language === "micropython" ? (num(sda) % 4 === 2 ? 1 : 0) : 0;
    const code = lang === "arduino" ? ard({ top: "#include <Wire.h>\n#include <Adafruit_GFX.h>\n#include <Adafruit_SSD1306.h>\n\nAdafruit_SSD1306 display(128, 64, &Wire, -1);\nint seconds = 0;", setup: "  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);\n  display.setTextColor(SSD1306_WHITE);", loop: "  display.clearDisplay();\n  display.drawRect(0, 0, 128, 64, SSD1306_WHITE);\n  display.setTextSize(2);\n  display.setCursor(10, 12);\n  display.print(\"Hello!\");\n  display.setTextSize(1);\n  display.setCursor(10, 42);\n  display.print(\"Seconds: \");\n  display.print(seconds);\n  display.display();\n  seconds++;\n  delay(1000);" })
      : `from machine import Pin, I2C\nfrom time import sleep\nimport ssd1306  # copy ssd1306.py onto a real board first\n\nbus = I2C(${bus}, sda=Pin(${num(sda)}), scl=Pin(${num(scl)}))\nscreen = ssd1306.SSD1306_I2C(128, 64, bus)\nseconds = 0\n\nwhile True:\n    screen.fill(0)\n    screen.rect(0, 0, 128, 64, 1)\n    screen.text("Hello!", 10, 14, 1)\n    screen.text("Seconds: " + str(seconds), 10, 40, 1)\n    screen.show()\n    seconds += 1\n    sleep(1)\n`;
    return done([railG, railV, part("screen", "j12", "Press the screen into columns 12 to 15 on the front row, facing you."), wire("g12", "T-13", GND, "Connect column 12, ground, to the minus rail."), wire("g13", "T+14", HOT, "Connect column 13, power, to the plus rail."), wire("pin:" + scl, "g14", SIG[1], `Connect column 14, the clock, to pin ${name(scl)}.`), wire("pin:" + sda, "g15", SIG[2], `Connect column 15, the data, to pin ${name(sda)}.`)], code, "Press Run, then change Hello! to your own name.", "Two wires are enough because the bus takes turns: one wire keeps the beat, the other carries the message.");
  }
  const p = P.servo!, n = c(p);
  const code = lang === "arduino" ? ard({ top: `#include <${b.id === "esp32" ? "ESP32Servo" : "Servo"}.h>\n\nServo arm;`, setup: `  arm.attach(${n});`, loop: "  for (int angle = 0; angle <= 180; angle++) {\n    arm.write(angle);\n    delay(12);\n  }\n  for (int angle = 180; angle >= 0; angle--) {\n    arm.write(angle);\n    delay(12);\n  }" })
    : lang === "micropython" ? `from machine import Pin, PWM\nfrom time import sleep\n\narm = PWM(Pin(${n}))\narm.freq(50)  # 50 pulses a second\n\ndef turn(angle):\n    pulse = 500 + angle * 2000 / 180  # microseconds\n    arm.duty_u16(int(pulse / 20000 * 65535))\n\nwhile True:\n    for angle in range(0, 181):\n        turn(angle)\n        sleep(0.012)\n    for angle in range(180, -1, -1):\n        turn(angle)\n        sleep(0.012)\n`
    : `from gpiozero import AngularServo\nfrom time import sleep\n\narm = AngularServo(${n}, min_angle=0, max_angle=180, min_pulse_width=0.0005, max_pulse_width=0.0025)\n\nwhile True:\n    for angle in range(0, 181):\n        arm.angle = angle\n        sleep(0.012)\n    for angle in range(180, -1, -1):\n        arm.angle = angle\n        sleep(0.012)\n`;
  return done([railG, rail5, part("servo", "c14", "Plug the servo's three wires into columns 14, 15 and 16."), wire("a14", "T-14", GND, "Connect column 14, the brown ground wire, to the minus rail."), wire("a15", "T+15", HOT, "Connect column 15, the red power wire, to the plus rail."), wire("pin:" + p, "a16", SIG[1], `Connect column 16, the orange signal wire, to pin ${name(p)}.`)], code, "Press Run and watch the arm sweep.", "The width of each pulse tells the servo which angle to hold.");
}

/** The open project, or nothing when this board cannot do it. */
export const activeProject = (b: BoardDef, id: string | null) => (id && PROJECTS.some((p) => p.id === id) && !whyNot(b, id) ? makeProject(b, id) : null);
