# se-moms-calc 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

## 本專案分類與規格
- **地區分類**：**(A) 類硬法規地區限定 App**（`data-region="SE"`，適用瑞典 Skatteverket 2025–2026 年 Moms 增值稅與 Enskild Firma 自僱稅款留存規定）。
- **介面語系**：Beta 期採雙語 `[sv, en]`（Svenska / English，首選不支援回退 `en`），`#language` 依 R127 收折進「？」頂端；`tools/directory-names.json` 備齊全 18 語系名稱；正式摘除 `Beta` 轉正前須補齊全 18 語系 UI。
- **法規常數與跨年度機制（R130）**：`calc.js` 導出 `LAW_META`（`region: 'SE'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-01-01'`, `reviewDue: '2027-01-01'`, `authority: 'Skatteverket'`, `officialUrl: 'https://www.skatteverket.se/'`），並以 `Date.UTC()` 自動檢核 `reviewDue`，過期顯示低調黃條但仍維持開放試算；結果區旁與「？」內皆具免責三要素。
- **導流與分享（R110 / R053）**：`#moreApps` 只放「？」底部（精確列入 `offline.html` 白名單）；本 App 屬純個人／獨立工作者隱私試算，依 R053 將 `#share` 置於「？」頂端。
- **運算精準度**：所有金額採整數 öre（1 SEK = 100 öre）運算確保零尾差守恆；時間檢核採 `Date.UTC()` 免疫 DST。
- **更新與發布守則**：保留「？」手動更新、版本隔離、單檔離線 `offline.html` 及 `history/` 機制；完成本機驗收與乾淨提交後，統一交由「GH 發布員」單線建倉、推送與投遞 `directory-queue`。
