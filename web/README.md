# Fraser Peak Advisory — 零月費純靜態官網

本目錄為加拿大 BC 省商用儲能顧問品牌之純靜態網站，採用 `HTML5 + CSS3 + Vanilla JS` 建置，無需 Node.js 建置步驟、無常駐後端與資料庫，可直接以 **CAD $0 / 月** 部署於 **Cloudflare Pages**。

## 檔案結構

- `index.html`：主頁面結構（已預留 `<script src="./ai-concierge-widget.js" defer></script>` 供 AI 客服 Widget 掛載）。
- `styles.css`：北美工業／能源顧問美學樣式表（深石板藍 `#0F172A` / 琥珀金 `#D97706`，支援手機與桌面響應式）。
- `i18n.js`：集中管理品牌名稱（`window.SITE_BRAND`）與 `EN / 繁體中文` 全站雙語字典。
- `app.js`：雙語一鍵切換引擎、BC Hydro 需量電費與停電風險互動試算器、初篩表單驗證與免費表單端點串接。

---

## 一、一鍵更換品牌名稱與聯絡信箱

開啟 `i18n.js` 最上方的 `window.SITE_BRAND` 區塊即可全站同步替換：

```js
window.SITE_BRAND = {
  name: "Fraser Peak Advisory",
  shortName: "Fraser Peak",
  region: "British Columbia, Canada",
  email: "advisory@fraserpeak.ca"
};
```

---

## 二、免費初篩表單設定（Web3Forms / Formspree）

本專案預設於 `app.js` 內建「本地預覽模式」，當偵測到尚未填入公開收件端點時，送出表單會顯示本地測試成功提示，不會對外發送無效請求。

### 方案 A：Web3Forms（推薦，免費方案每月 250 封）
1. 前往 [Web3Forms](https://web3forms.com/) 輸入您的企業信箱（如 `advisory@yourdomain.ca`）免費取得一組公開的 `Access Key`（此為公開收件識別碼，非私密金鑰）。
2. 開啟 `app.js`，將 `FORM_CONFIG.web3formsAccessKey` 的 `"YOUR_WEB3FORMS_ACCESS_KEY"` 替換為您取得的 Key。

### 方案 B：Formspree（免費方案每月 50 封）
1. 前往 [Formspree](https://formspree.io/) 建立免費表單取得端點網址（如 `https://formspree.io/f/xxxxxxxx`）。
2. 開啟 `app.js`，將 `FORM_CONFIG.provider` 改為 `"formspree"`，並將 `FORM_CONFIG.formspreeEndpoint` 替換為您的表單網址。

---

## 三、Cloudflare Pages 零成本部署步驟

### 方式 1：連結 GitHub 自動部署（推薦）
1. 將專案推送至 GitHub 私有或公開儲存庫。
2. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
3. 選擇儲存庫後，設定建置參數：
   - **Production branch**：`main`
   - **Framework preset**：`None`
   - **Build command**：留空（不需建置指令）
   - **Build output directory**：`web`（若此目錄為 repo 根目錄則填 `/`）
4. 點擊 **Save and Deploy**，約 30 秒內即可取得免費 `*.pages.dev` 網址與自動 HTTPS 憑證。
5. （選用）於 **Custom domains** 綁定您在 Cloudflare Registrar 購買的 `.ca` / `.com` 網域。

### 方式 2：直接拖曳上傳（Direct Upload）
1. 於 Cloudflare Pages 選擇 **Upload assets**。
2. 輸入專案名稱後，直接將整個 `web/` 資料夾拖曳上傳即可上線。
