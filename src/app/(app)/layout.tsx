import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getUser } from "@/server/auth";

/** Sends signed-out visitors to sign-in. The API checks every request again, and that is the real lock. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/sign-in");
  return <AppShell email={user.email} demo={user.isDemo}>{children}</AppShell>;
}
