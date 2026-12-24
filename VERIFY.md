# Things to double-check

What was compared with a published source, and what still needs a look before you teach from it. Last updated 23 December 2026. The pin orders of the Arduino, Pico, XIAO and micro:bit boards are also locked in by `npm test`.

| Board | Compared with | Status |
| --- | --- | --- |
| Raspberry Pi 4, 5 and Zero 2 W | pinout.xyz and raspberrypi.com | All 40 pins checked in order. Speeds checked. Part positions are approximate |
| Raspberry Pi Pico and Pico 2 | Raspberry Pi's pinout diagrams and documentation | All 40 pins checked in order on both boards. Chip and speed checked. Part positions follow the diagram |
| ESP32 DevKitC | Espressif user guide | Both headers checked line by line |
| NodeMCU ESP8266 | NodeMCU DevKit 1.0 document | Pin list and chip numbers checked. "V3" lookalikes use the two reserved pins differently |
| STM32 Blue Pill | stm32-base.org | Pin order checked. Which end the USB port sits at was cross-checked with a second source. Clones vary |
| Seeed XIAO RP2040 | Seeed's pinout diagram and wiki | All 14 pins checked in order. Chip numbers, analog pins, size and the two buttons checked |
| BBC micro:bit V2 | tech.microbit.org and microbit.org | All 25 pads checked in order, with their official 1.27 millimetre spacing. The USB port and battery socket are drawn on the front, but on the real board they sit on the back |
| Arduino Uno R3 | Arduino's pinout diagram and datasheet A000066 | All 32 header pins checked in order. Pin limit of 20 milliamps checked |
| Arduino Mega 2560 | Arduino's pinout diagram and datasheet A000067 | Every header checked in order, including the double one: even numbers on the left, odd on the right. Pin limit of 20 milliamps checked |
| Arduino Nano | Arduino's pinout diagram and manual 2.3 | All 30 pins checked in order. Pin limit of 20 milliamps checked. The table in datasheet A000005 leaves out some pins, so the diagram was used |
| Arduino Uno R4 WiFi | Arduino's pinout diagram and datasheet ABX00087 | All 32 header pins checked in order. Pin limit of 8 milliamps, chip, speed, voltage and light grid checked. The small three-pin power header and the wireless header are not modelled |

| Part | Status |
| --- | --- |
| Temperature sensor TMP36 | Leg order, supply range and voltage rule checked with Analog Devices |
| Number display 5161AS | Leg order checked with two sources |
| Motion sensor HC-SR501, joystick, mini screen, light strip | Leg order varies between makers. Always read the print on the real part |

## Looks approximate, on purpose
- Small chips and sockets are placed close to their real spots, not measured from factory drawings.
- Copper traces are decoration. They do not show the real routing.
- Tiny resistors and capacitors are left out so the parts tray stays friendly.
- Which joints are soldered by hand is simplified. Factories do most of this by machine.

## Simplified physics
- Steady direct current only. No capacitors, no timing effects, no motor kick (the diode is taught, not simulated).
- Lights use one fixed voltage per colour. The motor is a 30 ohm load. The transistor has a gain of 100.
- A real motion sensor needs about a minute to warm up and stays on for a few seconds. This one reacts at once.
- The screen's text is drawn with a similar font, not its exact dots.
