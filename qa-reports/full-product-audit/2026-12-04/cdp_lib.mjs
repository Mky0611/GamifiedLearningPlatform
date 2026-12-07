import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

export function findBrowser(kind = 'chrome') {
  const map = {
    chrome: [
      process.env.CHROME_PATH,
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe')
    ],
    edge: [
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
    ]
  };
  for (const p of (map[kind] || map.chrome).filter(Boolean)) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

export class CdpClient {
  constructor(proc) {
    this.proc = proc;
    this.toChrome = proc.stdio[3];
    this.fromChrome = proc.stdio[4];
    this.idCounter = 1;
    this.pending = new Map();
    this.listeners = new Map();
    let buf = Buffer.alloc(0);

    this.fromChrome.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (true) {
        const idx = buf.indexOf(0);
        if (idx === -1) break;
        const raw = buf.subarray(0, idx).toString('utf8');
        buf = buf.subarray(idx + 1);
        if (!raw) continue;
        const msg = JSON.parse(raw);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
          else resolve(msg.result);
        } else if (msg.method) {
          const key = `${msg.sessionId || ''}:${msg.method}`;
          for (const fn of (this.listeners.get(key) || [])) fn(msg.params, msg.sessionId);
          for (const fn of (this.listeners.get(`*:${msg.method}`) || [])) fn(msg.params, msg.sessionId);
        }
      }
    });
  }

  send(method, params = {}, sessionId = undefined) {
    return new Promise((resolve, reject) => {
      const id = this.idCounter++;
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout after 25s: ${method}`));
        }
      }, 25000);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); }
      });
      const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
      this.toChrome.write(JSON.stringify(payload) + '\0');
    });
  }

  on(sessionId, method, handler) {
    const key = `${sessionId || ''}:${method}`;
    if (!this.listeners.has(key)) this.listeners.set(key, []);
    this.listeners.get(key).push(handler);
  }

  async newContext(opts = {}) {
    const { browserContextId } = await this.send('Target.createBrowserContext', { disposeOnDetach: true });
    const { targetId } = await this.send('Target.createTarget', {
      url: 'about:blank',
      browserContextId
    });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new CdpPage(this, sessionId, targetId, browserContextId, opts);
    await page.init();
    return page;
  }

  async close() {
    try { await this.send('Browser.close').catch(() => {}); } catch {}
    try { this.proc.kill(); } catch {}
  }
}

export async function launchBrowser(kind = 'chrome') {
  const exe = findBrowser(kind);
  if (!exe) throw new Error(`Browser binary not found: ${kind}`);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), `lexraid-qa-${kind}-`));
  const proc = spawn(exe, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--remote-debugging-pipe',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const client = new CdpClient(proc);
  return {
    client,
    exe,
    userDataDir,
    newContext: (opts) => client.newContext(opts),
    async dispose() {
      await client.close();
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
  };
}

export class CdpPage {
  constructor(client, sid, targetId, browserContextId, opts = {}) {
    this.client = client;
    this.sid = sid;
    this.targetId = targetId;
    this.browserContextId = browserContextId;
    this.outRoot = opts.outRoot || process.cwd();
    this.consoleErrors = [];
    this.consoleWarnings = [];
    this.pageExceptions = [];
    this.networkLogs = [];
    this.pendingRequests = new Map();
    this.dialogs = [];
    this.currentUrl = 'about:blank';
    this.interceptHandler = null;
  }

  async init() {
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Network.enable');
    await this.send('DOM.enable');
    await this.send('Performance.enable');
    await this.send('Accessibility.enable');

    // Inject lightweight Perf observers (LCP, CLS, longtask) on every new document
    await this.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => {
        window.__QA_PERF__ = { lcp: null, cls: 0, longTasks: [], inpMax: 0 };
        try {
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) window.__QA_PERF__.lcp = Math.round(e.startTime);
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              if (!e.hadRecentInput) window.__QA_PERF__.cls += e.value;
            }
          }).observe({ type: 'layout-shift', buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              window.__QA_PERF__.longTasks.push({ start: Math.round(e.startTime), duration: Math.round(e.duration) });
            }
          }).observe({ type: 'longtask', buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              if (e.duration > window.__QA_PERF__.inpMax) window.__QA_PERF__.inpMax = Math.round(e.duration);
            }
          }).observe({ type: 'event', durationThreshold: 16, buffered: true });
        } catch {}
      })();`
    });

    this.client.on(this.sid, 'Runtime.consoleAPICalled', (p) => {
      const msg = (p.args || []).map((a) => a.value ?? a.description ?? a.type).join(' ');
      if (p.type === 'error') {
        this.consoleErrors.push({ ts: new Date().toISOString(), url: this.currentUrl, text: redactSecrets(msg) });
      } else if (p.type === 'warning') {
        this.consoleWarnings.push({ ts: new Date().toISOString(), url: this.currentUrl, text: redactSecrets(msg) });
      }
    });

    this.client.on(this.sid, 'Runtime.exceptionThrown', (p) => {
      const desc = p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Uncaught exception';
      this.pageExceptions.push({ ts: new Date().toISOString(), url: this.currentUrl, text: redactSecrets(desc) });
    });

    this.client.on(this.sid, 'Network.requestWillBeSent', (p) => {
      if (p.type === 'Document' && p.request?.url) this.currentUrl = p.request.url;
      this.pendingRequests.set(p.requestId, {
        url: p.request.url,
        method: p.request.method,
        type: p.type,
        startTs: p.timestamp
      });
    });

    this.client.on(this.sid, 'Network.responseReceived', (p) => {
      const req = this.pendingRequests.get(p.requestId) || { url: p.response.url, method: 'GET', type: p.type, startTs: p.timestamp };
      this.pendingRequests.delete(p.requestId);
      const durMs = Math.max(0, Math.round((p.timestamp - req.startTs) * 1000));
      this.networkLogs.push({
        ts: new Date().toISOString(),
        page: this.currentUrl,
        method: req.method,
        type: req.type,
        url: stripJwtFromUrl(req.url),
        status: p.response.status,
        mimeType: p.response.mimeType,
        encodedDataLength: p.response.encodedDataLength || 0,
        durationMs: durMs
      });
    });

    this.client.on(this.sid, 'Network.loadingFailed', (p) => {
      const req = this.pendingRequests.get(p.requestId);
      this.pendingRequests.delete(p.requestId);
      if (req && !p.canceled) {
        this.networkLogs.push({
          ts: new Date().toISOString(),
          page: this.currentUrl,
          method: req.method,
          type: req.type,
          url: stripJwtFromUrl(req.url),
          status: 0,
          errorText: p.errorText || 'FAILED'
        });
      }
    });

    this.client.on(this.sid, 'Page.javascriptDialogOpening', async (p) => {
      this.dialogs.push({ type: p.type, message: p.message, url: this.currentUrl });
      await this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    });

    this.client.on(this.sid, 'Fetch.requestPaused', async (p) => {
      try {
        if (this.interceptHandler) {
          const handled = await this.interceptHandler(p, this);
          if (handled) return;
        }
        await this.send('Fetch.continueRequest', { requestId: p.requestId });
      } catch {
        await this.send('Fetch.continueRequest', { requestId: p.requestId }).catch(() => {});
      }
    });

    await this.setViewport(1366, 860, false);
  }

  send(method, params = {}) {
    return this.client.send(method, params, this.sid);
  }

  async setViewport(width, height, mobile = width < 600) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile
    });
  }

  async setReducedMotion(enabled) {
    await this.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: enabled ? 'reduce' : 'no-preference' }]
    });
  }

  async goto(url, waitMs = 1100) {
    this.currentUrl = url;
    const loaded = new Promise((res) => {
      const timer = setTimeout(res, 6000);
      const handler = () => { clearTimeout(timer); res(); };
      this.client.on(this.sid, 'Page.loadEventFired', handler);
    });
    await this.send('Page.navigate', { url });
    await loaded;
    if (waitMs > 0) await sleep(waitMs);
    this.currentUrl = await this.eval(() => location.href).catch(() => url);
  }

  async reload(waitMs = 1100) {
    const loaded = new Promise((res) => {
      const timer = setTimeout(res, 6000);
      this.client.on(this.sid, 'Page.loadEventFired', () => { clearTimeout(timer); res(); });
    });
    await this.send('Page.reload', { ignoreCache: false });
    await loaded;
    if (waitMs > 0) await sleep(waitMs);
  }

  async eval(fnOrExpr, ...args) {
    const expr = typeof fnOrExpr === 'function'
      ? `(${fnOrExpr.toString()})(...${JSON.stringify(args)})`
      : fnOrExpr;
    const res = await this.send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.exceptionDetails) {
      const msg = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval error';
      throw new Error(msg);
    }
    return res.result?.value;
  }

  async waitFor(fn, timeoutMs = 8000, pollMs = 150) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try {
        const val = await this.eval(fn);
        if (val) return val;
      } catch {}
      await sleep(pollMs);
    }
    throw new Error(`waitFor timed out after ${timeoutMs}ms`);
  }

  async screenshot(relPath, fullPage = false) {
    const outPath = path.join(this.outRoot, relPath);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    let params = { format: 'png' };
    if (fullPage) {
      const metrics = await this.eval(() => ({
        width: Math.max(document.documentElement.scrollWidth, window.innerWidth),
        height: Math.min(4800, Math.max(document.documentElement.scrollHeight, window.innerHeight))
      }));
      params.clip = { x: 0, y: 0, width: metrics.width, height: metrics.height, scale: 1 };
    }
    const { data } = await this.send('Page.captureScreenshot', params);
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
    return relPath;
  }

  async click(selector) {
    const box = await this.eval((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, disabled: !!el.disabled };
    }, selector);
    if (!box) throw new Error(`Element not found for click: ${selector}`);
    if (box.w === 0 || box.h === 0) throw new Error(`Element has zero size: ${selector}`);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });
    return box;
  }

  async clickText(tagSelector, substr) {
    const res = await this.eval((sel, needle) => {
      const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
      const els = Array.from(document.querySelectorAll(sel));
      const el = els.find((e) => norm(e.textContent).includes(needle) && e.offsetParent !== null);
      if (!el) return null;
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: norm(el.textContent) };
    }, tagSelector, substr);
    if (!res) throw new Error(`Element with text "${substr}" not found in ${tagSelector}`);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: res.x, y: res.y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: res.x, y: res.y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: res.x, y: res.y, button: 'left', clickCount: 1 });
    return res;
  }

  async dblClick(selector) {
    const box = await this.eval((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, selector);
    if (!box) throw new Error(`Element not found for dblClick: ${selector}`);
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 2 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 2 });
  }

  async fill(selector, value) {
    const ok = await this.eval((sel, val) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      el.focus();
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }, selector, value);
    if (!ok) throw new Error(`Input not found: ${selector}`);
  }

  async pressKey(key, { shift = false } = {}) {
    const keyDefs = {
      Tab: { code: 'Tab', keyCode: 9 },
      Enter: { code: 'Enter', keyCode: 13 },
      Space: { key: ' ', code: 'Space', keyCode: 32 },
      Escape: { code: 'Escape', keyCode: 27 },
      ArrowRight: { code: 'ArrowRight', keyCode: 39 },
      ArrowLeft: { code: 'ArrowLeft', keyCode: 37 },
      ArrowDown: { code: 'ArrowDown', keyCode: 40 },
      ArrowUp: { code: 'ArrowUp', keyCode: 38 }
    };
    const def = keyDefs[key] || { key, code: key, keyCode: key.charCodeAt(0) };
    const modifiers = shift ? 8 : 0;
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: def.key || key,
      code: def.code,
      windowsVirtualKeyCode: def.keyCode,
      modifiers
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: def.key || key,
      code: def.code,
      windowsVirtualKeyCode: def.keyCode,
      modifiers
    });
  }

  async enableIntercept(handler) {
    this.interceptHandler = handler;
    await this.send('Fetch.enable', { patterns: [{ urlPattern: '*localhost*', requestStage: 'Request' }, { urlPattern: '*127.0.0.1*', requestStage: 'Request' }] });
  }

  async disableIntercept() {
    this.interceptHandler = null;
    await this.send('Fetch.disable').catch(() => {});
  }

  async captureTrace(relPath, actionFn) {
    const chunks = [];
    let resolved = false;
    const onData = (p) => { if (Array.isArray(p.value)) chunks.push(...p.value); };
    const donePromise = new Promise((res) => {
      const done = () => { if (!resolved) { resolved = true; res(); } };
      this.client.on('', 'Tracing.tracingComplete', done);
      setTimeout(done, 12000);
    });
    this.client.on('', 'Tracing.dataCollected', onData);
    await this.client.send('Tracing.start', {
      categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing'
    }).catch(() => {});
    try {
      await actionFn();
    } finally {
      await this.client.send('Tracing.end').catch(() => {});
      await donePromise;
    }
    const outPath = path.join(this.outRoot, relPath);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify({ traceEvents: chunks.slice(0, 8000) }));
    return { path: relPath, eventCount: chunks.length };
  }

  async close() {
    await this.send('Target.disposeBrowserContext', { browserContextId: this.browserContextId }).catch(() => {});
  }
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function redactSecrets(str) {
  return String(str || '')
    .replace(/eyJ[A-Za-z0-9-_]+\.eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+/g, '[JWT_REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]');
}

export function stripJwtFromUrl(url) {
  return String(url || '').replace(/(token|jwt|secret|password)=([^&]+)/gi, '$1=[REDACTED]');
}
