# 電信自動繳費 Cloudflare Worker

> ⚠️ **專案狀態：建置中 (Work in Progress)**  
> 本專案仍在開發階段，API 可能會有變動。歡迎測試和回饋！

使用 Cloudflare Browser Rendering 和 Google Gemini 2.5 Flash 自動化完成電信繳費流程。

## 專案緣起

身為忙碌的工程師，每個月總是忘記繳電話費，然後就被停話... 😭

試過設定行事曆提醒，但還是會忘記點進去繳；試過綁定信用卡自動扣款，但有些電信商不支援...

**受夠了！決定自己寫一個自動繳費機器人！**

於是這個專案誕生了 —— 用 Cloudflare Worker + Playwright 自動模擬瀏覽器操作，加上 Gemini AI 辨識驗證碼，讓繳費這件事完全自動化。再也不用擔心忘記繳費被停話！

## 支援的電信公司

- 🚧 **亞太電信 (APTG)** - `/aptg` (開發中 - 需加入銀行帳號資訊)
- 🚧 中華電信 (Chunghwa) - 規劃中
- 🚧 台灣大哥大 (Taiwan Mobile) - 規劃中
- 🚧 遠傳電信 (FarEasTone) - 規劃中

## 功能

- 使用 Playwright 自動化瀏覽器操作
- 使用 Google Gemini 2.5 Flash 辨識驗證碼
- 自動填寫表單並完成繳費流程
- 支援多家電信公司（透過路由區分）
- 模組化架構，易於擴展新電信

## 設定

1. 安裝依賴：
```bash
npm install
```

2. 登入 Cloudflare：
```bash
npx wrangler login
```

3. 啟用 Browser Rendering（需要 Workers Paid 方案）

4. 啟用 Workers AI

## 開發

本地開發：
```bash
npm run dev
```

## 部署

```bash
npm run deploy
```

## 使用方式

### 取得 Gemini API Token

1. 前往 [Google AI Studio](https://aistudio.google.com/app/apikey)
2. 建立新的 API Key
3. 複製 API Key 用於請求

### 發送請求

#### 亞太電信 (APTG)

> ⚠️ **開發中**: 目前流程尚未完整，還需要加入銀行代碼和帳號資訊才能完成繳費。

```bash
curl -X POST https://your-worker.workers.dev/aptg \
  -H "Content-Type: application/json" \
  -d '{
    "idNumber": "A123456789",
    "phoneNumber": "0912345678",
    "bankCode": "004",
    "accountNumber": "1234567890123",
    "geminiToken": "YOUR_GEMINI_API_KEY"
  }'
```

**參數說明**：
- `idNumber`: 身分證字號
- `phoneNumber`: 手機門號
- `bankCode`: 銀行代碼（3碼，例如：004=台灣銀行）
- `accountNumber`: 銀行帳號
- `geminiToken`: Gemini API Token

#### 查詢可用端點

```bash
curl https://your-worker.workers.dev/
```

## 回應格式

成功：
```json
{
  "success": true,
  "message": "亞太電信繳費流程已完成",
  "captchaRecognized": "123456",
  "telecom": "aptg"
}
```

失敗：
```json
{
  "success": false,
  "error": "繳款失敗 您輸入的門號格式錯誤，請重新輸入",
  "captchaRecognized": "123456"
}
```

## 技術架構

- **前端自動化**: Cloudflare Browser Rendering (Playwright)
- **驗證碼辨識**: Google Gemini 2.5 Flash
- **部署平台**: Cloudflare Workers
- **架構設計**: 模組化、可擴展

## 開發進度

### 基礎功能
- [x] 基礎架構建立
- [x] Gemini AI 驗證碼辨識
- [x] 錯誤處理與日誌
- [x] 模組化重構

### 亞太電信 (APTG)
- [x] 頁面導航與表單填寫
- [x] 驗證碼辨識與填寫
- [ ] **銀行代碼輸入** 🚧
- [ ] **銀行帳號輸入** 🚧
- [ ] 完整繳費流程驗證

### 未來規劃
- [ ] 自動排程功能
- [ ] 中華電信支援
- [ ] 台灣大哥大支援
- [ ] 遠傳電信支援
- [ ] Web 管理介面

## 相關文件

- [快速開始](QUICKSTART.md) - 立即上手
- [架構說明](docs/ARCHITECTURE.md) - 深入了解專案結構
- [電信配置](docs/TELECOM_CONFIG.md) - 如何新增其他電信
- [重構說明](REFACTORING.md) - 最新改版內容
- [效能優化](OPTIMIZATION.md) - 效能優化記錄

## 注意事項

1. **隱私安全**: 身分證和門號僅用於繳費，不會儲存
2. **Gemini Token**: 需自行申請，用於 AI 辨識驗證碼
3. **費用**: Cloudflare Workers 有免費額度，Browser Rendering 需付費方案
4. **測試環境**: 建議先在測試環境驗證後再使用

## 貢獻

歡迎提交 Issue 和 Pull Request！

如果這個專案幫助到你，請給個 ⭐️ Star！

## 授權

MIT License

---

**免責聲明**: 本專案僅供學習和個人使用，使用者需自行承擔風險。請確保遵守各電信公司的服務條款。
