// Guided projects. Pin choices change per board, so every sketch is right for the board on the desk.
import type { CompType } from "@/models/components";
import type { BoardDef } from "@/models/types";

type Pins = { led: string; btn: string; fade: string; ana?: string; trig?: string; echo?: string; motor?: string; servo?: string };
const PINS: Record<string, Pins> = {
  uno: { led: "D13", btn: "D2", fade: "D9", ana: "A0", trig: "D7", echo: "D6", motor: "D3", servo: "D9" },
  mega: { led: "D13", btn: "D2", fade: "D9", ana: "A0", trig: "D7", echo: "D6", motor: "D3", servo: "D9" },
  nano: { led: "D13", btn: "D2", fade: "D9", ana: "A0", trig: "D7", echo: "D6", motor: "D3", servo: "D9" },
  pi4: { led: "GPIO17", btn: "GPIO27", fade: "GPIO18", trig: "GPIO23", echo: "GPIO24", motor: "GPIO18", servo: "GPIO18" },
  pico: { led: "GP15", btn: "GP14", fade: "GP15", ana: "GP26", trig: "GP17", echo: "GP16", motor: "GP15", servo: "GP15" },
  esp32: { led: "GPIO26", btn: "GPIO27", fade: "GPIO26", ana: "GPIO34", trig: "GPIO25", echo: "GPIO33", motor: "GPIO26", servo: "GPIO18" },
  nodemcu: { led: "D1", btn: "D2", fade: "D1", ana: "A0", trig: "D5", echo: "D6", motor: "D1", servo: "D1" },
  microbit: { led: "P0", btn: "P1", fade: "P0", ana: "P1" },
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
];
/** Returns a friendly reason when a board cannot do a project. */
export function whyNot(b: BoardDef, id: string): string | null {
  if (b.id === "pi4" && (id === "dimmer" || id === "night")) return "The Raspberry Pi 4 has no analog inputs, so it cannot read a dial or light sensor without an extra chip.";
  if (b.id === "microbit" && ["distance", "motor", "servo"].includes(id)) return "This needs a 5 volt supply, and the micro:bit only offers about 3 volts.";
  return null;
}
const HOT = "#ff4d5e", GND = "#3a3a46", SIG = ["#ff4d8d", "#ffd23f", "#4fd18b", "#58a6ff"];

export function makeProject(b: BoardDef, id: string): Project {
  const P = PINS[b.id], num = (p: string) => b.pins.find((q) => q.id === p)!.num!, name = (p: string) => (/^[AD]\d/.test(p) && b.id !== "nodemcu" ? p.replace("D", "") : p);
  const pin = (n: string) => b.pins.find((q) => q.net === n), gnd = "pin:" + b.pins.find((q) => q.net === "GND" && (b.pinStyle !== "edge" || q.id === "GND"))!.id;
  const logic = "pin:" + (b.volts === 5 ? pin("5V")! : b.pins.find((q) => q.net === "3V3" && (b.pinStyle !== "edge" || q.id === "3V"))!).id, five = "pin:" + (pin("5V")?.id ?? ""), vName = b.volts === 5 ? "5 volts" : "3.3 volts";
  // In code: Arduino boards use the plain number, NodeMCU uses its printed name.
  const c = (p: string) => (b.id === "nodemcu" || /^A\d/.test(p) ? p : String(num(p)));
  const part = (type: CompType, hole: string, text: string, value = ""): PartStep => ({ kind: "part", type, value, hole, text });
  const wire = (a: string, z: string, color: string, text: string): WireStep => ({ kind: "wire", a, b: z, color, text });
  const lang = b.language, fadeMax = 255;
  const railG = wire(gnd, "T-1", GND, "Run a wire from ground to the blue minus rail. Now the whole rail is ground.");
  const railV = wire(logic, "T+1", HOT, `Run a wire from ${vName} to the red plus rail.`);
  const rail5 = wire(five, "T+1", HOT, "Run a wire from 5 volts to the red plus rail.");
  const ledAt = (col: number, p: string, color = "red"): ProjectStep[] => [
    part("resistor", `b${col}`, `Place a 220 ohm resistor from column ${col} to column ${col + 4}. It protects the light.`, "220"),
    part("led", `c${col + 4}`, `Place the light with its long leg in column ${col + 4}, next to the resistor.`, color),
    wire("pin:" + p, `a${col}`, SIG[0], `Connect pin ${name(p)} to column ${col}, where the resistor starts.`),
  ];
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
    const base = b.maxPinCurrent < 0.02 ? "330" : "330";
    return done([railG, rail5, part("npn", "c10", "Place the transistor in columns 10, 11 and 12, flat side toward you."), wire("a10", "T-10", GND, "Connect column 10, the emitter, to the minus rail."), part("resistor", "b7", "Place a 330 ohm resistor from column 7 to column 11, the base.", base), wire("pin:" + p, "a7", SIG[1], `Connect pin ${name(p)} to column 7.`),
      part("diode", "e12", "Place the diode from column 12 to column 15, stripe toward column 15.", ""), wire("a15", "T+15", HOT, "Connect column 15 to the plus rail."), { ...part("motor", "d15", "Plug in the motor: red wire in column 15, black wire in column 16."), }, wire("a16", "b12", SIG[3], "Connect column 16, the motor's black wire, to column 12, the collector.")], code, "Press Run and watch it spin.", "A pin can only push a trickle of current. The transistor uses that trickle to open the gate for the motor's big current.");
  }
  const p = P.servo!, n = c(p);
  const code = lang === "arduino" ? ard({ top: `#include <${b.id === "esp32" ? "ESP32Servo" : "Servo"}.h>\n\nServo arm;`, setup: `  arm.attach(${n});`, loop: "  for (int angle = 0; angle <= 180; angle++) {\n    arm.write(angle);\n    delay(12);\n  }\n  for (int angle = 180; angle >= 0; angle--) {\n    arm.write(angle);\n    delay(12);\n  }" })
    : lang === "micropython" ? `from machine import Pin, PWM\nfrom time import sleep\n\narm = PWM(Pin(${n}))\narm.freq(50)  # 50 pulses a second\n\ndef turn(angle):\n    pulse = 500 + angle * 2000 / 180  # microseconds\n    arm.duty_u16(int(pulse / 20000 * 65535))\n\nwhile True:\n    for angle in range(0, 181):\n        turn(angle)\n        sleep(0.012)\n    for angle in range(180, -1, -1):\n        turn(angle)\n        sleep(0.012)\n`
    : `from gpiozero import AngularServo\nfrom time import sleep\n\narm = AngularServo(${n}, min_angle=0, max_angle=180, min_pulse_width=0.0005, max_pulse_width=0.0025)\n\nwhile True:\n    for angle in range(0, 181):\n        arm.angle = angle\n        sleep(0.012)\n    for angle in range(180, -1, -1):\n        arm.angle = angle\n        sleep(0.012)\n`;
  return done([railG, rail5, part("servo", "c14", "Plug the servo's three wires into columns 14, 15 and 16."), wire("a14", "T-14", GND, "Connect column 14, the brown ground wire, to the minus rail."), wire("a15", "T+15", HOT, "Connect column 15, the red power wire, to the plus rail."), wire("pin:" + p, "a16", SIG[1], `Connect column 16, the orange signal wire, to pin ${name(p)}.`)], code, "Press Run and watch the arm sweep.", "The width of each pulse tells the servo which angle to hold.");
}

/** The open project, or nothing when this board cannot do it. */
export const activeProject = (b: BoardDef, id: string | null) => (id && PROJECTS.some((p) => p.id === id) && !whyNot(b, id) ? makeProject(b, id) : null);
