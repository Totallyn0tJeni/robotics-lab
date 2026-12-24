import type { BoardDef } from "../types";
import { header40, pi4 } from "./pi4";

const pins = header40(8.37, 25.23);
export const zero2w: BoardDef = {
  ...pi4, id: "zero2w", name: "Raspberry Pi Zero 2 W", short: "Pi Zero 2", chip: "RP3A0 (four Cortex-A53 cores)", clock: "1 gigahertz, 4 cores",
  goodFor: "Hidden cameras for birds, tiny robots, wearables", blurb: "A whole computer the size of a stick of gum. Shown with its pins fitted.",
  w: 65, d: 30, corner: 3, holes: [[3.5, 3.5, 1.35], [61.5, 3.5, 1.35], [3.5, 26.5, 1.35], [61.5, 26.5, 1.35]],
  mask: "#1a8048", pins, source: "raspberrypi.com product page for Raspberry Pi Zero 2 W",
  silk: [["Raspberry Pi Zero 2 W", 45, 21.4, 1.5], ["HDMI", 12.4, 7.6, 1.1], ["USB", 41.4, 6, 1.1], ["POWER IN", 54, 6, 1.1]],
  parts: [
    { id: "mcu", name: "Main processor with memory", kind: "metalChip", x: 26, y: 13.4, o: { s: 12, label: "RP3A0", label2: "512 MB" }, what: "Processor and memory stacked in one package. That is how it stays so small." },
    { id: "wifi", name: "Wireless module", kind: "shield", x: 41, y: 13.6, o: { w: 9, d: 8, h: 1.4 }, what: "Connects to wireless networks and Bluetooth." },
    { id: "sd", name: "Memory card slot", kind: "shield", x: 6.6, y: 17.2, o: { w: 11.4, d: 10, h: 1.4, plain: true }, what: "The operating system lives on a tiny card in here." },
    { id: "hdmi0", name: "Mini display port", kind: "hdmi", x: 12.4, y: 3, what: "Plug in a screen here with a mini adapter." },
    { id: "usb", name: "Micro USB data port", kind: "usbMicro", x: 41.4, y: 2.2, what: "For a keyboard, a hub, or a link to your computer." },
    { id: "usbc", name: "Micro USB power port", kind: "usbMicro", x: 54, y: 2.2, what: "Power comes in here, 5 volts." },
    { id: "csi", name: "Camera connector", kind: "fpc", x: 62.6, y: 15, rot: 90, what: "A small ribbon cable from a camera slots in here." },
    { id: "ledOn", name: "Status light", kind: "led", x: 57.6, y: 9, o: { c: "#52ff86", power: true }, what: "Flickers while the memory card is busy." },
    { ...pi4.parts.find((p) => p.id === "hMain")!, y: 26.5, pins: pins.map((p) => p.id) },
  ],
};
