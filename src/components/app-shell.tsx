"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ProjectsProvider } from "./projects-context";
import { Sidebar } from "./sidebar";
import { ToastProvider } from "./toast";

export function AppShell({ email, children }: { email: string; children: ReactNode }) {
  const home = usePathname() === "/";
  return (
    <ToastProvider>
      <ProjectsProvider>
        <div className="min-h-dvh lg:pl-64">
          {/* On a phone the project list is the home page. On a wide screen it is always there. */}
          <div className={`${home ? "" : "max-lg:hidden"} lg:fixed lg:inset-y-0 lg:left-0 lg:w-64`}>
            <Sidebar email={email} />
          </div>
          <main className={home ? "max-lg:hidden" : ""}>{children}</main>
        </div>
      </ProjectsProvider>
    </ToastProvider>
  );
}
