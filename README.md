# 💰 Expense Log（日常記帳）

一個零伺服器成本（Serverless）、支援離線填寫與自動同步的個人記帳 Web App。
透過 **GitHub Pages** 託管純前端介面，並以 **Google Apps Script (GAS)** 作為中繼 API 將紀錄寫入既有的 **Google Sheet** 記帳表。

## ✨ 核心功能

- **高頻記帳預設優化**：開啟頁面預設選中「飲食」，並提供專屬快速消費標籤（午餐、晚餐、好市多、核銷等）一鍵帶入。
- **正負金額快捷切換**：支援支出（正數）與核銷／退費（負數），內建 `+/-` 切換鈕並以顏色區分正負數值。
- **離線優先架構 (Offline-First)**：內建 Service Worker 快取網頁外殼與 `localStorage` 待傳佇列，無網路環境下仍可秒開記帳，恢復連線後自動背景補上傳。
- **雲端歷史紀錄查詢**：點擊右上角 `🕒` 可即時檢視最新 10 筆已寫入紀錄（並同步顯示尚未上傳的離線待傳項目）。
- **原生 App 體驗 (PWA)**：透過手機 Safari「加入主畫面」即可全螢幕開啟使用。

## 🏗️ 系統架構

```text
[GitHub Pages (index.html + sw.js)]
        │
        ├── 離線狀態 ──> [localStorage 待傳佇列] ──(恢復網路自動同步)──┐
        │                                                             ▼
        └── 線上狀態 ────────(HTTPS POST / GET)────────> [Google Apps Script] ──> [Google Sheet]
