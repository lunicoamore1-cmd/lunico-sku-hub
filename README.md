# Lunico Amore SKU Master Hub

獨立於 Operation Portal 之外的 SKU 管理、自動計價、Boutir 匯出及 Grok Bot API 系統。

## 快速部署步驟（Supabase + GitHub + Netlify）

### 1. 建立獨立 Supabase 資料庫
1. 登入 [Supabase](https://supabase.com) 開一個 **New Project**（例如 `lunico-sku-hub`）。
2. 左側進入 **SQL Editor**，貼上並執行本專案內的 `supabase/schema.sql`。
3. 進入 **Project Settings -> API**，記低 `Project URL`、`anon public key` 及 `service_role key`。

### 2. 上傳到新 GitHub Repo 並部署上 Netlify
1. 開一個全新 GitHub Repository（例如 `lunico-sku-hub`），將本資料夾所有檔案 Push 上去。
2. 登入 Netlify -> **Add new site -> Import an existing project** -> 揀 `lunico-sku-hub`。
3. Build command: `npm run build`，Publish directory: `dist`。
4. 喺 Netlify **Environment variables** 加入 `.env.example` 入面嘅 7 個變數：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_PASSCODE`（自訂登入密碼）
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GROK_API_TOKEN`（Grok Bot 讀取專用 Token）
   - `GEMINI_WEBHOOK_SECRET`（Gemini 方案 A 寫入專用 Secret）

### 3. 完成後接駁 Grok Bot 與 Gemini
- **Grok Bot 拎料網址**：`https://你的網站.netlify.app/api/public-skus?token=你的GROK_API_TOKEN`
- **Gemini 方案 A Webhook**：`https://你的網站.netlify.app/api/import-sku`
