// The learning path: a suggested order through the whole lab. Nothing is locked; it only tells the learner what to try next.
// Every guided project must appear exactly once, and npm test checks that. A new feature adds its goals here, using the kind it saves.
import type { Goal, Stage } from "@/lib/progress";
import { FAULTS, type Fault } from "./faults";
import { PROJECTS } from "./projects";

const project = (id: string): Goal => {
  const p = PROJECTS.find((x) => x.id === id)!;
  return { key: "wire:" + id, title: p.title, text: `${p.idea} Wire it, then get at least 2 of 3 on its quiz.`, kind: "wire", ids: [id], quiz: true, open: { mode: "wire", project: id } };
};
const puzzles = (level: Fault["level"], text: string): Goal => {
  const ids = FAULTS.filter((f) => f.level === level).map((f) => f.id);
  return { key: "fix:" + level, title: `Fix the ${level.toLowerCase()} puzzles`, text, kind: "fix", ids, open: { mode: "wire", project: "fix:" + ids[0] } };
};

export const PATH: Stage[] = [
  { title: "Meet the boards", text: "Learn what a board is before you touch one.", goals: [
    { key: "explore", title: "Explore three boards", text: "Spin a board and point at its pins. Try a Raspberry Pi and an Arduino to see how a computer differs from a microcontroller.", kind: "explore", need: 3, open: { mode: "explore" } },
  ] },
  { title: "Put one together", text: "Every part has a job. Building a board shows you each one.", goals: [
    { key: "build", title: "Build a board", text: "Snap in every part, then solder every joint so it shines.", kind: "build", need: 1, open: { mode: "build" } },
  ] },
  { title: "Your first circuits", text: "One light and one button teach the ideas everything else uses.", goals: [
    project("blink"), project("button"),
    puzzles("Gentle", "Each one has a single thing wrong, like a light in backwards or a wire one hole off."),
  ] },
  { title: "Reading the world", text: "Sensors turn light, warmth and distance into numbers your code can use.", goals: [
    project("dimmer"), project("night"), project("thermo"), project("distance"),
    puzzles("Tricky", "The wiring looks right, so you will need the voltage meter and the code."),
  ] },
  { title: "Making things happen", text: "Small signals from a pin can drive motors, servos and sound.", goals: [
    project("motor"), project("servo"), project("tune"), project("alarm"),
  ] },
  { title: "Light shows", text: "Many outputs at once, and parts that talk over a single wire.", goals: [
    project("colours"), project("count"), project("stick"), project("rainbow"), project("hello"),
    puzzles("Tough", "These faults hide well. Check every part's value, read the code, and use the voltage meter."),
  ] },
];
