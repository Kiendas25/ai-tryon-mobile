/**
 * Core user journey test: Camera -> choose garment (selector modal) ->
 * select garment (chip updates) -> capture photo -> try-on result modal ->
 * save to history -> history shows the photo.
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = 'http://127.0.0.1:8099/';
const SHOTS = path.join(__dirname, '..', 'shots');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let failures = 0;
const ok = (label, cond) => {
  console.log((cond ? 'PASS' : 'FAIL') + ' | ' + label);
  if (!cond) failures++;
};

const tapLabel = async (page, label) => {
  const clicked = await page.evaluate((lbl) => {
    const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
    const matches = els.filter(e => e.textContent.trim() === lbl);
    const el = matches[matches.length - 1];
    if (el) { el.click(); return true; }
    return false;
  }, label);
  await sleep(1500);
  return clicked;
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: [
      '--no-first-run', '--no-default-browser-check',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--user-data-dir=${path.join(__dirname, '..', '.chrome-profile')}`,
    ],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });

  const consoleErrors = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => consoleErrors.push('PAGEERROR: ' + String(e).slice(0, 200)));

  await page.goto(URL, { waitUntil: 'networkidle0', timeout: 60000 });
  await sleep(6000);
  let text = await page.evaluate(() => document.body.innerText);

  // Step 1: tap "Choose a garment" chip
  const chipTapped = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
    const el = els.find(e => e.textContent.trim() === 'Choose a garment');
    if (el) { el.click(); return true; }
    return false;
  });
  await sleep(1500);
  text = await page.evaluate(() => document.body.innerText);
  ok('Garment selector opens', chipTapped && text.includes('Choose a garment') && text.includes('Cherry Blossom Blouse'));
  await page.screenshot({ path: path.join(SHOTS, '6-selector.png') });

  // Step 2: select the dress from the selector
  const picked = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
    const el = els.find(e => e.textContent.trim() === 'Sunset Midi Dress');
    if (el) { el.click(); return true; }
    return false;
  });
  await sleep(1500);
  text = await page.evaluate(() => document.body.innerText);
  ok('Dress selected from selector', picked);
  ok('Camera chip now shows selected garment', text.includes('Sunset Midi Dress') && text.includes('change'));
  await page.screenshot({ path: path.join(SHOTS, '7-selected.png') });

  // Step 3: tap the capture button (big white circle - find by style heuristic:
  // a TouchableOpacity with border-radius and white border, 76x76-ish)
  const captureTapped = await page.evaluate(() => {
    // capture button: look for elements with near-76px size, round, white border
    const cands = Array.from(document.querySelectorAll('div')).filter(el => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width >= 60 && r.width <= 100 && r.height >= 60 && r.height <= 100
        && s.borderRadius !== '' && parseInt(s.borderRadius) >= 30
        && (s.borderTopWidth || '0').replace('px','') >= 3;
    });
    if (cands.length) { cands[cands.length - 1].click(); return true; }
    return false;
  });
  await sleep(3500); // photo capture + navigation
  text = await page.evaluate(() => document.body.innerText);
  ok('Capture button tapped', captureTapped);

  // Step 4: try-on result modal should show with Save / Share / Retry
  const resultShown = text.includes('Share') && text.includes('Retry');
  ok('Try-on result screen appears', resultShown);
  const resultImg = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs.some(i => i.src.startsWith('blob:') || i.src.startsWith('data:') || i.src.includes('file'));
  });
  ok('Result photo displayed', resultImg);
  await page.screenshot({ path: path.join(SHOTS, '8-result.png') });

  // Step 5: tap Save
  if (resultShown) {
    const saveTapped = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
      const el = els.find(e => e.textContent.trim() === 'Save');
      if (el) { el.click(); return true; }
      return false;
    });
    await sleep(1200);
    text = await page.evaluate(() => document.body.innerText);
    ok('Save tapped; shows Saved!', saveTapped && text.includes('Saved'));

    // Step 6: go to History tab and verify the photo is there
    const histTapped = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
      const matches = els.filter(e => e.textContent.trim() === 'History');
      if (matches.length) { matches[matches.length - 1].click(); return true; }
      return false;
    });
    await sleep(1500);
    text = await page.evaluate(() => document.body.innerText);
    ok('History shows saved try-on', histTapped && (text.includes('1 looks') || text.includes('Sunset Midi Dress')));
    await page.screenshot({ path: path.join(SHOTS, '9-history-saved.png') });
  }

  // Step 7: Wardrobe -> detail modal -> "Try it on" -> camera chip pre-selected
  if (await tapLabel(page, 'Wardrobe')) {
    // open the detail modal for the blouse (Tops category is default)
    const cardTapped = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
      const el = els.find(e => e.textContent.trim() === 'Cherry Blossom Blouse');
      if (el) { el.click(); return true; }
      return false;
    });
    await sleep(1500);
    text = await page.evaluate(() => document.body.innerText);
    ok('Detail modal opens from card', cardTapped && text.includes('Try it on'));

    const tryTapped = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
      const el = els.find(e => e.textContent.trim() === 'Try it on');
      if (el) { el.click(); return true; }
      return false;
    });
    await sleep(2000);
    text = await page.evaluate(() => document.body.innerText);
    ok('Wardrobe "Try it on" pre-selects garment on camera', tryTapped && text.includes('Cherry Blossom Blouse') && text.includes('change'));
    await page.screenshot({ path: path.join(SHOTS, '10-wardrobe-tryon-preset.png') });
  } else { ok('Wardrobe tab (step 7)', false); }

  console.log('--- console errors (' + consoleErrors.length + ') ---');
  consoleErrors.slice(0, 10).forEach(e => console.log('ERR:', e));
  ok('Zero console errors', consoleErrors.length === 0);

  await browser.close();
  console.log(failures === 0 ? 'JOURNEY TEST: ALL PASSED' : 'JOURNEY TEST: ' + failures + ' FAILURES');
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
