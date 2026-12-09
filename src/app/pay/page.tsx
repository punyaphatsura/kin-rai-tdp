import type { Metadata } from "next";
import PayView from "@/components/PayView";

export const metadata: Metadata = {
  title: "จ่ายคืน | Pay back",
  description: "Pick your name and scan your PromptPay QR to pay back for lunch.",
  robots: { index: false }, // bill links are personal
};

export default function PayPage() {
  return <PayView />;
}
