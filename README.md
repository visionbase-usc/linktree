# linktree

VISION BASE Lab 的對外連結首頁（Linktree-style）。Next.js + Tailwind v4，套用 VB 品牌識別深色主題。

部署：[Vercel](https://vercel.com) → 公開網址。
原始碼：[`visionbase-usc/linktree`](https://github.com/visionbase-usc/linktree)（私人）。

---

## 怎麼修改連結

最常見的任務就是改連結。打開 [`src/app/page.tsx`](src/app/page.tsx)，找到 `LINKS` 陣列：

```tsx
const LINKS: LinkItem[] = [
  {
    label: "Official Website",
    sublabel: "對外形象官網（建置中）",
    href: "https://github.com/visionbase-usc/VBwebsite",
    external: true,
  },
  // ... 其他項目
];
```

新增、刪除、改順序、改 label 都直接編這個陣列。存檔後：

1. 本地測試：`npm run dev` → http://localhost:3000
2. push 到 main → **Vercel 自動重新部署**（約 30 秒）

## 本地開發

```bash
npm install
npm run dev
```

開 http://localhost:3000 看效果。

## Build / 部署

部署在 Vercel，連 GitHub repo 後自動：
- `main` 分支 → production
- 任何 PR → preview URL

無需手動跑 `npm run build`，Vercel 會自動處理。

如果要本地 build 測試：
```bash
npm run build
npm start
```

---

## 設計規範

依 VB 品牌書（`visionbase-usc/claude-skills` 的 `brand_system.md`）：

- **背景**：純黑 `#0F0F0F`
- **文字**：純白 `#FFFFFF`、輔助灰 `#8A8A8A`
- **卡片**：`#1A1A1A`
- **分隔線**：`#2A2A2A`
- **字型**：Inter（英文）+ Noto Sans TC（中文），Avenir Next 有的話優先
- **不主動加品牌色** — Pink / Blue / Orange / Yellow / Purple / Green 6 色已定義為 CSS 變數（`--vb-pink` 等）但預設不用，需要強調時再 opt-in

## 檔案地圖

```
linktree/
├── src/app/
│   ├── layout.tsx       字型 + metadata + OG tags
│   ├── page.tsx         連結清單在這（編輯 LINKS 陣列）
│   └── globals.css      VB 色彩 token、Tailwind 主題
├── public/
│   ├── logo_white_on_black.png   深色背景用的 logo（首頁顯示這個）
│   └── logo_black_transparent.png 淺色背景用的 logo（備用）
└── package.json
```

## 相關 repo

- [`visionbase-usc/VBwebsite`](https://github.com/visionbase-usc/VBwebsite) — 完整對外官網（建置中）
- [`visionbase-usc/claude-skills`](https://github.com/visionbase-usc/claude-skills) — VB 品牌識別與 Claude Code skills
- [`visionbase-usc/vision_base_vault`](https://github.com/visionbase-usc/vision_base_vault) — 實驗室內部共筆 vault
