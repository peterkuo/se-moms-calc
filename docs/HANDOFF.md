# se-moms-calc 接手紀錄

## 狀態總覽
- **產品名稱**：SE Moms & Enskild Firma（瑞典 Moms 增值稅與自僱留存）
- **目前版本**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`）
- **地區分類**：**(A) 類硬法規地區限定 App**，`data-region="SE"`（Sweden，適用 Skatteverket 2025–2026 規定）
- **支援語系**：Beta 期雙語 `[sv, en]`（Svenska / English，首選不支援回退 `en`）；`#language` 收折於「？」頂端（`R127`）；摘除 `Beta` 轉正前須補齊全 18 語系 UI。
- **發布狀態**：已完成本機驗收與乾淨提交，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 `R162` / `R181` 單線解耦）。

## 驗收與評審團 2.1 紀錄
- `node tools/icons.mjs`、`node tools/prepare-preview.mjs`：通過（`v001`、`offline.html` 同步）
- `node --test tools/verify.mjs`：**20 / 20 通過**（含 `LAW_META`、整數 öre 零尾差守恆、`Date.UTC` 跨年度檢核、雙語回退、`directory-names.json` 全 18 語、離線白名單與 SW 快取隔離）
- `node ../webapp-kit/tools/stability-lint.mjs . --strict`：**0 error / 0 warning**
- `node ../webapp-kit/tools/stability-smoke.mjs .`：**8 / 8 關全綠**
- **評審團 2.1 雙端截圖實測（第 2 輪複驗）**：**93 / 100**（**無 P0 / P1**；`R105` / `R110` / `R099` / `R053` / `R127` / `R130` 全數 Pass；桌機 `1280×800` `headerH=44px`、`shRatio=1.13`，手機 `390×844` `headerH=44px`、`shRatio=1.27 / 1.22`；複驗後另完成 3 項 P2 細節微調並重跑硬防線全綠）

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
