import type { Metadata } from "next";
import Link from "next/link";
import ShelfLoader from "@/components/ShelfLoader";
import { Heart } from "@/components/Icons";
export const metadata: Metadata = { title: "The parts shelf" };
export default function Parts() {
  return (<div className="lab-bg min-h-screen">
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5"><Link href="/" className="flex items-center gap-1.5 whitespace-nowrap font-heading text-[22px]">Robotics Lab <Heart /></Link><Link href="/lab" className="pill">Open the lab</Link></header>
    <main className="mx-auto max-w-6xl px-5 pb-16 pt-6"><h1 className="text-[clamp(2.3rem,5vw,3.6rem)] leading-tight">The parts shelf</h1><p className="mb-10 mt-3 max-w-[56ch] text-[17px] leading-relaxed text-[#d9cbe4]">Everything in the lab, in one place. Pick a board to look around it, or a part to see it at work.</p><ShelfLoader /></main>
    <footer className="mx-auto max-w-6xl px-5 py-10 text-[13px] text-mauve">Every 3D model on this site was generated in code.</footer>
  </div>);
}
