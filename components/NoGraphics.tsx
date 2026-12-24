"use client";
let known: boolean | null = null;
/** True when this browser can draw 3D. */
export function hasGraphics() {
  if (known !== null) return known;
  try { const g = document.createElement("canvas").getContext("webgl2"); known = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { known = false; }
  return known;
}
export function NoGraphics() {
  return <div className="panel mx-auto max-w-sm p-6 text-center"><h2 className="text-[24px]">3D is switched off here</h2><p className="small mt-2">This browser cannot draw 3D right now. Try turning on graphics acceleration in its settings, or open the lab in another browser.</p></div>;
}
