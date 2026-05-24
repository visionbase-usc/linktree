# linktree

VISION BASE Lab 的對外連結首頁 + 內部會員區。

- **`/`** — 公開 linktree（任何人都看得到）
- **`/members`** — 內部會員區（要 Google 登入，限白名單 email）

Next.js 16 + Tailwind v4 + Auth.js v5（Google provider）。套用 VB 品牌深色主題。

部署：[Vercel](https://vercel.com)
原始碼：[`visionbase-usc/linktree`](https://github.com/visionbase-usc/linktree)（私人）

---

## 怎麼修改連結

### 公開首頁的連結
[`src/app/page.tsx`](src/app/page.tsx) 第 14 行附近的 `LINKS` 陣列。

### 會員區的連結
[`src/app/members/page.tsx`](src/app/members/page.tsx) 的 `MEMBER_LINKS` 陣列。

兩邊都是同樣的物件結構：

```tsx
{
  label: "顯示名稱",
  sublabel: "副標（可省略）",
  href: "https://...",
  external: true,    // 外連加 target="_blank"
}
```

存檔 → push 到 main → Vercel 30 秒內重新部署。

---

## 本地開發

```bash
npm install
cp .env.example .env.local      # 填入真實值（見下方）
npm run dev
```

開 http://localhost:3000

> ⚠️ 沒填 `.env.local` 也能跑 dev，但「Sign in」會失敗（缺 Google OAuth credentials）。公開首頁本身仍可瀏覽。

---

## 🔐 Authentication 設定

### 1. 產生 `AUTH_SECRET`

```bash
npx auth secret
# 或
openssl rand -base64 32
```

填到 `.env.local` 的 `AUTH_SECRET=`。

### 2. 建立 Google OAuth credentials

1. 進 [Google Cloud Console](https://console.cloud.google.com/apis/credentials)（用要當「登入帳號」的 Google 帳號或同 org 帳號）
2. 如果還沒有 project，先 **Create Project**（命名例：`vb-linktree-auth`）
3. 點 **Create credentials** → **OAuth client ID**
4. 第一次會先要你設定 **OAuth consent screen**：
   - User type：**External**（或 Internal，如果你們是 Google Workspace）
   - App name：`VISION BASE Lab Members`
   - User support email、Developer contact：填你的信箱
   - Scopes：保留預設（email、profile、openid）即可
   - Test users（External 模式）：把白名單 email 加進去
5. 回到 **Create OAuth client ID**：
   - Application type：**Web application**
   - Name：`vb-linktree`
   - **Authorized redirect URIs** 加：
     ```
     http://localhost:3000/api/auth/callback/google
     https://<your-vercel-domain>.vercel.app/api/auth/callback/google
     ```
     （Vercel 域名部署後再回來補）
6. 拿到 **Client ID** 跟 **Client Secret**，貼到 `.env.local`：
   ```
   AUTH_GOOGLE_ID=xxxxxxxxx.apps.googleusercontent.com
   AUTH_GOOGLE_SECRET=GOCSPX-xxxxxxxxxxxx
   ```

### 3. 設定白名單 email

`.env.local`：

```
ALLOWED_EMAILS=visionbase.lab@gmail.com
```

只有這個 email 登入會通過。其他帳號會被 reject 並導回登入頁顯示錯誤訊息。

多個 email 用逗號分隔：

```
ALLOWED_EMAILS=a@gmail.com,b@gmail.com
```

### 4. Vercel 上設環境變數

部署到 Vercel 後，在 Vercel project 的 **Settings → Environment Variables** 加：
- `AUTH_SECRET`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `ALLOWED_EMAILS`

設完點 Redeploy。

---

## Build / 部署

部署在 Vercel，連 GitHub repo 後自動：
- `main` 分支 → production
- 任何 PR → preview URL

本地 build 測試：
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
- **不主動加品牌色** — 6 色 accent 已定義為 CSS 變數，預設不用

## 檔案地圖

```
linktree/
├── src/
│   ├── app/
│   │   ├── layout.tsx              字型 + metadata + OG tags
│   │   ├── globals.css             VB 色彩 token、Tailwind 主題
│   │   ├── page.tsx                公開 linktree（LINKS 陣列在這）
│   │   ├── actions.ts              Server Actions（登入 / 登出）
│   │   ├── login/page.tsx          登入頁
│   │   ├── members/page.tsx        會員區（MEMBER_LINKS 陣列在這）
│   │   └── api/auth/[...nextauth]/route.ts   Auth.js handlers
│   ├── auth.ts                     Auth.js 設定（Google provider + 白名單）
│   └── proxy.ts                    保護 /members/* 路由（Next.js 16 新名 = middleware）
├── public/
│   ├── logo_white_on_black.png     深色背景 logo（首頁顯示）
│   └── logo_black_transparent.png  淺色背景 logo（備用）
├── .env.example                    範例環境變數（commit 進 repo）
├── .env.local                      本地真實環境變數（gitignored）
└── package.json
```

## 相關 repo

- [`visionbase-usc/VBwebsite`](https://github.com/visionbase-usc/VBwebsite) — 完整對外官網（建置中）
- [`visionbase-usc/claude-skills`](https://github.com/visionbase-usc/claude-skills) — VB 品牌識別與 Claude Code skills
- [`visionbase-usc/vision_base_vault`](https://github.com/visionbase-usc/vision_base_vault) — 實驗室內部共筆 vault
