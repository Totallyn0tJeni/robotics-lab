import type { Metadata, Viewport } from "next";
import "@fontsource-variable/eb-garamond";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Robotics Lab", template: "%s · Robotics Lab" },
  description: "Meet 14 real circuit boards in 3D, build them, and wire your first circuit. No kit needed.",
};
export const viewport: Viewport = { themeColor: "#150d22" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
