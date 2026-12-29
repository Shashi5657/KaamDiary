"use client";

import { Menu as MenuIcon, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DemoBar } from "./demo-bar";
import { Logo } from "./logo";
import { ProjectDialog } from "./project-dialog";
import { ProjectsProvider } from "./projects-context";
import { QuickSearch } from "./quick-search";
import { ShellContext } from "./shell-context";
import { Sidebar } from "./sidebar";
import { ToastProvider } from "./toast";

type Props = { email: string; demo: boolean; children: ReactNode };

export function AppShell({ email, demo, children }: Props) {
  return (
    <ToastProvider>
      <ProjectsProvider>
        <Frame email={email} demo={demo}>
          {children}
        </Frame>
      </ProjectsProvider>
    </ToastProvider>
  );
}

function Frame({ email, demo, children }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState<"menu" | "search" | { newTitle: string } | null>(null);
  const close = () => setOpen(null);

  const shell = useMemo(
    () => ({
      demo,
      newProject: (title = "") => setOpen({ newTitle: title }),
      search: () => setOpen("search"),
      openMenu: () => setOpen("menu"),
    }),
    [demo],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      e.preventDefault(); // the browser would go to its address bar
      // Not on top of another box: it may hold text that isn't saved yet.
      if (!document.querySelector("dialog[open]")) setOpen("search");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <ShellContext value={shell}>
      <div className="min-h-dvh lg:pl-68">
        <aside className="fixed inset-y-0 left-0 w-68 max-lg:hidden">
          <Sidebar email={email} />
        </aside>
        <div className="flex h-14 items-center gap-1 bg-shell px-2 text-white lg:hidden">
          <BarButton label="Menu" onClick={shell.openMenu}>
            <MenuIcon size={20} />
          </BarButton>
          <Link href="/" aria-label="KaamDiary, all projects" className="flex rounded-sm focus-visible:outline-white">
            <Logo size={22} white />
          </Link>
          <BarButton label="Search projects" className="ml-auto" onClick={shell.search}>
            <Search size={20} />
          </BarButton>
        </div>
        {demo && <DemoBar />}
        <main>{children}</main>
      </div>

      {open === "menu" && (
        <Drawer onClose={close}>
          <Sidebar email={email} />
        </Drawer>
      )}
      {open === "search" && <QuickSearch onClose={close} />}
      {open && typeof open === "object" && (
        <ProjectDialog firstTitle={open.newTitle} onClose={close} onSaved={(project) => router.push(`/p/${project.id}`)} />
      )}
    </ShellContext>
  );
}

function BarButton({ label, className = "", onClick, children }: { label: string; className?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`inline-flex size-11 items-center justify-center rounded-lg hover:bg-shell-2 focus-visible:outline-white ${className}`}
    >
      {children}
    </button>
  );
}

/** The sidebar on a narrow screen. */
function Drawer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        const target = e.target as Element;
        if (target === e.currentTarget || target.closest("a")) onClose();
      }}
      className="m-0 h-dvh max-h-none w-[min(20rem,86vw)] max-w-none bg-shell p-0"
    >
      {children}
    </dialog>
  );
}
