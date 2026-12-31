# LAW-SPEC: Sweden 2026 VAT (Moms 25% / 12% / 6% & SEK 120,000 Small-Business Exemption) (`se-moms-calc`)

## 1. Metadata & Effective Window
- **App Slug**: `se-moms-calc`
- **Jurisdiction**: Sweden (SE — Skatteverket)
- **Statute / Scheme**: Mervärdesskattelagen (ML) — 25% Standard / 12% Food & Hospitality / 6% Books, Culture & Passenger Transport, & SEK 120,000 Annual Turnover VAT Exemption Threshold (Effective 1 Jan 2025 – 2026)
- **Active Law Window**: `2025-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: SEK (kr); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Skatteverket (Swedish Tax Agency) | Momssatser på varor och tjänster (25 %, 12 %, 6 %, 0 %) | https://www.skatteverket.se/foretag/moms/saljavarorochtjanster/momssatspavarorochtjanster.4.58d555751259e4d66168000409.html |
| S2 | Skatteverket (Swedish Tax Agency) | Momsbefrielse för företag med liten omsättning (Omsättningsgräns 120 000 kr fr.o.m. 1 januari 2025) | https://www.skatteverket.se/foretag/moms/momsbefrielseforforetagmedlitenomsattning.4.html |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `annualTurnoverExclMomsSek` | number | `>= 0` | `200000` | Annual taxable turnover excl. moms (`<= 120,000` eligible for small-business VAT exemption). |
| `amountSek` | number | `>= 0` | `10000` | Net or gross amount in SEK. |
| `momsRatePct` | enum | `25` \| `12` \| `6` \| `0` | `25` | Statutory Swedish VAT rate. |
| `mode` | enum | `add` \| `extract` | `add` | `add`: net -> gross; `extract`: gross -> net. |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **VAT Rates**: **`25%`** standard (`20%` of gross), **`12%`** reduced (`10.71%` of gross), **`6%`** low (`5.66%` of gross), **`0%`** exempt.
2. **Small-Business Exemption Threshold**: **`SEK 120,000`** excl. moms (raised from `SEK 80,000` on 1 Jan 2025).

### 3.3 Exact Calculation Algorithm
```text
exemptEligible = (annualTurnoverExclMomsSek <= 120000)
if mode == 'add':
  netSek = round2(amountSek)
  momsSek = round2(netSek * (momsRatePct / 100))
  grossSek = round2(netSek + momsSek)
else:
  grossSek = round2(amountSek)
  netSek = round2(grossSek / (1 + momsRatePct / 100))
  momsSek = round2(grossSek - netSek)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Add 25% moms on SEK 10,000 net -> moms SEK 2,500, gross SEK 12,500)**: `mode=add, amountSek=10000, momsRatePct=25, momsSek=2500, grossSek=12500` (S1).
2. **Case 2 (Extract 25% moms from SEK 12,500 gross -> net SEK 10,000, moms SEK 2,500)**: `mode=extract, amountSek=12500, momsRatePct=25, netSek=10000, momsSek=2500` (S1).
3. **Case 3 (Add 12% reduced moms on SEK 10,000 net -> moms SEK 1,200, gross SEK 11,200)**: `mode=add, amountSek=10000, momsRatePct=12, momsSek=1200, grossSek=11200` (S1).
4. **Case 4 (Add 6% low moms on SEK 10,000 net -> moms SEK 600, gross SEK 10,600)**: `mode=add, amountSek=10000, momsRatePct=6, momsSek=600, grossSek=10600` (S1).
5. **Case 5 (Small-business exemption threshold SEK 120,000 exact -> eligible true; SEK 120,001 -> eligible false)**: `annualTurnoverExclMomsSek=120000, exemptEligible=true` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Sweden 2026 Moms (25%/12%/6%/0% rates and SEK 120,000 small-business exemption threshold) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B14 SE | `verified-enacted-in-force` | MATCH (LOW): calc.js SE_RULES (25%/12%/6%/0%, SEK 120,000 threshold) matches all 5 spot checks exactly. | S1, S2 |
