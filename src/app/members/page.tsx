import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { signOutAction } from "../actions";

type MemberLink = {
  label: string;
  sublabel?: string;
  href: string;
  external?: boolean;
};

// TODO: 編輯這些內部連結（會員區）
const MEMBER_LINKS: MemberLink[] = [
  {
    label: "Vault (vision_base_vault)",
    sublabel: "Obsidian 共筆 — GitHub repo",
    href: "https://github.com/visionbase-usc/vision_base_vault",
    external: true,
  },
  {
    label: "claude-skills",
    sublabel: "Claude Code skills（簡報公版等）",
    href: "https://github.com/visionbase-usc/claude-skills",
    external: true,
  },
  {
    label: "VBwebsite",
    sublabel: "對外形象官網（建置中）",
    href: "https://github.com/visionbase-usc/VBwebsite",
    external: true,
  },
  {
    label: "VBot",
    sublabel: "Discord 機器人",
    href: "https://github.com/visionbase-usc/VBot",
    external: true,
  },
];

export default async function MembersPage() {
  const session = await auth();
  // middleware ensures session exists, but TS doesn't know that
  const user = session?.user;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-16 sm:py-24">
      <header className="flex flex-col items-center gap-6 text-center">
        <Link href="/">
          <Image
            src="/logo_white_on_black.png"
            alt="VISION BASE"
            width={300}
            height={137}
            priority
            className="h-auto w-48"
          />
        </Link>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Members Area</h1>
          <p className="text-sm text-vb-muted">
            {user?.name ?? user?.email} · 內部資源
          </p>
        </div>
      </header>

      <hr className="my-12 border-vb-hairline" />

      <nav aria-label="Internal links" className="flex flex-col gap-3">
        {MEMBER_LINKS.map((link) => (
          <LinkRow key={link.label} {...link} />
        ))}
      </nav>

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
          className="text-center text-xs text-vb-muted underline-offset-4 hover:text-vb-white hover:underline"
        >
          ← 回公開首頁
        </Link>
      </div>

      <footer className="mt-auto pt-16 text-center text-xs text-vb-muted">
        <p>© {new Date().getFullYear()} VISION BASE Lab — Members</p>
      </footer>
    </main>
  );
}

function LinkRow({ label, sublabel, href, external }: MemberLink) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="group flex items-center justify-between rounded-md border border-vb-hairline bg-vb-card px-5 py-4 transition-colors hover:border-vb-white hover:bg-vb-card-alt focus-visible:border-vb-white focus-visible:outline-none"
    >
      <div className="flex flex-col">
        <span className="text-base font-medium tracking-tight">{label}</span>
        {sublabel ? (
          <span className="mt-0.5 text-xs text-vb-muted">{sublabel}</span>
        ) : null}
      </div>
      <span
        aria-hidden
        className="text-vb-muted transition-transform group-hover:translate-x-0.5 group-hover:text-vb-white"
      >
        →
      </span>
    </a>
  );
}
