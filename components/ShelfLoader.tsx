"use client";
import dynamic from "next/dynamic";
const S = dynamic(() => import("./Shelf"), { ssr: false, loading: () => <p className="text-mauve">Laying out the parts</p> });
export default function ShelfLoader() { return <S />; }
