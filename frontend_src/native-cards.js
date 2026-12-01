import { languageCode } from '../custom_components/marao_dashboard/frontend/MaraoLocale.js';
import {findNativeHost,nativeDashboardConfig,nativeEditing} from '../custom_components/marao_dashboard/frontend/MaraoNativeContext.js';
import { energyUnits, nativeCardEntries } from './native-card-data.js';
import { uid } from './schedule-model.js';
import { composeNativeCard, nativeCardDescriptor, nativeCardType, validateNativeCardConfig } from './card-composition.js';
import {cameraEventsStub, nativeCandidates, nativeCardLabel, registerCardMetadata, refreshCardMetadata} from './native-card-metadata.js';
import {isAccess} from '../custom_components/marao_dashboard/frontend/MaraoSource.js';
import { resolveRoomPageLights } from './room-page-lights.js';

const copy = value => structuredClone(value);
const query = new URL(import.meta.url).search;
let themeModule;
function loadTheme() {
  const owner = globalThis[Symbol.for('marao.frontendCore')];
  return themeModule ||= (owner && owner.identity === window.MaraoFrontendPackage?.identity
    ? owner.loadCoreModule('MaraoTheme.js') : import(new URL(`./MaraoTheme.js${query}`, import.meta.url)))
    .catch(error => { themeModule = null; throw error; });
}
const HTMLElementBase = globalThis.HTMLElement || class {};
const compact = new Set(['md_base_card', 'md_light_card', 'md_sensor_card', 'md_switch_card', 'md_number_card',
  'md_battery_card', 'md_navigation_card', 'md_room_card', 'md_entity_group_card', 'md_scene_collection_card', 'md_media_app_card']);
let nextInstance = 0;
const sessionId = globalThis.crypto?.randomUUID?.().replaceAll('-', '') || Date.now().toString(36);

export function nativeCardStub(template, hass = {}, entities = [], entitiesFallback = []) {
  const entry = nativeCardEntries.find(card => card.id === template);
  if (!entry) throw new Error('Choose a supported Marao card type.');
  const compatible = id => {
    const domain = id.split('.')[0], attributes = hass.states[id].attributes || {};
    if (!entry.domains.includes(domain)) return false;
    if (domain === 'cover') {
      const access = isAccess({...attributes, entity_id:id, name:attributes.friendly_name});
      const feature=template==='md_access_slide_action_card'?1:template==='md_access_action_card'?2:0;
      if(feature&&attributes.supported_features!=null&&Number.isFinite(Number(attributes.supported_features))&&!(Number(attributes.supported_features)&feature))return false;
      if (['md_fan_card','md_cover_card'].includes(template) && access) return false;
      if (template === 'md_access_card') return access;
    }
    return !entry.device_classes?.length || domain !== 'sensor' || entry.device_classes.includes(attributes.device_class);
  };
  const entity = nativeCandidates(hass, entities, entitiesFallback).find(compatible);
  const config = { type: nativeCardType(template), template };
  if (entity && !entry.entity_optional) config.entity_id = entity;
  if (!entry.domains.length || entry.entity_optional) config.name = nativeCardLabel(entry.label, hass);
  if (entry.defaults) config.variables = copy(entry.defaults);
  if (['md_navigation_card', 'md_room_card'].includes(template)) config.tap_action = { action: 'none' };
  if (template === 'md_entity_group_card') Object.assign(config, { id: 'group', entity_type: 'light', entities: [], popup_filter: 'active' });
  if (['md_scene_collection_card','md_people_card'].includes(template)) config.entities = [];
  if(template==='md_schedules_card')Object.assign(config,{group_id:uid(),targets:[]});
  if (template === 'md_floor_plan_card') config.variables = { lights: [] };
  if (template === 'md_media_app_card') {
    const sources = hass.states?.[entity]?.attributes?.source_list;
    const source = Array.isArray(sources) ? sources.find(value => typeof value === 'string' && value.trim()) : undefined;
    if (source) config.variables = { ...config.variables, app_source: source };
  }
  return config;
}

export function nativeCardSetup(config) {
  const descriptor = nativeCardDescriptor(config), entry = nativeCardEntries.find(card => card.id === descriptor.template);
  const probe = copy(config);
  let message;
  // Validate all authored options, supplying only missing setup fields in this private probe.
  if (entry.domains.length && !entry.entity_optional && !descriptor.entity_id && !descriptor.entity) {
    probe.entity_id = `${entry.domains[0]}.marao_setup`;
    message = 'Choose an entity in the card editor.';
  }
  if (descriptor.template === 'md_media_app_card' && (descriptor.variables?.app_source === undefined || descriptor.variables.app_source === '')) {
    probe.variables = {...probe.variables, app_source:'setup'};
    message ||= 'Choose an app source in the card editor.';
  }
  if (descriptor.template === 'md_floor_plan_card' && (descriptor.variables?.image_id === undefined || descriptor.variables.image_id === '')) {
    probe.variables = {...probe.variables, image_id:'0'.repeat(32)};
    message = 'Upload a floor-plan image.';
  }
  if (descriptor.template === 'md_plex_library_card' && !descriptor.apple_tv?.plex) message ||= 'Choose a Plex server folder.';
  if (message) validateNativeCardConfig(probe);
  return message || null;
}

// These booleans alone were audited against MaraoCards' literal runtime branches.
// Context-derived defaults, targets and actions must never participate here.
export function nativeCardDefaults(template) {
  if (template === 'md_light_card') return {variables:{enable_slider:true, use_light_color:false}};
  if (template === 'md_fan_card') return {variables:{enable_slider:true}};
  return {};
}

function roleApplies(template, state) {
  const a = state.attributes || {}, numeric = String(state.state ?? '').trim() !== '' && Number.isFinite(Number(state.state));
  const unit = a.unit_of_measurement, deviceClass = a.device_class;
  if (template === 'md_energy_period_card') return numeric && energyUnits[unit]?.[0] === 'energy' && (!deviceClass || deviceClass === 'energy');
  if (template === 'md_battery_card') return numeric && deviceClass === 'battery' && unit === '%' && Number(state.state) >= 0 && Number(state.state) <= 100;
  if (template === 'md_graph_card') return numeric;
  // No standard HA metadata proves an appliance status or a weather sensor role.
  if (['md_dishwasher_card','md_washing_machine_card','md_toggle_graph_card'].includes(template)) return false;
  if (template === 'md_weather_card') return state.entity_id?.startsWith('weather.');
  if (template === 'md_wallbox_current_card') return numeric && deviceClass === 'current' && unit === 'A' && Number.isFinite(a.min) && Number.isFinite(a.max) && a.max > a.min;
  return true;
}

export function nativeEntitySuggestion(template,hass,entityId) {
  const entry=nativeCardEntries.find(card=>card.id===template),state=hass?.states?.[entityId],domain=entityId?.split('.')[0];
  if(!entry||entry.hidden||!nativeCandidates(hass,[entityId]).length)return null;
  if(template === 'md_people_card') {
    if(domain !== 'person') return null;
    const config = {...nativeCardStub(template,hass), entities:[entityId]};
    validateNativeCardConfig(config);
    return {config};
  }
  if(!entry.domains.includes(domain)||!roleApplies(template,{...state,entity_id:entityId}))return null;
  const config=nativeCardStub(template,hass,[entityId]);
  if(entry.entity_optional)config.entity_id=entityId;
  if(config.entity_id!==entityId)return null;
  const metadata={...state.attributes,entity_id:entityId,name:state.attributes?.friendly_name};
  try{validateNativeCardConfig(config,[metadata]);}catch{return null;}
  return {config};
}

export function nativeCardGridOptions(config) {
  const template = nativeCardDescriptor(config).template;
  if(template==='md_people_card')return {columns:12,rows:'auto',min_columns:3,min_rows:2};
  if(template==='md_schedules_card')return {columns:12,rows:'auto',min_columns:6,min_rows:2};
  let rows = compact.has(template) ? 2 : 3;
  if (template === 'md_title_card') rows = 1;
  if (['md_light_card', 'md_fan_card'].includes(template) && config.variables?.enable_slider !== false) rows = 3;
  if (['md_header_card', 'md_wallbox_current_card', 'md_alarm_controls_card'].includes(template)) rows = 4;
  if (['md_climate_card', 'md_dishwasher_card', 'md_weather_card'].includes(template)) rows = 'auto';
  if (template === 'md_camera_card') rows = 5;
  if (template === 'md_plex_library_card') rows = config.apple_tv?.plex?.display === 'popup' ? 3 : 'auto';
  if (template === 'md_floor_plan_card') rows = 8;
  if (template === 'md_media_card' && config.variables?.media_display === 'inline') rows = config.apple_tv?.plex ? 'auto' : config.apple_tv ? 12 : 5;
  const explicit = config.grid_options || {};
  const minimum = (preferred, saved) => Number.isFinite(saved) && saved > 0 ? Math.min(preferred, saved) : preferred;
  return { columns: compact.has(template) ? 6 : 12, rows,
    min_columns: minimum(compact.has(template) || template === 'md_title_card' ? 3 : 6, explicit.columns),
    min_rows: minimum(template === 'md_title_card' ? 1 : template === 'md_floor_plan_card' ? 4 : 2, explicit.rows) };
}

const nativeHost = findNativeHost;

function metadata(hass) {
  return Object.values(hass?.states || {}).map(entityMetadata);
}

function entityMetadata(state) {
  return { entity_id: state.entity_id,
    name: state.attributes?.friendly_name, unit_of_measurement: state.attributes?.unit_of_measurement,
    device_class: state.attributes?.device_class, supported_features: state.attributes?.supported_features };
}

/** One ordinary HA card. Runtime controls and detail sheets keep their shared owners. */
export class MaraoNativeCard extends HTMLElementBase {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._instanceId = `${sessionId}-${++nextInstance}`;
    this._children = [];
    this._renderVersion = 0;
    this.shadowRoot.innerHTML = '<style>:host{display:block;height:100%;min-width:0;min-height:0}#content{height:100%;min-width:0}#content>*{height:100%;min-width:0}p{font:inherit;color:var(--primary-text-color);overflow-wrap:anywhere}</style><div id="content"></div><div id="details"></div>';
    this._content = this.shadowRoot.querySelector('#content');
    this._details = this.shadowRoot.querySelector('#details');
    this._guard = event => {
      if (!this.preview) return;
      event.preventDefault(); event.stopImmediatePropagation();
    };
    for (const event of ['click', 'dblclick', 'contextmenu', 'pointerdown', 'pointerup', 'keydown']) this.shadowRoot.addEventListener(event, this._guard, true);
  }

  static async getConfigElement() {
    await import(new URL(`./MaraoNativeCardEditor.js${query}`, import.meta.url));
    return document.createElement('marao-native-card-editor');
  }

  setConfig(config) {
    this._setup = nativeCardSetup(config);
    const entities = metadata(this._hass);
    if (!this._setup) validateNativeCardConfig(config, entities);
    this._config = copy(config);
    this._compositionKey = null;
    // HA creates a card with its config before assigning hass or attaching it.
    if (this._hass || this.isConnected) this._refresh(entities);
  }

  set hass(value) { this._hass = value; refreshCardMetadata(value); this._refresh(); }
  get hass() { return this._hass; }
  get preview() { return Boolean(!this.isConnected || this._preview || this._host?.lovelace?.editMode || nativeEditing(this)); }
  set preview(value) { this._preview = Boolean(value); this._forward(); }
  getCardSize() { return this._children[0]?.getCardSize?.() || (this._config && Number.isFinite(nativeCardGridOptions(this._config).rows) ? nativeCardGridOptions(this._config).rows * 1.28 : 3); }
  getGridOptions() { return nativeCardGridOptions(this._config || { type: nativeCardType(this.constructor.template) }); }

  connectedCallback() {
    this._bindHost();
    loadTheme().then(theme => {
      this._theme = theme;
      if (this.isConnected) { this._themeError?.remove(); this._themeError = null; theme.applyTheme(this, this._hass); }
    }).catch(error => {
      if (!this.isConnected) return;
      this._themeError ||= document.createElement('p'); this._themeError.setAttribute('role', 'alert');
      this._themeError.textContent = `${languageCode(this._hass) === 'pt' ? 'Não foi possível carregar o tema Marao.' : 'The Marao theme could not load.'} ${error.message}`;
      this.shadowRoot.append(this._themeError);
    });
    this._refresh();
  }

  disconnectedCallback() {
    // Close sheets immediately; a move may reconnect this same occurrence.
    for (const child of this._children) child.preview = true;
    queueMicrotask(() => {
      if (this.isConnected) return;
      this._unbindHost();
      this._theme?.releaseTheme(this);
      ++this._renderVersion;
      this._compositionKey = null;
    });
  }

  _bindHost() {
    const host = nativeHost(this);
    if (this._host === host) return;
    this._unbindHost(); this._host = host;
    if (host?.addController && host?.removeController) {
      this._controller = { hostUpdated: () => this._refresh(), hostDisconnected: () => this._forward() };
      host.addController(this._controller);
    }
  }

  _unbindHost() {
    if (this._controller) this._host?.removeController?.(this._controller);
    this._controller = null; this._host = null;
  }

  _forward() {
    if (this.isConnected) this._theme?.applyTheme(this, this._hass);
    const preview = this.preview;
    this._content.inert = preview;
    for (const child of this._children) {
      child.climateDetail = this._climateDetail;
      child.nativeOwner = this;
      child.preview = preview;
      child.hass = this._hass;
    }
  }

  _refresh(entities) {
    if (!this._config) return;
    this._bindHost();
    const dashboardRoot = this._host?.panel?.url_path || globalThis.location?.pathname.split('/')[1] || 'marao-dashboard';
    const language = languageCode(this._hass);
    const editorHost = !this._host && this._config.light_source_pages && nativeEditing(this)
      ? globalThis.window?.MaraoNativeBootstrap?.findHost?.(dashboardRoot) : undefined;
    const dashboard=nativeDashboardConfig((this._host || editorHost)?.lovelace);
    let viewHost=this;while(viewHost&&viewHost.localName!=='hui-view')viewHost=viewHost.parentNode||viewHost.host||viewHost.getRootNode?.()?.host;
    const currentView=dashboard?.views?.[viewHost?.index ?? this._host?.lovelace?.current_view];
    this._climateDetail=currentView?.marao_popup?.family==='md_climate_card' && currentView.marao_popup.settings.entity_id===(this._config.entity_id||this._config.entity);
    const roomLights = resolveRoomPageLights(this._config.light_source_pages, dashboard);
    let keyEntities, source;
    if (!roomLights && this._config.popup_view) {
      // A linked view can supply members outside this card's entity list.
      entities ??= metadata(this._hass);
      keyEntities = entities;
      source = dashboard?.views?.filter((view, index) => String(view.path ?? index) === this._config.popup_view);
    } else {
      const ids = new Set([this._config.entity_id || this._config.entity]);
      if (Array.isArray(this._config.entities)) {
        for (const member of this._config.entities) ids.add(typeof member === 'string' ? member : member.entity_id);
      }
      for (const id of roomLights?.ids ?? []) ids.add(id);
      keyEntities = [];
      for (const id of ids) {
        const state = this._hass?.states?.[id];
        if (state) keyEntities.push(entityMetadata(state));
      }
    }
    const key = JSON.stringify([dashboardRoot, language, source, roomLights, keyEntities]);
    if (this._compositionKey === key) { this._forward(); return; }
    this._compositionKey = key;
    this._mount({ entities: entities ?? metadata(this._hass), dashboardRoot, language, dashboard, roomLights });
  }

  async _mount(context) {
    const version = ++this._renderVersion;
    // Old detail owners must be closed before replacement can claim any hash.
    for (const child of this._children) child.preview = true;
    try {
      if (this._setup) {
        this._children = []; this._details.replaceChildren();
        const surface = document.createElement('ha-card'), message = document.createElement('p');
        surface.style.cssText = 'padding:16px;box-sizing:border-box;height:100%;font-family:var(--primary-font-family,inherit);background:var(--ha-card-background);border-radius:var(--ha-card-border-radius,24px)';
        message.textContent = nativeCardLabel(this._setup, this._hass); surface.append(message);
        this._content.replaceChildren(surface); this._forward();
        return;
      }
      const { card, popups } = composeNativeCard(this._config, { ...context, instanceId: this._instanceId });
      if (this._config.apple_tv?.plex && typeof this._config.apple_tv.plex === 'object') await import(new URL(`./MaraoPlex.js${query}`,import.meta.url));
      const configs = [card, ...popups];
      if (configs.some(config => config.type.startsWith('custom:marao-') && !customElements.get(config.type.slice(7))) && window.MaraoDashboardRuntime?.ready) {
        this._content.innerHTML = '<ha-card role="status" style="display:grid;place-items:center;height:100%;min-height:56px"><ha-circular-progress active></ha-circular-progress></ha-card>';
        this._content.querySelector('[role="status"]').setAttribute('aria-label',nativeCardLabel('Loading Home Assistant cards…',this._hass));
        await (window.MaraoDashboardRuntime.requestContent?.(configs.map(config => config.type), this._content.firstElementChild) || window.MaraoDashboardRuntime.ready);
        if (version !== this._renderVersion) return;
      }
      const local = configs.every(config => config.type.startsWith('custom:') && customElements.get(config.type.slice(7)));
      const helpers = local ? { createCardElement(config) { const child = document.createElement(config.type.slice(7)); child.setConfig(config); return child; } } : await globalThis.loadCardHelpers?.();
      if (!helpers?.createCardElement) throw new Error(nativeCardLabel('Loading Home Assistant cards…', this._hass));
      if (version !== this._renderVersion) return;
      const children = configs.map(config => {
        const child = helpers.createCardElement(config);
        child.nativeOwner = this; child.preview = this.preview;
        if (config.type === 'custom:marao-card' && config.template !== 'md_title_card') child.setAttribute('data-marao-control-cell', '');
        return child;
      });
      this._children = children;
      this._content.replaceChildren(children[0]);
      this._details.replaceChildren(...children.slice(1));
      if (context.roomLights?.missing) {
        const alert = document.createElement('p');
        alert.setAttribute('role', 'alert');
        alert.textContent = nativeCardLabel('Check the selected room page', this._hass) + ': ' + context.roomLights.missing;
        this._details.prepend(alert);
      }
      this._forward();
    } catch (error) {
      if (version !== this._renderVersion) return;
      this._children = []; this._details.replaceChildren();
      const message = document.createElement('p'); message.setAttribute('role', 'alert');
      message.textContent = nativeCardLabel(error.message, this._hass);
      this._content.replaceChildren(message);
      if (languageCode(this._hass) === 'pt' && message.textContent === error.message) {
        // Arbitrary validation/renderer errors may need the complete dictionary.
        try {
          const {editorLabel} = await import(new URL(`./MaraoErrorLabels.js${query}`, import.meta.url));
          if (version === this._renderVersion) message.textContent = editorLabel(error.message, this._hass);
        } catch (translationError) {
          if (version === this._renderVersion) message.textContent += ' ' + translationError.message;
        }
      }
    }
  }
}

// The raw Camera Events card is also a picker entry. Its editor and a newly
// created preview must work before the active view contains a saved event card.
class CameraEventsEntry extends HTMLElementBase {
  static getStubConfig(hass, entities, fallback) {return cameraEventsStub(hass, entities, fallback);}
  static getConfigElement() {return MaraoNativeCard.getConfigElement();}
  getGridOptions() {return {columns:12, rows:8, min_rows:4};}
  getCardSize() {return 8;}
  setConfig(config) {
    this._config = config;
    if (this._card) this._card.setConfig(config);
    else this._mount();
  }
  set hass(value) {this._hass = value; if (this._card) this._card.hass = value;}
  set preview(value) {this._preview = value; if (this._card) this._card.preview = value;}
  connectedCallback() {this._mount();}
  async _mount() {
    if (!this.isConnected || !this._config || this._card || this._loading) return;
    const host = this.shadowRoot || this.attachShadow({mode:'open'});
    this._loading = true;
    try {
      const runtime = globalThis.window?.MaraoDashboardRuntime;
      if (runtime?.requestContent) await runtime.requestContent(['custom:marao-camera-events-card']);
      else await import(new URL(`./MaraoFrigateEventsCard.js${query}`, import.meta.url));
      if (!this.isConnected) return;
      const card = document.createElement('marao-frigate-events-card');
      card.nativeOwner = this.nativeOwner || this;
      card.preview = this._preview;
      card.setConfig(this._config);
      if (this._hass) card.hass = this._hass;
      host.replaceChildren(card);
      this._card = card;
    } catch (error) {
      if (!this.isConnected) return;
      const message = document.createElement('p');message.setAttribute('role','alert');
      message.textContent = error.message;
      const retry = document.createElement('button');retry.type = 'button';
      retry.style.cssText = 'min-height:48px;min-width:48px;font:inherit';
      retry.textContent = languageCode(this._hass) === 'pt' ? 'Tentar novamente' : 'Retry';
      retry.onclick = () => {window.MaraoDashboard?.haptic?.('heavy'); this._mount();};
      host.replaceChildren(message, retry);
    } finally {this._loading = false;}
  }
}

export function registerNativeCards() {
  if (!globalThis.customElements) return;
  const picker = globalThis.window && (window.customCards ||= []);
  if (!customElements.get('marao-camera-events-card')) customElements.define('marao-camera-events-card', CameraEventsEntry);
  for (const entry of nativeCardEntries) {
    const type = nativeCardType(entry.id).slice(7);
    if (!customElements.get(type)) {
      class CatalogCard extends MaraoNativeCard {
        static template = entry.id;
        static getStubConfig(hass, entities, entitiesFallback) { refreshCardMetadata(hass); return nativeCardStub(entry.id, hass, entities, entitiesFallback); }
        static getDefaultConfig() { return nativeCardDefaults(entry.id); }
      }
      customElements.define(type, CatalogCard);
    }
    if (picker && !entry.hidden && !picker.some(card => card.type === type)) {
      registerCardMetadata(picker, {type, preview:true,
        documentationURL:`https://diogomrpr.github.io/MaraoDashboard/cards/${entry.id.slice(3,-5).replaceAll('_','-')}/`,
        getEntitySuggestion:(hass,entityId)=>nativeEntitySuggestion(entry.id,hass,entityId)}, entry.label, entry.description || entry.label);
    }
  }
  if(picker&&!picker.some(entry=>entry.type==='marao-camera-events-card')){
    registerCardMetadata(picker, {type:'marao-camera-events-card', preview:true,
      documentationURL:'https://diogomrpr.github.io/MaraoDashboard/cards/camera-events/',
      getEntitySuggestion:(hass,entityId)=>entityId?.startsWith('camera.')&&nativeCandidates(hass,[entityId]).length?{config:{type:'custom:marao-camera-events-card',cameras:[{entity:entityId}]}}:null},
      'Camera Events','Browse explicitly selected camera events.');
  }
}

registerNativeCards();
