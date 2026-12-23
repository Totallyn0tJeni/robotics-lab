import type { Metadata } from "next";
import Link from "next/link";
import GlossaryLoader from "@/components/GlossaryLoader";
import { Heart } from "@/components/Icons";
export const metadata: Metadata = { title: "Learn the words" };
export default function Learn() {
  return (<div className="lab-bg min-h-screen">
    <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5"><Link href="/" className="flex items-center gap-1.5 font-heading text-[22px]">Robotics Lab <Heart /></Link><Link href="/lab" className="pill">Open the lab</Link></header>
    <main className="mx-auto max-w-5xl px-5 pb-16 pt-6"><h1 className="text-[clamp(2.3rem,5vw,3.6rem)] leading-tight">Eleven words that unlock everything else</h1><p className="mb-12 mt-3 max-w-[56ch] text-[17px] leading-relaxed text-[#d9cbe4]">Read these once now and once after your first circuit. They will make far more sense the second time.</p><GlossaryLoader /></main>
    <footer className="mx-auto max-w-5xl px-5 py-10 text-[13px] text-mauve">Every 3D model on this site was generated in code.</footer>
  </div>);
}
