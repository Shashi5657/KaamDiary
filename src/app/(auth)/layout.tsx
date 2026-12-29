import { redirect } from "next/navigation";
import { getUser } from "@/server/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (user && !user.isDemo) redirect("/"); // somebody in the demo may want a real account
  return children;
}
