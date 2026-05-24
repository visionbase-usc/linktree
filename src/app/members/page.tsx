import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { signOutAction } from "../actions";
import { readLinks } from "@/lib/links-store";
import { LinksEditor } from "@/components/LinksEditor";

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  const [session, links] = await Promise.all([auth(), readLinks()]);
  const user = session?.user;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-12">
      <header className="flex flex-col items-center gap-4 text-center">
        <Link href="/">
          <Image
            src="/logo_white_on_black.png"
            alt="VISION BASE"
            width={300}
            height={137}
            priority
            className="h-auto w-40"
          />
        </Link>
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight">Edit Links</h1>
          <p className="text-xs text-vb-muted">
            {user?.email} · 編輯後存檔，公開頁面 ~30 秒內更新
          </p>
        </div>
      </header>

      <hr className="my-8 border-vb-hairline" />

      <LinksEditor initial={links} />

      <div className="mt-12 flex flex-col gap-3">
        <form action={signOutAction}>
          <button
            type="submit"
            className="w-full rounded-md border border-vb-hairline px-5 py-3 text-sm text-vb-muted transition-colors hover:border-vb-white hover:text-vb-white"
          >
            Sign out
          </button>
        </form>

        <Link
          href="/"
          target="_blank"
          className="text-center text-xs text-vb-muted underline-offset-4 hover:text-vb-white hover:underline"
        >
          開新分頁看公開頁面 ↗
        </Link>
      </div>
    </main>
  );
}
