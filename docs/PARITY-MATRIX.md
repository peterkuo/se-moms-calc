# se-moms-calc 同位取代 Parity Matrix（v002 → calculator-kit v1.1）

> 基準：線上正式版 `origin/main` `6ee4443`（`v002`）＋ 本機 `HEAD` `459ba1a`（含 `docs/LAW-SPEC.md` R0-VERIFIED）。
> 目標：零功能閹割、零視覺退步、100% 沿用既有儲存鍵與 PWA 識別。

| ID | 既有功能／賣點 | 處置狀態 | 驗證方式 |
| --- | --- | --- | --- |
| SE-01 | Moms 25% / 12% / 6% / 0% 雙向拆算（Exkl. ↔ Inkl.，整數 öre 零尾差守恆） | `preserved` | 三方對拍 2,000 組＋獨立 Oracle＋性質測試 |
| SE-02 | Enskild Firma（NE-bilaga）單筆／年度雙模式切換 | `preserved` | 三方對拍＋雙端實測截圖 |
| SE-03 | Egenavgifter 28.97%（預設）與 10.21%（退休減免）及對應 25% / 10% Schablonavdrag | `preserved` | 獨立 Oracle＋三方對拍 |
| SE-04 | Municipal tax（Kommunalskatt 29%–35%，引擎保護 20%–40%） | `preserved` | descriptor `decimal` scale 2＋三方對拍 |
| SE-05 | 年度模式 State income tax（20% > 643 000 SEK 2026 skiktgräns） | `preserved` | R230 boundary 探針＋Oracle |
| SE-06 | 年度模式簡化 Grundavdrag 估計開關（保留既有 17 300 / 24 800 / 44 500 kr 曲線確保換代同位） | `preserved` | 獨立 Oracle＋2026 PBB 59 200 差異另案記錄待跨年覆核 |
| SE-07 | 虧損情境（成本＞未稅收入）：歸零利潤稅預留、精確守恆 | `preserved` | 獨立 Oracle＋性質測試（`vat + exp + reserve + netKept === gross`） |
| SE-08 | 雙年度門檻進度條（120 000 kr Momsbefrielse、643 000 kr skiktgräns） | `preserved` | R230 boundary＋UI 截圖 |
| SE-09 | 嚴格雙語 `[sv, en]` 金額解析（拒負號、Unicode 負號、en-dash、括號、科學記號、歧義單一 `1,250`/`1.250`、＞10 億 kr，SE-MOMS-CALC-P0-001） | `preserved` | `verify.mjs`＋R230 `amount`／`fields`＋負數回歸 |
| SE-10 | `LAW_META` 與 `Date.UTC()` `reviewDue` 檢核（保留 `2027-01-01`，不因換代順延；過期顯示低調黃條、保持開放試算） | `preserved` | `verify.mjs`＋`2027-01-01` 實機截圖 |
| SE-11 | `se-moms-calc.language`、`se-moms-calc.state` 無損延續與雙向回退相容 | `preserved` | `migration-test.mjs` 遷移與回退演練 |
| SE-12 | 雙語 UI `[sv, en]`、`#language` 與 `#share` 收折「？」（R127/R053）、`#moreApps` 僅置「？」底部（R110）、免責雙錨點 | `preserved` | `verify.mjs`＋`stability-lint --strict`＋評審團 2.1 |
| SE-13 | 桌機雙欄一屏＋手機 2 分頁＋頂部 `#mobileQuickBar` 即時 3 欄戰報＋Load sample / Reset / Undo / Copy summary / A4 列印 | `preserved` | `stability-smoke` 8/8＋雙端截圖 |
| SE-14 | SW 雙快取版本隔離、手動更新（編輯中途不強制重載）、`offline.html` 單檔離線、`history/` 歸檔機制 | `preserved` | `verify.mjs`＋`smoke.mjs`＋`publish.mjs` |
| SE-15 | 既有 `estimateGrundavdragOre` 以 IEEE-754 `* 0.2` / `* 0.1` 計算，新引擎採 exact BigInt `HALF_UP` | `improved` | 三方對拍檢視浮點尾差（記 `legacyBugsFixed`） |
