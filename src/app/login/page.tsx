import Image from "next/image";
import Link from "next/link";
import { signInWithGoogle } from "../actions";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

type SearchParams = Promise<{ from?: string; error?: string }>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (session?.user) {
    redirect("/members");
  }

  const params = await searchParams;
  const error = params.error;
  const from = params.from ?? "/members";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-16">
      <div className="flex w-full flex-col items-center gap-8 text-center">
        <Link href="/" className="block">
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
          <h1 className="text-xl font-bold tracking-tight">Members Sign In</h1>
          <p className="text-sm text-vb-muted">
            僅授權的 Google 帳號可登入會員區
          </p>
        </div>

        <form action={signInWithGoogle} className="w-full">
          <input type="hidden" name="from" value={from} />
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-md border border-vb-hairline bg-vb-card px-5 py-3 text-base font-medium transition-colors hover:border-vb-white hover:bg-vb-card-alt focus-visible:border-vb-white focus-visible:outline-none"
          >
            <GoogleMark />
            Continue with Google
          </button>
        </form>

        {error ? (
          <p className="rounded-md border border-vb-pink/40 bg-vb-pink/10 px-4 py-3 text-sm text-vb-white">
            登入失敗：此 Google 帳號未授權存取會員區。
          </p>
        ) : null}

        <Link
          href="/"
          className="text-xs text-vb-muted underline-offset-4 hover:text-vb-white hover:underline"
        >
          ← 回首頁
        </Link>
      </div>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg
      aria-hidden
      width="18"
      height="18"
      viewBox="0 0 18 18"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.908c1.702-1.566 2.684-3.872 2.684-6.615z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.836.86-3.048.86-2.344 0-4.328-1.583-5.036-3.71H.957v2.332A8.997 8.997 0 0 0 9 18z"
        fill="#34A853"
      />
      <path
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
        fill="#EA4335"
      />
    </svg>
  );
}
