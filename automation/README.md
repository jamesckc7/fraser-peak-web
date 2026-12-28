# BC Commercial ESS — AI 客服與自動化外展部署指南

本目錄包含兩個低成本（免費額度優先）的核心自動化模組：
1. **Cloudflare Worker AI 客服後端代理**（`worker-ai-concierge.js` + `wrangler.toml`）
2. **CASL 合規 Cold Email 自動化發送腳本**（`send_cold_emails.py`）

---

## 一、AI 客服 Widget 與 Cloudflare Worker 部署

### 1. 本地離線測試（零設定）
`web/ai-concierge-widget.js` 內建雙模式設計：
- 只要在 `web/index.html` 載入 `<script src="ai-concierge-widget.js" defer></script>`，不設定 `workerUrl` 時即會自動啟用**本地規則＋FAQ 知識庫模式**，可直接於瀏覽器實測 `EN / 繁中` 切換、BC Hydro 需量電費問答、Clean Tech ITC 初篩與報價護欄。

### 2. 部署 Cloudflare Worker（免費額度）
1. 安裝並登入 Wrangler CLI：
   ```bash
   npm install -g wrangler
   wrangler login
   ```
2. 進入 `automation/` 目錄並透過 **Secrets** 注入 AI 金鑰（嚴禁寫死在程式碼中）：
   ```bash
   cd automation
   # 二擇一注入（推薦 Gemini 免費額度）：
   wrangler secret put GEMINI_API_KEY
   # 或使用 OpenAI：
   # wrangler secret put OPENAI_API_KEY
   ```
3. 視需要修改 `wrangler.toml` 中的 `ALLOWED_ORIGIN` 為您的正式 Cloudflare Pages 網域，然後部署：
   ```bash
   wrangler deploy
   ```
4. 部署完成後會取得 Worker URL（例如 `https://bc-ess-ai-concierge.<your-subdomain>.workers.dev`），在 `web/index.html` 載入 Widget 前設定：
   ```html
   <script>
     window.BC_ESS_CONFIG = {
       workerUrl: "https://bc-ess-ai-concierge.<your-subdomain>.workers.dev"
     };
   </script>
   <script src="ai-concierge-widget.js" defer></script>
   ```

---

## 二、CASL 合規 Cold Email 自動化腳本（`send_cold_emails.py`）

### 安全機制說明
- **強制預設 `--dry-run`**：未加上 `--send` 旗標前，腳本只會預覽信件與執行 CASL 檢查，**絕對不會實際寄信**。
- **CASL 合規檢核**：發送前自動檢查 `SENDER_PHYSICAL_ADDRESS`（實體地址）與 `Unsubscribe` 退訂行是否存在；缺漏即阻擋發送。
- **防重複寄送**：每次發送結果皆記錄於 `automation/sent_log.csv`，已標記 `SENT` 的信箱下次會自動跳過。
- **隨機間隔延遲**：預設每封信隨機間隔 `25–60` 秒，單次上限 `10` 封，降低新網域被判定為垃圾信的風險。

### 操作步驟
1. 複製環境變數範本並填入真實資料：
   ```bash
   cp automation/.env.example automation/.env
   ```
   > ⚠️ 請務必填寫真實的 `SENDER_PHYSICAL_ADDRESS` 與金鑰，且勿將 `.env` 與 `sent_log.csv` 上傳至公開 Git 儲存庫。

2. **第一步：執行 Dry-Run 安全預覽**（預設讀取 `docs/research/target-prospects-bc.csv`）：
   ```bash
   python3 automation/send_cold_emails.py
   ```
   確認 `[CASL 檢核通過]` 與主旨、內文皆無誤。

3. **第二步：正式發送**（明確加上 `--send`）：
   ```bash
   python3 automation/send_cold_emails.py --send --limit 5
   ```
   可選參數：
   - `--provider smtp`（改用 `.env` 中的 SMTP 設定寄信，預設為 `resend`）
   - `--csv /path/to/custom.csv`（指定自訂名單）
   - `--min-delay 30 --max-delay 75`（調整隨機間隔秒數）
