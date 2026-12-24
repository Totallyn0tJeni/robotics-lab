"use client";
import dynamic from "next/dynamic";
import { hasGraphics, NoGraphics } from "./NoGraphics";
const Hero = dynamic(() => Promise.all([import("./Hero")]).then(([m]) => (hasGraphics() ? m.default : NoGraphics)), { ssr: false });
export default function HeroLoader() { return <Hero />; }
