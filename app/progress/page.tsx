import type { Metadata } from "next";
import Link from "next/link";
import ProgressLoader from "@/components/ProgressLoader";
import { Heart } from "@/components/Icons";
export const metadata: Metadata = { title: "Your progress" };
export default function ProgressPage() {
  return (<div className="lab-bg min-h-screen">
    <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5"><Link href="/" className="flex items-center gap-1.5 font-heading text-[22px]">Robotics Lab <Heart /></Link><Link href="/lab" className="pill">Open the lab</Link></header>
    <main className="mx-auto max-w-5xl px-5 pb-16 pt-6"><h1 className="text-[clamp(2.3rem,5vw,3.6rem)] leading-tight">Your progress</h1><p className="mb-8 mt-3 max-w-[56ch] text-[17px] leading-relaxed text-[#d9cbe4]">Everything you have explored, built, wired and fixed, and a path through the rest. Go in any order you like.</p><ProgressLoader /></main>
  </div>);
}
