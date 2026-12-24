// Plays the buzzer's note through the speakers. Starts silent and stays quiet.
let ctx: AudioContext | null = null, osc: OscillatorNode | null = null, gain: GainNode | null = null, now = 0;
/** Call from a click, because browsers only allow sound after one. */
export function wakeSound() { try { ctx ??= new AudioContext(); void ctx.resume(); } catch { ctx = null; } }
export function playNote(hertz: number) {
  if (hertz === now) return; now = hertz; if (!ctx) return;
  try {
    if (!osc) { osc = ctx.createOscillator(); osc.type = "square"; gain = ctx.createGain(); gain.gain.value = 0; osc.connect(gain).connect(ctx.destination); osc.start(); }
    const t = ctx.currentTime; if (hertz > 0) osc.frequency.setValueAtTime(Math.min(12000, Math.max(30, hertz)), t); gain!.gain.setTargetAtTime(hertz > 0 ? 0.035 : 0, t, 0.006);
  } catch { /* sound is a bonus, never a blocker */ }
}
