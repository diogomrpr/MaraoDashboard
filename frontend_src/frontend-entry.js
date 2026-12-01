import {installEntryRecovery} from './entry-recovery.js';

// HACS may register the resource more than once, including under different query strings.
export function startFrontend(entryURL, delivered, loadModule = url => import(url)) {
  const root = new URL('./', entryURL);
  const manifestURL = new URL('MaraoFrontend.release.json', root);
  if (globalThis.document?.documentElement) installEntryRecovery({entryURL, manifestURL:manifestURL.href});
  if (window.MaraoHacsStartup) return window.MaraoHacsStartup;
  if (window.MaraoDashboardRuntime && window.MaraoFrontendPackage?.identity) {
    return window.MaraoDashboardRuntime.navigation;
  }
  let previousProbe;
  window.MaraoHacsStartup = initialize();
  return window.MaraoHacsStartup;

  async function readRelease() {
    // All HACS releases replace the registered entry and the full inventory.
    // Ask for a new URL key: HA's service worker can return a cached /hacsfiles
    // response even when fetch specifies no-store.
    const probe = new URL('MaraoFrontend.js', root);
    probe.searchParams.set('marao_release', Date.now().toString(36));
    const options = {cache:'no-store', credentials:'same-origin', redirect:'error'};
    if (previousProbe && previousProbe !== probe.href) {
      // Discard only this loader's preceding freshness check in HA's file cache.
      // The registered loader URL remains available for downloaded dashboards.
      const expired = previousProbe;
      Promise.resolve().then(async () => {
        if (globalThis.navigator?.serviceWorker?.controller && globalThis.caches) {
          const cache = await caches.open('file-cache');
          await cache.delete(expired);
        }
      }).catch(error => {
        console.warn('Marao could not discard the previous release check', error);
      });
    }
    previousProbe = probe.href;
    const entry = await fetch(probe, options);
    if (!entry.ok) throw new Error('Marao release lookup failed (HTTP ' + entry.status + ').');
    const source = await entry.text();
    const firstLine = source.split('\n', 1)[0];
    const marker = '// MaraoFrontend.release ';
    let meta;
    if (firstLine.startsWith(marker)) {
      meta = JSON.parse(firstLine.slice(marker.length));
    } else {
      // v0.22 through v0.37 load this inventory without an embedded record.
      // An HTML proxy/login response must remain a visible resource error.
      const mime = entry.headers.get('Content-Type')?.split(';', 1)[0].trim() || '';
      if (!/^(text|application)\/(x-)?(java|ecma)script$/i.test(mime) || source.trimStart().startsWith('<')
        || !source.includes('MaraoFrontend.release.json')) {
        throw new Error('Unrecognized Marao frontend resource.');
      }
      const historicalURL = new URL(manifestURL);
      historicalURL.search = probe.search;
      const response = await fetch(historicalURL, options);
      if (!response.ok) throw new Error('Marao release lookup failed (HTTP ' + response.status + ').');
      meta = await response.json();
      const files = meta?.files;
      if (!files || typeof files !== 'object' || Array.isArray(files) || !['MaraoNativeDashboard.js', 'MaraoDashboard.js']
        .every(file => Object.hasOwn(files, meta.identity+'--'+file))) {
        throw new Error('Incomplete Marao frontend inventory.');
      }
      meta.preload = delivered.preload.filter(file => Object.hasOwn(files, meta.identity+'--'+file));
    }
    if (meta?.compiler_contract !== 1 || typeof meta.identity !== 'string' || !/^[a-f0-9]{64}$/.test(meta.identity)) {
      throw new Error('Invalid Marao frontend identity.');
    }
    if (!Array.isArray(meta.preload)) throw new Error('Invalid Marao release descriptor.');
    return meta;
  }

  async function initialize() {
    const transfer = globalThis.performance?.getEntriesByName?.(entryURL, 'resource').at(-1);
    let controlled = true;
    try { controlled = Boolean(globalThis.navigator?.serviceWorker?.controller); }
    catch { /* A restricted client must still discover the installed release. */ }
    // Preserve the single-request LAN startup. A network 200 from an external
    // proxy can still contain an older loader with retired module filenames.
    const freshLocalEntry = root.protocol === 'http:' && !controlled &&
      transfer?.responseStatus === 200 && transfer.transferSize > 300 && transfer.encodedBodySize > 0 &&
      !transfer.workerStart && !transfer.deliveryType;
    const meta = freshLocalEntry || globalThis.navigator?.onLine === false ? delivered : await readRelease();
    const fileURL = file => new URL(meta.identity + '--' + file, root);
    window.MaraoInstalledFrontendPackage = {identity:meta.identity, package_version:meta.package_version, preload:meta.preload,
      entryURL, rootURL:root.href, baseURL:root.href, manifestURL:manifestURL.href,
      manifestCheckedAt:performance.now(), readRelease};
    window.MaraoFrontendPackage ||= window.MaraoInstalledFrontendPackage;
    if (!window.MaraoDashboardRuntime && globalThis.document?.head) {
      for (const file of delivered.preload) {
        if (!meta.preload.includes(file)) continue;
        const link = document.createElement('link');
        link.rel = 'modulepreload';
        link.href = fileURL(file).href;
        document.head.append(link);
      }
    }
    await Promise.all(['MaraoNativeDashboard.js', 'MaraoDashboard.js'].map(file => loadModule(fileURL(file))));
  }
}
