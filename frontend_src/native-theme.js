import theme from '../custom_components/marao_dashboard/frontend/themes/MaraoDashboard/marao-dashboard.yaml';
import {DASHBOARD_THEME_CHANGED, findNativeHost, reconcileThemeProperties} from '../custom_components/marao_dashboard/frontend/MaraoNativeContext.js';
import {enableNocturne, releaseNocturne} from './nocturne/presentation.js';

export {releaseNocturne};
const originals = new WeakMap();
const dashboardThemes = new WeakMap();

export function syncNocturne(surface, owner) {
  const dashboard = dashboardThemes.get(findNativeHost(owner));
  if (dashboard?.appearance === 'nocturne' && dashboard.mode === 'dark') enableNocturne(surface);
  else releaseNocturne(surface);
}

// Gallery cards, specialty hosts and navigation may also mount directly
// in a view, without a catalog wrapper to forward theme changes.
export function watchNocturne(surface, owner = surface, onChange) {
  const host = findNativeHost(owner);
  if (!host) return;
  const changed = () => {
    syncNocturne(surface, host);
    onChange?.(host);
  };
  host.addEventListener?.(DASHBOARD_THEME_CHANGED, changed);
  syncNocturne(surface, host);
  return () => {
    host.removeEventListener?.(DASHBOARD_THEME_CHANGED, changed);
    releaseNocturne(surface);
  };
}

export function releaseTheme(root) {
  if (dashboardThemes.has(root)) return;
  releaseNocturne(root);
  const saved = originals.get(root);
  if (!saved) return;
  reconcileThemeProperties(root.style, saved, new Map());
  originals.delete(root);
}

export function applyTheme(root, hass) {
  if (!globalThis.window?.MaraoFrontendPackage || !root?.style) return;
  const host = findNativeHost(root) || root;
  const dashboard = dashboardThemes.get(host);
  const mode = dashboard?.mode ?? (hass?.themes?.darkMode ? 'dark' : 'light');
  const {modes, ...base} = theme['Marao Dashboard'];
  // Nocturne overrides the same semantic tokens within the active host.
  const variant = dashboard?.appearance === 'nocturne' ? theme['Marão Nocturne'] : undefined;
  const {modes: variantModes, ...variantBase} = variant ?? {};
  const tokens = new Map(Object.entries({...base, ...modes[mode], ...variantBase, ...variantModes?.[mode]})
    .map(([name, value]) => [name.startsWith('--') ? name : '--' + name, String(value)]));
  // The HA edit header needs its own colors, even when the canvas uses Nocturne.
  if (root === host && host.lovelace?.editMode && variant) {
    for (const key of ['app-header-background-color', 'app-header-text-color']) tokens.delete(`--${key}`);
  }
  let saved = originals.get(root);
  if (!saved) { saved = new Map(); originals.set(root, saved); }
  reconcileThemeProperties(root.style, saved, tokens);
  if (root !== host) syncNocturne(root, host);
  else releaseNocturne(root);
}

export function setDashboardTheme(root, hass, appearance) {
  const previous = dashboardThemes.get(root);
  // A disposable design build can preview one palette on one dashboard.
  // Normal packages always follow the client's Home Assistant preference.
  const preview = typeof MARAO_NOCTURNE_PREVIEW_PATH === 'string' && MARAO_NOCTURNE_PREVIEW_PATH;
  const darkPreview = preview && appearance === 'nocturne'
    && (root.panel?.url_path || root.panel?.config?.url_path || globalThis.location?.pathname?.split('/')[1]) === preview;
  const mode = darkPreview || hass?.themes?.darkMode ? 'dark' : 'light';
  if (appearance) {
    dashboardThemes.set(root, {appearance, mode});
    applyTheme(root, hass);
  } else if (previous) {
    dashboardThemes.delete(root);
    releaseTheme(root);
  }
  if (previous?.appearance !== appearance || (appearance && previous?.mode !== mode)) root.dispatchEvent(new Event(DASHBOARD_THEME_CHANGED));
}
