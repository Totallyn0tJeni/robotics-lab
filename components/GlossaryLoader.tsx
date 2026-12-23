"use client";
import dynamic from "next/dynamic";
const G = dynamic(() => import("./Glossary"), { ssr: false, loading: () => <p className="text-mauve">Drawing the pictures</p> });
export default function GlossaryLoader() { return <G />; }
