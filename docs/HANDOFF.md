# se-moms-calc 接手紀錄

## 狀態總覽
- **產品名稱**：SE Moms & Enskild Firma（瑞典 Moms 增值稅與自僱留存）
- **目前版本**：`v003 · Beta`（`version.js` 為 `const RELEASE = 'v003';`，已完成 A 軌 `calculator-kit` v1.1 同位取代）
- **地區分類**：**(A) 類硬法規地區限定 App**，`data-region="SE"`（Sweden，適用 Skatteverket 2025–2026 規定）
- **支援語系**：Beta 期雙語 `[sv, en]`（Svenska / English，首選不支援回退 `en`）；`#language` 收折於「？」頂端（`R127`）；摘除 `Beta` 轉正前須補齊全 18 語系 UI。
- **發布狀態**：已完成 `v003` 同位取代、雙端截圖自評與 `git commit & push`（待後續公關合批 `directory-queue`）。

## v003 A 軌同位取代驗收紀錄（2027-01-01）
- **Parity Matrix**：見 [PARITY-MATRIX.md](PARITY-MATRIX.md)（14 項 `preserved`、1 項 `improved`，零功能閹割）
- **描述檔與獨立 Oracle**：`tools/calculator-kit/descriptor.json`（純宣告式 BigInt DAG、零 JS eval）、`tools/oracles/index.json`（15 組手算／官方獨立 Oracle）、`calc-kit.js` / `calc-descriptor.js` / `calculator-kit.lock.json`（16 個編譯產物 100% 位元組一致）
- **三方對拍＋四大測具**：舊版 `459ba1a:calc.js` × 新 `calculator-kit` 引擎 × 15 組 Oracle 共 **2,015 組 100% 通過**（`regressions=0`、`bothWrong=0`、`unresolved=0`、`invariantFailures=0`，共檢查 `10,075` 條守恆不變量；26 種非法／歧義金額全攔截；**14/14 故意破壞突變攔截**；`se-moms-calc.state` 雙向回退演練通過、毀損 JSON 原樣保留）
- **硬防線**：
  - `node tools/check-law-spec.mjs se-moms-calc --require-r0-verified`：`R0-VERIFIED` 通過
  - `node --test tools/verify.mjs`：**22 / 22 通過**（新增 `calculator-kit` 委託、嚴格型別與 `formatOre` 斷言）
  - `node tools/verify-calc-app.mjs se-moms-calc --require-law-spec --smoke`：**ok: true**（15 Oracle、6 R230 探針、`0 error / 0 warn`、`8/8 gates`）
  - `node tools/stability-lint.mjs se-moms-calc --strict`：**0 error / 0 warning**
  - `node tools/stability-smoke.mjs se-moms-calc`：**8 / 8 關全綠**
  - `offline.html` 離線 `file://` 載入與列印 `[hidden]` 檢查（`printLeakCount=0`）全綠
- **實圖檢視發現並已修復之 2 項實質問題**：
  1. `calc.js` `_toNum()` 原本未轉 `$p.*` 回傳之數字字串（如 `"1730000"`），造成 `Estimated Grundavdrag` 畫面顯示 `−0.00 kr`；已修正轉 `number` 並於 `verify.mjs` 鎖定 `typeof` 與 `formatOre` 檢查，雙端實測重拍確認 `−17,300.00 kr`。
  2. `style.css` 原 `@media screen { [hidden] }` 在列印時無法隱藏 `[hidden]` 元件（R202）；已改為全域 `[hidden] { display: none !important; }`， headless print media 驗證 `printLeakCount=0`。
- **評審團 2.1 雙端截圖自評（`v003`）**：**93 / 100**（**0 P0 / 0 P1**；桌機 `1280×800` `headerH=44px`、`scrollW=1265`、黃條 `#lawReviewBanner` 於 `2027-01-01` 正常顯示且不擋主線；手機 `390×844` `headerH=44px`、`scrollW=390`；R203 最短路徑、R105/R110/R099/R053/R127/R130/R202 全 Pass）。

## 2027 跨年度法規覆核待辦
- `LAW_META.reviewDue` 保留 `'2027-01-01'`（不因換代自動順延，系統日 ≥ `2027-01-01` 已正常顯示提醒黃條）；另 `docs/LAW-SPEC.md` 註記 `2027-01-15`，後續跨年改版時統一對齊。
- 查核 Skatteverket 2026 年 PBB 為 `59 200 kr`（ordinarie grundavdrag 約 `25 100 / 45 600 / 17 400 kr`），`v003` 為遵守「換代與法規跨年分離」保留舊曲線 `24 800 / 44 500 / 17 300 kr`，待 2027 年費率更新案一併處理。
- 既有 `tools/smoke.mjs` 在本機無安裝 `playwright` 套件時回 exit 1（CI 環境安裝 playwright 執行），本機已改由零依賴 Chrome CDP 實測取代並通過 `stability-smoke.mjs` 8/8 關。

## 法規常數（`LAW_META`）
- `region`: `'SE'`
- `taxYear`: `'2025-2026'`
- `effectiveFrom`: `'2025-01-01'`
- `reviewDue`: `'2027-01-01'`（系統日 ≥ 2027-01-01 時自動於頂端顯示低調黃色警示條 `#lawReviewBanner`，維持開放試算）
- `authority`: `'Skatteverket'` (`https://www.skatteverket.se/`)
- 核心費率：Moms 25% / 12% / 6% / 0%、Momsbefrielse 120 000 SEK（2025-01-01 起）、Egenavgifter 28.97%（減免 10.21%）、Schablonavdrag 25%（減免 10%）、Kommunalskatt 29%–35%（預設 32%）、Statlig inkomstskatt 20% > 643 000 SEK（2026 skiktgräns）。

## 18 語系一句話自然簡介草稿（R040）

| 語系 | 公開名稱 (`tools/directory-names.json`) | 一句話自然簡介草稿 |
| --- | --- | --- |
| `en` | Sweden Moms & Tax Reserve (SE) | Split Swedish Moms (25%/12%/6%) and estimate Enskild Firma Egenavgifter (28.97%) & Schablonavdrag tax reserves offline. |
| `zh-TW` | 瑞典 Moms 增值稅與自僱留存 (SE) | 離線試算瑞典 Moms（25%/12%/6%）含稅未稅拆分與 Enskild Firma 自僱 28.97% 社保及稅務留存。 |
| `zh-CN` | 瑞典 Moms 增值税与自雇留存 (SE) | 离线测算瑞典 Moms（25%/12%/6%）含税未税拆分及 Enskild Firma 自雇 28.97% 社保与税务留存。 |
| `ja` | スウェーデン Moms・個人事業税試算 (SE) | スウェーデンの Moms（25%/12%/6%）税込・税抜計算と個人事業主（Enskild Firma）の税金・社会保険料積立をオフラインで試算。 |
| `ko` | 스웨덴 Moms 부가세·자영업 세금 계산 (SE) | 스웨덴 Moms(25%/12%/6%) 부가세 분리와 1인 사업자(Enskild Firma) Egenavgifter 28.97% 세금 적립액을 오프라인으로 계산합니다. |
| `es` | Moms y Autónomos Suecia (SE) | Calcula el IVA sueco (Moms 25%/12%/6%) y estima la reserva fiscal de Enskild Firma (Egenavgifter 28,97%) sin conexión. |
| `pt` | Moms e Autônomos Suécia (SE) | Calcule o Moms sueco (25%/12%/6%) e estime a reserva fiscal de Enskild Firma (Egenavgifter 28,97%) offline. |
| `fr` | TVA Moms & Indépendant Suède (SE) | Calculez la TVA suédoise Moms (25%/12%/6%) et estimez les cotisations Enskild Firma (28,97%) hors ligne. |
| `de` | Schweden Moms & Enskild Firma (SE) | Schwedische Moms (25%/12%/6%) berechnen und Steuerrücklagen für Enskild Firma (Egenavgifter 28,97%) offline abschätzen. |
| `it` | Moms e Autonomi Svezia (SE) | Calcola l’IVA svedese Moms (25%/12%/6%) e stima la riserva fiscale per Enskild Firma (28,97%) offline. |
| `ru` | НДС Moms и ИП в Швеции (SE) | Офлайн-расчёт шведского НДС Moms (25%/12%/6%) и налогового резерва для ИП Enskild Firma (28,97%). |
| `tr` | İsveç Moms KDV ve Şahıs Vergisi (SE) | İsveç Moms (25%/12%/6%) KDV ayrımını ve Enskild Firma (%28,97 Egenavgifter) vergi karşılığını çevrimdışı hesaplayın. |
| `ar` | ضريبة Moms والعمل الحر السويد (SE) | احسب ضريبة القيمة المضافة السويدية Moms (25%/12%/6%) واحتياطي ضرائب العمل الحر Enskild Firma دون اتصال بالإنترنت. |
| `hi` | स्वीडन Moms वैट और स्व-रोज़गार कर (SE) | स्वीडन के Moms (25%/12%/6%) विभाजन और Enskild Firma (28.97% Egenavgifter) कर आरक्षित राशि की ऑफ़लाइन गणना करें। |
| `bn` | সুইডেন Moms ভ্যাট ও স্ব-কর্মসংস্থান কর (SE) | সুইডেনের Moms (25%/12%/6%) বিভাজন এবং Enskild Firma (28.97%) কর সঞ্চয় অফলাইনে হিসাব করুন। |
| `id` | Moms PPN & Pajak Mandiri Swedia (SE) | Hitung PPN Swedia Moms (25%/12%/6%) dan estimasi cadangan pajak Enskild Firma (28,97%) secara luring. |
| `vi` | Thuế Moms & Tự doanh Thụy Điển (SE) | Tính tách thuế Moms Thụy Điển (25%/12%/6%) và ước tính dự phòng thuế hộ tự doanh Enskild Firma (28,97%) ngoại tuyến. |
| `th` | คำนวณภาษี Moms และอาชีพอิสระสวีเดน (SE) | คำนวณแยกภาษี Moms สวีเดน (25%/12%/6%) และประมาณการเงินสำรองภาษี Enskild Firma (28.97%) แบบออฟไลน์ |

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T15:28:50.901Z
- **GitHub 儲存庫**：https://github.com/peterkuo/se-moms-calc（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/se-moms-calc/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs se-moms-calc --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 輸入

負號不得轉為正收入。非法保留原字，清除結果、暫停複製及列印。回歸見 tools/verify.mjs。
