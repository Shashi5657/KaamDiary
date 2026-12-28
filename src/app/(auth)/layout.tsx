import { redirect } from "next/navigation";
import { getUser } from "@/server/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getUser()) redirect("/");
  return children;
}
