# chRECAPmas 2026

LINE Bot 記錄相聚活動與照片，React 網站依登入帳號產生個人年度回顧。

## 開發與檢查

```sh
npm --prefix web ci
npm --prefix bot ci
npm --prefix web run dev
npm --prefix bot run dev
```

環境設定沿用 `web/.env`、`bot/.env`；後端需要既有 Firebase Admin 與 LINE 憑證。

```sh
npm --prefix web run lint
npm --prefix web test
npm --prefix bot test
npm --prefix web run build
```

Cloudflare Pages 建置根目錄為 `web`，指令 `npm run build`，輸出目錄 `dist`。

## 檔案分工

| 目錄 | 用途 |
| --- | --- |
| `web/src/data/` | Firestore 查詢、帳號資料與回顧頁面組裝 |
| `web/src/hooks/` | 登入、資料載入與即時更新、限時動態播放進度 |
| `web/src/components/slides/` | 各頁元件與共用 Canvas 容器 |
| `web/src/components/photos/` | 照片載入、P1 滾動牆、P2 拼貼 |
| `web/src/renderers/` | 活動輪播、年度總覽、聖誕結尾、背景與文字繪製 |
| `web/src/styles/` | 共用主題、主框架、各頁版型與動畫 |
| `web/src/utils/` | 照片來源、載入快取、輪播與時間計算 |
| `web/tests/` | 前端資料、版面、照片及播放回歸測試 |
| `bot/src/handlers/` | LINE webhook 互動流程 |
| `bot/src/services/` | 活動、照片與可見名單管理 |
| `bot/src/scripts/` | 排名、照片與存取名單的維護指令 |
| `bot/tests/` | 後端純計算測試，不連線 Firebase |

## 文字與樣式修改

- 頁面標題、預設祝福與三個之最：`web/src/data/recap.js`。
- 年度總覽的英文標籤與畫布排版：`web/src/renderers/annual.js`。
- 活動／同行朋友頁文字與大圖：`web/src/renderers/activity.js`。
- 聖誕結尾：`web/src/renderers/christmas.js`。
- P2 照片拼貼與數據：`MeetingOverviewSlide.jsx`、`styles/overview.css`。
- 色票與字體：`styles/theme.js`；`App.css` 僅彙整樣式匯入。
- 播放設定：`utils/recapTiming.js`。目前照片間隔 1500 ms，每頁 10000 ms。

## 頁面與播放

P1 首頁 → P2 全照片拼貼與見面統計 → P3 活動大圖輪播 → P4 同行朋友頭像與輪播 → P5–P7 三個之最 → 年度總覽 → 聖誕結尾。沒有對應活動或同行朋友時，會略過該統計頁。

同日多次活動只計一天。照片保留符合登入帳號存取權限的資料；P2 密集拼貼填滿格子，其他大圖維持完整比例。左右短按切頁，按住暫停，載入與背景分頁不消耗播放時間。支援減少動態效果設定。

## 個人設定

`participantProfiles/{登入 email}`：

- `participantName`／`participantNames`：與活動參與者匹配的名稱。
- `userName`、`profilePhotoUrl`：顯示名稱與頭像。
- `topFunniestMeetupId`、`topWeirdMeetupId`、`topFancyMeetupId`：三個之最的 meetup 文件 ID。
- `christmasWish`：個人聖誕祝福。

相容舊欄位 `topExpensiveMeetupId`、`annualHighlights.<year>` 與 `christmasWishes.<year>`。未指定時可用隨機照片；指定 ID 找不到時顯示提示，不以另一活動冒充。

固定主角名稱與頭像由 `VITE_RECAP_ADMIN_NAME`、`VITE_RECAP_ADMIN_PHOTO_URL` 設定。同行朋友的頭像讀取其 profile，沒有照片時顯示縮寫。

## 年度排名維護

```sh
npm --prefix bot run sync:rankings -- 2026
npm --prefix bot run sync:rankings -- 2026 --write
```

第一個指令唯讀，第二個才更新既有 profiles 的 `annualRankings.2026`。排名比較所有已記錄參與者的不同見面日期，合併同一 profile 的名稱別名；同天數並列，Top 百分比為 `ceil(position / population × 100)`。

前端只接受 `basis: distinct-days`、`population: all-participants`，且見面天數與目前資料一致的排名。更新活動後需重新產生排名；沒有正確資料時顯示待更新，不以相聚佔比替代。

## 照片與存取

Firestore 查詢沿用 `visibleToEmails`，Storage 仍使用既有權限與帶 token 的來源。新網域需要對應 Firebase Auth 與 Storage CORS 設定。維護指令請查看 `bot/package.json`；本次整理不會執行刪除或資料同步指令。
