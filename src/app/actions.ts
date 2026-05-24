"use server";

import { signIn, signOut } from "@/auth";

export async function signInWithGoogle(formData: FormData) {
  const from = (formData.get("from") as string | null) ?? "/members";
  await signIn("google", { redirectTo: from });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
