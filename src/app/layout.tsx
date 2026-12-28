import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: { default: "KaamDiary", template: "%s · KaamDiary" },
  description: "Notes, to-dos and questions for each project, in one place.",
};

export const viewport: Viewport = { themeColor: "#12382f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
