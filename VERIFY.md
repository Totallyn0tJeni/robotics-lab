# Things to double-check

Pin names, pin counts and voltages were written from the published pinouts below. Two were re-read online during the build; the rest are from general knowledge of the datasheets, so compare them with the linked maker's page before teaching from them.

| Board | Source to compare with | Status |
| --- | --- | --- |
| ESP32 DevKitC | Espressif user guide, headers J2 and J3 | Checked line by line on 23 December 2026 |
| BBC micro:bit V2 | tech.microbit.org, edge connector page | Pin functions checked. Physical left-to-right order of the small pads not confirmed |
| NodeMCU ESP8266 | NodeMCU DevKit 1.0 document | Pin list and chip numbers checked. Lookalike "V3" boards use the two reserved pins differently |
| Raspberry Pi 4 | raspberrypi.com specifications | Speed checked: 1.8 gigahertz (early units shipped at 1.5). Header order not re-read online |
| Arduino Uno R3, Mega 2560, Nano | Arduino datasheets | Counts covered by tests. Order not re-read online |
| Raspberry Pi Pico | Pico datasheet | Counts covered by tests. Order not re-read online |

## Looks approximate, on purpose
- Small chips and sockets are placed close to their real spots, not measured from factory drawings.
- Copper traces are decoration. They do not show the real routing.
- Tiny resistors and capacitors are left out so the parts tray stays friendly.
- Which joints are soldered by hand is simplified. Factories do most of this by machine.

## Simplified physics
- Steady direct current only. No capacitors, no timing effects, no motor kick (the diode is taught, not simulated).
- Lights use one fixed voltage per colour. The motor is a 30 ohm load. The transistor has a gain of 100.
- Real parts vary. Always check the maker's sheet before powering real hardware.
