import {languageCode} from './MaraoLocale.js';
import {watchNocturne} from './MaraoTheme.js';
import {cameraEventsStub, refreshCardMetadata} from './MaraoNativeCardMetadata.js';

const query = new URL(import.meta.url).search;
const features = {
  'marao-floor-plan-card': {file:'MaraoFloorPlanCard.js', size:config => config?.full_page ? 12 : 6},
  'marao-schedules-runtime': {file:'MaraoSchedules.js', size:() => 5},
  'marao-state-timeline-card': {file:'MaraoRuntime.js', size:() => 3, history:true, grid:{columns:12, rows:3, min_columns:6, min_rows:3}},
  'marao-energy-period-card': {file:'MaraoRuntime.js', size:config => config?.popup ? 5 : 2, history:true},
  'marao-camera-events-card': {file:'MaraoFrigateEventsCard.js', size:() => 8, cameraEvents:true, grid:{columns:12, rows:8, min_rows:4}},
};
features['marao-frigate-events-card'] = features['marao-camera-events-card'];
const rendererTag = tag => (tag === 'marao-frigate-events-card' ? 'marao-camera-events-card' : tag) + '-renderer';
const Element = globalThis.HTMLElement || class {};

class MaraoSpecialtyCard extends Element {
  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('Invalid Marao card configuration.');
    this._config = config;
    if (this._card) this._card.setConfig(config);
    else this._mount();
  }
  set hass(value) { this._hass = value; if (this._card) this._card.hass = value; }
  get hass() { return this._hass; }
  set preview(value) { this._preview = value; if (this._card) this._card.preview = value; }
  get preview() { return this._preview; }
  set nativeOwner(value) { this._owner = value; if (this._card) this._card.nativeOwner = value; }
  get nativeOwner() { return this._owner; }
  getCardSize() { return this.constructor.feature.size(this._config); }
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({mode:'open'});
    if (!this._config && this.localName === 'marao-state-timeline-card' && this.hasAttribute('entity')) {
      this._config = {entity:this.getAttribute('entity'), name:decodeURIComponent(this.getAttribute('data-name') || '')};
      this._hass ??= this.getRootNode()?.host?._hass;
    }
    this._mount();
    this._stopNocturne = watchNocturne(this);
  }
  disconnectedCallback() {
    this._stopNocturne?.();
    this._stopNocturne = null;
  }
  async _mount() {
    if (!this.isConnected || !this._config || this._card || this._loading) return;
    const root = this.shadowRoot || this.attachShadow({mode:'open'});
    const style = document.createElement('style'); style.textContent = ':host{display:block;min-width:0}';
    const loading = document.createElement('ha-circular-progress');
    loading.active = true; loading.setAttribute('role','status');
    loading.setAttribute('aria-label', this._text('Loading card…', 'A carregar cartão…'));
    root.replaceChildren(style, loading);
    this._loading = true;
    try {
      const tag = rendererTag(this.localName);
      if (!customElements.get(tag)) {
        await window.MaraoDashboardRuntime.requestFeature(this.constructor.feature.file);
      }
      if (!this.isConnected) return;
      if (!customElements.get(tag)) throw new Error(this._text('Card renderer is unavailable.', 'O cartão não está disponível.'));
      const card = document.createElement(tag);
      card.nativeOwner = this._owner; card.preview = this._preview;
      card.setConfig(this._config);
      root.replaceChildren(style, card);
      this._card = card;
      if (this._hass !== undefined) card.hass = this._hass;
    } catch (error) {
      if (!this.isConnected) return;
      const message = document.createElement('p'); message.setAttribute('role','alert');
      message.textContent = this._text('Card could not load.', 'Não foi possível carregar o cartão.') + ' ' + error.message;
      const retry = document.createElement('button'); retry.type = 'button';
      retry.style.cssText = 'min-height:48px;min-width:48px;font:inherit';
      retry.textContent = this._text('Retry', 'Tentar novamente');
      retry.onclick = () => { window.MaraoDashboard?.haptic?.('heavy'); this._mount(); };
      root.replaceChildren(style, message, retry);
    } finally { this._loading = false; }
  }
  _text(en, pt) { return languageCode(this._hass) === 'pt' ? pt : en; }
}

function registerHost(tag) {
  if (customElements.get(tag)) return;
  const feature = features[tag];
  class Host extends MaraoSpecialtyCard { static feature = feature; }
  if (feature.grid) Host.prototype.getGridOptions = () => ({...feature.grid});
  if (feature.history || feature.cameraEvents) Host.getConfigElement = async () => {
    await import(new URL(`./MaraoNativeCardEditor.js${query}`, import.meta.url));
    return document.createElement('marao-native-card-editor');
  };
  if (feature.cameraEvents) Host.getStubConfig = (hass, entities, fallback) => {
    refreshCardMetadata(hass);
    return cameraEventsStub(hass, entities, fallback);
  };
  customElements.define(tag, Host);
}

export function registerSpecialtyRenderer(tag, constructor) {
  if (!globalThis.customElements) return;
  const renderer = rendererTag(tag);
  if (!customElements.get(renderer)) customElements.define(renderer, constructor);
  // A historical standalone resource can arrive before the full Marao entry.
  registerHost(tag);
  if (tag === 'marao-camera-events-card') registerHost('marao-frigate-events-card');
}

export function installFeatureRuntime(load) {
  const state = window.MaraoDashboardRuntime ||= {};
  if (!state.requestFeature) {
    const requests = new Map();
    state.requestFeature = file => {
      if (!requests.has(file)) requests.set(file, Promise.resolve().then(() => load(file)).catch(error => {
        requests.delete(file);
        throw error;
      }));
      return requests.get(file);
    };
  }
  for (const tag of Object.keys(features)) registerHost(tag);
  return state;
}
