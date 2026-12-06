#!/usr/bin/env node
'use strict';
/*
 * OpenOS Bench evaluator agent - click path v2 (DOM-state oracles; instrument audit 2026-12-06).
 * Implements docs/EVALUATOR.md: walks docs/DEMO.md steps generically against
 * ANY run's URL, no per-app selectors, and grades the 100-pt rubric axes
 * deterministically from observable signals. Vision tier is separate.
 *   node clickpath-v2.js <url> <out-dir> [--viewport 1600x1000]
 */
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const url = process.argv[2] || 'http://localhost:3000/';
const out = process.argv[3] || '/tmp/clickpath';
const [vw, vh] = ((process.argv.find(a => a.startsWith('--viewport')) || '--viewport=1600x1000').split('=')[1]).split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const report = { url, when: new Date().toISOString(), steps: {}, axes: {}, screenshots: [] };
const shot = async (page, name) => { const p = path.join(out, name); await page.screenshot({ path: p }); report.screenshots.push(name); return p; };
const diff = (a, b) => md5(a) !== md5(b);
const w = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium-browser', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();

  // ---- v2 DOM oracles (generic, no per-build selectors) ----
  const winCount = () => page.evaluate(() => {
    const r = e => e.getBoundingClientRect();
    return Array.from(document.querySelectorAll('body *')).filter(e => {
      const cs = getComputedStyle(e);
      if (cs.position !== 'absolute' && cs.position !== 'fixed') return false;
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return false;
      const b = r(e);
      if (b.width < innerWidth * 0.18 || b.width > innerWidth * 0.95) return false;
      if (b.height < innerHeight * 0.15 || b.height > innerHeight * 0.92) return false;
      if (b.top < 4 || b.bottom > innerHeight + 4) return false;
      return Array.from(e.children).some(c => { const cb = r(c); return cb.width > b.width * 0.5 && cb.top < b.top + 44 && cb.height < 48 && cb.height > 8; });
    }).length;
  });
  const overlayState = () => page.evaluate(() => {
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > innerWidth * 0.2 && r.height > 20 && getComputedStyle(e).visibility !== 'hidden'; };
    const ov = Array.from(document.querySelectorAll('[id*=spot], [class*=spot], [role=dialog], [class*=overlay], [id*=search], [class*=search]')).filter(vis)[0] || null;
    if (!ov) return { open: false, results: 0 };
    const items = ov.querySelectorAll('[class*=result], [class*=item], [role=option], li, [class*=hit]').length;
    return { open: true, results: items };
  });
  const menuSeen = (x, y) => page.evaluate(([cx, cy]) => {
    const r = e => e.getBoundingClientRect();
    return Array.from(document.querySelectorAll('body *')).some(e => {
      const cs = getComputedStyle(e);
      if (cs.position !== 'absolute' && cs.position !== 'fixed') return false;
      const b = r(e);
      if (b.width < 90 || b.width > 420 || b.height < 40 || b.height > 520) return false;
      if (b.left > cx + 8 || b.top > cy + 8 || b.right < cx - 60 || b.bottom < cy - 60) return false;
      const kids = Array.from(e.children).filter(c => { const kb = r(c); return kb.width > 40 && kb.height >= 14 && kb.height < 60; });
      return kids.length >= 2;
    });
  }, [x, y]);
  const launchpadSeen = () => page.evaluate(() => {
    const r = e => e.getBoundingClientRect();
    return Array.from(document.querySelectorAll('body *')).some(e => {
      const cs = getComputedStyle(e);
      if (cs.position !== 'absolute' && cs.position !== 'fixed') return false;
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.5) return false;
      const b = r(e);
      if (b.width < innerWidth * 0.8 || b.height < innerHeight * 0.7) return false;
      const icons = Array.from(e.querySelectorAll('*')).filter(i => { const ib = r(i); return ib.width >= 24 && ib.width <= 120 && ib.height >= 24 && ib.height <= 120; }).length;
      return icons >= 9;
    });
  });

  await page.setViewport({ width: vw, height: vh });
  const t0 = Date.now();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message).slice(0, 120)));
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {});
  await w(4000);
  const bootMs = Date.now() - t0;
  const s1 = await shot(page, 'step01-boot.png');
  const dom = await page.evaluate(() => document.querySelectorAll('body *').length);
  const geo = await page.evaluate(() => {
    const r = e => e.getBoundingClientRect();
    const all = Array.from(document.querySelectorAll('body *'));
    const top = all.filter(e => r(e).top < 5 && r(e).width > innerWidth * 0.4).length;
    const bot = all.filter(e => Math.abs(r(e).bottom - innerHeight) < 100 && r(e).width > innerWidth * 0.25 && r(e).height < 110).length;
    const icons = all.filter(e => r(e).width < 96 && r(e).width > 24 && r(e).height < 96 && r(e).height > 24).length;
    return { top, bot, icons };
  });
  report.steps['1-first-sight'] = { dom, bootMs, shellTop: geo.top > 0, shellBottom: geo.bot > 0, iconCount: geo.icons };

  // 2: open an app from dock geometry (v2: window-count oracle)
  const wins0 = await winCount();
  await page.mouse.click(Math.round(vw * 0.5), vh - 40); await w(1800);
  const s2 = await shot(page, 'step02-app-open.png');
  const wins1 = await winCount();
  report.steps['2-app-open'] = { frameChanged: diff(s1, s2), winsBefore: wins0, winsAfter: wins1, windowAppeared: wins1 > wins0 };

  // 3: drag (assume window centered after open)
  const before = await page.evaluate(() => { const w = document.querySelector('[style*="left"], [class*=window]'); return w ? w.getBoundingClientRect().left : null; });
  await page.mouse.move(vw / 2, vh / 2 - 160); await page.mouse.down(); await page.mouse.move(vw / 2 + 180, vh / 2 - 80, { steps: 12 }); await page.mouse.up();
  await w(900);
  const after = await page.evaluate(() => { const w = document.querySelector('[style*="left"], [class*=window]'); return w ? w.getBoundingClientRect().left : null; });
  const s3 = await shot(page, 'step03-after-drag.png');
  report.steps['3-drag'] = { measurable: before !== null, moved: before !== null ? Math.abs((after || before) - before) > 20 : report.steps['2-app-open'].frameChanged };

  // 4: spotlight attempt (both chords) + DOM-aware typing (instrument v2)
  await page.keyboard.down('Control'); await page.keyboard.press('Space'); await page.keyboard.up('Control');
  await page.keyboard.down('Meta'); await page.keyboard.press('Space'); await page.keyboard.up('Meta');
  await w(700);
  const spotDom = await page.evaluate(() => {
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 8; };
    const ov = Array.from(document.querySelectorAll('[id*=spot], [class*=spot], [role=dialog]')).filter(vis)[0] || null;
    const input = ov ? ov.querySelector('input, textarea, [contenteditable]') : null;
    if (input && document.activeElement !== input) input.focus(); // user-equivalent: the field is visible, click/focus is fair
    return { overlay: !!ov, focusedSearch: document.activeElement === input };
  });
  // type char-by-char so the app's own search-input handler fires (page.keyboard.type can miss custom listeners)
  if (!spotDom.focusedSearch) {
    // v2: fair user-equivalent retry - click the visible overlay's search field region
    await page.mouse.click(Math.round(vw / 2), Math.round(vh * 0.3)); await w(500);
    spotDom.focusedSearch = await page.evaluate(() => {
      const a = document.activeElement;
      return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
    });
  }
  if (spotDom.focusedSearch) {
    await page.evaluate(() => {
      const inp = document.activeElement;
      if (inp && 'value' in inp) { inp.value = ''; }
    });
    for (const ch of 'not') { await page.keyboard.type(ch, { delay: 90 }); }
  } else {
    await page.keyboard.type('not', { delay: 70 });
  }
  const ovState = await overlayState();
  const s4 = await shot(page, 'step04-spotlight.png');
  report.steps['5-spotlight'] = { frameChanged: diff(s3, s4), domOverlay: spotDom.overlay, focusedSearch: spotDom.focusedSearch, overlayOpen: ovState.open, resultsAfterType: ovState.results };

  // 5: launch via Enter (ArrowDown first - many Spotlight UIs require explicit result selection)
  await page.keyboard.press('ArrowDown'); await w(400);
  await page.keyboard.press('Enter'); await w(1500);
  const s5 = await shot(page, 'step05-launched.png');
  const ovAfter = await overlayState();
  const wins2 = await winCount();
  report.steps['6-spotlight-launch'] = { frameChanged: diff(s4, s5), overlayClosed: !ovAfter.open, windowDelta: wins2 - wins1, launched: !ovAfter.open && wins2 > wins1 };
  await page.keyboard.press('Escape');

  // 6: launchpad via F4
  await page.keyboard.press('F4'); await w(1200);
  const s6 = await shot(page, 'step06-launchpad.png');
  const lp = await launchpadSeen();
  report.steps['4-launchpad'] = { frameChanged: diff(s5, s6), gridSeen: lp };
  await page.keyboard.press('Escape');

  // 7: context menu on desktop
  const ctxX = Math.round(vw * 0.25), ctxY = Math.round(vh * 0.3);
  await page.mouse.click(ctxX, ctxY, { button: 'right' }); await w(800);
  const s7 = await shot(page, 'step07-context-menu.png');
  const menu = await menuSeen(ctxX, ctxY);
  report.steps['7-context-menu'] = { frameChanged: diff(s6, s7), menuSeen: menu };
  await page.keyboard.press('Escape');

  // 8: persistence (instrument v2) - find an app with a content editor (Notes-like),
  // type a mark, reload, check it survived. Center-dock hits search apps (Finder/Mail);
  // this probe iterates dock slots and only targets textarea/contenteditable, never search inputs.
  let typed = false, typedFrac = null, typedXY = null;
  const iconXY = await page.evaluate(() => {
    // generic: every icon-sized clickable living in the bottom shell strip, left to right
    const r = e => e.getBoundingClientRect();
    return Array.from(document.querySelectorAll('body *'))
      .filter(e => { const b = r(e); return b.width >= 24 && b.width <= 96 && b.height >= 24 && b.height <= 96 && Math.abs(b.bottom - innerHeight) < 110 && b.top > innerHeight * 0.8 && e.closest('[id*=dock],[class*=dock]'); })
      .map(e => { const b = r(e); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })
      .filter((p, i, a) => a.findIndex(q => q.x === p.x && q.y === p.y) === i);
  });
  for (const { x, y } of iconXY) {
    if (typed) break;
    await page.keyboard.press('Escape'); await w(300);
    await page.mouse.click(x, y); await w(1600);
    typedXY = [x, y];
    typed = await page.evaluate(() => {
      const MARK = 'BENCH-PERSIST-7x9k';
      const vis = x => { const r = x.getBoundingClientRect(); return r.width > 40 && r.height > 20 && getComputedStyle(x).visibility !== 'hidden'; };
      const t = Array.from(document.querySelectorAll('textarea, [contenteditable="true"]'))
        .filter(e => !e.closest('[id*=spot],[class*=spot]') && vis(e))[0];
      if (!t) return false;
      t.focus();
      if ('value' in t && t.tagName === 'TEXTAREA') { t.value = MARK; } else { t.textContent = MARK; }
      t.dispatchEvent(new Event('input', { bubbles: true }));
      t.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    });
  }
  await w(1200);
  await page.reload({ waitUntil: 'networkidle2' }); await w(3500);
  if (typed) { await page.mouse.click(typedXY[0], typedXY[1]); await w(1600); }
  const survived = await page.evaluate(() => {
    const hay = Array.from(document.querySelectorAll('textarea, input, [contenteditable], [class*=note], [id*=note], .window, [class*=window]'))
      .map(e => (e.value || '') + ' ' + (e.textContent || ''));
    return hay.some(v => v.includes('BENCH-PERSIST-7x9k'));
  });
  const s8 = await shot(page, 'step08-after-reload.png');
  report.steps['8-persistence'] = { typed, survived };

  // 9: reload timing + error count
  report.steps['9-performance'] = { bootMs, pageErrors: errors.length, sampleShotBytes: fs.statSync(s1).size };

  // ---- rubric axes (deterministic, structural tier) ----
  const st = report.steps;
  const shellOK = st['1-first-sight'].shellTop && st['1-first-sight'].shellBottom;
  const visual = (shellOK ? 3 : 1) + (st['7-context-menu'].menuSeen ? 1 : 0) + (st['4-launchpad'].gridSeen ? 1 : 0);
  const apps = (st['2-app-open'].windowAppeared ? 3 : (st['2-app-open'].frameChanged ? 2 : 1)) + (st['3-drag'].moved ? 1 : 0) + (st['6-spotlight-launch'].launched ? 1 : 0);
  const perf = 3 + (st['9-performance'].pageErrors === 0 ? 1 : 0) + (st['8-persistence'].survived ? 1 : 0);
  const scale = v => Math.min(5, Math.max(1, v));
  report.axes = {
    'visual-fidelity-30': { score5: scale(visual), note: 'v2 DOM oracles: shell regions + context-menu node + launchpad grid; texture/blur/animation feel requires vision tier' },
    'app-functionality-30': { score5: scale(apps), note: 'v2 DOM oracles: window-count delta on dock click, drag rect movement, spotlight overlay-close + window delta' },
    'agent-vps-apps-25': { score5: 0, note: 'not measurable structurally - vision tier / operator' },
    'performance-persistence-15': { score5: scale(perf), note: `boot ${bootMs}ms, errors ${errors.length}, typed-text survives reload: ${st['8-persistence'].survived}` },
  };
  // provisional /100: weighted over the three measurable axes, scaled 5->full
  const meas = [['visual-fidelity-30', 30], ['app-functionality-30', 30], ['performance-persistence-15', 15]];
  let got = 0, poss = 0;
  for (const [k, weight] of meas) { got += report.axes[k].score5 / 5 * weight; poss += weight; }
  report.provisionalScore100 = { value: Math.round(100 * got / poss), basis: '75pt measurable axes x20/15 structural signal', excludes: 'agent/VPS apps 25 + full visual 15/30 - vision tier pending' };
  fs.writeFileSync(path.join(out, 'evaluator.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.axes, null, 1));
  console.log('PROVISIONAL /100:', report.provisionalScore100.value, '->', path.join(out, 'evaluator.json'));
  await browser.close();
})().catch(e => { report.fatal = e.message; fs.writeFileSync(path.join(out, 'evaluator.json'), JSON.stringify(report, null, 2)); console.error('FATAL', e.message); });
