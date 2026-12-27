'use strict';

// Sweden (SE) Moms & Enskild Firma Tax Rules (Skatteverket 2025-2026)
const LAW_META = {
  region: 'SE',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Skatteverket',
  officialUrl: 'https://www.skatteverket.se/'
};

const SE_RULES = Object.freeze({
  momsRates: Object.freeze([25, 12, 6, 0]),
  momsThresholdOre: 12000000,       // 120 000 SEK (from 2025-01-01)
  egenavgifterFullBp: 2897,         // 28.97% active business (<66 yrs)
  egenavgifterReducedBp: 1021,      // 10.21% ålderspensionär / born <=1958
  schablonFullPct: 25,              // 25% standard deduction on full egenavgifter
  schablonReducedPct: 10,           // 10% standard deduction on reduced 10.21%
  defaultMunicipalBp: 3200,         // ~32.00% average kommunalskatt
  statligSkiktgrans2025Ore: 62580000,
  statligSkiktgrans2026Ore: 64300000, // 643 000 SEK taxable income (2026)
  statligRatePct: 20,               // 20% state income tax above skiktgräns
  grundavdragMinOre: 1730000,       // Simplified 2026 grundavdrag estimate (~17 300 kr floor)
  grundavdragMaxOre: 4450000        // Simplified 2026 grundavdrag peak (~44 500 kr)
});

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
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    return Math.min(100000000000, Math.round(raw * 100));
  }
  let s = String(raw || '').replace(/[\s\u00a0\u202f_krSEK]/gi, '');
  if (!s) return 0;
  s = s.replace(/[^0-9.,]/g, '');
  if (!s) return 0;

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  let normalized = s;

  if (hasComma && hasDot) {
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    if (lastComma > lastDot) {
      normalized = s.replaceAll('.', '').replace(',', '.');
    } else {
      normalized = s.replaceAll(',', '');
    }
  } else if (hasComma) {
    const parts = s.split(',');
    if (parts.length > 2) {
      normalized = parts.join('');
    } else if (parts[1].length === 3 && parts[0].length >= 1 && Number(parts[0]) > 0) {
      normalized = parts.join('');
    } else {
      normalized = parts[0] + '.' + parts[1];
    }
  } else if (hasDot) {
    const parts = s.split('.');
    if (parts.length > 2) {
      normalized = parts.join('');
    }
  }

  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(100000000000, Math.round(num * 100));
}

function formatOre(ore, lang = 'sv', alwaysDecimals = true) {
  const safeOre = Number.isFinite(ore) ? Math.round(ore) : 0;
  const sign = safeOre < 0 ? '−' : '';
  const abs = Math.abs(safeOre);
  const kronor = Math.floor(abs / 100);
  const oren = abs % 100;
  const sep = lang === 'en' ? ',' : '\u00a0';
  const dec = lang === 'en' ? '.' : ',';
  const intStr = String(kronor).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  if (!alwaysDecimals && oren === 0) return `${sign}${intStr} kr`;
  return `${sign}${intStr}${dec}${String(oren).padStart(2, '0')} kr`;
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
  const cleanAmount = Math.max(0, Math.round(Number(amountOre) || 0));
  const rate = SE_RULES.momsRates.includes(Number(vatRatePct)) ? Number(vatRatePct) : 25;

  if (rate === 0) {
    return {
      ratePct: 0,
      direction: direction === 'inkl' ? 'inkl' : 'excl',
      netOre: cleanAmount,
      vatOre: 0,
      grossOre: cleanAmount
    };
  }

  if (direction === 'inkl') {
    const grossOre = cleanAmount;
    const netOre = Math.round((grossOre * 100) / (100 + rate));
    const vatOre = grossOre - netOre;
    return { ratePct: rate, direction: 'inkl', netOre, vatOre, grossOre };
  }

  const netOre = cleanAmount;
  const vatOre = Math.round((netOre * rate) / 100);
  const grossOre = netOre + vatOre;
  return { ratePct: rate, direction: 'excl', netOre, vatOre, grossOre };
}

function estimateGrundavdragOre(incomeAfterSchablonOre) {
  const x = Math.max(0, Math.round(incomeAfterSchablonOre));
  if (x <= 0) return 0;
  if (x <= 2480000) return Math.min(x, 2480000);
  if (x <= 5820000) return 2480000;
  if (x <= 15900000) {
    const extra = Math.round((x - 5820000) * 0.2);
    return Math.min(SE_RULES.grundavdragMaxOre, 2480000 + extra);
  }
  if (x <= 18300000) return SE_RULES.grundavdragMaxOre;
  if (x <= 45500000) {
    const reduction = Math.round((x - 18300000) * 0.1);
    return Math.max(SE_RULES.grundavdragMinOre, SE_RULES.grundavdragMaxOre - reduction);
  }
  return SE_RULES.grundavdragMinOre;
}

function calculateEnskildFirma(input = {}) {
  const mode = input.mode === 'annual' ? 'annual' : 'single';
  const vatRate = SE_RULES.momsRates.includes(Number(input.vatRate)) ? Number(input.vatRate) : 25;
  const direction = input.direction === 'inkl' ? 'inkl' : 'excl';
  const amountOre = Math.max(0, Math.round(Number(input.amountOre) || 0));
  const expensesOre = Math.max(0, Math.round(Number(input.expensesOre) || 0));
  const reducedEgen = Boolean(input.reducedEgen);
  const applyGrundavdrag = mode === 'annual' && Boolean(input.applyGrundavdrag);
  const municipalPct = Math.min(40, Math.max(20, Number(input.municipalPct) || 32));
  const municipalBp = Math.round(municipalPct * 100);

  const moms = splitMoms(amountOre, vatRate, direction);
  const egenRateBp = reducedEgen ? SE_RULES.egenavgifterReducedBp : SE_RULES.egenavgifterFullBp;
  const schablonPct = reducedEgen ? SE_RULES.schablonReducedPct : SE_RULES.schablonFullPct;

  const profitRawOre = moms.netOre - expensesOre;
  const profitBeforeSchablonOre = Math.max(0, profitRawOre);
  const schablonOre = Math.round((profitBeforeSchablonOre * schablonPct) / 100);
  const profitAfterSchablonOre = profitBeforeSchablonOre - schablonOre;
  const egenavgifterOre = Math.round((profitAfterSchablonOre * egenRateBp) / 10000);

  const grundavdragOre = applyGrundavdrag ? estimateGrundavdragOre(profitAfterSchablonOre) : 0;
  const taxableIncomeOre = Math.max(0, profitAfterSchablonOre - grundavdragOre);
  const municipalTaxOre = Math.round((taxableIncomeOre * municipalBp) / 10000);

  const stateTaxBaseOre = mode === 'annual'
    ? Math.max(0, taxableIncomeOre - SE_RULES.statligSkiktgrans2026Ore)
    : 0;
  const stateTaxOre = Math.round((stateTaxBaseOre * SE_RULES.statligRatePct) / 100);

  const incomeTaxOre = municipalTaxOre + stateTaxOre;
  const totalTaxReserveOre = egenavgifterOre + incomeTaxOre;
  const totalSkatteverketOre = moms.vatOre + totalTaxReserveOre;
  // Exact conservation: moms.vatOre + expensesOre + totalTaxReserveOre + netKeptOre === moms.grossOre
  const netKeptOre = moms.grossOre - totalSkatteverketOre - expensesOre;

  const effectiveReserveBp = profitBeforeSchablonOre > 0
    ? Math.round((totalTaxReserveOre * 10000) / profitBeforeSchablonOre)
    : 0;

  const momsRatioPct = Math.min(200, Math.round((moms.netOre * 100) / SE_RULES.momsThresholdOre));
  const exceedsMomsThreshold = moms.netOre > SE_RULES.momsThresholdOre;
  const stateTaxRatioPct = Math.min(200, Math.round((taxableIncomeOre * 100) / SE_RULES.statligSkiktgrans2026Ore));
  const exceedsStateTax = taxableIncomeOre > SE_RULES.statligSkiktgrans2026Ore;

  return {
    mode,
    vatRate,
    direction,
    netOre: moms.netOre,
    vatOre: moms.vatOre,
    grossOre: moms.grossOre,
    expensesOre,
    profitRawOre,
    profitBeforeSchablonOre,
    schablonPct,
    schablonOre,
    profitAfterSchablonOre,
    egenRateBp,
    egenavgifterOre,
    applyGrundavdrag,
    grundavdragOre,
    taxableIncomeOre,
    municipalBp,
    municipalTaxOre,
    stateTaxBaseOre,
    stateTaxOre,
    incomeTaxOre,
    totalTaxReserveOre,
    totalSkatteverketOre,
    netKeptOre,
    effectiveReserveBp,
    momsThresholdOre: SE_RULES.momsThresholdOre,
    momsRatioPct,
    exceedsMomsThreshold,
    stateTaxThresholdOre: SE_RULES.statligSkiktgrans2026Ore,
    stateTaxRatioPct,
    exceedsStateTax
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
