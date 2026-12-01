const query = new URL(import.meta.url).search;
if (!window.MaraoDashboardRuntime) {
  const url = new globalThis.URL(import.meta.url);
  const installed = window.MaraoInstalledFrontendPackage;
  const identity = url.pathname.match(/\/([a-f0-9]{64})--MaraoDashboard\.js$/)?.[1]
    || (url.pathname.endsWith('/MaraoFrontend.js') ? installed?.identity : undefined);
  const owner = globalThis[Symbol.for('marao.frontendCore')];
  const core = identity && owner?.identity === identity ? owner : undefined;
  const root = new globalThis.URL('./', url);
  window.MaraoFrontendPackage = identity ? {identity, package_version:installed?.package_version, entryURL:installed?.entryURL,
    rootURL:root.href, baseURL:root.href, manifestURL:new globalThis.URL('MaraoFrontend.release.json',root).href} : undefined;
  const failures = new Map();
  const load = file => {
    const url = new URL(`./${file}${query}`, import.meta.url);
    const attempt = failures.get(file) || 0;
    if (attempt) url.searchParams.set('marao_retry', String(attempt));
    return import(url).catch(error => {
      failures.set(file, attempt + 1);
      throw error;
    });
  };
  const loadCore = file => core ? core.loadCoreModule(file) : load(file);
  // Claim the document before the first await. Both the historical resource
  // and a HACS entry can be registered in the same HA session.
  const state = window.MaraoDashboardRuntime = {};
  state.navigation = (async () => {
    if (!customElements.get('home-assistant')) await customElements.whenDefined('home-assistant');
    return loadCore('MaraoNavigation.js');
  })();
  state.ready = state.navigation.then(async navigation => {
    const {installFeatureRuntime} = await loadCore('MaraoFeatureRuntime.js');
    installFeatureRuntime(load);
    const cards = await loadCore('MaraoCards.js');
    cards.registerMaraoCards();
    await Promise.all(['MaraoRuntimeCore.js','MaraoNativeCards.js','MaraoNativeBootstrap.js'].map(loadCore));
    window.MaraoNativeBootstrap?.refresh?.();
    const {preloadCameras} = await loadCore('MaraoCameraPreloadConfig.js');
    const checked = new WeakMap();
    let preloading;
    navigation.registerCameraPreloader(record => {
      const config = record.root.lovelace?.config || record.root.lovelace?.rawConfig;
      if (!config || preloading || checked.get(record) === config) return;
      checked.set(record, config);
      if (!preloadCameras(config).size) return;
      preloading = load('MaraoCameraPreload.js').then(camera => {
        navigation.registerCameraPreloader(active => camera.syncCameraPreload(active, window.MaraoDashboard));
      }).catch(error => {
        preloading = undefined;
        console.error('Marao camera preload could not initialize', error);
        if (!record.released) record.root.dispatchEvent(new CustomEvent('hass-notification', {bubbles:true, composed:true,
          detail:{message:window.MaraoDashboard.localize('camera.failed', record.root.hass) + ' ' + error.message}}));
      });
    });
  });
  state.ready.catch(error => {
    console.error('Marao dashboard content failed to initialize',error);
    const message = document.createElement('p'); message.setAttribute('role','alert');
    const language = document.querySelector('home-assistant')?.hass?.language;
    message.textContent = language?.startsWith('pt') ? 'Não foi possível carregar o conteúdo do painel' : 'Dashboard content could not load';
    (window.MaraoNativeBootstrap?.findHost?.(location.pathname.split('/')[1])?.shadowRoot?.querySelector('#view') || document.body).append(message);
  });
}
await window.MaraoDashboardRuntime.navigation;
export const runtimeReady = window.MaraoDashboardRuntime.ready;
