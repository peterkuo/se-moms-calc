# se-moms-calc 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `se-moms-calc` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後維持 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- `2027-01-01`｜**2026 Grundavdrag 簡化曲線與 `reviewDue` 日期差異**｜`LAW_META.reviewDue` 為 `2027-01-01`（`docs/LAW-SPEC.md` 寫 `2027-01-15`）；另 Skatteverket 2026 PBB `59 200 kr` 之 ordinarie grundavdrag 為 `25 100 / 45 600 / 17 400 kr`，目前 `v003` 為維持換代同位保留舊值 `24 800 / 44 500 / 17 300 kr`，待 2027 年度法規更新案一併校訂。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 為在瑞典接案或經營獨資事業（Enskild Firma）的人提供 100% 本地離線工具：一秒拆分 25%/12%/6%/0% Moms，並精算 25% Schablonavdrag、28.97% Egenavgifter 與所得稅後真正「可留進口袋的錢」。

### 🏛️ 不可動憲法原則
- **(A) 類硬法規地區限定（`data-region="SE"`）**：Beta 期雙語 `[sv, en]` 並將 `#language` 與 `#share` 收進「？」彈窗；`#moreApps` 僅置「？」底部；結果旁與「？」內雙錨點具免責三要素；跨過 `LAW_META.reviewDue` 顯示低調黃條但保持開放試算。
- **整數最小貨幣單位守恆**：金額一律轉整數 `öre`（1 SEK = 100 öre）運算，確保 `netOre + vatOre === grossOre` 與 `vatOre + expensesOre + totalTaxReserveOre + netKeptOre === grossOre` 零尾差；日期比較採 `Date.UTC()`。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前必先完成硬防線全綠＋獨立唯讀評審團 2.1 雙端截圖打分（≥ 90 分且零 P0/P1）內部閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-27`｜**Egenavgifter 與 Schablonavdrag 預估口徑**｜預設採「不扣 Grundavdrag」保守模式計算每筆發票建議留存稅款，避免單筆接案誤把基本免稅額重複扣抵導致年底補稅｜年度模式（`Årsprognos`）在收折區提供 Grundavdrag 與 10.21% 退休減免開關，並主動偵測 120 000 SEK Moms 門檻與 2026 年 643 000 SEK 國家稅 skiktgräns。
- `2026-12-27`｜**2026 年 4 月食品 Moms 調降備註**｜2026-04-01 起瑞典一般食品 Moms 由 12% 調降至 6%，餐廳與外燴維持 12%；UI 費率副標已清楚區分避免選錯稅率。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-27`｜**桌機雙欄＋手機 2 分頁＋頂部即時戰報條（`#mobileQuickBar`）**｜手機僅用 2 分頁易看不到計算結果，因此於手機分頁列上方放 3 欄極簡即時數字（Moms / Skattereserv / Kvar netto），不切分頁也能秒讀結果，切分頁則看完整 NE-bilaga 明細與 A4 列印｜捨棄無分頁長捲動表單。

### 踩坑與解法（防重踩）
- `2026-12-27`｜**Hero 膠囊語意誤導**｜只寫 `45.73% of pre-tax profit` 緊鄰「稅後實拿」標題會被誤解為實拿比例，改為明確寫 `tax & social` / `skatt & avgift` 並加 `white-space: nowrap`。
- `2026-12-27`｜**`tools/icons.mjs` 覆寫失敗風險**｜範本 `icons.mjs` 使用 `{flag:'wx'}`，重跑會遇 `EEXIST`，改為覆寫模式並繪製專屬北歐百分比圖示。
- `2027-01-01`｜**`calculator-kit` `logic.if` 回傳 `$p.*` 字串導致 `formatOre` 歸零**｜`descriptor.json` 以 `logic.if` 直接回傳 `$p.grundavdragMinOre`（JSON 字串 `"1730000"`）時，引擎輸出維持字串而非 `BigInt`，`Number.isFinite("1730000")` 為 `false` 使畫面渲染 `−0.00 kr`；已於 `calc.js` `_toNum()` 補上整數字串轉 `BigInt -> number` 並在 `verify.mjs` 鎖定嚴格 `typeof` 與 `formatOre` 斷言（視覺檢核實抓）。
- `2027-01-01`｜**`@media screen { [hidden] }` 列印外洩（R202）**｜已改為全域 `[hidden] { display: none !important; }`，實測 headless print media `printLeakCount=0`。
- `2027-01-01`｜**雙語 `[sv, en]` 歧義千分位保護**｜`calculator-kit` 之 `parseStrictInputNumber` 在 `decimal: ",", group: "."` 下會把單獨 `"1.250"` 當作 `1250`；`calc.js` 保留 `v002` 之嚴格 `parseSekToOre`，持續拒絕無小數點／無空格分組之歧義 `"1,250"` 與 `"1.250"`。

### 🚫 故意不做／已否決方案
- `2026-12-27`｜**不實作真實 Skatteverket API 連線或 SIE 檔案上傳**｜守住 100% 本地離線、零上傳隱私底線。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無未壓縮條目）

## v002 金額驗證

收入、費用只收非負 SEK。先驗整串，負號或不明分隔不得移除後計算。瑞典空格分組及逗號小數可用，單獨 1,250 或 1.250 有歧義，請改填 1250。

```knowledge-links
{"app":"se-moms-calc","domain":"財務／稅務／法規試算","secondary":["稅務"],"families":["docs/KNOWLEDGE-CALC-FINANCE.md"],"links":[]}
```
