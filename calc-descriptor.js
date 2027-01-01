'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "se-moms-calc",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "SE",
    "jurisdiction": "SE-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Skatteverket",
    "officialUrl": "https://www.skatteverket.se/",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Stockholm",
    "sources": [
      "https://www.skatteverket.se/foretag/moms/saljavarorochtjanster/momssatspavarorochtjanster.4.58d555751259e4d66168000409.html",
      "https://www.skatteverket.se/foretag/moms/momsbefrielseforforetagmedlitenomsattning.4.html",
      "Skatteverket Egenavgifter 2026 (28.97% full / 10.21% reduced), Schablonavdrag (25% / 10%), Statlig inkomstskatt skiktgräns (643,000 SEK)"
    ],
    "exclusions": [
      "Excludes jobbskatteavdrag, church/funeral fees, periodiseringsfond, expansionsfond, and cross-border EU reverse-charge VAT"
    ],
    "assumptions": [
      "Single-invoice default omits grundavdrag for a conservative reserve; annual mode exposes simplified grundavdrag estimate toggle"
    ]
  },
  "ruleSets": [
    {
      "id": "se-2025-2026",
      "from": "2025-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "se2026"
    }
  ],
  "format": {
    "currency": "SEK",
    "moneyDigits": 2,
    "decimal": ",",
    "group": ".",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "single",
        "annual"
      ],
      "default": "single",
      "privacy": "public",
      "required": true
    },
    {
      "id": "direction",
      "type": "enum",
      "options": [
        "excl",
        "inkl"
      ],
      "default": "excl",
      "privacy": "public",
      "required": true
    },
    {
      "id": "vatRate",
      "type": "enum",
      "options": [
        "25",
        "12",
        "6",
        "0"
      ],
      "default": "25",
      "privacy": "public",
      "required": true
    },
    {
      "id": "amount",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "50000",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "expenses",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "0",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "municipalPct",
      "type": "decimal",
      "scale": 2,
      "decimal": ".",
      "allowGrouping": false,
      "min": "2000",
      "max": "4000",
      "default": "32",
      "privacy": "public",
      "required": true
    },
    {
      "id": "reducedEgen",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "applyGrundavdrag",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "single-50k-25pct",
      "kind": "synthetic",
      "values": {
        "mode": "single",
        "direction": "excl",
        "vatRate": "25",
        "amount": "50000",
        "expenses": "0",
        "municipalPct": "32",
        "reducedEgen": false,
        "applyGrundavdrag": false
      }
    },
    {
      "id": "annual-sample-780k",
      "kind": "synthetic",
      "values": {
        "mode": "annual",
        "direction": "excl",
        "vatRate": "25",
        "amount": "780000",
        "expenses": "65000",
        "municipalPct": "32",
        "reducedEgen": false,
        "applyGrundavdrag": true
      }
    }
  ],
  "params": {
    "se2026": {
      "vatRates": {
        "0": {
          "ratePct": "0",
          "grossDiv": "100"
        },
        "6": {
          "ratePct": "6",
          "grossDiv": "106"
        },
        "12": {
          "ratePct": "12",
          "grossDiv": "112"
        },
        "25": {
          "ratePct": "25",
          "grossDiv": "125"
        }
      },
      "momsThresholdOre": "12000000",
      "egenavgifterFullBp": "2897",
      "egenavgifterReducedBp": "1021",
      "schablonFullPct": "25",
      "schablonReducedPct": "10",
      "statligSkiktgransOre": "64300000",
      "statligRatePct": "20",
      "grundavdragZeroBandOre": "2480000",
      "grundavdragFlatTopOre": "5820000",
      "grundavdragPeakStartOre": "15900000",
      "grundavdragPeakEndOre": "18300000",
      "grundavdragFloorStartOre": "45500000",
      "grundavdragMinOre": "1730000",
      "grundavdragMaxOre": "4450000"
    }
  },
  "nodes": [
    {
      "id": "checkedAmount",
      "op": "round.clamp",
      "args": [
        "$in.amount"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": {
        "int": "100000000000"
      }
    },
    {
      "id": "checkedExpenses",
      "op": "round.clamp",
      "args": [
        "$in.expenses"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": {
        "int": "100000000000"
      }
    },
    {
      "id": "checkedMunicipalBp",
      "op": "round.clamp",
      "args": [
        "$in.municipalPct"
      ],
      "hardMin": {
        "int": "2000"
      },
      "hardMax": {
        "int": "4000"
      }
    },
    {
      "id": "vatRatePct",
      "op": "lookup.exact",
      "args": [
        "$p.vatRates",
        "$in.vatRate"
      ],
      "field": "ratePct"
    },
    {
      "id": "vatGrossDiv",
      "op": "lookup.exact",
      "args": [
        "$p.vatRates",
        "$in.vatRate"
      ],
      "field": "grossDiv"
    },
    {
      "id": "isInkl",
      "op": "logic.eq",
      "args": [
        "$in.direction",
        {
          "literal": "inkl"
        }
      ]
    },
    {
      "id": "isAnnual",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        {
          "literal": "annual"
        }
      ]
    },
    {
      "id": "netFromInkl",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        {
          "int": "100"
        },
        "$n.vatGrossDiv"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "netOre",
      "op": "logic.if",
      "args": [
        "$n.isInkl",
        "$n.netFromInkl",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "vatFromExcl",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.vatRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vatFromInkl",
      "op": "math.sub",
      "args": [
        "$n.checkedAmount",
        "$n.netFromInkl"
      ]
    },
    {
      "id": "vatOre",
      "op": "logic.if",
      "args": [
        "$n.isInkl",
        "$n.vatFromInkl",
        "$n.vatFromExcl"
      ]
    },
    {
      "id": "grossFromExcl",
      "op": "math.add",
      "args": [
        "$n.checkedAmount",
        "$n.vatFromExcl"
      ]
    },
    {
      "id": "grossOre",
      "op": "logic.if",
      "args": [
        "$n.isInkl",
        "$n.checkedAmount",
        "$n.grossFromExcl"
      ]
    },
    {
      "id": "egenRateBp",
      "op": "logic.if",
      "args": [
        "$in.reducedEgen",
        "$p.egenavgifterReducedBp",
        "$p.egenavgifterFullBp"
      ]
    },
    {
      "id": "schablonPct",
      "op": "logic.if",
      "args": [
        "$in.reducedEgen",
        "$p.schablonReducedPct",
        "$p.schablonFullPct"
      ]
    },
    {
      "id": "profitRawOre",
      "op": "math.sub",
      "args": [
        "$n.netOre",
        "$n.checkedExpenses"
      ]
    },
    {
      "id": "profitBeforeSchablonOre",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.profitRawOre"
      ]
    },
    {
      "id": "schablonOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.profitBeforeSchablonOre",
        "$n.schablonPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "profitAfterSchablonOre",
      "op": "math.sub",
      "args": [
        "$n.profitBeforeSchablonOre",
        "$n.schablonOre"
      ]
    },
    {
      "id": "egenavgifterOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.profitAfterSchablonOre",
        "$n.egenRateBp",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "applyGrundavdragActive",
      "op": "logic.and",
      "args": [
        "$n.isAnnual",
        "$in.applyGrundavdrag"
      ]
    },
    {
      "id": "gIsZero",
      "op": "logic.lte",
      "args": [
        "$n.profitAfterSchablonOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "gIsBand1",
      "op": "logic.lte",
      "args": [
        "$n.profitAfterSchablonOre",
        "$p.grundavdragZeroBandOre"
      ]
    },
    {
      "id": "gIsBand2",
      "op": "logic.lte",
      "args": [
        "$n.profitAfterSchablonOre",
        "$p.grundavdragFlatTopOre"
      ]
    },
    {
      "id": "gIsBand3",
      "op": "logic.lte",
      "args": [
        "$n.profitAfterSchablonOre",
        "$p.grundavdragPeakStartOre"
      ]
    },
    {
      "id": "gIsBand4",
      "op": "logic.lte",
      "args": [
        "$n.profitAfterSchablonOre",
        "$p.grundavdragPeakEndOre"
      ]
    },
    {
      "id": "gIsBand5",
      "op": "logic.lte",
      "args": [
        "$n.profitAfterSchablonOre",
        "$p.grundavdragFloorStartOre"
      ]
    },
    {
      "id": "gBand3Sub",
      "op": "math.sub",
      "args": [
        "$n.profitAfterSchablonOre",
        "$p.grundavdragFlatTopOre"
      ]
    },
    {
      "id": "gBand3Pos",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.gBand3Sub"
      ]
    },
    {
      "id": "gBand3Extra",
      "op": "math.mulDivRound",
      "args": [
        "$n.gBand3Pos",
        {
          "int": "20"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "gBand3Sum",
      "op": "math.add",
      "args": [
        "$p.grundavdragZeroBandOre",
        "$n.gBand3Extra"
      ]
    },
    {
      "id": "gBand3Val",
      "op": "math.min",
      "args": [
        "$p.grundavdragMaxOre",
        "$n.gBand3Sum"
      ]
    },
    {
      "id": "gBand5Sub",
      "op": "math.sub",
      "args": [
        "$n.profitAfterSchablonOre",
        "$p.grundavdragPeakEndOre"
      ]
    },
    {
      "id": "gBand5Pos",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.gBand5Sub"
      ]
    },
    {
      "id": "gBand5Red",
      "op": "math.mulDivRound",
      "args": [
        "$n.gBand5Pos",
        {
          "int": "10"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "gBand5Rem",
      "op": "math.sub",
      "args": [
        "$p.grundavdragMaxOre",
        "$n.gBand5Red"
      ]
    },
    {
      "id": "gBand5Val",
      "op": "math.max",
      "args": [
        "$p.grundavdragMinOre",
        "$n.gBand5Rem"
      ]
    },
    {
      "id": "gNonZero1",
      "op": "logic.if",
      "args": [
        "$n.gIsZero",
        {
          "int": "0"
        },
        "$n.profitAfterSchablonOre"
      ]
    },
    {
      "id": "gLow",
      "op": "logic.if",
      "args": [
        "$n.gIsBand1",
        "$n.gNonZero1",
        "$p.grundavdragZeroBandOre"
      ]
    },
    {
      "id": "gMid",
      "op": "logic.if",
      "args": [
        "$n.gIsBand3",
        "$n.gBand3Val",
        "$p.grundavdragMaxOre"
      ]
    },
    {
      "id": "gHigh",
      "op": "logic.if",
      "args": [
        "$n.gIsBand5",
        "$n.gBand5Val",
        "$p.grundavdragMinOre"
      ]
    },
    {
      "id": "gLeft",
      "op": "logic.if",
      "args": [
        "$n.gIsBand2",
        "$n.gLow",
        "$n.gMid"
      ]
    },
    {
      "id": "gAll",
      "op": "logic.if",
      "args": [
        "$n.gIsBand4",
        "$n.gLeft",
        "$n.gHigh"
      ]
    },
    {
      "id": "grundavdragOre",
      "op": "logic.if",
      "args": [
        "$n.applyGrundavdragActive",
        "$n.gAll",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "taxableRaw",
      "op": "math.sub",
      "args": [
        "$n.profitAfterSchablonOre",
        "$n.grundavdragOre"
      ]
    },
    {
      "id": "taxableIncomeOre",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.taxableRaw"
      ]
    },
    {
      "id": "municipalTaxOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.taxableIncomeOre",
        "$n.checkedMunicipalBp",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "stateTaxDiff",
      "op": "math.sub",
      "args": [
        "$n.taxableIncomeOre",
        "$p.statligSkiktgransOre"
      ]
    },
    {
      "id": "stateTaxExcess",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.stateTaxDiff"
      ]
    },
    {
      "id": "stateTaxBaseOre",
      "op": "logic.if",
      "args": [
        "$n.isAnnual",
        "$n.stateTaxExcess",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "stateTaxOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.stateTaxBaseOre",
        "$p.statligRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "incomeTaxOre",
      "op": "math.add",
      "args": [
        "$n.municipalTaxOre",
        "$n.stateTaxOre"
      ]
    },
    {
      "id": "totalTaxReserveOre",
      "op": "math.add",
      "args": [
        "$n.egenavgifterOre",
        "$n.incomeTaxOre"
      ]
    },
    {
      "id": "totalSkatteverketOre",
      "op": "math.add",
      "args": [
        "$n.vatOre",
        "$n.totalTaxReserveOre"
      ]
    },
    {
      "id": "afterSkatt",
      "op": "math.sub",
      "args": [
        "$n.grossOre",
        "$n.totalSkatteverketOre"
      ]
    },
    {
      "id": "netKeptOre",
      "op": "math.sub",
      "args": [
        "$n.afterSkatt",
        "$n.checkedExpenses"
      ]
    },
    {
      "id": "hasPositiveProfit",
      "op": "logic.gt",
      "args": [
        "$n.profitBeforeSchablonOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "effectiveReserveBpRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalTaxReserveOre",
        {
          "int": "10000"
        },
        "$n.profitBeforeSchablonOre"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "effectiveReserveBp",
      "op": "logic.if",
      "args": [
        "$n.hasPositiveProfit",
        "$n.effectiveReserveBpRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "momsRatioRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.netOre",
        {
          "int": "100"
        },
        "$p.momsThresholdOre"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "momsRatioPct",
      "op": "math.min",
      "args": [
        {
          "int": "200"
        },
        "$n.momsRatioRaw"
      ]
    },
    {
      "id": "exceedsMomsThreshold",
      "op": "logic.gt",
      "args": [
        "$n.netOre",
        "$p.momsThresholdOre"
      ]
    },
    {
      "id": "stateTaxRatioRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.taxableIncomeOre",
        {
          "int": "100"
        },
        "$p.statligSkiktgransOre"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "stateTaxRatioPct",
      "op": "math.min",
      "args": [
        {
          "int": "200"
        },
        "$n.stateTaxRatioRaw"
      ]
    },
    {
      "id": "exceedsStateTax",
      "op": "logic.gt",
      "args": [
        "$n.taxableIncomeOre",
        "$p.statligSkiktgransOre"
      ]
    }
  ],
  "outputs": [
    {
      "id": "netOre",
      "ref": "$n.netOre",
      "type": "money"
    },
    {
      "id": "vatOre",
      "ref": "$n.vatOre",
      "type": "money"
    },
    {
      "id": "grossOre",
      "ref": "$n.grossOre",
      "type": "money"
    },
    {
      "id": "expensesOre",
      "ref": "$n.checkedExpenses",
      "type": "money"
    },
    {
      "id": "profitRawOre",
      "ref": "$n.profitRawOre",
      "type": "money"
    },
    {
      "id": "profitBeforeSchablonOre",
      "ref": "$n.profitBeforeSchablonOre",
      "type": "money"
    },
    {
      "id": "schablonPct",
      "ref": "$n.schablonPct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "schablonOre",
      "ref": "$n.schablonOre",
      "type": "money"
    },
    {
      "id": "profitAfterSchablonOre",
      "ref": "$n.profitAfterSchablonOre",
      "type": "money"
    },
    {
      "id": "egenRateBp",
      "ref": "$n.egenRateBp",
      "type": "integer",
      "unit": "bp"
    },
    {
      "id": "egenavgifterOre",
      "ref": "$n.egenavgifterOre",
      "type": "money"
    },
    {
      "id": "applyGrundavdrag",
      "ref": "$n.applyGrundavdragActive",
      "type": "boolean"
    },
    {
      "id": "grundavdragOre",
      "ref": "$n.grundavdragOre",
      "type": "money"
    },
    {
      "id": "taxableIncomeOre",
      "ref": "$n.taxableIncomeOre",
      "type": "money"
    },
    {
      "id": "municipalBp",
      "ref": "$n.checkedMunicipalBp",
      "type": "integer",
      "unit": "bp"
    },
    {
      "id": "municipalTaxOre",
      "ref": "$n.municipalTaxOre",
      "type": "money"
    },
    {
      "id": "stateTaxBaseOre",
      "ref": "$n.stateTaxBaseOre",
      "type": "money"
    },
    {
      "id": "stateTaxOre",
      "ref": "$n.stateTaxOre",
      "type": "money"
    },
    {
      "id": "incomeTaxOre",
      "ref": "$n.incomeTaxOre",
      "type": "money"
    },
    {
      "id": "totalTaxReserveOre",
      "ref": "$n.totalTaxReserveOre",
      "type": "money"
    },
    {
      "id": "totalSkatteverketOre",
      "ref": "$n.totalSkatteverketOre",
      "type": "money"
    },
    {
      "id": "netKeptOre",
      "ref": "$n.netKeptOre",
      "type": "money"
    },
    {
      "id": "effectiveReserveBp",
      "ref": "$n.effectiveReserveBp",
      "type": "integer",
      "unit": "bp"
    },
    {
      "id": "momsRatioPct",
      "ref": "$n.momsRatioPct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "exceedsMomsThreshold",
      "ref": "$n.exceedsMomsThreshold",
      "type": "boolean"
    },
    {
      "id": "stateTaxRatioPct",
      "ref": "$n.stateTaxRatioPct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "exceedsStateTax",
      "ref": "$n.exceedsStateTax",
      "type": "boolean"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "netKeptOre",
          "totalSkatteverketOre"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "calc",
      "summary"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "SE-MOMS-ADD-25-10K",
      "SE-MOMS-EXTRACT-25-12500",
      "SE-MOMS-ADD-12-10K",
      "SE-MOMS-ADD-6-10K",
      "SE-MOMS-EXEMPT-THRESHOLD-EXACT",
      "SE-MOMS-EXEMPT-THRESHOLD-OVER",
      "SE-MOMS-EXTRACT-12-1K-CONSERVATION",
      "SE-EF-SINGLE-100K-FULL",
      "SE-EF-SINGLE-100K-REDUCED",
      "SE-EF-ANNUAL-STATLIG-1M",
      "SE-EF-ANNUAL-SAMPLE-780K-GRUNDAVDRAG",
      "SE-EF-LOSS-ZERO-RESERVE"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
