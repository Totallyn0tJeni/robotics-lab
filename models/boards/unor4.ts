import type { BoardDef } from "../types";
import { uno } from "./uno";

const keep = (id: string, x: Partial<BoardDef["parts"][number]> = {}) => ({ ...uno.parts.find((p) => p.id === id)!, ...x });
export const unor4: BoardDef = {
  ...uno, id: "unor4", name: "Arduino Uno R4 WiFi", short: "Uno R4", chip: "Renesas RA4M1", clock: "48 megahertz",
  goodFor: "Uno projects that need wireless or a mini display", blurb: "The Uno, grown up. Same shape, plus wireless and a light grid on top.",
  mask: "#0c5a78", maxPinCurrent: 0.008, source: "Arduino's Uno R4 WiFi pinout diagram and datasheet ABX00087",
  pins: uno.pins.map((p) => p.id === "NC" ? { ...p, label: "BOOT", desc: "Chooses how the main chip starts up. Leave it empty." } : p.id === "A0" ? { ...p, desc: p.desc + " This one can also send out a smooth voltage." } : p.id === "VIN" ? { ...p, desc: "The raw voltage from the barrel jack, 6 to 24 volts, before the regulator tames it." } : p),
  silk: [["UNO R4", 38.5, 36.4, 2.8], ["WiFi", 38.5, 33, 2], ["DIGITAL (PWM~)", 46, 44.6, 1.7], ["POWER", 37, 7.6, 1.7], ["ANALOG IN", 57, 7.6, 1.7], ["ON", 61.6, 39.5, 1.2], ["L", 23.8, 42, 1.2]],
  parts: [
    { id: "mcu", name: "Main chip", kind: "qfp", x: 52.8, y: 35.4, o: { s: 9, n: 16, label: "RA4M1" }, what: "The brain. Three times quicker than the first Uno, with 16 times the working memory." },
    { id: "radio", name: "Wireless module", kind: "module", x: 15.4, y: 24.6, rot: 90, o: { w: 14, d: 17, label: "ESP32-S3" }, what: "A second chip just for wireless and Bluetooth. The zigzag is its antenna." },
    { id: "matrix", name: "Light grid, 12 by 8", kind: "grid12", x: 46, y: 19.2, what: "Ninety-six tiny lights. Show a heart, a score or a scrolling word." },
    { id: "usb", name: "USB-C port", kind: "usbC", x: 3.2, y: 38, rot: -90, what: "Plugs into your computer for power and to load new code." },
    keep("jack", { what: "Takes a 6 to 24 volt adapter when there is no computer nearby." }),
    { id: "reg", name: "Voltage converter", kind: "chip", x: 21, y: 11, o: { w: 4, d: 4, h: 1, label: "5V" }, what: "Turns a wide range of input voltages into a steady 5 volts." },
    { id: "cap1", name: "Smoothing capacitor", kind: "can", x: 21.4, y: 17.4, o: { label: "47" }, what: "A tiny water tank for electricity. It smooths out bumps." },
    keep("reset"),
    { id: "plug", name: "Snap-in sensor socket", kind: "jst", x: 66, y: 14.3, rot: 90, o: { scale: 0.62 }, what: "Click in a sensor with a small cable. No breadboard needed." },
    keep("ledL", { x: 26.3, y: 42 }), keep("ledOn", { x: 64.8, y: 39.5 }), keep("icsp"), keep("hTop1"), keep("hTop2"), keep("hPow"), keep("hAna"),
  ],
};
