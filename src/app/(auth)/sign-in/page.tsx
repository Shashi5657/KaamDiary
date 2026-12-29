import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { getUser } from "@/server/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page() {
  return <AuthForm mode="sign-in" inDemo={(await getUser())?.isDemo} />;
}
