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
| `web/src/data/` | recap 組裝、highlights 選擇、Firestore 與 profile 查詢 |
| `web/src/hooks/` | 登入、資料載入與即時更新、限時動態播放進度 |
| `web/src/components/slides/` | 各頁元件與共用 Canvas 容器 |
| `web/src/components/photos/` | 照片載入、P1 滾動牆、P2 拼貼 |
| `web/src/renderers/` | 活動輪播、年度總覽、聖誕結尾、背景與文字繪製 |
| `web/src/styles/` | 共用主題、主框架、各頁版型與動畫 |
| `web/src/utils/` | 照片來源、載入快取、輪播與時間計算 |
| `web/tests/` | 前端資料、版面、照片及播放回歸測試 |
| `bot/src/handlers/` | LINE webhook 互動流程 |
| `bot/src/services/` | 活動、照片與可見名單管理 |
| `bot/src/scripts/` | CLI 參數與 Firestore 讀寫；匯入驗證／計算位於 `utils/profileImport.js` |
| `bot/tests/` | 後端純計算測試，不連線 Firebase |

## 文字與樣式修改

- 頁面標題與預設祝福：`web/src/data/recap.js`；三個之最的標題、選擇及少量資料規則：`web/src/data/highlights.js`。
- 年度總覽的英文標籤與畫布排版：`web/src/renderers/annual.js`。
- 活動／同行朋友頁文字與大圖：`web/src/renderers/activity.js`。
- 聖誕結尾：`web/src/renderers/christmas.js`。
- P2 照片拼貼與數據：`MeetingOverviewSlide.jsx`、`styles/overview.css`。
- 色票與字體：`styles/theme.js`；`App.css` 僅彙整樣式匯入。
- 播放設定：`utils/recapTiming.js` 設定一般頁面；`utils/memoryTiming.js` 設定回憶頁照片間隔。

## 頁面與播放

P1 首頁 → P2 全照片拼貼與見面統計 → P3 活動大圖輪播 → P4 同行朋友頭像與輪播 → P5–P7 三個之最 → 年度總覽 → 聖誕結尾。沒有對應活動或同行朋友時，會略過該統計頁。

同日多次活動只計一天。照片保留符合登入帳號存取權限的資料；P2 密集拼貼填滿格子，其他大圖維持完整比例。左右短按切頁，按住暫停，載入與背景分頁不消耗播放時間。支援減少動態效果設定。

在最後一頁點擊向下箭頭，可逐一瀏覽本年度有照片的相聚紀錄。回憶依 Story 進度自動前進，照片也會輪播；點擊左右切換相聚，按住暫停，點擊向上箭頭或上下滑可回到最後一頁。沒有照片的紀錄不列入。

## 個人設定

`participantProfiles/{participantName 第一個名稱}`（相容舊 email 文件）：

- `participantName`／`participantNames`：與活動參與者匹配的名稱。
- `userName`、`profilePhotoUrl`：顯示名稱與頭像。
- `topFunniestMeetupId`、`topWeirdMeetupId`、`topFancyMeetupId`：三個之最的 meetup 文件 ID。
- `christmasWish`：個人聖誕祝福。

相容舊欄位 `topExpensiveMeetupId`、`annualHighlights.<year>` 與 `christmasWishes.<year>`。未指定時可用隨機照片；指定 ID 找不到時顯示提示，不以另一活動冒充。

固定主角名稱與頭像由 `VITE_RECAP_ADMIN_NAME`、`VITE_RECAP_ADMIN_PHOTO_URL` 設定。同行朋友的頭像讀取 participantAvatars，沒有照片時顯示縮寫。

## 年度排名維護

```sh
npm --prefix bot run sync:rankings -- 2026
npm --prefix bot run sync:rankings -- 2026 --write
```

第一個指令唯讀，第二個才更新既有 profiles 的 `annualRankings.2026`。排名比較所有已記錄參與者的不同見面日期，合併同一 profile 的名稱別名；同天數並列，Top 百分比為 `ceil(position / population × 100)`。

前端只接受 `basis: distinct-days`、`population: all-participants`，且見面天數與目前資料一致的排名。更新活動後需重新產生排名；沒有正確資料時顯示待更新，不以相聚佔比替代。

## 照片與存取

Firestore 查詢沿用 `visibleToEmails`，Storage 仍使用既有權限與帶 token 的來源。新網域需要對應 Firebase Auth 與 Storage CORS 設定。維護指令請查看 `bot/package.json`。

## 從 CSV 匯入個人資料

複製 `bot/templates/participant-profiles.csv` 為 `bot/profiles.csv`，一人一列，保留標題與欄位順序，匯出 **CSV UTF-8**。在 `bot` 資料夾執行：

```sh
# 先檢查，不寫入
npm run import:profiles -- ./profiles.csv
# 通過後匯入，並同步活動讀取名單、朋友頭像與排名
npm run import:profiles -- ./profiles.csv --write
```

| 欄位 | 填寫方式 |
| --- | --- |
| email | 選填，Google 登入 email；未知可留空 |
| participantName | 必填，與 meetup participants 完全一致；多個別名用 `\|` 分隔，例如 `cosine\|陳紅旗` |
| userName | 網頁顯示名稱 |
| profilePhotoUrl | 完整 http/https 圖片網址 |
| topFunniestMeetupId | Most Fun 活動文件 ID |
| topWeirdMeetupId | Most Weird 活動文件 ID |
| topFancyMeetupId | Most Fancy 活動文件 ID |
| christmasWish | 聖誕祝福；含逗號或換行時由試算表處理 CSV 引號 |

使用 `bot/.env` 的 Firebase Admin 憑證。選填欄位空白保留原值，不會清除；participantName 以 CSV 的完整別名清單取代，並清空舊 participantNames。第一個名稱為文件 ID，例如 `cosine|陳紅旗` 儲存為 `participantProfiles/cosine`。不要任意改第一個名稱；同名者須使用活動中可區分的名稱。

名稱符合唯一舊 email profile 時，會保留舊資料與 email 綁定，搬至名稱文件後移除舊文件。遇到多個候選、名稱或 email 跨人重複、沒有對應活動、指定活動不存在或不包含該人、該年度無紀錄，均在寫入前停止。不會刪除其他人的 profiles。

寫入會重新產生所有活動的 visibleToEmails、朋友頭像與年度排名，每批最多 400 筆。若網路中斷可用同一檔案重跑；多批寫入不保證全部原子完成。其他年份加 `--year=2027`。排名由程式產生，其餘統計由網頁計算，匯入後重新整理即可。

預設嚴格檢查 UTF-8，也支援帶 BOM 的 UTF-16。舊 Big5 CSV 可加 `--encoding=big5`；若試算表已把字元轉成 `_`，必須回原試算表修復後重新匯出，轉碼無法還原。

email 可之後補上，沒有 email 也能先備妥 profile 和排名；私人回顧仍需 email 綁定才能登入。前端相容舊 email 文件，也以 email/emails 查詢名字索引；Firestore rules 須允許綁定帳號讀取。此儲存庫未包含雲端 rules，提交程式碼不會更新雲端規則。

## 少量資料與朋友頭像

少於 3 個不同見面日期時，只顯示手動指定且活動存在的年度之最獨立頁；未指定的項目略過，年度總覽仍保留。未填祝福時顯示「今年見面的機會不多，下次見面再約啊！」；缺照片也會顯示下次一起拍照的邀約。

完整 participantProfiles 僅供綁定帳號讀取。朋友頁讀取 `participantAvatars/{活動參與者名稱}`，僅包含 userName/profilePhotoUrl，別名也會建立對應。CSV 匯入自動同步；既有資料可在 `bot` 執行：

```sh
npm run sync:avatars --
npm run sync:avatars -- --write
```

第一個為預覽。Firestore rules 在 documents 區塊加入：

```js
match /participantAvatars/{name} {
  allow read: if request.auth != null;
  allow write: if false;
}
```

沒有 profilePhotoUrl 時顯示名字縮寫。頭像同步只新增／更新，不刪除歷史別名文件。
