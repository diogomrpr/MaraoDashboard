import { languageCode } from '../custom_components/marao_dashboard/frontend/MaraoLocale.js';
import {refreshCardMetadata} from './native-card-language.js';
import {readSettings} from './dashboard-settings-validation.js';
import {createPopupCoordinator} from './popup-coordinator.js';
// Cached older loaders publish installed metadata before loading this graph.
if (globalThis.window?.MaraoInstalledFrontendPackage && !window.MaraoFrontendPackage) {
  window.MaraoFrontendPackage = window.MaraoInstalledFrontendPackage;
}
const query = new URL(import.meta.url).search;
const owner = globalThis[Symbol.for('marao.frontendCore')];
const navigation = await (owner && owner.identity === window.MaraoFrontendPackage?.identity
  ? owner.loadCoreModule('MaraoNavigation.js') : import(new URL(`./MaraoNavigation.js${query}`, import.meta.url)));
const controllers = new Map();
const rootPath = () => globalThis.location?.pathname.split('/')[1];
let scheduled = false, observer;

export function nativeHostCompatible(root) {
  return typeof root?.addController === 'function' && typeof root?.removeController === 'function' && typeof root.lovelace?.setEditMode === 'function';
}

export function findDashboardHost(path) {
  const matches=[...controllers.values()].filter(({root,path:ownerPath})=>root.isConnected && (root.panel?.url_path || root.panel?.config?.url_path || ownerPath)===path);
  return matches.length===1 ? matches[0].root : null;
}

function syncViewContent(controller, root) {
  const runtime = globalThis.window?.MaraoDashboardRuntime;
  if (!runtime?.loadViewContent) return;
  const views = root.lovelace?.config?.views || root.lovelace?.rawConfig?.views;
  if (!Array.isArray(views)) return;
  let page;
  try {page = decodeURIComponent(location.pathname.split('/')[2] || '');} catch {return;}
  const view = page ? views.find((item, index) => String(item?.path ?? index) === page) : views[0];
  if (controller.contentView === view && controller.contentPath === location.pathname) return;
  controller.contentView = view;
  controller.contentPath = location.pathname;
  // HA can mount a raw custom card without ever creating a native Marao adapter.
  // Its current view (including ordinary dashboards without Marao settings) owns the request.
  if (view) runtime.loadViewContent(view);
}

export function attachDashboardHost(root) {
  if (controllers.has(root)) return controllers.get(root);
  if (!nativeHostCompatible(root)) return undefined;
  const controller = {
    root,
    popups:createPopupCoordinator(root),
    hostConnected() { this.sync(); },
    hostUpdated() { this.sync(); },
    hostDisconnected() {
      this.popups.dispose();
      navigation.setDashboardNavigation(root, null);
      controllers.delete(root);root.removeController(this);scheduleDiscovery();
    },
    sync() {
      refreshCardMetadata(root.hass);
      this.popups.sync();
      const path = rootPath(), config = root.lovelace?.rawConfig || root.lovelace?.config;
      const ownPath = root.panel?.url_path || root.panel?.config?.url_path || this.path;
      if (!root.isConnected || ownPath && ownPath !== path) {navigation.setDashboardNavigation(root, null);return;}
      syncViewContent(this, root);
      if (!config || config.strategy) {navigation.setDashboardNavigation(root, null);return;}
      this.path ||= path;
      try {
        const settings = readSettings(config, navigation.locationError);
        navigation.setDashboardNavigation(root, settings ? {...settings.navbar,
          show_cache_reset: settings.show_cache_reset !== false, show_editor_button: settings.show_editor_button !== false,
          dashboard_root: path, native_editor: true} : null);
        this.error?.remove();this.error=null;
      } catch (error) {
        navigation.setDashboardNavigation(root, null);
        if (!this.error) {this.error=document.createElement('p');this.error.setAttribute('role','alert');this.error.dataset.maraoSettingsError='';root.shadowRoot?.append(this.error);}
        this.error.textContent = languageCode(root.hass) === 'pt' ? 'A configuração Marao não é suportada. Abra o editor do Home Assistant para a corrigir.' : 'Unsupported Marao settings. Open the Home Assistant editor to correct them.';
      }
    },
  };
  controllers.set(root, controller);root.addController(controller);controller.sync();
  return controller;
}

export function discoverDashboardHosts() {
  scheduled = false;
  const shadows = [];
  const visit = tree => {
    if (!tree?.querySelectorAll) return;
    for (const node of tree.querySelectorAll('*')) {
      if (node.localName === 'hui-root') {
        const attached=attachDashboardHost(node);
        if (!attached && node.shadowRoot) shadows.push(node.shadowRoot);
        continue;
      }
      if (node.shadowRoot && !node.closest?.('[data-marao-navigation-surface]')) {shadows.push(node.shadowRoot);visit(node.shadowRoot);}
    }
  };
  visit(document);
  // Observe HA's host path too: a document observer cannot see shadow-root replacements.
  observer ||= new MutationObserver(scheduleDiscovery);observer.disconnect();observer.observe(document,{childList:true,subtree:true});
  for (const shadow of shadows) if (shadow.host?.localName !== 'hui-root' && !shadow.host?.localName?.startsWith('marao-')) observer.observe(shadow,{childList:true});
  for (const controller of controllers.values()) controller.sync();
}
function scheduleDiscovery() {if (!scheduled) {scheduled=true;queueMicrotask(discoverDashboardHosts);}}

if (globalThis.window && globalThis.document && !window.MaraoNativeBootstrap) {
  window.MaraoNativeBootstrap = {refresh:discoverDashboardHosts,compatible:nativeHostCompatible,findHost:findDashboardHost};
  for (const event of ['location-changed','popstate']) window.addEventListener(event, scheduleDiscovery);
  customElements.whenDefined('hui-root').then(scheduleDiscovery);
  scheduleDiscovery();
}
