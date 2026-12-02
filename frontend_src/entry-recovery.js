import {refreshFrontend} from '../custom_components/marao_dashboard/frontend/MaraoFrontendRefresh.js';
import {navbarHasUsableDestination} from '../custom_components/marao_dashboard/frontend/MaraoNavbarReady.js';
import {languageCode} from '../custom_components/marao_dashboard/frontend/MaraoLocale.js';

const words = {
  en: {nav:'Marao navigation', action:'Clear cache and reload', refreshing:'Refreshing frontend…',
    unsaved:'Save or discard changes before refreshing.', offline:'Cannot reach Home Assistant. Try again.',
    interrupted:'Refresh interrupted. Try again.', failed:'Refresh failed. Try again.'},
  pt: {nav:'Navegação Marao', action:'Limpar cache e atualizar', refreshing:'A atualizar a interface…',
    unsaved:'Guarde ou descarte as alterações antes de atualizar.', offline:'Sem ligação ao Home Assistant. Tente novamente.',
    interrupted:'Atualização interrompida. Tente novamente.', failed:'Falha ao atualizar. Tente novamente.'},
};

function navbarIn(view) {
  if (!view || typeof view !== 'object') return;
  if (['custom:marao-navbar-card', 'custom:marao-native-navbar-card'].includes(view.type)) return view;
  for (const children of [view.cards, view.sections]) {
    if (!Array.isArray(children)) continue;
    for (const child of children) {
      const found = navbarIn(child);
      if (found) return found;
    }
  }
  return navbarIn(view.card);
}

function wantsNavigation(navbar) {
  // An explicit empty route list hides the normal bar too. A malformed or
  // missing list in a marked dashboard must still leave a recovery action.
  return !Array.isArray(navbar?.routes) || navbar.routes.length > 0 || navbar.current_room?.enabled === true;
}

export function needsEntryRecovery(root, pathname) {
  const [, panel, page] = pathname.split('/');
  if (!root?.isConnected || !root.shadowRoot || !panel || root.lovelace?.editMode
    || (root.panel?.url_path || root.panel?.config?.url_path) !== panel) return false;
  const real = root.shadowRoot.querySelector('[data-marao-navigation-surface]');
  if (navbarHasUsableDestination(real)) return false;
  const config = root.lovelace?.rawConfig || root.lovelace?.config;
  if (!config) return false;
  if (Object.hasOwn(config, 'marao')) return wantsNavigation(config.marao?.navbar);
  const views = root.lovelace?.config?.views || config.views;
  const view = Array.isArray(views) && (page ? views.find((v, i) => String(v?.path ?? i) === page) : views[0]);
  const navbar = navbarIn(view);
  if (navbar) return wantsNavigation(navbar);
  return config.strategy?.type === 'custom:marao-dashboard';
}

// Check the shadow trees only on explicit interaction. HA and Marao can
// portal their dialogs outside the dashboard root.
function activeOverlay(tree, dirtyEditors = false) {
  for (const node of tree.querySelectorAll('*')) {
    if (dirtyEditors && node.localName === 'marao-dashboard-panel' && (node._dirty || node._busy)) return true;
    if (!dirtyEditors && (node.matches('dialog:modal') || node.localName === 'ha-dialog' && node.open
      || node.localName === 'marao-popup-card' && node._open)) return true;
    if (node.shadowRoot && activeOverlay(node.shadowRoot, dirtyEditors)) return true;
  }
  return false;
}

function makeBar(root, packageInfo) {
  const nav = document.createElement('nav');
  nav.dataset.maraoEntryRecovery = '';
  nav.style.cssText = 'position:fixed;z-index:1001;bottom:calc(24px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));inset-inline:0;margin-inline:auto;width:max-content;max-width:calc(100% - 24px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px));text-align:center;font-family:var(--primary-font-family,Montserrat,system-ui,sans-serif)';
  const button = document.createElement('button');
  button.type = 'button';
  button.style.cssText = 'border:0;border-radius:32px;min-width:48px;min-height:48px;max-width:100%;padding:8px 18px;font:inherit;font-weight:600;overflow-wrap:anywhere;cursor:pointer;background:var(--primary-color,#506f79);color:var(--text-primary-color,#fff);box-shadow:0 3px 14px #0004';
  const message = document.createElement('div');
  message.setAttribute('role','status');
  message.style.cssText = 'margin-bottom:6px;border-radius:14px;padding:8px 12px;overflow-wrap:anywhere;color:var(--primary-text-color,#202124);background:var(--card-background-color,#fff)';
  nav.append(message, button);
  let state;
  const render = () => {
    const t = words[languageCode(root.hass)] || words.en;
    nav.setAttribute('aria-label', t.nav);
    button.textContent = t.action;
    button.disabled = state === 'refreshing';
    message.hidden = !state;
    message.textContent = state ? (t[state] || t.failed) : '';
  };
  button.addEventListener('click', () => {
    if (button.disabled || !nav.isConnected || !needsEntryRecovery(root, window.location.pathname)) return;
    for (let node = nav; node; node = node.parentElement || node.getRootNode()?.host) if (node.inert) return;
    if (activeOverlay(document)) return;
    window.dispatchEvent(new CustomEvent('haptic', {detail:'heavy'}));
    navigator.vibrate?.(50);
    refreshFrontend({
      packageInfo,
      isDirty: () => root.lovelace?.editMode || window.isDirtyState
        || [...(window.MaraoEditorPanels || [])].some(panel => panel._dirty || panel._busy) || activeOverlay(document, true),
      onStatus: next => {state = next; render();},
    }).catch(() => { /* onStatus exposes the failure and restores the retry button. */ });
  });
  render();
  return {nav, render};
}

export function installEntryRecovery({entryURL, manifestURL}) {
  if (window.MaraoEntryRecovery) return;
  const packageInfo = {entryURL, manifestURL, rootURL:new URL('./', entryURL).href};
  let root, bar, observedSurface, scheduled = false, previous = [];
  const controller = {
    hostUpdated() {
      // Entity updates do not change navigation ownership.
      const current = [root?.lovelace?.config, root?.lovelace?.rawConfig, root?.lovelace?.editMode,
        root?.panel?.url_path, window.location.pathname, languageCode(root?.hass)];
      if (current.some((value, i) => value !== previous[i])) {
        previous = current;
        sync();
        bar?.render();
      }
    },
    hostDisconnected:schedule,
  };
  const rootChanges = new MutationObserver(sync);
  const surfaceChanges = new MutationObserver(sync);
  function sync() {
    const real = root?.shadowRoot?.querySelector('[data-marao-navigation-surface]');
    if (observedSurface !== real) {
      surfaceChanges.disconnect();
      if (real) {
        surfaceChanges.observe(real, {attributes:true, attributeFilter:['hidden','data-empty','data-configuration-error']});
        if (real.shadowRoot) surfaceChanges.observe(real.shadowRoot, {childList:true, subtree:true, attributes:true,
          attributeFilter:['disabled','aria-disabled','data-usable-overflow']});
      }
      observedSurface = real;
    }
    if (!needsEntryRecovery(root, window.location.pathname)) {
      bar?.nav.remove(); bar = undefined;
      return;
    }
    if (!bar) {
      bar = makeBar(root, packageInfo);
      root.shadowRoot.append(bar.nav);
    }
  }
  // HA renders the Lovelace panel into the light DOM of its panel resolver.
  // Watch the shell at these boundaries without observing cards or entities.
  const shellChanges = new MutationObserver(schedule);
  function discover() {
    scheduled = false;
    shellChanges.disconnect();
    let tree = document, next;
    for (const tag of ['home-assistant','home-assistant-main','ha-panel-lovelace','hui-root']) {
      if (!tree) break;
      shellChanges.observe(tree, {childList:true, subtree:true});
      const node = tree.querySelector(tag);
      if (tag === 'hui-root' && node?.shadowRoot) next = node;
      tree = node?.shadowRoot;
    }
    if (next !== root) {
      root?.removeController?.(controller);
      bar?.nav.remove(); bar = undefined;
      rootChanges.disconnect();
      root = next;
      previous = [];
      if (root?.shadowRoot) {
        rootChanges.observe(root.shadowRoot, {childList:true});
        root.addController?.(controller);
      }
    }
    sync();
  }
  function schedule() {
    if (!scheduled) {scheduled = true; queueMicrotask(discover);}
  }
  window.MaraoEntryRecovery = true;
  for (const event of ['location-changed','popstate','pageshow']) window.addEventListener(event, schedule);
  for (const tag of ['home-assistant','home-assistant-main','ha-panel-lovelace','hui-root']) customElements.whenDefined(tag).then(schedule);
  schedule();
}
