import type { Metadata } from "next";
import { TodayPage } from "@/components/today-page";

export const metadata: Metadata = { title: "Today" };

export default function Today() {
  return <TodayPage />;
}
