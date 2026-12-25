"use client";
import dynamic from "next/dynamic";
// Progress lives in this browser's storage, so the page is drawn in the browser only.
const P = dynamic(() => import("./Progress"), { ssr: false, loading: () => <p className="text-mauve">Opening your notebook</p> });
export default function ProgressLoader() { return <P />; }
