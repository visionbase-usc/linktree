import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";

type LinkItem = {
  label: string;
  sublabel?: string;
  href: string;
  external?: boolean;
};

// TODO: 編輯這些連結。可以隨時新增 / 刪除 / 改順序。
// 改完 push 到 main 分支 → Vercel 自動重新部署。
const LINKS: LinkItem[] = [
  {
    label: "Official Website",
    sublabel: "對外形象官網（建置中）",
    href: "https://github.com/visionbase-usc/VBwebsite",
    external: true,
  },
  {
    label: "GitHub",
    sublabel: "github.com/visionbase-usc",
    href: "https://github.com/visionbase-usc",
    external: true,
  },
  {
    label: "Instagram",
    sublabel: "@visionbase.usc",
    href: "https://instagram.com/",
    external: true,
  },
  {
    label: "Discord",
    sublabel: "實驗室公開頻道",
    href: "https://discord.com/",
    external: true,
  },
  {
    label: "Email",
    sublabel: "visionbase@usc.edu.tw",
    href: "mailto:visionbase@usc.edu.tw",
  },
];

export default async function Page() {
  const session = await auth();
  const isMember = !!session?.user;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-16 sm:py-24">
      {/* Members entry — subtle top-right corner */}
      <div className="absolute right-6 top-6 sm:right-8 sm:top-8">
        {isMember ? (
          <Link
            href="/members"
            className="rounded-md border border-vb-hairline px-3 py-1.5 text-xs text-vb-muted transition-colors hover:border-vb-white hover:text-vb-white"
          >
            Members →
          </Link>
        ) : (
          <Link
            href="/login"
            className="rounded-md border border-vb-hairline px-3 py-1.5 text-xs text-vb-muted transition-colors hover:border-vb-white hover:text-vb-white"
          >
            Sign in
          </Link>
        )}
      </div>

      {/* Header */}
      <header className="flex flex-col items-center gap-6 text-center">
        <Image
          src="/logo_white_on_black.png"
          alt="VISION BASE"
          width={300}
          height={137}
          priority
          className="h-auto w-56 sm:w-64"
        />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            VISION BASE Lab
          </h1>
          <p className="text-sm text-vb-muted">
            實踐大學設計學院｜College of Design, Shih Chien University
          </p>
        </div>
        <p className="max-w-xs text-balance text-sm leading-relaxed text-vb-muted">
          Digital Twin × Physical AI
          <br />
          研究與設計實踐
        </p>
      </header>

      {/* Hairline divider */}
      <hr className="my-12 border-vb-hairline" />

      {/* Links */}
      <nav aria-label="Links" className="flex flex-col gap-3">
        {LINKS.map((link) => (
          <LinkRow key={link.label} {...link} />
        ))}
      </nav>

      {/* Footer */}
      <footer className="mt-auto pt-16 text-center text-xs text-vb-muted">
        <p>© {new Date().getFullYear()} VISION BASE Lab</p>
        <p className="mt-1">College of Design, Shih Chien University</p>
      </footer>
    </main>
  );
}

function LinkRow({ label, sublabel, href, external }: LinkItem) {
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
