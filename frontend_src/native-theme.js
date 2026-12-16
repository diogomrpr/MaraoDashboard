import theme from '../custom_components/marao_dashboard/frontend/themes/MaraoDashboard/marao-dashboard.yaml';
import {DASHBOARD_THEME_CHANGED, findNativeHost, reconcileThemeProperties} from '../custom_components/marao_dashboard/frontend/MaraoNativeContext.js';

const originals = new WeakMap();
const dashboardModes = new WeakMap();

export function releaseTheme(root) {
  if (dashboardModes.has(root)) return;
  const saved = originals.get(root);
  if (!saved) return;
  reconcileThemeProperties(root.style, saved, new Map());
  originals.delete(root);
}

export function applyTheme(root, hass) {
  if (!globalThis.window?.MaraoFrontendPackage || !root?.style) return;
  const host = findNativeHost(root) || root;
  const mode = dashboardModes.get(host) ?? (hass?.themes?.darkMode ? 'dark' : 'light');
  const {modes, ...base} = theme['Marao Dashboard'];
  const tokens = new Map(Object.entries({...base, ...modes[mode]})
    .map(([name, value]) => [name.startsWith('--') ? name : '--' + name, String(value)]));
  let saved = originals.get(root);
  if (!saved) { saved = new Map(); originals.set(root, saved); }
  reconcileThemeProperties(root.style, saved, tokens);
}

export function setDashboardTheme(root, hass, active) {
  const previous = dashboardModes.get(root);
  const mode = active ? (hass?.themes?.darkMode ? 'dark' : 'light') : undefined;
  if (active) {
    dashboardModes.set(root, mode);
    applyTheme(root, hass);
  } else if (previous) {
    dashboardModes.delete(root);
    releaseTheme(root);
  }
  if (previous !== mode) root.dispatchEvent(new Event(DASHBOARD_THEME_CHANGED));
}
