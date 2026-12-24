import type { BoardDef } from "../types";
import { header40, pi4 } from "./pi4";

const keep = (id: string, x: Partial<BoardDef["parts"][number]> = {}) => ({ ...pi4.parts.find((p) => p.id === id)!, ...x });
const pins = header40(8.37, 51.23);
export const pi5: BoardDef = {
  ...pi4, id: "pi5", name: "Raspberry Pi 5", short: "Pi 5", chip: "Broadcom BCM2712", clock: "2.4 gigahertz, 4 cores",
  goodFor: "Robots with cameras, home servers and desktop use", blurb: "The fast one. Same 40 pins, a much stronger brain and a power button.",
  mask: "#17834a", pins, source: "raspberrypi.com product page for Raspberry Pi 5",
  silk: [["Raspberry Pi 5", 33, 47.2, 2.2], ["HDMI0", 25.8, 8.8, 1.3], ["HDMI1", 39.2, 8.8, 1.3], ["POWER IN", 11.2, 9.6, 1.2], ["CAMERA / DISPLAY", 55.6, 13, 1.1, 90], ["FAN", 68, 47.6, 1.1]],
  parts: [
    keep("mcu", { x: 28.5, y: 31, o: { s: 17, label: "BROADCOM", label2: "BCM2712" }, what: "Four fast processor cores and the graphics, under a metal lid. It runs warm, so it likes a fan." }),
    keep("ram", { x: 45.4, y: 33, o: { w: 10, d: 14, h: 1, label: "LPDDR4X", label2: "8 GB" } }),
    { id: "rp1", name: "Input and output chip", kind: "chip", x: 60, y: 28, o: { w: 10, d: 10, h: 1, label: "RP1" }, what: "New on the Pi 5. This helper chip runs the pins, the USB ports and the network, so the main chip can focus." },
    keep("wifi", { x: 11, y: 42.8 }),
    keep("pmic", { x: 17.5, y: 15.8 }),
    { id: "button", name: "Power button", kind: "button", x: 2.6, y: 18.6, o: { s: 3.6, cap: "#f1f1f4" }, what: "The first Raspberry Pi with an on and off button." },
    { id: "pcie", name: "Fast expansion connector", kind: "fpc", x: 5, y: 32, rot: 90, what: "A ribbon slot for speedy add-ons, like a solid-state drive." },
    keep("usbc", { what: "Power comes in here. It is happiest with 5 volts at 5 amps." }), keep("hdmi0", { x: 25.8 }), keep("hdmi1", { x: 39.2 }),
    { id: "csi", name: "Camera or display connector 1", kind: "fpc", x: 48.2, y: 12.4, rot: 90, what: "Takes a camera or a screen. Both slots work either way." },
    { id: "dsi", name: "Camera or display connector 2", kind: "fpc", x: 52.6, y: 12.4, rot: 90, what: "The twin slot. Two cameras means three-dimensional vision." },
    { id: "fan", name: "Fan socket", kind: "jst", x: 67.6, y: 52, rot: 180, what: "Plug in a cooling fan here. The computer controls its speed." },
    keep("usb2", { y: 47 }), keep("usb3", { y: 29.1 }), keep("eth", { y: 10.2 }),
    keep("ledOn", { x: 2.2, y: 12.6, o: { c: "#52ff86", power: true }, what: "Green while running, red when off but plugged in." }),
    { ...keep("hMain"), pins: pins.map((p) => p.id) },
  ],
};
