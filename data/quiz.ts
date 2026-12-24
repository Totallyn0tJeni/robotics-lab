// Three questions per guided project. The first option is always the right one; the page shuffles them.
export type Question = { q: string; options: [string, string, string]; why: string };
export const QUIZ: Record<string, Question[]> = {
  blink: [
    { q: "Why does the light need a resistor?", options: ["To keep the current small enough to be safe", "To make the light blink", "To store electricity for later"], why: "A light has almost no resistance of its own. Without a resistor, far too much current rushes through." },
    { q: "The light's long leg should face which side?", options: ["The side power comes from", "The side that goes to ground", "Either side works"], why: "Current only flows one way through a light: in at the long leg, out at the short one." },
    { q: "You remove the wire to ground. What happens?", options: ["The light stays off, because the loop is broken", "The light glows brighter", "Nothing changes"], why: "Electricity needs a complete loop. Break it anywhere and everything stops." },
  ],
  button: [
    { q: "Nobody is pressing the button. What does the pin read?", options: ["High, because of the pull-up resistor", "Low, because nothing is connected", "A random value"], why: "The hidden pull-up resistor gently holds the pin high until the button connects it to ground." },
    { q: "What does pressing the button do?", options: ["Connects the pin to ground", "Sends 5 volts into the light", "Restarts the program"], why: "The button joins its two sides, and one side goes to ground. So the pin drops to low." },
    { q: "With no pull-up and no press, the pin would be...", options: ["Floating, with random readings", "Always low", "Always high"], why: "A pin connected to nothing picks up stray noise. That is called floating." },
  ],
  dimmer: [
    { q: "What does the dial's middle leg give the pin?", options: ["A voltage between its two outer legs", "Always full power", "A series of fast pulses"], why: "The middle leg slides along a strip of resistance, so its voltage lands somewhere between the two ends." },
    { q: "How does the board make the light look dimmer?", options: ["It switches it on and off very fast", "It lowers the pin's voltage smoothly", "It adds a bigger resistor"], why: "This is pulse-width modulation. Less time on looks dimmer, because your eyes blend it together." },
    { q: "Why use an analog pin for the dial?", options: ["A digital pin only knows on or off", "Analog pins are faster", "Digital pins cannot touch a dial"], why: "The dial has many positions. An analog pin can tell them apart, but a digital one cannot." },
  ],
  night: [
    { q: "It gets dark. What happens to the light sensor?", options: ["Its resistance goes up", "Its resistance goes down", "It makes its own voltage"], why: "Bright light lets current through easily. In the dark, resistance climbs a lot." },
    { q: "Why does the sensor need a partner resistor?", options: ["Together they turn resistance into a voltage", "To protect the sensor from sunlight", "To make the light brighter"], why: "The pin reads voltage, not resistance. Two parts in a row split the voltage between them." },
    { q: "Your night light comes on too early. What do you change?", options: ["The number in the code that means dark", "The colour of the light", "The length of the wires"], why: "The code compares each reading with a limit. Move the limit and you move the moment it switches." },
  ],
  distance: [
    { q: "What does the sensor actually measure?", options: ["The time an echo takes to return", "The brightness of the object", "The heat of the object"], why: "It sends a sound too high to hear, then times the echo." },
    { q: "Why does the code divide by two?", options: ["The sound travels there and back", "The sensor has two round eyes", "To change metres into centimetres"], why: "The time covers the trip out and the trip home. Half of it is the distance." },
    { q: "Why do 3.3 volt boards need two extra resistors here?", options: ["The echo leg sends 5 volts, which is too much", "To make the echo louder", "The sensor would run too fast"], why: "Two resistors share the 5 volts, so the pin only sees a safe part of it." },
  ],
  motor: [
    { q: "Why not connect the motor straight to a pin?", options: ["The motor needs far more current than a pin can give", "Motors do not work with code", "The pin's voltage is too high"], why: "A pin gives a trickle. A motor asks for ten times more, and that can damage the board." },
    { q: "What does the transistor do?", options: ["A small current opens the way for a big one", "It stores energy for the motor", "It turns the motor backwards"], why: "Think of a tap. A light touch on the handle controls a strong flow of water." },
    { q: "Why is there a diode across the motor?", options: ["To catch the voltage kick when it stops", "To make it spin faster", "To tell the board its speed"], why: "A stopping motor pushes back with a spike. The diode gives that spike a safe path." },
  ],
  servo: [
    { q: "How does a servo know which angle to go to?", options: ["From the width of each pulse", "From the voltage level", "From the number of wires"], why: "A pulse arrives about 50 times a second. A wider pulse means a bigger angle." },
    { q: "How is a servo different from a plain motor?", options: ["It moves to an angle and holds it", "It only spins one way, forever", "It needs no power wire"], why: "A servo checks its own position and corrects itself until it reaches the angle you asked for." },
    { q: "Which wire carries the angle message?", options: ["The orange signal wire", "The red power wire", "The brown ground wire"], why: "Red and brown feed the servo. Orange tells it what to do." },
  ],
  tune: [
    { q: "What makes a note sound higher?", options: ["More wobbles every second", "A higher voltage", "A longer wire"], why: "Pitch is how fast the disc wobbles. Double the speed and you go up one octave." },
    { q: "What would a buzzer like this do with steady power?", options: ["One click, then silence", "Play the highest note", "Play every note at once"], why: "Sound needs movement. Steady power bends the disc once and leaves it there." },
    { q: "Middle C is about 262 wobbles a second. The next C up is...", options: ["About 523", "About 300", "About 2,620"], why: "One octave up is double the speed." },
  ],
  colours: [
    { q: "Red and blue on, green off. What do you see?", options: ["Pink or purple", "Yellow", "White"], why: "Red light and blue light mix to pink and purple shades." },
    { q: "How do you make white?", options: ["Turn on all three colours", "Turn off all three colours", "Use only blue"], why: "Mixing light adds up. Red, green and blue together look white." },
    { q: "Why does each colour get its own resistor?", options: ["Each one is a separate light that needs protecting", "To slow the colours down", "The resistors choose the colours"], why: "It is really three lights in one shell, each with its own path for current." },
  ],
  thermo: [
    { q: "What comes out of the sensor's middle leg?", options: ["A voltage that rises with warmth", "The temperature as text", "A pulse for every degree"], why: "Each degree adds one hundredth of a volt. The code does the maths." },
    { q: "The sensor gives 0.75 volts. How warm is it?", options: ["25 degrees Celsius", "75 degrees Celsius", "7.5 degrees Celsius"], why: "Take away half a volt, which leaves 0.25. Multiply by 100 and you get 25." },
    { q: "Why does the sensor need an analog pin?", options: ["Its voltage has many in-between values", "It uses too much current", "Digital pins are too warm"], why: "On or off cannot describe a temperature. You need to measure the voltage itself." },
  ],
  alarm: [
    { q: "What does the motion sensor notice?", options: ["Moving warmth", "Loud sounds", "Bright colours"], why: "Warm bodies give off a kind of light we cannot see. The sensor reacts when it shifts." },
    { q: "Is its signal digital or analog?", options: ["Digital: someone is there or not", "Analog: it measures how far away you are", "Neither, it makes sound"], why: "Its signal leg is simply high or low. That makes the code easy." },
    { q: "Someone stands perfectly still in the room. The sensor...", options: ["May stop noticing them", "Gets louder", "Always knows they are there"], why: "It detects change. No movement means nothing new to see." },
  ],
  count: [
    { q: "Which bars draw the number 1?", options: ["The two on the right", "All seven", "The top and the bottom"], why: "A 1 is just two bars, one above the other, on the right side." },
    { q: "All bars share one resistor. Why does 8 look dimmer than 1?", options: ["Seven bars share the current that two bars had", "The number 8 is bigger", "The code runs slower"], why: "One resistor allows about the same total current each time. More bars means less for each." },
    { q: "In the code, each number is a list of ones and zeros. What are they?", options: ["Which bars are on and which are off", "The brightness of the display", "The pin numbers"], why: "There is one entry per bar, from a to g. One means on." },
  ],
  stick: [
    { q: "What is inside a joystick?", options: ["Two dials and a button", "A tiny camera", "Four push buttons"], why: "One dial for left and right, one for up and down, and a button under the stick." },
    { q: "You let go of the stick. What does each pin read?", options: ["About the middle of its range", "Zero", "The highest value"], why: "Springs return the stick to the centre, so both dials sit half way." },
    { q: "Why does it need two analog pins?", options: ["Each direction has its own voltage to measure", "One is a spare", "One is for power"], why: "Left and right, and up and down, are separate dials with separate voltages." },
  ],
  rainbow: [
    { q: "How can one data wire control eight lights?", options: ["Each light keeps its colour and passes the rest on", "All eight always show the same colour", "Each light has a hidden wire back to the board"], why: "A tiny chip in every light reads the first colour it hears, then forwards the rest." },
    { q: "Why are they called smart lights?", options: ["Each one has a small chip inside", "They connect to the internet", "They choose their own colours"], why: "The chip listens for a colour and holds it until a new one arrives." },
    { q: "Nothing changes until the code calls show. Why?", options: ["The colours are prepared first, then sent together", "The strip needs time to cool", "The first call is always ignored"], why: "Setting a colour only changes a list in memory. Show sends the whole list down the wire." },
  ],
  hello: [
    { q: "What do the screen's two message wires do?", options: ["One keeps the beat, one carries the message", "One is for letters, one is for numbers", "One is a backup"], why: "The clock wire says when to listen. The data wire says what to draw." },
    { q: "Why clear the screen before drawing again?", options: ["Otherwise new text lands on top of the old", "To save electricity", "To make the letters bigger"], why: "The screen keeps whatever you drew. Clear it first for a clean page." },
    { q: "Can another gadget share the same two wires?", options: ["Yes, each one answers to its own address", "No, only one gadget is ever allowed", "Only if it is another screen"], why: "The board calls an address first, and only that gadget replies." },
  ],
};
