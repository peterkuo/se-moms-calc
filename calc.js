'use strict';

// Sweden (SE) Moms & Enskild Firma Tax Rules (Skatteverket 2025-2026)
// Powered deterministically by calculator-kit (BigInt minor-unit DAG + descriptor.json).
const _kit = typeof CalculatorKit !== 'undefined'
  ? CalculatorKit
  : (typeof require === 'function' ? require('./calc-kit.js') : null);
const _desc = typeof CalculatorDescriptor !== 'undefined'
  ? CalculatorDescriptor
  : (typeof require === 'function' ? require('./calc-descriptor.js') : null);

if (!_kit || !_desc) {
  throw new Error('calculator-kit runtime or descriptor missing');
}

const _engine = _kit.createCalculatorEngine(_desc);
const _p = _desc.params[_desc.ruleSets[0].paramsRef];

const LAW_META = {
  region: _desc.LAW_META.region,
  taxYear: _desc.LAW_META.taxYear,
  effectiveFrom: _desc.LAW_META.effectiveFrom,
  reviewDue: _desc.LAW_META.reviewDue,
  authority: _desc.LAW_META.authority,
  officialUrl: _desc.LAW_META.officialUrl
};

const SE_RULES = Object.freeze({
  momsRates: Object.freeze([25, 12, 6, 0]),
  momsThresholdOre: Number(_p.momsThresholdOre),
  egenavgifterFullBp: Number(_p.egenavgifterFullBp),
  egenavgifterReducedBp: Number(_p.egenavgifterReducedBp),
  schablonFullPct: Number(_p.schablonFullPct),
  schablonReducedPct: Number(_p.schablonReducedPct),
  defaultMunicipalBp: 3200,
  statligSkiktgrans2025Ore: 62580000,
  statligSkiktgrans2026Ore: Number(_p.statligSkiktgransOre),
  statligRatePct: Number(_p.statligRatePct),
  grundavdragMinOre: Number(_p.grundavdragMinOre),
  grundavdragMaxOre: Number(_p.grundavdragMaxOre)
});

function _oreToSwedishMajor(ore) {
  const clean = BigInt(Math.max(0, Math.round(Number(ore) || 0)));
  return _kit.formatMinorToDecimalString(clean, 2, ',');
}

function _toNum(v) {
  if (typeof v === 'bigint') return _kit.toSafeIntegerOrThrow(v);
  if (typeof v === 'string' && /^-?\d+$/.test(v)) return _kit.toSafeIntegerOrThrow(BigInt(v));
  return v;
}

function parseIsoDateUtc(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isLawReviewDue(now = new Date(), meta = LAW_META) {
  const dueMs = parseIsoDateUtc(meta && meta.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) return false;
  const todayUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayUtc >= dueMs;
}

function parseSekToOre(raw) {
  // Strict bilingual [sv, en] parser: reject signs, Unicode minus, parentheses,
  // scientific notation, and ambiguous single 3-digit separators (e.g. "1,250" / "1.250").
  const text = String(raw ?? '').trim().replace(/^(?:SEK|kr)\s*|\s*(?:SEK|kr)$/i, '')
    .replace(/[\u00a0\u202f]/g, ' ');
  const match = /^([0-9]+|[0-9]{1,3}(?: [0-9]{3})+)(?:[,.]([0-9]{1,2}))?$/.exec(text)
    || /^([0-9]{1,3}(?:,[0-9]{3})+)[.]([0-9]{1,2})$/.exec(text)
    || /^([0-9]{1,3}(?:[.][0-9]{3})+),([0-9]{1,2})$/.exec(text);
  if (!match) return null;
  const ore = Number(match[1].replace(/[ ,.]/g, '')) * 100 + Number((match[2] || '').padEnd(2, '0'));
  return ore <= 100000000000 ? ore : null;
}

function formatOre(ore, lang = 'sv', alwaysDecimals = true) {
  const safeOre = Number.isFinite(ore) ? Math.round(ore) : 0;
  const sep = lang === 'en' ? ',' : '\u00a0';
  const dec = lang === 'en' ? '.' : ',';
  if (!alwaysDecimals && Math.abs(safeOre) % 100 === 0) {
    const sign = safeOre < 0 ? '−' : '';
    const kronor = Math.floor(Math.abs(safeOre) / 100);
    const intStr = String(kronor).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    return `${sign}${intStr} kr`;
  }
  return _kit.formatMinorCurrencyBigInt(BigInt(safeOre), {
    digits: 2,
    decimal: dec,
    group: sep,
    symbol: 'kr',
    symbolPosition: 'suffix',
    space: ' '
  });
}

function formatCompactOre(ore, lang = 'sv') {
  const safeOre = Number.isFinite(ore) ? Math.round(ore) : 0;
  const sign = safeOre < 0 ? '−' : '';
  const abs = Math.abs(safeOre);
  const kronor = Math.round(abs / 100);
  const sep = lang === 'en' ? ',' : '\u00a0';
  const intStr = String(kronor).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return `${sign}${intStr} kr`;
}

function splitMoms(amountOre, vatRatePct, direction = 'excl') {
  const rate = SE_RULES.momsRates.includes(Number(vatRatePct)) ? Number(vatRatePct) : 25;
  const dir = direction === 'inkl' ? 'inkl' : 'excl';
  const res = _engine.evaluate({
    mode: 'single',
    direction: dir,
    vatRate: String(rate),
    amount: _oreToSwedishMajor(amountOre),
    expenses: '0',
    municipalPct: '32.00',
    reducedEgen: false,
    applyGrundavdrag: false
  });
  if (!res.actionsAllowed) {
    throw new RangeError(`splitMoms rejected by calculator-kit: ${res.reason} (${res.errorField})`);
  }
  const o = res.snapshot.outputs;
  return {
    ratePct: rate,
    direction: dir,
    netOre: _toNum(o.netOre),
    vatOre: _toNum(o.vatOre),
    grossOre: _toNum(o.grossOre)
  };
}

function estimateGrundavdragOre(incomeAfterSchablonOre) {
  // Exact BigInt piecewise curve sourced directly from descriptor params (no IEEE-754 float drift).
  const x = BigInt(Math.max(0, Math.round(Number(incomeAfterSchablonOre) || 0)));
  if (x <= 0n) return 0;
  const z = BigInt(_p.grundavdragZeroBandOre);
  const f = BigInt(_p.grundavdragFlatTopOre);
  const ps = BigInt(_p.grundavdragPeakStartOre);
  const pe = BigInt(_p.grundavdragPeakEndOre);
  const fs = BigInt(_p.grundavdragFloorStartOre);
  const lo = BigInt(_p.grundavdragMinOre);
  const hi = BigInt(_p.grundavdragMaxOre);
  if (x <= z) return _toNum(x);
  if (x <= f) return _toNum(z);
  if (x <= ps) {
    const extra = _kit.divRoundBigInt((x - f) * 20n, 100n, 'HALF_UP');
    const val = z + extra;
    return _toNum(val < hi ? val : hi);
  }
  if (x <= pe) return _toNum(hi);
  if (x <= fs) {
    const red = _kit.divRoundBigInt((x - pe) * 10n, 100n, 'HALF_UP');
    const val = hi - red;
    return _toNum(val > lo ? val : lo);
  }
  return _toNum(lo);
}

function calculateEnskildFirma(input = {}) {
  const mode = input.mode === 'annual' ? 'annual' : 'single';
  const vatRate = SE_RULES.momsRates.includes(Number(input.vatRate)) ? Number(input.vatRate) : 25;
  const direction = input.direction === 'inkl' ? 'inkl' : 'excl';
  const reducedEgen = Boolean(input.reducedEgen);
  const applyGrundavdrag = mode === 'annual' && Boolean(input.applyGrundavdrag);
  const municipalPct = Math.min(40, Math.max(20, Number(input.municipalPct) || 32));
  const municipalBp = Math.round(municipalPct * 100);
  const municipalStr = (municipalBp / 100).toFixed(2);

  const res = _engine.evaluate({
    mode,
    direction,
    vatRate: String(vatRate),
    amount: _oreToSwedishMajor(input.amountOre),
    expenses: _oreToSwedishMajor(input.expensesOre),
    municipalPct: municipalStr,
    reducedEgen,
    applyGrundavdrag
  });
  if (!res.actionsAllowed) {
    throw new RangeError(`calculateEnskildFirma rejected by calculator-kit: ${res.reason} (${res.errorField})`);
  }
  const o = res.snapshot.outputs;
  return {
    mode,
    vatRate,
    direction,
    netOre: _toNum(o.netOre),
    vatOre: _toNum(o.vatOre),
    grossOre: _toNum(o.grossOre),
    expensesOre: _toNum(o.expensesOre),
    profitRawOre: _toNum(o.profitRawOre),
    profitBeforeSchablonOre: _toNum(o.profitBeforeSchablonOre),
    schablonPct: _toNum(o.schablonPct),
    schablonOre: _toNum(o.schablonOre),
    profitAfterSchablonOre: _toNum(o.profitAfterSchablonOre),
    egenRateBp: _toNum(o.egenRateBp),
    egenavgifterOre: _toNum(o.egenavgifterOre),
    applyGrundavdrag: Boolean(o.applyGrundavdrag),
    grundavdragOre: _toNum(o.grundavdragOre),
    taxableIncomeOre: _toNum(o.taxableIncomeOre),
    municipalBp: _toNum(o.municipalBp),
    municipalTaxOre: _toNum(o.municipalTaxOre),
    stateTaxBaseOre: _toNum(o.stateTaxBaseOre),
    stateTaxOre: _toNum(o.stateTaxOre),
    incomeTaxOre: _toNum(o.incomeTaxOre),
    totalTaxReserveOre: _toNum(o.totalTaxReserveOre),
    totalSkatteverketOre: _toNum(o.totalSkatteverketOre),
    netKeptOre: _toNum(o.netKeptOre),
    effectiveReserveBp: _toNum(o.effectiveReserveBp),
    momsThresholdOre: SE_RULES.momsThresholdOre,
    momsRatioPct: _toNum(o.momsRatioPct),
    exceedsMomsThreshold: Boolean(o.exceedsMomsThreshold),
    stateTaxThresholdOre: SE_RULES.statligSkiktgrans2026Ore,
    stateTaxRatioPct: _toNum(o.stateTaxRatioPct),
    exceedsStateTax: Boolean(o.exceedsStateTax)
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    SE_RULES,
    parseIsoDateUtc,
    isLawReviewDue,
    parseSekToOre,
    formatOre,
    formatCompactOre,
    splitMoms,
    estimateGrundavdragOre,
    calculateEnskildFirma
  };
}
