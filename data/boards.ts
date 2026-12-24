import type { BoardDef } from "@/models/types";
import { uno } from "@/models/boards/uno";
import { unor4 } from "@/models/boards/unor4";
import { mega } from "@/models/boards/mega";
import { nano } from "@/models/boards/nano";
import { pi4 } from "@/models/boards/pi4";
import { pi5 } from "@/models/boards/pi5";
import { zero2w } from "@/models/boards/zero2w";
import { pico } from "@/models/boards/pico";
import { pico2 } from "@/models/boards/pico2";
import { xiao } from "@/models/boards/xiao";
import { esp32 } from "@/models/boards/esp32";
import { nodemcu } from "@/models/boards/nodemcu";
import { bluepill } from "@/models/boards/bluepill";
import { microbit } from "@/models/boards/microbit";

export const boards: BoardDef[] = [uno, unor4, mega, nano, pi4, pi5, zero2w, pico, pico2, xiao, esp32, nodemcu, bluepill, microbit];
export const boardById = (id: string | null | undefined) => boards.find((b) => b.id === id) ?? boards[0];
