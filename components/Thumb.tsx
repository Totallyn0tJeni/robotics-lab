"use client";
import { useEffect, useState } from "react";
import type { Object3D } from "three";
import { thumb } from "@/lib/thumbs";

export default function Thumb({ id, make, w = 160, h = 120, dir, className = "" }: { id: string; make: () => Object3D; w?: number; h?: number; dir?: [number, number, number]; className?: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => { let on = true; thumb(id, make, w, h, dir).then((u) => on && setSrc(u)); return () => { on = false; }; }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" draggable={false} className={className} style={{ aspectRatio: `${w}/${h}` }} /> : <span className={`block ${className}`} style={{ aspectRatio: `${w}/${h}` }} />;
}
