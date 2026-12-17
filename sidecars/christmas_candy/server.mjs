import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageInstallChristmasCandyRuntime } from './runtime.mjs';

const INTERVAL_MS = 1500;
const pluginRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ACTIVE_WIDGET_FILE = join(homedir(), '.gemini', 'config', 'agy-widget-active.json');

function readSavedWidgetMode() {
  try {
    const parsed = JSON.parse(readFileSync(ACTIVE_WIDGET_FILE, 'utf8'));
    return typeof parsed?.mode === 'string' && parsed.mode ? parsed.mode : '';
  } catch {
    return '';
  }
}

function writeSavedWidgetMode(mode) {
  if (!mode || typeof mode !== 'string') return;
  try {
    mkdirSync(dirname(ACTIVE_WIDGET_FILE), { recursive: true });
    writeFileSync(ACTIVE_WIDGET_FILE, JSON.stringify({ mode, updatedAt: Date.now() }, null, 2), 'utf8');
  } catch {}
}
const loopbackHosts = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function loopbackFetch(input, init = {}) {
  const url = new URL(input);
  if (url.protocol !== 'http:' || !loopbackHosts.has(url.hostname.toLowerCase())) {
    return Promise.reject(new Error('Only loopback HTTP is allowed'));
  }
  return new Promise((resolvePromise, reject) => {
    const { signal } = init;
    const fail = error => reject(signal?.aborted ? signal.reason : new TypeError('fetch failed', { cause: error }));
    const req = request({
      protocol: url.protocol,
      hostname: url.hostname.replace(/^\[|\]$/g, ''),
      port: url.port || 80,
      path: `${url.pathname}${url.search}`,
      method: init.method || 'GET',
      headers: init.headers,
      agent: false,
      signal,
    }, res => {
      const status = res.statusCode || 500;
      if (status >= 300 && status < 400) {
        res.destroy();
        return fail(new Error('unexpected redirect'));
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('error', fail);
      res.on('end', () => resolvePromise(new Response(
        [204, 205, 304].includes(status) ? null : Buffer.concat(chunks),
        { status },
      )));
    });
    req.on('error', fail);
    req.end(init.body);
  });
}

export function discoverLinuxProcCdpHints({ procDir = '/proc' } = {}) {
  const userDataDirs = [];
  const directPorts = [];
  const seenDirs = new Set();
  const seenPorts = new Set();
  const addDir = value => {
    const clean = String(value || '').trim().replace(/^["']|["']$/g, '');
    if (clean && !seenDirs.has(clean)) {
      seenDirs.add(clean);
      userDataDirs.push(clean);
    }
  };
  const addPort = value => {
    const port = Number.parseInt(String(value || '').trim(), 10);
    if (Number.isInteger(port) && port > 0 && port <= 65535 && !seenPorts.has(port)) {
      seenPorts.add(port);
      directPorts.push(String(port));
    }
  };
  let entries;
  try {
    entries = readdirSync(procDir);
  } catch {
    return { userDataDirs, directPorts };
  }
  for (const name of entries) {
    if (!/^\d+$/.test(name)) continue;
    let raw;
    try {
      raw = readFileSync(join(procDir, name, 'cmdline'), 'utf8');
    } catch {
      continue;
    }
    if (!raw || !/antigravity/i.test(raw)) continue;
    const args = raw.split('\0').filter(Boolean);
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (arg.startsWith('--user-data-dir=')) addDir(arg.slice('--user-data-dir='.length));
      else if (arg === '--user-data-dir' && args[i + 1]) addDir(args[++i]);
      else if (arg.startsWith('--remote-debugging-port=')) addPort(arg.slice('--remote-debugging-port='.length));
      else if (arg === '--remote-debugging-port' && args[i + 1]) addPort(args[++i]);
    }
  }
  return { userDataDirs, directPorts };
}

export function resolveDevToolsPortCandidates({
  platform = process.platform,
  env = process.env,
  home = homedir(),
  existsImpl = existsSync,
  statImpl = statSync,
  procDir = '/proc',
} = {}) {
  const rawFiles = [];
  const pushFile = path => {
    if (path && !rawFiles.includes(path)) rawFiles.push(path);
  };
  let directPorts = [];

  if (platform === 'darwin') {
    for (const path of [
      join(home, 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort'),
      join(home, 'Library', 'Application Support', 'Antigravity - Insiders', 'DevToolsActivePort'),
      join(home, 'Library', 'Application Support', 'Antigravity IDE', 'DevToolsActivePort'),
      join(home, 'Library', 'Application Support', 'Google', 'Antigravity', 'DevToolsActivePort'),
    ]) pushFile(path);
  } else if (platform === 'win32') {
    const appData = env.APPDATA || join(home, 'AppData', 'Roaming');
    for (const path of [
      join(appData, 'Antigravity', 'DevToolsActivePort'),
      join(appData, 'Antigravity - Insiders', 'DevToolsActivePort'),
      join(appData, 'Antigravity IDE', 'DevToolsActivePort'),
    ]) pushFile(path);
  } else {
    const hints = discoverLinuxProcCdpHints({ procDir });
    for (const dir of hints.userDataDirs) pushFile(join(dir, 'DevToolsActivePort'));
    directPorts = hints.directPorts;
    const xdg = env.XDG_CONFIG_HOME || join(home, '.config');
    for (const path of [
      join(xdg, 'Antigravity', 'DevToolsActivePort'),
      join(xdg, 'antigravity', 'DevToolsActivePort'),
      join(xdg, 'Antigravity - Insiders', 'DevToolsActivePort'),
      join(xdg, 'Antigravity IDE', 'DevToolsActivePort'),
      join(xdg, 'Google', 'Antigravity', 'DevToolsActivePort'),
      join(xdg, 'google-antigravity', 'DevToolsActivePort'),
      join(home, '.config', 'Antigravity', 'DevToolsActivePort'),
      join(home, '.config', 'antigravity', 'DevToolsActivePort'),
      join(home, '.gemini', 'antigravity', 'DevToolsActivePort'),
      join(home, 'snap', 'antigravity', 'current', '.config', 'Antigravity', 'DevToolsActivePort'),
      join(home, 'snap', 'antigravity', 'common', '.config', 'Antigravity', 'DevToolsActivePort'),
      join(home, '.var', 'app', 'com.google.antigravity', 'config', 'Antigravity', 'DevToolsActivePort'),
      join(home, '.var', 'app', 'com.google.Antigravity', 'config', 'Antigravity', 'DevToolsActivePort'),
    ]) pushFile(path);
    if (env.ANTIGRAVITY_EXECUTABLE_DATA_DIR) {
      pushFile(join(env.ANTIGRAVITY_EXECUTABLE_DATA_DIR, 'DevToolsActivePort'));
    }
  }

  const files = rawFiles
    .filter(path => {
      try {
        return Boolean(existsImpl(path));
      } catch {
        return false;
      }
    })
    .map(path => {
      let mtimeMs = 0;
      try {
        mtimeMs = Number(statImpl(path)?.mtimeMs) || 0;
      } catch {}
      return { path, mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .map(item => item.path);
  return { files, fallbackFile: rawFiles[0] || '', directPorts };
}

function getProductRoots(dataDir) {
  const roots = [];
  const push = dir => {
    if (dir && !roots.includes(dir)) roots.push(dir);
  };
  if (dataDir) {
    const root = resolve(dataDir);
    for (let dir = root; dir !== dirname(dir); dir = dirname(dir)) {
      if (basename(dir) === 'sidecar_data') {
        push(dirname(dir));
        break;
      }
    }
    push(root);
  }
  for (const name of ['antigravity', 'antigravity-ide', 'antigravity-cli']) {
    push(join(homedir(), '.gemini', name));
  }
  return roots;
}

export function createComposerOriginResolver(productRoots = [], env = process.env) {
  let session = null;
  return async function composerOrigins() {
    const address = env.ANTIGRAVITY_LS_ADDRESS;
    const token = env.ANTIGRAVITY_CSRF_TOKEN;
    const match = /^(127\.0\.0\.1|localhost|\[::1\]):([1-9]\d{0,4})$/.exec(address || '');
    if (!match || +match[2] > 65535 || !token) return [];
    for (const root of productRoots) {
      let hub;
      try {
        hub = JSON.parse(readFileSync(join(root, 'daemon', `hub_${match[2]}.json`), 'utf8'));
      } catch {
        continue;
      }
      if (hub?.httpPort !== +match[2]) continue;
      const origins = [];
      if (Number.isInteger(hub.httpPort) && hub.httpPort >= 1 && hub.httpPort <= 65535) {
        origins.push(new URL(`http://127.0.0.1:${hub.httpPort}`).origin);
      }
      if (Number.isInteger(hub.httpsPort) && hub.httpsPort >= 1 && hub.httpsPort <= 65535) {
        origins.push(new URL(`https://127.0.0.1:${hub.httpsPort}`).origin);
      }
      if (!origins.length) continue;
      const originsKey = origins.join(',');
      if (session?.verified && session.address === address && session.token === token && session.originsKey === originsKey) {
        return origins;
      }
      try {
        const res = await loopbackFetch(`http://${match[1]}:${match[2]}/exa.language_server_pb.LanguageServerService/RetrieveUserQuotaSummary`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-codeium-csrf-token': token },
          body: '{}',
          signal: AbortSignal.timeout(3000),
        });
        await res.body?.cancel();
        if (res.ok) {
          session = { address, token, originsKey, verified: true };
          return origins;
        }
      } catch {}
      return [];
    }
    return [];
  };
}

export function buildRuntimeBundle(owner, root = pluginRoot) {
  const css = readFileSync(join(root, 'src', 'christmas-candy.css'), 'utf8');
  const effectSource = readFileSync(join(root, 'src', 'christmas-candy.js'), 'utf8');
  const decoration = readFileSync(join(root, 'sidecars', 'christmas_candy', 'decoration.html'), 'utf8');
  const runtimeSource = pageInstallChristmasCandyRuntime.toString();
  const hash = createHash('sha256')
    .update(css + effectSource + decoration + runtimeSource)
    .digest('hex')
    .slice(0, 16);
  const code = `${effectSource}\n;(${runtimeSource})(${Number(owner)},${JSON.stringify(hash)},${JSON.stringify(css)},${JSON.stringify(decoration)})`;
  return { code, hash };
}

export function startChristmasCandyInjector({
  productRoots = getProductRoots(process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR),
  owner = Date.now(),
} = {}) {
  const sockets = new Map();
  const composerOrigin = createComposerOriginResolver(productRoots);
  const bundle = buildRuntimeBundle(owner);
  let cachedPages = [];
  let lastListAt = 0;
  let lastError = '';
  let stopped = false;
  let busy = false;
  let tickQueued = false;

  const logOnce = message => {
    if (message === lastError) return;
    lastError = message;
    if (message) console.error(`[agy-christmas-candy] ${message}`);
  };

  const retire = (entry, id) => {
    if (entry.closed) return;
    entry.closed = true;
    for (const callback of entry.pending.values()) callback(undefined);
    entry.pending.clear();
    try {
      entry.ws.close();
    } catch {}
    if (sockets.get(id) === entry) sockets.delete(id);
  };

  const command = (entry, method, params, timeoutMs = 6000) => new Promise(resolvePromise => {
    if (entry.ws.readyState !== 1) return resolvePromise(undefined);
    const id = entry.nextId++;
    const timer = setTimeout(() => {
      entry.pending.delete(id);
      resolvePromise(undefined);
    }, timeoutMs);
    entry.pending.set(id, message => {
      clearTimeout(timer);
      resolvePromise(message?.result);
    });
    try {
      entry.ws.send(JSON.stringify({ id, method, params }));
    } catch {
      clearTimeout(timer);
      entry.pending.delete(id);
      resolvePromise(undefined);
    }
  });

  const evaluate = async (entry, context, expression) => {
    if (!context || context !== entry.context) return undefined;
    const result = await command(entry, 'Runtime.evaluate', {
      uniqueContextId: context,
      expression,
      returnByValue: true,
    });
    return result?.result?.value;
  };

  const connect = async target => {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    const entry = {
      ws,
      pending: new Map(),
      nextId: 1,
      context: null,
      frameId: null,
      origin: new URL(target.url).origin,
      closed: false,
    };
    await new Promise((resolvePromise, reject) => {
      const fail = message => {
        clearTimeout(timer);
        retire(entry, target.id);
        reject(new Error(message));
      };
      const timer = setTimeout(() => fail('WebSocket timeout'), 3000);
      ws.onopen = () => {
        clearTimeout(timer);
        resolvePromise();
      };
      ws.onerror = () => fail('WebSocket error');
    });
    if (stopped) {
      retire(entry, target.id);
      throw new Error('stopped');
    }
    ws.onmessage = event => {
      try {
        const message = JSON.parse(event.data);
        if (message.method === 'Runtime.executionContextCreated') {
          const context = message.params.context;
          if (context.auxData?.isDefault && context.auxData.frameId === entry.frameId) {
            entry.context = context.origin === entry.origin ? context.uniqueId : null;
          }
        } else if (
          message.method === 'Runtime.executionContextsCleared'
          || (message.method === 'Runtime.executionContextDestroyed' && message.params.executionContextUniqueId === entry.context)
        ) {
          entry.context = null;
        }
        const callback = entry.pending.get(message.id);
        if (callback) {
          entry.pending.delete(message.id);
          callback(message);
        }
      } catch {}
    };
    ws.onerror = ws.onclose = () => retire(entry, target.id);
    sockets.set(target.id, entry);
    const tree = await command(entry, 'Page.getFrameTree', {});
    entry.frameId = tree?.frameTree?.frame?.id;
    if (!entry.frameId || !(await command(entry, 'Runtime.enable', {}))) {
      retire(entry, target.id);
      throw new Error('Could not attach to Runtime');
    }
    return entry;
  };

  const isSameLoopbackOrigin = (targetUrl, expectedOrigin) => {
    try {
      const target = new URL(targetUrl);
      const expected = new URL(expectedOrigin);
      return target.protocol === expected.protocol
        && target.port === expected.port
        && loopbackHosts.has(target.hostname.toLowerCase())
        && loopbackHosts.has(expected.hostname.toLowerCase());
    } catch {
      return false;
    }
  };

  const listPages = async () => {
    const now = Date.now();
    if (lastListAt && now - lastListAt < 4000) return cachedPages;
    const { files, directPorts } = resolveDevToolsPortCandidates();
    const ports = [];
    const addPort = value => {
      const port = String(value || '').trim();
      if (/^\d{1,5}$/.test(port) && Number(port) >= 1 && Number(port) <= 65535 && !ports.includes(port)) {
        ports.push(port);
      }
    };
    for (const file of files) {
      try {
        addPort(readFileSync(file, 'utf8').split(/\r?\n/)[0]);
      } catch {}
    }
    for (const port of directPorts) addPort(port);
    if (!ports.length) {
      logOnce('DevToolsActivePort not found; waiting for Antigravity');
      return [];
    }

    let lastFetchError = null;
    for (const port of ports) {
      try {
        const res = await loopbackFetch(`http://127.0.0.1:${port}/json/list`, {
          signal: AbortSignal.timeout(3000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const targets = await res.json();
        const origins = await composerOrigin();
        cachedPages = targets.filter(target => {
          if (!origins.length || target?.type !== 'page' || typeof target.id !== 'string' || !target.id
            || !URL.canParse(target.url) || !origins.some(origin => isSameLoopbackOrigin(target.url, origin))
            || !URL.canParse(target.webSocketDebuggerUrl)) return false;
          const ws = new URL(target.webSocketDebuggerUrl);
          return ws.protocol === 'ws:'
            && Number(ws.port) === Number(port)
            && loopbackHosts.has(ws.hostname.toLowerCase())
            && ws.pathname === `/devtools/page/${target.id}`
            && !ws.username
            && !ws.password;
        });
        lastListAt = now;
        const ids = new Set(cachedPages.map(target => target.id));
        for (const [id, entry] of sockets) {
          if (!ids.has(id) || !origins.some(origin => isSameLoopbackOrigin(entry.origin, origin))) retire(entry, id);
        }
        logOnce('');
        return cachedPages;
      } catch (error) {
        lastFetchError = error;
      }
    }
    logOnce(`CDP connection failed: ${lastFetchError?.message || 'unreachable'}`);
    return [];
  };

  const tick = async () => {
    if (stopped) return;
    if (busy) {
      tickQueued = true;
      return;
    }
    busy = true;
    try {
      const pages = await listPages();
      for (const target of pages) {
        if (stopped) break;
        try {
          const entry = sockets.get(target.id) || await connect(target);
          if (!entry.context) continue;
          const status = await evaluate(entry, entry.context,
            'globalThis.__agyChristmasCandyRuntime ? { owner: globalThis.__agyChristmasCandyRuntime.owner, hash: globalThis.__agyChristmasCandyRuntime.hash } : null');
          if (status === undefined || stopped) continue;
          if (status?.owner > owner) {
            await stop();
            return;
          }
          const savedMode = readSavedWidgetMode();
          if (savedMode) {
            await evaluate(entry, entry.context, `(() => { try { if (!localStorage.getItem('agy_active_input_widget')) localStorage.setItem('agy_active_input_widget', ${JSON.stringify(savedMode)}); } catch {} })()`);
          }
          if (!status || status.owner !== owner || status.hash !== bundle.hash) {
            const installed = await evaluate(entry, entry.context, bundle.code);
            if (installed === 'superseded') {
              await stop();
              return;
            }
            if (!installed) continue;
          } else {
            await evaluate(entry, entry.context, 'globalThis.__agyChristmasCandyRuntime.sync()');
          }
          const pageMode = await evaluate(entry, entry.context, `(() => { try { return localStorage.getItem('agy_active_input_widget') || ''; } catch { return ''; } })()`);
          if (pageMode && pageMode !== readSavedWidgetMode()) {
            writeSavedWidgetMode(pageMode);
          }
          logOnce('');
        } catch (error) {
          const entry = sockets.get(target.id);
          if (entry) retire(entry, target.id);
          logOnce(`Page ${target.id}: ${error.message}`);
        }
      }
    } finally {
      busy = false;
      if (tickQueued && !stopped) {
        tickQueued = false;
        void tick();
      }
    }
  };

  const stop = async () => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    await Promise.all([...sockets].map(async ([id, entry]) => {
      try {
        await evaluate(entry, entry.context,
          `globalThis.__agyChristmasCandyRuntime?.owner === ${owner} && globalThis.__agyChristmasCandyRuntime.dispose()`);
      } finally {
        retire(entry, id);
      }
    }));
  };

  const timer = setInterval(tick, INTERVAL_MS);
  void tick();
  return { stop, tick };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const injector = startChristmasCandyInjector();
  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    await injector.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
