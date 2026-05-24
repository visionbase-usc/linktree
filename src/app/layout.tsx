import type { Metadata } from "next";
import { Inter, Noto_Sans_TC } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const notoTC = Noto_Sans_TC({
  variable: "--font-noto-tc",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "VISION BASE Lab",
  description:
    "VISION BASE Lab — 實踐大學設計學院｜Digital Twin × Physical AI 研究與設計實踐。",
  metadataBase: new URL("https://visionbase.app"),
  openGraph: {
    title: "VISION BASE Lab",
    description:
      "Digital Twin × Physical AI research at 實踐大學設計學院.",
    images: ["/logo_white_on_black.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "VISION BASE Lab",
    description: "Digital Twin × Physical AI research.",
    images: ["/logo_white_on_black.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-Hant"
      className={`${inter.variable} ${notoTC.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-vb-black text-vb-white">{children}</body>
    </html>
  );
}
