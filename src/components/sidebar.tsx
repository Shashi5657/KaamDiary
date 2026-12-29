"use client";

import { Download, LogOut, Plus, Upload } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { store } from "@/lib/storage";
import { parseBackup } from "@/lib/storage/backup";
import { errorText } from "@/lib/use-list";
import { setVoiceLanguage, useVoiceLanguage, VOICE_LANGUAGES } from "@/lib/voice-language";
import { Logo } from "./logo";
import { MoveNotes } from "./move-notes";
import { ProjectDialog } from "./project-dialog";
import { useProjects } from "./projects-context";
import { useToast } from "./toast";

export function Sidebar({ email }: { email: string }) {
  const { projects, error } = useProjects();
  const pathname = usePathname();
  const router = useRouter();
  const [adding, setAdding] = useState(false);

  return (
    <nav aria-label="Projects" className="flex h-full min-h-dvh flex-col bg-cover text-cover-ink lg:min-h-0">
      <Link href="/" className="mx-5 mt-5 mb-4 self-start text-white focus-visible:outline-white">
        <Logo />
      </Link>

      <div className="px-3">
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex h-11 w-full items-center gap-2 rounded-box bg-cover-ink px-3 text-[15px] font-semibold text-cover transition-colors hover:bg-white focus-visible:outline-white"
        >
          <Plus size={18} /> New project
        </button>
      </div>

      <MoveNotes />

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {error && (
          <p role="alert" className="px-3 text-sm text-danger-soft">
            Your projects could not be loaded. {error}
          </p>
        )}
        {projects?.length === 0 && (
          <p className="px-3 text-[15px] leading-6 text-cover-soft">
            No projects yet. Add your first one to start.
          </p>
        )}
        <ul className="flex flex-col gap-0.5">
          {projects?.map((project) => {
            const here = pathname === `/p/${project.id}`;
            return (
              <li key={project.id}>
                <Link
                  href={`/p/${project.id}`}
                  aria-current={here ? "page" : undefined}
                  className={`block rounded-lg px-3 py-2.5 leading-5 wrap-anywhere transition-colors focus-visible:outline-white lg:py-2 lg:text-[15px] ${
                    here ? "bg-cover-2 font-semibold text-white" : "hover:bg-cover-2/60"
                  }`}
                >
                  {project.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <Settings email={email} />
      {adding && <ProjectDialog onClose={() => setAdding(false)} onSaved={(p) => router.push(`/p/${p.id}`)} />}
    </nav>
  );
}

function Settings({ email }: { email: string }) {
  const { reload } = useProjects();
  const toast = useToast();
  const language = useVoiceLanguage();
  const file = useRef<HTMLInputElement>(null);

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

  const row =
    "flex h-9 items-center gap-2 rounded-lg px-3 text-sm text-cover-ink transition-colors hover:bg-cover-2/60 focus-visible:outline-white";

  return (
    <div className="flex flex-col border-t border-cover-2 px-3 py-3">
      <label className="flex h-9 items-center justify-between gap-2 px-3 text-sm">
        Voice
        <select
          value={language}
          onChange={(e) => setVoiceLanguage(e.target.value)}
          className="min-w-0 rounded-md bg-cover-2 px-2 py-1 text-white focus-visible:outline-white"
        >
          {VOICE_LANGUAGES.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className={row} onClick={download}>
        <Download size={16} /> Download backup
      </button>
      <button type="button" className={row} onClick={() => file.current?.click()}>
        <Upload size={16} /> Restore backup
      </button>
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
      <button type="button" className={row} onClick={signOut}>
        <LogOut size={16} /> Sign out
      </button>
      <p title={email} className="truncate px-3 pt-2 text-xs leading-5 text-cover-soft">
        {email}
      </p>
    </div>
  );
}
