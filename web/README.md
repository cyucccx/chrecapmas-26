# 年度回顧前端

在專案根目錄執行：

```sh
npm --prefix web run dev
npm --prefix web run lint
npm --prefix web test
npm --prefix web run build
```

資料流：`App.jsx` → `useRecapData` → `data/recapRepository.js` → `data/recap.js` → `RecapContainer` → 各頁元件／`renderers`。

`App.css` 匯入 `styles/` 中的框架、首頁、之最頁、拼貼與動畫樣式。`index.css` 保留全域 reset，`styles/theme.js` 提供 DOM 與畫布共用色票、字體。

畫布容器處理螢幕尺寸、載入狀態、動畫與照片輪播；資料組裝不放在繪圖函式中。Firestore 查詢集中於資料層，維護腳本與 Firebase Admin 留在 `bot/`。

各頁文字、個人欄位、排名及部署設定見根目錄 [README](../README.md)。
