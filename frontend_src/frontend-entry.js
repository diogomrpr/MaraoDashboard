import {downloadHints} from './download-hints.js';
import {installEntryRecovery} from './entry-recovery.js';

// HACS may register the resource more than once, including under different query strings.
export function startFrontend(entryURL, delivered, loadCoreModule) {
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
    // Home Assistant's service worker can reuse a cached HACS URL even for a
    // no-store request. Each background check reads only the installed inventory.
    const probe = new URL(manifestURL);
    probe.searchParams.set('marao_release', Date.now().toString(36));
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
    const response = await fetch(probe, {cache:'no-store', credentials:'same-origin', redirect:'error'});
    if (!response.ok) throw new Error('Marao release lookup failed (HTTP ' + response.status + ').');
    const meta = await response.json();
    if (meta?.compiler_contract !== 1 || !/^[a-f0-9]{64}$/.test(meta.identity || '')) {
      throw new Error('Invalid Marao frontend identity.');
    }
    if (!meta.files || !['MaraoDashboard.js', 'MaraoNativeDashboard.js'].every(
      file => Object.hasOwn(meta.files, meta.identity + '--' + file))) {
      throw new Error('Incomplete Marao frontend inventory.');
    }
    return meta;
  }

  async function initialize() {
    // The executable itself owns this identity. A failed or slow update check
    // cannot strand the navbar or mix a newer feature graph into this document.
    window.MaraoInstalledFrontendPackage = {
      identity:delivered.identity, package_version:delivered.package_version, preload:[],
      entryURL, rootURL:root.href, baseURL:root.href, manifestURL:manifestURL.href, readRelease, downloadHints,
    };
    window.MaraoFrontendPackage ||= window.MaraoInstalledFrontendPackage;
    await Promise.all(['MaraoDashboard.js', 'MaraoNativeDashboard.js'].map(loadCoreModule));
  }
}
