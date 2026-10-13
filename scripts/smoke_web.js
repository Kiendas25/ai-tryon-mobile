/**
 * Headless smoke test v2 for the exported AI TryOn web bundle.
 * Fixes: fake camera auto-grants permission (assert preview OR prompt),
 * dress lives behind the Dresses category tab (tap it first).
 * Adds: theme + layout assertions (pink girl theme, tab bar, category tabs).
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = 'http://127.0.0.1:8099/';
const SHOTS = path.join(__dirname, '..', 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let failures = 0;
const ok = (label, cond) => {
  console.log((cond ? 'PASS' : 'FAIL') + ' | ' + label);
  if (!cond) failures++;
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

  const bodyText = () => page.evaluate(() => document.body.innerText);
  let text = await bodyText();

  // --- Camera tab (initial route via index redirect) ---
  ok('Camera tab active', text.includes('Camera') && text.includes('Choose a garment'));
  const camCheck = await page.evaluate(() => {
    const hasVideo = !!document.querySelector('video');
    const hasPrompt = document.body.innerText.includes('Allow camera');
    return { hasVideo, hasPrompt };
  });
  ok('Camera preview or permission prompt present', camCheck.hasVideo || camCheck.hasPrompt);
  console.log('   video element:', camCheck.hasVideo, '| permission prompt:', camCheck.hasPrompt);
  await page.screenshot({ path: path.join(SHOTS, '1-camera.png') });

  // Theme check: pink surfaces OR pink text/icons (camera screen uses pink color, not bg)
  const theme = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('div, span, text'));
    const bg = els.map(e => getComputedStyle(e).backgroundColor);
    const fg = els.map(e => getComputedStyle(e).color);
    const PINK_BG = 'rgb(236, 72, 153)';
    return {
      hasPinkSurface: bg.includes('rgb(255, 250, 252)') || bg.includes('rgb(254, 247, 251)'),
      hasPrimaryPink: bg.includes(PINK_BG) || fg.includes(PINK_BG),
    };
  });
  ok('Girl-pink theme surfaces render', theme.hasPinkSurface);
  ok('Primary pink (#ec4899) elements render', theme.hasPrimaryPink);

  // Tab bar present
  const tabs = ['Camera', 'Wardrobe', 'Digitize', 'History', 'Profile'];
  ok('All 5 tabs in tab bar', tabs.every(t => text.includes(t)));

  const tapLabel = async (label) => {
    const clicked = await page.evaluate((lbl) => {
      const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
      // prefer the tab bar instance (last occurrence, bottom of DOM)
      const matches = els.filter(e => e.textContent.trim() === lbl);
      const el = matches[matches.length - 1];
      if (el) { el.click(); return true; }
      return false;
    }, label);
    await sleep(1500);
    return clicked;
  };

  // --- Wardrobe ---
  if (await tapLabel('Wardrobe')) {
    text = await bodyText();
    ok('Wardrobe title', text.includes('My Wardrobe'));
    ok('6 pieces seeded', text.includes('6 pieces'));
    ok('Tops grid shows blouse', text.includes('Cherry Blossom Blouse'));
    await page.screenshot({ path: path.join(SHOTS, '2-wardrobe.png') });

    // Tap "Dresses" category tab inside wardrobe
    const tapped = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
      const el = els.find(e => e.textContent.trim() === 'Dresses');
      if (el) { el.click(); return true; }
      return false;
    });
    await sleep(1200);
    text = await bodyText();
    ok('Dresses category tappable', tapped);
    ok('Dress appears after category switch', text.includes('Sunset Midi Dress'));
    await page.screenshot({ path: path.join(SHOTS, '2b-wardrobe-dresses.png') });

    // Tap Shoes category and check Sneakers
    const tappedShoes = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0);
      const el = els.find(e => e.textContent.trim() === 'Shoes');
      if (el) { el.click(); return true; }
      return false;
    });
    await sleep(1200);
    text = await bodyText();
    ok('Shoes category shows sneakers', text.includes('Blush Platform Sneakers'));
  } else { ok('Wardrobe tab', false); }

  // --- Digitize ---
  if (await tapLabel('Digitize')) {
    text = await bodyText();
    ok('Digitize title', text.includes('Digitize Clothing'));
    ok('Three input methods', text.includes('Gallery') && text.includes('Camera') && text.includes('Link'));
    ok('Form fields render', text.includes('Name *') && text.includes('Category *') && text.includes('Subcategory'));
    await page.screenshot({ path: path.join(SHOTS, '3-digitize.png') });

    // Fill the form: name field via RN-web input
    const filled = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input, [contenteditable], textarea'));
      const nameInput = inputs.find(i => (i.placeholder || '').includes('Floral'));
      if (nameInput) {
        const proto = nameInput.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(nameInput, 'Test Summer Dress');
        nameInput.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      }
      return false;
    });
    await sleep(600);
    // typed value lives in the input element (React controlled), not in innerText
    const typedValue = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input, textarea'));
      const nameInput = inputs.find(i => (i.placeholder || '').includes('Floral'));
      return nameInput ? nameInput.value : '';
    });
    ok('Name field holds typed value (React state)', typedValue === 'Test Summer Dress');
    await page.screenshot({ path: path.join(SHOTS, '3b-digitize-filled.png') });
  } else { ok('Digitize tab', false); }

  // --- History ---
  if (await tapLabel('History')) {
    text = await bodyText();
    ok('History empty state', text.includes('No try-ons yet') || text.includes('looks'));
    await page.screenshot({ path: path.join(SHOTS, '4-history.png') });
  } else { ok('History tab', false); }

  // --- Profile ---
  if (await tapLabel('Profile')) {
    text = await bodyText();
    ok('Profile title', text.includes('Profile'));
    ok('Demo mode notice', text.includes('Demo mode'));
    ok('Stats cards', text.includes('Pieces') && text.includes('Try-ons'));
    ok('Plans listed', text.includes('Free') && text.includes('Pro'));
    await page.screenshot({ path: path.join(SHOTS, '5-profile.png') });
  } else { ok('Profile tab', false); }

  console.log('--- console errors (' + consoleErrors.length + ') ---');
  consoleErrors.slice(0, 10).forEach(e => console.log('ERR:', e));
  ok('Zero console errors', consoleErrors.length === 0);

  await browser.close();
  console.log(failures === 0 ? 'SMOKE TEST: ALL PASSED' : 'SMOKE TEST: ' + failures + ' FAILURES');
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
