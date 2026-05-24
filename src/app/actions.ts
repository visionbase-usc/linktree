"use server";

import { signIn, signOut, auth } from "@/auth";
import {
  writeLinksToGitHub,
  type LinkItem,
} from "@/lib/links-store";
import { revalidatePath } from "next/cache";

export async function signInWithGoogle(formData: FormData) {
  const from = (formData.get("from") as string | null) ?? "/members";
  await signIn("google", { redirectTo: from });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export type SaveLinksResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

export async function saveLinks(
  next: LinkItem[]
): Promise<SaveLinksResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { ok: false, error: "Not signed in." };
  }

  // Light validation
  const clean: LinkItem[] = [];
  for (const item of next) {
    const label = (item.label ?? "").trim();
    const href = (item.href ?? "").trim();
    if (!label || !href) {
      continue; // skip empty rows silently
    }
    clean.push({
      id: item.id || crypto.randomUUID(),
      label,
      sublabel: (item.sublabel ?? "").trim() || undefined,
      href,
    });
  }

  const result = await writeLinksToGitHub(clean, { actor: email });
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  // Trigger ISR on the public page (helps when running on Vercel without rebuild)
  revalidatePath("/");
  revalidatePath("/members");

  return {
    ok: true,
    message: "Saved. 公開頁面會在 30 秒內更新。",
  };
}
