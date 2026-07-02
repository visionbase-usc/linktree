# linktree

VISION BASE Lab 的對外連結首頁 + 線上編輯器。

- **`/`** — 公開 linktree（任何人都看得到，從 `src/data/links.json` 讀）
- **`/precheck`** — 結構預檢（建築方案前期結構快速評估工具，公開、純前端）
- **`/login`** — Google 登入頁
- **`/members`** — 編輯器（登入後直接加 / 刪 / 改 / 排序連結）

連結存檔流程：編輯器存檔 → Server Action 透過 GitHub API commit 更新 `src/data/links.json` → Vercel 偵測到 push → 30 秒內公開頁面更新。

Next.js 16 + Tailwind v4 + Auth.js v5（Google provider，email 白名單）。套用 VB 品牌深色主題。

部署：[Vercel](https://vercel.com)
原始碼：[`visionbase-usc/linktree`](https://github.com/visionbase-usc/linktree)（私人）

---

## 怎麼修改連結

### 方法 A：用線上編輯器（推薦）
1. 去 `/login` 用白名單 Google 帳號登入
2. 自動跳到 `/members`
3. 表單裡加 / 刪 / 改 / ↑↓ 排序
4. 按 **Save** → 自動 commit 到 GitHub → Vercel 重新部署 → 30 秒內公開頁更新

### 方法 B：直接編 JSON
直接編輯 [`src/data/links.json`](src/data/links.json)：
```json
{
  "links": [
    {
      "id": "official-website",
      "label": "Official Website",
      "sublabel": "對外形象官網（建置中）",
      "href": "https://github.com/visionbase-usc/VBwebsite"
    }
  ]
}
```
`id` 任意但要唯一；`sublabel` 可省略。push 到 main → 部署。

---

## 結構預檢 `/precheck`

建築方案前期結構快速評估工具（Web MVP）。輸入柱網、樓層、材料、懸挑與核心筒位置，即時得到：

- 柱網分析（跨距、變異、轉換層風險）
- 跨距檢查與紅黃綠橘風險分級（依 RC / 鋼構 / 木構 / 混合門檻）
- 梁深初估（連續梁經驗比值，如 RC L/16–L/12）
- 懸挑檢查（背跨比 1/4、1/3、1/2 分級）
- 樓板方向判斷（單向 / 雙向、板厚粗估、無梁版可行性）
- 側向穩定初檢（高寬比、核心筒偏心、軟弱層）
- 材料量與碳排粗估
- 風險分數（跨距 25 / 側向 25 / 柱網 20 / 懸挑 15 / 樓板開口 10 / 材料效率 5）
- 報告輸出：列印 / 匯出 PDF（自動轉白底）、下載 JSON（機器可讀）

全部在瀏覽器端計算（`src/lib/precheck/` 純 TS 規則引擎，無後端、無資料庫）。
僅供方案前期評估與溝通，**不取代結構技師簽證**，頁面內含免責聲明。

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

### 4. 產生 GitHub Personal Access Token

讓編輯器有權限把變更 commit 回 repo。

1. 去 https://github.com/settings/personal-access-tokens/new
2. **Token name**：`linktree-editor`（或任何好認的名字）
3. **Repository access**：**Only select repositories** → 勾 `visionbase-usc/linktree`
4. **Permissions** → **Repository permissions** → 找到 **Contents**：選 **Read and write**
5. **Generate token** → 複製產生的 token（`github_pat_...` 開頭）
6. 貼到 `.env.local` 的 `GITHUB_TOKEN=`

> ⚠️ Token 只會顯示一次，建議用密碼管理器存起來。過期或洩漏要重新產生。

### 5. Vercel 上設環境變數

部署到 Vercel 後，在 Vercel project 的 **Settings → Environment Variables** 加：
- `AUTH_SECRET`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `ALLOWED_EMAILS`
- `GITHUB_TOKEN`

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
│   │   ├── page.tsx                公開 linktree（讀 src/data/links.json）
│   │   ├── actions.ts              Server Actions（登入 / 登出 / 存連結）
│   │   ├── login/page.tsx          登入頁
│   │   ├── members/page.tsx        編輯器頁（登入後可加減連結）
│   │   ├── precheck/page.tsx       結構預檢工具頁（公開）
│   │   └── api/auth/[...nextauth]/route.ts   Auth.js handlers
│   ├── components/
│   │   ├── LinksEditor.tsx         編輯器 UI（client component）
│   │   └── precheck/               結構預檢 UI（輸入表單 + dashboard + SVG 柱網圖）
│   ├── data/
│   │   └── links.json              ⭐ 連結資料來源
│   ├── lib/
│   │   ├── links-store.ts          讀寫連結（讀檔 + GitHub API commit）
│   │   └── precheck/               結構預檢規則引擎（types / presets / engine，純 TS 無相依）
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
