import type { Metadata } from "next";
import ReportView from "@/components/ReportView";

export const metadata: Metadata = {
  title: "Your re-issued LLM bill",
  description: "Your LLM bill re-issued with every saving itemised, priced from published list prices.",
};

export default function ReportPage() {
  return <ReportView />;
}
