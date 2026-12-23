import type { Metadata } from "next";
import LabLoader from "@/components/lab/LabLoader";
export const metadata: Metadata = { title: "The lab" };
export default function Page() { return <LabLoader />; }
