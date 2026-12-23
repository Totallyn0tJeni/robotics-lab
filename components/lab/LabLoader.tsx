"use client";
import dynamic from "next/dynamic";
const Lab = dynamic(() => import("./Lab"), { ssr: false, loading: () => <main className="lab-bg fixed inset-0 grid place-items-center font-heading text-2xl">Laying out the boards</main> });
export default function LabLoader() { return <Lab />; }
