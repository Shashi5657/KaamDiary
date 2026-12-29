"use client";

import { CalendarCheck, ChevronsUpDown, Download, LayoutGrid, LogOut, Plus, Search, Upload } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";
import { store } from "@/lib/storage";
import { parseBackup } from "@/lib/storage/backup";
import type { ProjectSummary } from "@/lib/types";
import { errorText } from "@/lib/use-list";
import { setVoiceLanguage, useVoiceLanguage, VOICE_LANGUAGES } from "@/lib/voice-language";
import { Logo } from "./logo";
import { Menu, MenuItem } from "./menu";
import { ProjectTile } from "./project-tile";
import { useProjects } from "./projects-context";
import { useShell } from "./shell-context";
import { useToast } from "./toast";

/** How many recent projects to list. The rest are one step away, in search and on the projects page. */
const RECENT = 8;

export function Sidebar({ email }: { email: string }) {
  const { projects, error } = useProjects();
  const shell = useShell();
  const pathname = usePathname();

  const active = projects?.filter((p) => !p.archived) ?? [];
  const dueNow = active.reduce((sum, p) => sum + p.due, 0);
  const pinned = active.filter((p) => p.pinned).sort((a, b) => a.title.localeCompare(b.title));
  const others = active.filter((p) => !p.pinned);
  const recent = others.slice(0, RECENT);
  // The open project is always in the list, even an old or archived one, so you can see where you are.
  const open = projects?.find((p) => pathname === `/p/${p.id}`);
  if (open && !pinned.includes(open) && !recent.includes(open)) recent.push(open);

  return (
    <nav aria-label="Projects" className="flex h-full flex-col bg-shell text-shell-ink">
      <Link href="/" className="mx-5 mt-5 mb-5 flex self-start rounded-sm focus-visible:outline-white">
        <Logo size={26} white />
      </Link>

      <div className="flex flex-col gap-1 px-3">
        <button
          type="button"
          onClick={shell.search}
          className="mb-1.5 flex h-10 items-center gap-2.5 rounded-lg bg-shell-2 px-3 text-sm text-shell-soft transition-colors hover:text-white focus-visible:outline-white"
        >
          <Search size={16} /> Search projects
          <kbd className="ml-auto font-sans text-xs max-lg:hidden">Ctrl K</kbd>
        </button>
        <Row href="/today" here={pathname === "/today"} count={dueNow} title={dueNow ? `${dueNow} due today or late` : undefined} strong>
          <span className="flex size-6 items-center justify-center">
            <CalendarCheck size={17} />
          </span>
          Today
        </Row>
        <Row href="/" here={pathname === "/"} count={active.length}>
          <span className="flex size-6 items-center justify-center">
            <LayoutGrid size={17} />
          </span>
          All projects
        </Row>
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-3 pb-4 [scrollbar-color:var(--color-shell-soft)_transparent] [scrollbar-width:thin]">
        {pinned.length > 0 && (
          <Group title="Pinned">
            {pinned.map((p) => (
              <ProjectRow key={p.id} project={p} here={p === open} />
            ))}
          </Group>
        )}
        <Group
          title="Recent"
          action={
            <button
              type="button"
              aria-label="New project"
              title="New project"
              onClick={() => shell.newProject()}
              className="-my-1 inline-flex size-7 items-center justify-center rounded-md text-shell-soft transition-colors hover:bg-shell-2 hover:text-white focus-visible:outline-white"
            >
              <Plus size={17} />
            </button>
          }
        >
          {recent.map((p) => (
            <ProjectRow key={p.id} project={p} here={p === open} />
          ))}
          {others.length > RECENT && (
            <li>
              <Link
                href="/"
                className="flex h-10 items-center rounded-lg pl-10.5 text-sm text-shell-soft transition-colors hover:bg-shell-2 hover:text-white focus-visible:outline-white lg:h-9"
              >
                See {others.length - RECENT} more
              </Link>
            </li>
          )}
        </Group>
        {error && !projects && <p className="px-2 text-sm leading-5 text-shell-soft">Your projects could not be loaded.</p>}
        {projects && !recent.length && !pinned.length && (
          <p className="px-2 text-sm leading-5 text-shell-soft">Projects you use will show up here.</p>
        )}
      </div>

      <Account email={email} />
    </nav>
  );
}

function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="mb-5 last:mb-0">
      <div className="mb-1.5 flex items-center justify-between pr-1 pl-2">
        <h2 className="text-xs font-semibold text-shell-soft">{title}</h2>
        {action}
      </div>
      <ul className="flex flex-col gap-0.5">{children}</ul>
    </section>
  );
}

function Row({
  href,
  here,
  count,
  title,
  strong = false,
  children,
}: {
  href: string;
  here: boolean;
  count: number;
  title?: string;
  /** For a number that asks for attention. */
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      title={title}
      aria-current={here ? "page" : undefined}
      className={`flex h-10 items-center gap-2.5 rounded-lg px-2 text-[15px] transition-colors focus-visible:outline-white lg:h-9 lg:text-sm ${
        here ? "bg-shell-3 font-semibold text-white" : "font-medium hover:bg-shell-2 hover:text-white"
      }`}
    >
      {children}
      {count > 0 && (
        <span aria-hidden="true" className={`ml-auto text-xs tabular-nums ${strong ? "rounded-full bg-sun px-1.5 py-px font-bold text-shell" : "pl-2 font-medium text-shell-soft"}`}>
          {count}
        </span>
      )}
    </Link>
  );
}

function ProjectRow({ project, here }: { project: ProjectSummary; here: boolean }) {
  const waiting = project.openTodos ? `${project.title}: ${project.openTodos} to do` : project.title;
  return (
    <li>
      <Row href={`/p/${project.id}`} here={here} count={project.openTodos} title={waiting}>
        <ProjectTile project={project} />
        <span className="min-w-0 truncate">{project.title}</span>
      </Row>
    </li>
  );
}

function Account({ email }: { email: string }) {
  const { reload } = useProjects();
  const { demo } = useShell();
  const toast = useToast();
  const language = useVoiceLanguage();
  const file = useRef<HTMLInputElement>(null);
  const name = demo ? "Demo" : email; // a guest's email is only made up

  async function download() {
    try {
      const backup = await store.exportAll();
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `kaamdiary-backup-${backup.exportedAt.slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      toast({ text: errorText(e) });
    }
  }

  async function restore(chosen: File) {
    try {
      await store.importAll(parseBackup(await chosen.text()));
      await reload();
      window.dispatchEvent(new Event("focus")); // makes an open project load again
      toast({ text: "Backup restored" });
    } catch (e) {
      toast({ text: errorText(e) });
    }
  }

  async function signOut() {
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) return toast({ text: "Could not sign out. Please try again." });
    window.location.assign("/sign-in"); // a full load, so nothing from this account stays in memory
  }

  return (
    <div className="border-t border-shell-3 p-3">
      <Menu
        label="Account and settings"
        panelClass="inset-x-0 bottom-full mb-2"
        buttonClass="flex h-12 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm transition-colors hover:bg-shell-2 focus-visible:outline-white"
        button={
          <>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-shell-3 font-semibold text-white uppercase">
              {name[0]}
            </span>
            <span className="min-w-0 flex-1 truncate">{name}</span>
            <ChevronsUpDown size={16} className="shrink-0 text-shell-soft" />
          </>
        }
      >
        <label className="flex h-10 items-center justify-between gap-3 px-2.5 text-sm font-medium whitespace-nowrap">
          Voice
          <select
            value={language}
            onChange={(e) => setVoiceLanguage(e.target.value)}
            className="min-w-0 rounded-md border border-line bg-sheet px-1.5 py-1 font-normal"
          >
            {VOICE_LANGUAGES.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <hr className="my-1.5 border-line" />
        <MenuItem icon={<Download />} onClick={download}>
          Download backup
        </MenuItem>
        <MenuItem icon={<Upload />} onClick={() => file.current?.click()}>
          Restore backup
        </MenuItem>
        <hr className="my-1.5 border-line" />
        <MenuItem icon={<LogOut />} onClick={signOut}>
          {demo ? "Leave the demo" : "Sign out"}
        </MenuItem>
      </Menu>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        aria-label="Backup file"
        className="hidden"
        onChange={(e) => {
          const chosen = e.target.files?.[0];
          e.target.value = ""; // so the same file can be picked again
          if (chosen) void restore(chosen);
        }}
      />
    </div>
  );
}
