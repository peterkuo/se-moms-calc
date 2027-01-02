'use strict';

const el = id => document.getElementById(id);
const storageKey = 'se-moms-calc.language';
const stateKey = 'se-moms-calc.state';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
let toastTimer = 0;

function showToast(message, durationMs = 1800) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = String(message ?? '');
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

const DEFAULT_STATE = Object.freeze({
  mode: 'single',
  direction: 'excl',
  vatRate: 25,
  amountStr: '50 000',
  expensesStr: '0',
  municipalPct: 32,
  reducedEgen: false,
  applyGrundavdrag: false,
  activeTab: 'calc'
});

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ...DEFAULT_STATE };
    return {
      mode: parsed.mode === 'annual' ? 'annual' : 'single',
      direction: parsed.direction === 'inkl' ? 'inkl' : 'excl',
      vatRate: SE_RULES.momsRates.includes(Number(parsed.vatRate)) ? Number(parsed.vatRate) : 25,
      amountStr: typeof parsed.amountStr === 'string' ? parsed.amountStr : DEFAULT_STATE.amountStr,
      expensesStr: typeof parsed.expensesStr === 'string' ? parsed.expensesStr : DEFAULT_STATE.expensesStr,
      municipalPct: Math.min(35, Math.max(29, Number(parsed.municipalPct) || 32)),
      reducedEgen: Boolean(parsed.reducedEgen),
      applyGrundavdrag: Boolean(parsed.applyGrundavdrag),
      activeTab: parsed.activeTab === 'summary' ? 'summary' : 'calc'
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify(state));
  } catch {}
}

let state = loadState();
let undoSnapshot = null;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function currentStrings() {
  return messages[currentLang()] || messages.en;
}

function translate() {
  const code = currentLang();
  const t = currentStrings();
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  el('expensesInput').setAttribute('placeholder', t.expensesPlaceholder || '0');
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'se-moms-calc', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();
document.addEventListener('keydown', e => {
  if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey || dialog.open) return;
  const tag = (document.activeElement?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  e.preventDefault();
  dialog.showModal();
});

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = currentStrings();
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function updateLawBanner() {
  const banner = el('lawReviewBanner');
  if (banner) {
    banner.hidden = !isLawReviewDue(new Date(), LAW_META);
  }
}

function setActiveTab(tab) {
  state.activeTab = tab === 'summary' ? 'summary' : 'calc';
  const isCalc = state.activeTab === 'calc';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabSummary').setAttribute('aria-selected', String(!isCalc));
  el('panelInput').classList.toggle('is-active', isCalc);
  el('panelResult').classList.toggle('is-active', !isCalc);
  saveState();
}

const RATE_BUTTONS = [
  [25, 'rate25'],
  [12, 'rate12'],
  [6, 'rate6'],
  [0, 'rate0']
];

function syncControlsFromState() {
  el('modeSingle').setAttribute('aria-pressed', String(state.mode === 'single'));
  el('modeAnnual').setAttribute('aria-pressed', String(state.mode === 'annual'));
  el('dirExcl').setAttribute('aria-pressed', String(state.direction === 'excl'));
  el('dirInkl').setAttribute('aria-pressed', String(state.direction === 'inkl'));
  for (const [rate, id] of RATE_BUTTONS) {
    const btn = el(id);
    if (btn) btn.setAttribute('aria-pressed', String(state.vatRate === rate));
  }
  if (el('amountInput').value !== state.amountStr) el('amountInput').value = state.amountStr;
  if (el('expensesInput').value !== state.expensesStr) el('expensesInput').value = state.expensesStr;
  el('municipalSelect').value = String(state.municipalPct);
  el('egenReducedToggle').checked = state.reducedEgen;
  el('grundavdragToggle').checked = state.applyGrundavdrag;
  el('grundavdragToggle').disabled = state.mode !== 'annual';
  el('undoBtn').disabled = !undoSnapshot;
  setActiveTab(state.activeTab);
}

function formatPercent(bp, lang) {
  const pct = (bp / 100).toFixed(2).replace(/\.00$/, '');
  return lang === 'en' ? `${pct}%` : `${pct.replace('.', ',')} %`;
}

function render() {
  const lang = currentLang();
  const t = currentStrings();
  updateLawBanner();

  el('amountLabel').textContent = state.direction === 'inkl' ? t.amountLabelInkl : t.amountLabelExcl;
  el('amountHint').textContent = state.mode === 'annual' ? t.amountHintAnnual : t.amountHintSingle;

  const amountOre = parseSekToOre(state.amountStr);
  const expensesOre = parseSekToOre(state.expensesStr);
  const invalid = amountOre === null || expensesOre === null;
  for (const [id, ore] of [['amountInput', amountOre], ['expensesInput', expensesOre]]) {
    const input = el(id);
    input.setAttribute('aria-invalid', String(ore === null));
    const hint = el(id + 'Error');
    hint.hidden = ore !== null;
    hint.textContent = t.amountError;
  }
  el('copySummaryBtn').disabled = el('printBtn').disabled = invalid;
  if (invalid) {
    for (const id of ['mqVat','mqReserve','mqNet','heroGrossVal','heroSkattVal','reservePctPill']) {
      el(id).textContent = '—';
    }
    for (const node of document.querySelectorAll('#panelResult [id^="val"]')) node.textContent = '—';
    el('heroNetOutput').textContent = t.paused;
    el('lossBanner').hidden = el('annualMeters').hidden = true;
    return;
  }
  const res = calculateEnskildFirma({
    mode: state.mode,
    vatRate: state.vatRate,
    direction: state.direction,
    amountOre,
    expensesOre,
    municipalPct: state.municipalPct,
    reducedEgen: state.reducedEgen,
    applyGrundavdrag: state.applyGrundavdrag
  });

  // Mobile quick summary bar
  el('mqVat').textContent = formatCompactOre(res.vatOre, lang);
  el('mqReserve').textContent = formatCompactOre(res.totalTaxReserveOre, lang);
  el('mqNet').textContent = formatCompactOre(res.netKeptOre, lang);

  // Hero card
  el('heroNetOutput').textContent = formatOre(res.netKeptOre, lang, true);
  el('heroGrossVal').textContent = formatOre(res.grossOre, lang, true);
  el('heroSkattVal').textContent = formatOre(res.totalSkatteverketOre, lang, true);
  el('reservePctPill').textContent = `${formatPercent(res.effectiveReserveBp, lang)} ${t.heroReservePct}`;

  // Moms card
  el('valExclMoms').textContent = formatOre(res.netOre, lang, true);
  el('labelMomsRow').textContent = `${t.rowMoms} (${res.vatRate}%)`;
  el('valMoms').textContent = formatOre(res.vatOre, lang, true);
  el('valInklMoms').textContent = formatOre(res.grossOre, lang, true);

  // Enskild Firma card
  el('lossBanner').hidden = res.profitRawOre >= 0;
  el('valExpenses').textContent = formatOre(res.expensesOre, lang, true);
  el('valProfitPre').textContent = formatOre(res.profitBeforeSchablonOre, lang, true);
  el('labelSchablonRow').textContent = `${t.rowSchablon} (${res.schablonPct}%)`;
  el('valSchablon').textContent = res.schablonOre > 0 ? `−${formatOre(res.schablonOre, lang, true)}` : formatOre(0, lang, true);
  el('valProfitAfter').textContent = formatOre(res.profitAfterSchablonOre, lang, true);
  el('labelEgenRow').textContent = `${t.rowEgenavgifter} (${formatPercent(res.egenRateBp, lang)})`;
  el('valEgen').textContent = formatOre(res.egenavgifterOre, lang, true);

  el('rowGrundavdragWrap').hidden = !(res.mode === 'annual' && res.applyGrundavdrag);
  el('valGrundavdrag').textContent = res.grundavdragOre > 0 ? `−${formatOre(res.grundavdragOre, lang, true)}` : formatOre(0, lang, true);

  el('labelMunicipalRow').textContent = `${t.rowMunicipal} (${state.municipalPct}%)`;
  el('valMunicipal').textContent = formatOre(res.municipalTaxOre, lang, true);

  el('rowStateTaxWrap').hidden = !(res.mode === 'annual' && res.stateTaxOre > 0);
  el('valStateTax').textContent = formatOre(res.stateTaxOre, lang, true);

  el('valTotalReserve').textContent = formatOre(res.totalTaxReserveOre, lang, true);
  el('valTotalSkatt').textContent = formatOre(res.totalSkatteverketOre, lang, true);
  el('valNetKept').textContent = formatOre(res.netKeptOre, lang, true);

  // Annual threshold meters
  const metersWrap = el('annualMeters');
  metersWrap.hidden = res.mode !== 'annual';
  if (res.mode === 'annual') {
    el('momsMeterVal').textContent = `${res.momsRatioPct}%`;
    const momsBar = el('momsMeterBar');
    momsBar.style.width = `${Math.min(100, res.momsRatioPct)}%`;
    momsBar.className = 'meter-fill ' + (res.exceedsMomsThreshold ? 'is-warn' : 'is-ok');
    el('momsMeterStatus').textContent = res.exceedsMomsThreshold ? t.momsMeterOver : t.momsMeterUnder;

    el('stateMeterVal').textContent = `${res.stateTaxRatioPct}%`;
    const stateBar = el('stateMeterBar');
    stateBar.style.width = `${Math.min(100, res.stateTaxRatioPct)}%`;
    stateBar.className = 'meter-fill ' + (res.exceedsStateTax ? 'is-warn' : 'is-ok');
    el('stateMeterStatus').textContent = res.exceedsStateTax ? t.stateMeterOver : t.stateMeterUnder;
  }

  el('printMeta').textContent = `${LAW_META.authority} ${LAW_META.taxYear} · ${res.mode === 'annual' ? t.modeAnnual : t.modeSingle} · ${RELEASE}`;
}

function buildSummaryText() {
  const lang = currentLang();
  const t = currentStrings();
  const amountOre = parseSekToOre(state.amountStr);
  const expensesOre = parseSekToOre(state.expensesStr);
  const res = calculateEnskildFirma({
    mode: state.mode,
    vatRate: state.vatRate,
    direction: state.direction,
    amountOre,
    expensesOre,
    municipalPct: state.municipalPct,
    reducedEgen: state.reducedEgen,
    applyGrundavdrag: state.applyGrundavdrag
  });

  const lines = [
    `${t.appTitle} (${LAW_META.authority} ${LAW_META.taxYear})`,
    `${t.rowExclMoms}: ${formatOre(res.netOre, lang, true)}`,
    `${t.rowMoms} (${res.vatRate}%): ${formatOre(res.vatOre, lang, true)}`,
    `${t.rowInklMoms}: ${formatOre(res.grossOre, lang, true)}`,
    `${t.rowExpenses}: ${formatOre(res.expensesOre, lang, true)}`,
    `${t.rowProfitPre}: ${formatOre(res.profitBeforeSchablonOre, lang, true)}`,
    `${t.rowSchablon} (${res.schablonPct}%): −${formatOre(res.schablonOre, lang, true)}`,
    `${t.rowProfitAfter}: ${formatOre(res.profitAfterSchablonOre, lang, true)}`,
    `${t.rowEgenavgifter} (${formatPercent(res.egenRateBp, lang)}): ${formatOre(res.egenavgifterOre, lang, true)}`
  ];
  if (res.mode === 'annual' && res.applyGrundavdrag) {
    lines.push(`${t.rowGrundavdrag}: −${formatOre(res.grundavdragOre, lang, true)}`);
  }
  lines.push(`${t.rowMunicipal} (${state.municipalPct}%): ${formatOre(res.municipalTaxOre, lang, true)}`);
  if (res.stateTaxOre > 0) lines.push(`${t.rowStateTax}: ${formatOre(res.stateTaxOre, lang, true)}`);
  lines.push(
    `${t.rowTotalReserve}: ${formatOre(res.totalTaxReserveOre, lang, true)}`,
    `${t.rowTotalSkatt}: ${formatOre(res.totalSkatteverketOre, lang, true)}`,
    `${t.rowNetKept}: ${formatOre(res.netKeptOre, lang, true)}`
  );
  return lines.join('\n');
}

function recordUndo() {
  undoSnapshot = { ...state };
  el('undoBtn').disabled = false;
}

el('tabCalc').onclick = () => setActiveTab('calc');
el('tabSummary').onclick = () => setActiveTab('summary');

el('modeSingle').onclick = () => {
  state.mode = 'single';
  syncControlsFromState();
  saveState();
  render();
};
el('modeAnnual').onclick = () => {
  state.mode = 'annual';
  syncControlsFromState();
  saveState();
  render();
};

el('dirExcl').onclick = () => {
  state.direction = 'excl';
  syncControlsFromState();
  saveState();
  render();
};
el('dirInkl').onclick = () => {
  state.direction = 'inkl';
  syncControlsFromState();
  saveState();
  render();
};

for (const [rate, id] of RATE_BUTTONS) {
  const btn = el(id);
  if (btn) {
    btn.onclick = () => {
      state.vatRate = rate;
      syncControlsFromState();
      saveState();
      render();
    };
  }
}

for (const id of ['preset10k', 'preset25k', 'preset50k', 'preset100k', 'preset500k']) {
  const btn = el(id);
  if (btn) {
    btn.onclick = () => {
      const val = Number(btn.dataset.preset) || 0;
      state.amountStr = String(val).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      el('amountInput').value = state.amountStr;
      saveState();
      render();
    };
  }
}

el('amountInput').oninput = () => {
  state.amountStr = el('amountInput').value;
  saveState();
  render();
};

el('expensesInput').oninput = () => {
  state.expensesStr = el('expensesInput').value;
  saveState();
  render();
};

el('municipalSelect').onchange = () => {
  state.municipalPct = Math.min(35, Math.max(29, Number(el('municipalSelect').value) || 32));
  saveState();
  render();
};

el('egenReducedToggle').onchange = () => {
  state.reducedEgen = el('egenReducedToggle').checked;
  saveState();
  render();
};

el('grundavdragToggle').onchange = () => {
  state.applyGrundavdrag = el('grundavdragToggle').checked;
  saveState();
  render();
};

el('loadSampleBtn').onclick = () => {
  recordUndo();
  state = {
    ...state,
    mode: 'annual',
    direction: 'excl',
    vatRate: 25,
    amountStr: '780 000',
    expensesStr: '65 000',
    municipalPct: 32,
    reducedEgen: false,
    applyGrundavdrag: true
  };
  syncControlsFromState();
  saveState();
  render();
  showToast(currentStrings().toastSample);
};

el('resetBtn').onclick = () => {
  recordUndo();
  state = {
    ...DEFAULT_STATE,
    amountStr: '0',
    expensesStr: '0',
    activeTab: state.activeTab
  };
  syncControlsFromState();
  saveState();
  render();
  showToast(currentStrings().toastReset, 2400);
};

el('undoBtn').onclick = () => {
  if (!undoSnapshot) return;
  state = { ...undoSnapshot };
  undoSnapshot = null;
  syncControlsFromState();
  saveState();
  render();
  showToast(currentStrings().toastUndo);
};

el('copySummaryBtn').onclick = async () => {
  const t = currentStrings();
  const text = buildSummaryText();
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t.toastCopied);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t.toastCopied : t.toastCopyFail);
  } catch {
    showToast(t.toastCopyFail);
  }
};

el('printBtn').onclick = () => {
  window.print();
};

if (typeof window !== 'undefined') {
  window.__seMomsHasWork = () => {
    const amountOre = parseSekToOre(state.amountStr);
    const expensesOre = parseSekToOre(state.expensesStr);
    return amountOre !== 5000000 || expensesOre !== 0;
  };
}

syncControlsFromState();
translate();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
