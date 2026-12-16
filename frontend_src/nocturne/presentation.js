import base from './base.css';
import readings from './readings.css';
import special from './special.css';
import climate from './climate.css';
import {outlineRules} from './icons.js';

const active = new WeakMap();
const sheets = new WeakMap();
let css;

function styles() {
  if (!css) {
    // The package resolver supplies the content-addressed asset. Only a
    // rendered weather surface fetches the image.
    const forest = new URL('./brand/nocturne-forest.jpg', import.meta.url).href;
    css = [base, readings.replace('url("nocturne-forest.jpg")', `url("${forest}")`),
      special, climate, outlineRules()].join('\n');
  }
  return css;
}

function installStyles(root) {
  const doc = root.ownerDocument;
  if (!root.host) {
    // HA provides popup context from outside the dashboard. Scope the
    // stylesheet to its parent overlay, including when several sheets open.
    const style = doc.createElement('style');
    style.textContent = `@scope { ${styles()} }`;
    root.append(style);
    return () => style.remove();
  }
  let sheet = sheets.get(doc);
  if (!sheet) {
    sheet = new doc.defaultView.CSSStyleSheet();
    sheet.replaceSync(styles());
    sheets.set(doc, sheet);
  }
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  return () => { root.adoptedStyleSheets = root.adoptedStyleSheets.filter(item => item !== sheet); };
}

function attribute(node, key, value) {
  if (!value) node.removeAttribute(key);
  else if (node.getAttribute(key) !== value) node.setAttribute(key, value);
}

// Use the gallery's outline equivalents for ordinary domain defaults.
// Keep explicit icons, device-class artwork and safety state indicators.
const outlines = new Map(Object.entries({
  light:'lightbulb', switch:'power-socket-eu', person:'account', sensor:'eye',
  climate:'thermostat', fan:'fan', media_player:'television', scene:'palette',
}));

function identify(root) {
  const host = root.host;
  if (host?.localName === 'marao-card') {
    const {template, entity} = host._config;
    const card = root.querySelector('ha-card');
    const fill = card?.style.getPropertyValue('--marao-card-background');
    const state = template === 'md_climate_card' && host._hass?.states?.[entity];
    attribute(host, 'data-nd-template', template);
    attribute(host, 'data-nd-active', fill && !card.querySelector('.fault-surface,.has-problem') && 'true');
    attribute(host, 'data-nd-hvac', state?.attributes?.hvac_action || state?.state);
  }
  for (const icon of root.querySelectorAll('ha-state-icon')) {
    const state = icon.stateObj;
    const fallback = !state?.attributes?.device_class && outlines.get(state?.entity_id?.split('.')[0]);
    attribute(icon, 'data-nd-icon', icon.getAttribute('icon') || state?.attributes?.icon || (fallback && 'mdi:' + fallback));
  }
}

// Native cards can mount specialty renderers, group members and forecasts
// asynchronously. Observe only owned roots and leave HA components opaque.
// Nested native cards have their own applyTheme/releaseTheme lifecycle.
function bind(root) {
  const removeStyles = installStyles(root);
  const children = new Map();
  function visit(node) {
    if (node.nodeType !== 1) return;
    if (node.localName.startsWith('marao-') && node.shadowRoot) {
      if (node.constructor.template || node.constructor.feature || node._stopNocturne
        || node.matches('marao-card,marao-control-grid,marao-power-history-card')) return;
      if (!children.has(node)) children.set(node, bind(node.shadowRoot));
    }
    for (const child of node.children) visit(child);
  }
  const observer = new MutationObserver(records => {
    for (const [node, release] of children) {
      if (!root.contains(node)) { release(); children.delete(node); }
    }
    for (const record of records) {
      for (const node of record.addedNodes) if (root.contains(node)) visit(node);
    }
    identify(root);
  });
  const options = {childList:true, subtree:true};
  if (root.host?.localName === 'marao-card') options.attributeFilter = ['style','class'];
  observer.observe(root, options);
  for (const node of root.children) visit(node);
  identify(root);
  return () => {
    observer.disconnect();
    for (const release of children.values()) release();
    removeStyles();
    if (root.host?.localName === 'marao-card') {
      for (const name of ['template','active','hvac']) root.host.removeAttribute('data-nd-' + name);
    }
    for (const icon of root.querySelectorAll('[data-nd-icon]')) icon.removeAttribute('data-nd-icon');
  };
}

export function enableNocturne(surface) {
  if (active.has(surface)) return;
  const root = surface.shadowRoot || (surface.classList?.contains('marao-popup-overlay') && surface);
  if (root) active.set(surface, bind(root));
}

export function releaseNocturne(surface) {
  active.get(surface)?.();
  active.delete(surface);
}
