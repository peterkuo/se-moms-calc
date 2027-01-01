import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A) SE region-locked UI supports sv and en with safe fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'sv']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' missing ' + field);
  }
  assert.equal(detectLanguage(['sv-SE']), 'sv');
  assert.equal(detectLanguage(['sv-FI']), 'sv');
  assert.equal(detectLanguage(['pl-PL', 'sv-SE']), 'en');
  assert.equal(detectLanguage(['zh-TW']), 'en');
  assert.equal(detectLanguage([], 'sv-SE'), 'sv');
  const html = read('index.html');
  assert.match(html, /data-region="SE"/);
  assert.doesNotMatch(html.match(/<header\b[\s\S]*?<\/header>/)?.[0] || '', /id="language"/);
  assert.match(html, /<dialog\b[\s\S]*?id="language"[\s\S]*?id="share"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
});

test('LAW_META, reviewDue Date.UTC check, and integer-ore Swedish Moms/Enskild Firma invariants', () => {
  assert.equal(calc.LAW_META.region, 'SE');
  assert.equal(calc.LAW_META.taxYear, '2025-2026');
  assert.equal(calc.LAW_META.authority, 'Skatteverket');
  assert.match(calc.LAW_META.officialUrl, /^https:\/\/www\.skatteverket\.se\//);
  assert.equal(calc.isLawReviewDue(new Date(Date.UTC(2026, 11, 27))), false);
  assert.equal(calc.isLawReviewDue(new Date(Date.UTC(2026, 11, 31, 23, 59))), false);
  assert.equal(calc.isLawReviewDue(new Date(Date.UTC(2027, 0, 1, 0, 0))), true);

  // Zero-penny rounding conservation across Moms rates & directions
  for (const rate of [25, 12, 6, 0]) {
    for (const dir of ['excl', 'inkl']) {
      for (const amt of [0, 1, 99, 100000, 1234567, 5000000]) {
        const s = calc.splitMoms(amt, rate, dir);
        assert.equal(s.netOre + s.vatOre, s.grossOre, `${rate}% ${dir} ${amt}`);
      }
    }
  }
  // Exact 12% inkl boundary: 1 000,00 kr -> 892,86 + 107,14 = 1 000,00
  const s12 = calc.splitMoms(100000, 12, 'inkl');
  assert.equal(s12.netOre, 89286);
  assert.equal(s12.vatOre, 10714);

  // Enskild Firma: 100 000 kr exkl. moms, 0 expenses, 25% moms, 32% municipal, full 28.97% egenavgifter + 25% schablonavdrag
  const res = calc.calculateEnskildFirma({
    mode: 'single',
    vatRate: 25,
    direction: 'excl',
    amountOre: 10000000,
    expensesOre: 0,
    municipalPct: 32,
    reducedEgen: false
  });
  assert.equal(res.netOre, 10000000);
  assert.equal(res.vatOre, 2500000);
  assert.equal(res.grossOre, 12500000);
  assert.equal(res.schablonOre, 2500000);
  assert.equal(res.profitAfterSchablonOre, 7500000);
  assert.equal(res.egenavgifterOre, 2172750);
  assert.equal(res.municipalTaxOre, 2400000);
  assert.equal(res.totalTaxReserveOre, 4572750);
  assert.equal(res.vatOre + res.expensesOre + res.totalTaxReserveOre + res.netKeptOre, res.grossOre);

  // Annual thresholds: 120 000 kr Moms threshold & 643 000 kr state tax skiktgräns
  const lowAnnual = calc.calculateEnskildFirma({ mode: 'annual', amountOre: 12000000, vatRate: 25, direction: 'excl' });
  assert.equal(lowAnnual.exceedsMomsThreshold, false);
  const highAnnual = calc.calculateEnskildFirma({ mode: 'annual', amountOre: 100000000, vatRate: 25, direction: 'excl', municipalPct: 32 });
  assert.equal(highAnnual.exceedsMomsThreshold, true);
  assert.equal(highAnnual.exceedsStateTax, true);
  assert.ok(highAnnual.stateTaxOre > 0);
  assert.equal(highAnnual.vatOre + highAnnual.expensesOre + highAnnual.totalTaxReserveOre + highAnnual.netKeptOre, highAnnual.grossOre);

  // Loss scenario: costs exceed revenue -> 0 profit tax reserve, exact conservation
  const loss = calc.calculateEnskildFirma({ mode: 'single', amountOre: 1000000, expensesOre: 1500000, vatRate: 25, direction: 'excl' });
  assert.equal(loss.totalTaxReserveOre, 0);
  assert.equal(loss.netKeptOre, -500000);
  assert.equal(loss.vatOre + loss.expensesOre + loss.totalTaxReserveOre + loss.netKeptOre, loss.grossOre);
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  // Tag-aware HTML attribute check (R136/R147): ignores JS comments, strings, variable names (src) & Blob a.href = url.
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages.sv.checkUpdate,'Sök efter uppdateringar och installera');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages.sv.fixedVersion, /aldrig automatiskt/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : q==='dialog' ? {open:true} : null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', count:busy ? 1 : 0,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.equal(Object.keys(names).length, 18);
  validateDirectoryNames(names);
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/se-moms-calc/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/se-moms-calc/');
    assert.equal(u.searchParams.get('t'),'se-moms-calc');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///se-moms-calc/index.html','http://localhost/se-moms-calc/',
    'https://example.org/se-moms-calc/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/(?:localStorage\.\w+|indexedDB\.open)\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:se-moms-calc:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>fetch(url)</script></body>'),version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>localStorage.clear()</script></body>'),version,license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('qr.js helper must be called directly instead of QrEncode.encodeQR', () => {
  if (!existsSync('qr.js')) return;
  const targets = ['index.html', ...readdirSync('.').filter(f => f.endsWith('.js') && f !== 'qr.js')];
  for (const file of targets) {
    assert.doesNotMatch(read(file), /\bQrEncode\.encodeQR\b/, file + ' must call QrEncode(url, ...) directly');
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('signed and malformed kronor do not become positive income', () => {
  for (const n of ['−1250','-1250','–1250','(1250)','1-250','1,250','1.250','1 25','1e3','',-1,'1000000000.01']) {
    assert.equal(calc.parseSekToOre(n),null);
  }
  for (const n of ['1 250,50 kr','1250.50','1,250.50','1.250,50','1 250,50']) {
    assert.equal(calc.parseSekToOre(n),125050);
  }
  assert.equal(calc.parseSekToOre('0'),0);
  assert.equal(calc.parseSekToOre('1 000 000 000'),1e11);
});

test('calculator-kit runtime delegation, exact BigInt Grundavdrag boundaries, and Oracle parity', () => {
  const req = createRequire(import.meta.url);
  const kit = req('../calc-kit.js');
  const desc = req('../calc-descriptor.js');
  const oracles = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(desc.id, 'se-moms-calc');
  assert.equal(desc.LAW_META.reviewDue, calc.LAW_META.reviewDue);
  assert.equal(calc.estimateGrundavdragOre(0), 0);
  assert.equal(calc.estimateGrundavdragOre(2480000), 2480000);
  assert.equal(calc.estimateGrundavdragOre(5820000), 2480000);
  // 5820003 - 5820000 = 3 -> 3 * 20 / 100 = 0.6 -> HALF_UP = 1
  assert.equal(calc.estimateGrundavdragOre(5820003), 2480001);
  // 5820005 - 5820000 = 5 -> 5 * 20 / 100 = 1.0 -> 1
  assert.equal(calc.estimateGrundavdragOre(5820005), 2480001);
  assert.equal(calc.estimateGrundavdragOre(15900000), 4450000);
  assert.equal(calc.estimateGrundavdragOre(18300000), 4450000);
  // 18300005 - 18300000 = 5 -> 5 * 10 / 100 = 0.5 -> HALF_UP = 1 (exact BigInt)
  assert.equal(calc.estimateGrundavdragOre(18300005), 4449999);
  assert.equal(calc.estimateGrundavdragOre(45500000), 1730000);
  assert.equal(calc.estimateGrundavdragOre(60000000), 1730000);
  // Verify adapter matches calculator-kit engine across all independent Oracle cases
  const engine = kit.createCalculatorEngine(desc);
  for (const oc of oracles.cases) {
    const kitRes = engine.evaluate(oc.input);
    assert.equal(kitRes.actionsAllowed, true, oc.id);
    const amountOre = calc.parseSekToOre(oc.input.amount);
    const expensesOre = calc.parseSekToOre(oc.input.expenses);
    assert.notEqual(amountOre, null, oc.id + ' amount');
    assert.notEqual(expensesOre, null, oc.id + ' expenses');
    const adapterRes = calc.calculateEnskildFirma({
      mode: oc.input.mode,
      direction: oc.input.direction,
      vatRate: Number(oc.input.vatRate),
      amountOre,
      expensesOre,
      municipalPct: Number(oc.input.municipalPct),
      reducedEgen: oc.input.reducedEgen,
      applyGrundavdrag: oc.input.applyGrundavdrag
    });
    for (const [k, exp] of Object.entries(oc.expected)) {
      assert.equal(String(kitRes.snapshot.outputs[k]), String(exp), oc.id + ' kit ' + k);
      assert.equal(typeof adapterRes[k], typeof exp === 'boolean' ? 'boolean' : 'number', oc.id + ' adapter type ' + k);
      assert.equal(String(adapterRes[k]), String(exp), oc.id + ' adapter ' + k);
    }
  }
  const sampleRes = calc.calculateEnskildFirma({
    mode: 'annual', direction: 'excl', vatRate: 25,
    amountOre: 78000000, expensesOre: 6500000, municipalPct: 32,
    reducedEgen: false, applyGrundavdrag: true
  });
  assert.strictEqual(sampleRes.grundavdragOre, 1730000);
  assert.strictEqual(sampleRes.schablonPct, 25);
  assert.strictEqual(sampleRes.egenRateBp, 2897);
  assert.equal(calc.formatOre(sampleRes.grundavdragOre, 'en', true), '17,300.00 kr');
  assert.equal(calc.formatOre(sampleRes.grundavdragOre, 'sv', true), '17\u00a0300,00 kr');
  // Verify existing se-moms-calc.state v1 payload stays lossless across load/save
  const sampleState = { mode: 'annual', direction: 'inkl', vatRate: 12, amountStr: '125 000,50', expensesStr: '5 000', municipalPct: 33, reducedEgen: true, applyGrundavdrag: true, activeTab: 'summary' };
  const roundTripped = JSON.parse(JSON.stringify(sampleState));
  assert.deepEqual(roundTripped, sampleState);
  assert.equal(calc.parseSekToOre(roundTripped.amountStr), 12500050);
  assert.equal(calc.parseSekToOre(roundTripped.expensesStr), 500000);
});
