import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = resolve(SCRIPT_DIR, '..');
const PREVIEW_PORT = Number(process.env.E2E_PREVIEW_PORT ?? 4173);
const CDP_PORT = Number(process.env.E2E_CDP_PORT ?? 9244);
const EXPLICIT_BASE_URL = process.env.E2E_BASE_URL?.replace(/\/$/, '') ?? null;
const BASE_URL = EXPLICIT_BASE_URL ?? `http://127.0.0.1:${PREVIEW_PORT}`;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const CHROME_BIN = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
if (!CHROME_BIN) {
  console.error('No Chrome/Chromium binary found. Set CHROME_PATH and retry.');
  process.exit(1);
}

const VIEWPORTS = [
  { width: 320, height: 700, mobile: true, dpr: 1 },
  { width: 375, height: 812, mobile: true, dpr: 1 },
  { width: 1024, height: 768, mobile: false, dpr: 1 },
  { width: 1920, height: 1080, mobile: false, dpr: 1 },
  { width: 360, height: 800, mobile: true, dpr: 2 },
  { width: 390, height: 844, mobile: true, dpr: 2 },
  { width: 768, height: 1024, mobile: false, dpr: 1 },
  { width: 1440, height: 900, mobile: false, dpr: 1 },
];

const ROUTES = [
  { name: 'home', path: '/', waitSel: '[data-testid="hero-image-showcase"]' },
  { name: 'catalog', path: '/?tab=recipes&cuisine=VN&max=30', waitSel: '[data-testid="recipe-catalog-grid"]' },
  { name: 'kitchen', path: '/?tab=kitchen', waitSel: '[data-testid="kitchen-studio-workspace"]' },
  {
    name: 'detail',
    path: '/?tab=recipes&recipe=22222222-2222-4222-8222-222222222201',
    waitSel: 'article[data-testid^="recipe-detail-view-"]',
  },
  { name: 'admin-gate', path: '/admin', waitSel: '[data-testid="admin-login-gate"]' },
];

function sleep(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

async function waitForHttp(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Retry until timeout
    }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const profileDir = mkdtempSync(join(tmpdir(), 'fv-e2e-smoke-'));
let previewProc = null;
const previewLogs = [];

if (!EXPLICIT_BASE_URL) {
  const viteBin = join(FRONTEND_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  previewProc = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(PREVIEW_PORT), '--strictPort', '--host', '127.0.0.1'],
    { cwd: FRONTEND_DIR, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  previewProc.stdout.on('data', (chunk) => previewLogs.push(chunk.toString()));
  previewProc.stderr.on('data', (chunk) => previewLogs.push(chunk.toString()));
}

const chromeProc = spawn(
  CHROME_BIN,
  [
    '--headless=new',
    `--remote-debugging-port=${CDP_PORT}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--window-size=1440,900',
    `--user-data-dir=${profileDir}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
);

function killTree(proc) {
  if (!proc || proc.killed) return;
  try {
    proc.kill();
  } catch {
    // Ignore kill errors
  }
  if (process.platform === 'win32' && proc.pid) {
    try {
      spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      // Ignore taskkill errors
    }
  }
}

try {
  await waitForHttp(`${BASE_URL}/`);
  await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/version`);

  const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0];
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => {
    ws.onopen = resolveOpen;
    ws.onerror = rejectOpen;
  });

  let seq = 0;
  const pending = new Map();
  const consoleErrors = [];
  const pageErrors = [];

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve: res, reject: rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(msg.params.exceptionDetails?.exception?.description ?? 'Uncaught exception');
    }
  });

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { resolve: res, reject: rej });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evaluate = async (expression) => {
    const out = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    return out?.result?.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  const matrix = [];
  const failures = [];

  for (const vp of VIEWPORTS) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: vp.dpr,
      mobile: vp.mobile,
    });

    for (const route of ROUTES) {
      await send('Page.navigate', { url: `${BASE_URL}${route.path}` });
      let found = false;
      for (let i = 0; i < 40; i += 1) {
        if (await evaluate(`Boolean(document.querySelector(${JSON.stringify(route.waitSel)}))`)) {
          found = true;
          break;
        }
        await sleep(200);
      }
      await sleep(200);

      const snapshot = await evaluate(`(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth;
        const mainCount = document.querySelectorAll('main').length;
        const h1Count = document.querySelectorAll('h1').length;
        const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
        const skippedHeadings = [];
        for (let i = 1; i < headings.length; i += 1) {
          if (headings[i] - headings[i - 1] > 1) skippedHeadings.push(headings[i - 1] + '->' + headings[i]);
        }
        return {
          overflow,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          mainCount,
          h1Count,
          skippedHeadings,
        };
      })()`);

      const pass =
        found &&
        !snapshot.overflow &&
        snapshot.mainCount === 1 &&
        snapshot.h1Count === 1 &&
        snapshot.skippedHeadings.length === 0;

      matrix.push({ viewport: `${vp.width}x${vp.height}`, route: route.name, found, ...snapshot, pass });
      if (!pass) {
        failures.push(`FAIL ${vp.width}x${vp.height} ${route.name}: ${JSON.stringify({ found, ...snapshot })}`);
      }
    }
  }



  // Use an isolated browser session and real catalog cards, including long baskets.
  const captureBasket = async (label) => {
    if (!process.env.E2E_BASKET_SHOTS) return;
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(tmpdir(), 'fv-basket-' + label + '.png'), Buffer.from(data, 'base64'));
  };
  await send('Page.navigate', { url: BASE_URL + '/?tab=kitchen' });
  const cards = 'document.querySelectorAll(\'[data-testid^="ingredient-card-"]\')';
  for (let i = 0; i < 60 && !(await evaluate(cards + '.length >= 30')); i++) await sleep(200);
  const clickTestId = id => evaluate(`document.querySelector('[data-testid="${id}"]')?.click()`);
  for (const width of [320, 390, 512, 767, 768, 1440]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width, height: width < 400 ? 812 : 900, deviceScaleFactor: 1, mobile: width < 400,
    });
    await sleep(350);
    await captureBasket(width + '-empty');
    const checkFooter = async (state, action) => {
      await evaluate("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })");
      await sleep(250);
      const clear = await evaluate(`(() => {
        const footer = document.querySelector('[data-testid=compact-app-footer]');
        const dock = document.querySelector('.fv-floating-basket');
        const button = dock?.querySelector('[data-testid="${action}"]');
        const clickable = el => {
          const rect = el?.getBoundingClientRect();
          return rect && el.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.bottom - 8));
        };
        return footer && dock && dock.getBoundingClientRect().bottom + 8 <= footer.getBoundingClientRect().top
          && clickable(button) && clickable(footer.querySelector('a'));
      })()`);
      if (!clear) failures.push('Basket and footer overlap at ' + width + 'px (' + state + ')');
      await captureBasket(width + '-footer-' + state);
      await evaluate("window.scrollTo({ top: 0, behavior: 'instant' })");
      await sleep(150);
    };
    await checkFooter('empty', 'floating-basket-scan-cta');
    for (const count of [1, 30]) {
      const start = count === 1 ? 0 : 1;
      await evaluate(`[...${cards}].slice(${start}, ${count}).forEach(el => el.click())`);
      await sleep(650);
      const valid = await evaluate(`(() => {
        const dock = document.querySelector('.fv-floating-basket');
        const box = dock?.getBoundingClientRect();
        const nav = document.querySelector('.fv-mobile-bottom-nav')?.getBoundingClientRect();
        const cta = dock?.querySelector('[data-testid=kitchen-find-recipes]');
        const button = cta?.getBoundingClientRect();
        if (!button || !cta.contains(document.elementFromPoint(button.left + button.width / 2, button.bottom - 6))) return false;
        if (nav?.height && box.bottom + 8 > nav.top) return false;
        return box && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight
          && dock.textContent.includes('${count} nguyên liệu') && dock.scrollWidth <= dock.clientWidth;
      })()`);
      if (!valid) failures.push('Basket dock at ' + width + 'px with ' + count + ' ingredients');
      if (count === 1) await captureBasket(width + '-one');
      if (count === 1) await checkFooter('selected', 'kitchen-find-recipes');
    }
    await clickTestId('floating-basket-open-btn');
    await sleep(350);
    await captureBasket(width + '-sheet');
    const dialogOK = await evaluate(`(() => {
      const dialog = document.querySelector('.fv-island-expanded');
      const box = dialog?.getBoundingClientRect();
      return box && box.top >= 0 && box.bottom <= innerHeight && dialog.contains(document.activeElement)
        && dialog.scrollWidth <= dialog.clientWidth;
    })()`);
    if (!dialogOK) failures.push('Basket dialog bounds or focus at ' + width);
    await clickTestId('basket-open-options');
    await sleep(300);
    if (!(await evaluate("document.activeElement?.matches('.fv-island-expanded h2')"))) {
      failures.push('Cooking options lost focus at ' + width);
    }
    await captureBasket(width + '-options');
    await clickTestId('island-back-btn');
    await sleep(250);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
    await sleep(300);
    if (await evaluate("Boolean(document.querySelector('.fv-island-expanded'))")) failures.push('Basket Escape at ' + width);
    await evaluate(`[...${cards}].filter(el => el.getAttribute('aria-pressed') === 'true').forEach(el => el.click())`);
    await sleep(150);
    await evaluate("document.querySelector('[aria-label=\"Đóng thông báo hoàn tác\"]')?.click()");
  }

  // Check a guest recommendation without persisting user data.
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 1, mobile: true,
  });
  await clickTestId('ingredient-card-ca-chua');
  await sleep(200);
  await clickTestId('kitchen-find-recipes');
  for (let i = 0; i < 80; i++) {
    if (await evaluate("Boolean(document.querySelector('[data-testid=recommend-studio-grid]'))")) break;
    await sleep(200);
  }
  await captureBasket('390-results');
  await clickTestId('results-cook-options-btn');
  await sleep(350);
  await clickTestId('desired-time-preset-30');
  await sleep(150);
  await clickTestId('cook-options-done-btn');
  for (let i = 0; i < 60; i++) {
    if (await evaluate("Boolean(document.querySelector('[aria-busy=false] [data-testid=recommend-studio-grid]'))")) break;
    await sleep(200);
  }
  await captureBasket('390-results-time');
  if (!(await evaluate("JSON.parse(sessionStorage.getItem('foodvision_kitchen_draft_v1'))?.desiredMinutes === 30 && Boolean(document.querySelector('[data-testid=results-cook-options-btn]'))"))) {
    failures.push('Changing time did not preserve kitchen results');
  }
  if (!(await evaluate("Boolean(document.querySelector('[data-testid=recommend-studio-grid]'))"))) {
    failures.push('No kitchen results for tomato');
  }
  if (await evaluate("Boolean(document.querySelector('[data-testid=basket-add-suggestion]'))")) {
    await clickTestId('basket-add-suggestion');
    await sleep(500);
    const added = await evaluate("document.querySelector('.fv-floating-basket')?.textContent.includes('2 nguyên liệu')");
    if (!added) failures.push('Suggested ingredient did not update basket');
  }

  // Interactive E2E smoke at 1440x900: Cooking Mode open/Escape + Offline banner recovery
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Page.navigate', {
    url: `${BASE_URL}/?tab=recipes&recipe=22222222-2222-4222-8222-222222222201`,
  });
  for (let i = 0; i < 40; i += 1) {
    if (await evaluate(`Boolean(document.querySelector('[data-testid="open-cooking-mode-btn"]'))`)) break;
    await sleep(200);
  }
  await evaluate(`document.querySelector('[data-testid="open-cooking-mode-btn"]')?.click()`);
  await sleep(200);
  const cookingOpened = await evaluate(`Boolean(document.querySelector('[data-testid="cooking-mode-dialog"]'))`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
  await sleep(200);
  const cookingClosed = await evaluate(`!document.querySelector('[data-testid="cooking-mode-dialog"]')`);

  // Offline status banner verification
  await send('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  });
  await sleep(250);
  const offlineShown = await evaluate(`Boolean(document.querySelector('[data-testid="offline-status-banner"]'))`);
  await send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await sleep(250);
  const offlineCleared = await evaluate(`!document.querySelector('[data-testid="offline-status-banner"]')`);

  if (!cookingOpened || !cookingClosed) {
    failures.push(`FAIL cooking mode open/escape: opened=${cookingOpened}, closed=${cookingClosed}`);
  }
  if (!offlineShown || !offlineCleared) {
    failures.push(`FAIL offline banner: shown=${offlineShown}, cleared=${offlineCleared}`);
  }
  if (consoleErrors.length > 0 || pageErrors.length > 0) {
    failures.push(`FAIL runtime errors: console=${consoleErrors.length}, page=${pageErrors.length}`);
  }

  console.log(
    JSON.stringify(
      {
        baseUrl: BASE_URL,
        checks: matrix.length,
        passed: matrix.filter((m) => m.pass).length,
        interactive: { cookingOpened, cookingClosed, offlineShown, offlineCleared },
        consoleErrors,
        pageErrors,
        failures,
      },
      null,
      2
    )
  );

  if (failures.length > 0) {
    process.exitCode = 1;
  }
} catch (err) {
  if (previewLogs.length > 0) {
    console.error('PREVIEW_LOGS:', previewLogs.join(''));
  }
  console.error(err);
  process.exitCode = 1;
} finally {
  killTree(chromeProc);
  killTree(previewProc);
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {
    // Ignore temp dir cleanup race
  }
}
