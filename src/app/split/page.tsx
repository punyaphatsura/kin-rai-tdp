import type { Metadata } from "next";
import Splitter from "@/components/Splitter";

export const metadata: Metadata = {
  title: "หารค่าอาหาร @ TDP | Split the bill",
  description: "Split a meal fairly: each person pays for what they ate, plus service charge and VAT.",
};

export default function SplitPage() {
  return <Splitter />;
}
