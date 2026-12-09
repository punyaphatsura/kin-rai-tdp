import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai, Mitr } from "next/font/google";
import "./globals.css";

const display = Mitr({ subsets: ["thai", "latin"], weight: ["500", "600"], variable: "--font-display" });
const body = IBM_Plex_Sans_Thai({ subsets: ["thai", "latin"], weight: ["400", "500", "600"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "กินไรดี? @ TDP | Kin Rai Dee at True Digital Park",
  description: "Spin the wheel to pick where to eat at True Digital Park, Bangkok. Filter by budget, cuisine and building.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#c42a1f" },
    { media: "(prefers-color-scheme: dark)", color: "#250a0c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
