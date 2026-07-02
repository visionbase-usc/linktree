import type { Metadata } from "next";
import { PrecheckApp } from "@/components/precheck/PrecheckApp";

export const metadata: Metadata = {
  title: "結構預檢 Structural Pre-check | VISION BASE Lab",
  description:
    "建築方案前期結構快速評估工具：柱網、跨距、梁深、懸挑、側向穩定初檢與材料量/碳排粗估。僅供設計前期溝通參考，不取代結構技師簽證。",
};

export default function Page() {
  return (
    <main className="min-h-screen">
      <PrecheckApp />
    </main>
  );
}
