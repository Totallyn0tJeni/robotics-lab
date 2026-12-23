import type { BoardDef } from "@/models/types";
import { uno } from "@/models/boards/uno";
import { mega } from "@/models/boards/mega";
import { nano } from "@/models/boards/nano";
import { pi4 } from "@/models/boards/pi4";
import { pico } from "@/models/boards/pico";
import { esp32 } from "@/models/boards/esp32";
import { nodemcu } from "@/models/boards/nodemcu";
import { microbit } from "@/models/boards/microbit";

export const boards: BoardDef[] = [uno, mega, nano, pi4, pico, esp32, nodemcu, microbit];
export const boardById = (id: string | null | undefined) => boards.find((b) => b.id === id) ?? boards[0];
