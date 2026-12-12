import {VALVE_TEMPLATE, valveConfigError} from '../custom_components/marao_dashboard/frontend/MaraoValve.js';
import { languageCode } from '../custom_components/marao_dashboard/frontend/MaraoLocale.js';
import {validatePopupContent,customPopup} from '../custom_components/marao_dashboard/frontend/MaraoPopupContent.js';
import {popupViewError,resolvePopupView,popupGroupFromView} from '../custom_components/marao_dashboard/frontend/MaraoPopupLayout.js';
import labels from '../custom_components/marao_dashboard/frontend/marao-generator-labels.json' with { type: 'json' };
import { appleTVOptions, copy, defaultTemplate, domain, entries, friendly, isAccess, object, sections, slug } from '../custom_components/marao_dashboard/frontend/MaraoSource.js';
import { validateCatalogSource } from './source-validation.js';
import { energyUnits, nativeCardEntries } from './native-card-data.js';
import { lightSourceError, resolveRoomPageLights } from './room-page-lights.js';

// Existing renderer element names are public and retain their original contracts.
const adapterNames = { md_energy_period_card: 'marao-energy-card', md_floor_plan_card: 'marao-floorplan-card' };
const validationCatalog = {cards:nativeCardEntries, energy_units:energyUnits};
export const NATIVE_CARD_TYPES = Object.freeze(Object.fromEntries(nativeCardEntries.map(card => [card.id,
  `custom:${adapterNames[card.id] || `marao-${card.id.slice(3).replaceAll('_', '-')}`}`])));
export const nativeCardType = template => NATIVE_CARD_TYPES[template];
export const templateForNativeType = type => Object.keys(NATIVE_CARD_TYPES).find(template => NATIVE_CARD_TYPES[template] === type);

export function nativeCardDescriptor(config) {
  if (!object(config)) throw new Error('Card configuration must be an object.');
  const template = templateForNativeType(config.type);
  if (!template || config.template != null && config.template !== template) throw new Error('Choose a supported Marao card type.');
  if (config.variables != null && !object(config.variables)) throw new Error('Card options must be an object.');
  validatePopupContent(config);
  const descriptor = copy(config);
  delete descriptor.type;
  if (!descriptor.entity_id && descriptor.entity) descriptor.entity_id = descriptor.entity;
  descriptor.template = template;
  if (template === VALVE_TEMPLATE && (descriptor.entity_id || descriptor.entity || descriptor.entities)) {
    const error = valveConfigError(descriptor);
    if (error) throw new Error(error);
  }
  const error = lightSourceError(descriptor);
  if (error) throw new Error(error);
  return descriptor;
}

export function validateNativeCardConfig(config, entities = []) {
  const descriptor = nativeCardDescriptor(config);
  const error=popupViewError(config);if(error)throw new Error(error);
  // These synthetic pages contain only a catalog card, with no raw YAML fragments.
  const card = { ...descriptor, id: descriptor.id || 'card' };
  if (card.template === 'md_entity_group_card' && card.light_source_pages && !Object.hasOwn(card, 'entities')) card.entities = [];
  const pages = [{ name: 'Native card', path: 'native', entities: [card] }];
  if (card.page && card.page !== 'native') pages.push({ name: 'Destination', path: card.page, entities: [] });
  validateCatalogSource({ config_version: 2, name: 'Native card', landing_page: 'native', navigation: [], pages }, entities, validationCatalog);
  return config;
}

/** Compose only this occurrence. Saved IDs never identify automatic live sheets. */
export function composeNativeCard(config, { entities = [], dashboardRoot = 'marao-dashboard', language = 'en', instanceId, dashboard, roomLights } = {}) {
  if (typeof instanceId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(instanceId)) throw new Error('A live card occurrence identity is required.');
  let descriptor = nativeCardDescriptor(config);
  if (descriptor.light_source_pages) {
    const { ids } = roomLights ?? resolveRoomPageLights(descriptor.light_source_pages, dashboard);
    if (descriptor.template === 'md_room_card') {
      descriptor.variables = { ...descriptor.variables, light_entities: ids };
    } else {
      descriptor.entities = ids;
      delete descriptor.summary_sections;
      delete descriptor.popup_content;
      delete descriptor.popup_view;
      if (descriptor.variables) delete descriptor.variables.popup_hash;
    }
  }
  const embedded=customPopup(descriptor);
  // A direct view owns this occurrence even when an older shared hash is retained.
  if((embedded||descriptor.popup_view)&&descriptor.variables) {
    const key=descriptor.template==='md_floor_plan_card'?'lights_popup':descriptor.template==='md_climate_card'?'mode_selector_hash':'popup_hash';
    delete descriptor.variables[key];
  }
  if(embedded&&descriptor.template==='md_entity_group_card'){
    descriptor={...descriptor,entities:popupGroupFromView(descriptor,descriptor.popup_content.layout,entities).members};delete descriptor.summary_sections;
  }
  if(!embedded&&descriptor.popup_view&&descriptor.template==='md_entity_group_card'&&dashboard) {
    try {const group=popupGroupFromView(descriptor,resolvePopupView(dashboard,descriptor.popup_view).view,entities);descriptor={...descriptor,entities:group.members};delete descriptor.summary_sections;} catch {descriptor={...descriptor,entities:[]};delete descriptor.summary_sections;}
  }
  const external = new Set();
  for (const item of [descriptor, ...entries(descriptor.entities)]) {
    for (const key of ['popup_hash', 'mode_selector_hash', 'lights_popup']) if (own(item.variables || {}, key)) external.add(item.variables[key]);
  }
  const page = { name: 'Native card', path: `native-${instanceId}`, entities: [{ ...descriptor, id: 'card' }] };
  const item = resolveSource({ name: 'Native card', pages: [page] }, entities).pages[0]._sections[0].ordered_cards[0];
  const composition = createCardComposition({ root: dashboardRoot, language });
  // An external group sheet also owns the nested mode/access sheets it links to.
  if(embedded){
    const route=`#native-${instanceId}-embedded`,key=descriptor.template==='md_floor_plan_card'?'lights_popup':descriptor.template==='md_climate_card'?'mode_selector_hash':'popup_hash';
    item.variables={...item.variables,[key]:route};
    const card=composition.pageCard(item);
    card.tap_action=navigate(route);
    const content=copy(descriptor.popup_content);
    return {card,popups:[{...copy(content.presentation||{}),type:'custom:marao-popup-card',hash:route,name:content.layout.title ?? descriptor.name ?? '',popup_content:content}]};
  }
  const externalGroup = descriptor.template === 'md_entity_group_card' && typeof descriptor.variables?.popup_hash === 'string' && Boolean(descriptor.variables.popup_hash);
  const popups = externalGroup ? [] : composition.popups(item).filter(popup => !external.has(popup.hash));
  if(descriptor.popup_view&&popups.length)popups[0]={...popups[0],popup_view:descriptor.popup_view};
  return { card: composition.pageCard(item), popups };
}

const own = (value, key) => Object.hasOwn(value, key);
const pick = (value, keys) => Object.fromEntries(keys.filter(key => own(value, key)).map(key => [key, copy(value[key])]));
const navigate = path => ({ action: 'navigate', navigation_path: path, haptic: 'heavy' });
const hash = (prefix, entity) => `#${prefix}-${slug(entity.replaceAll('.', '-'))}`;
const openOnly = entity => domain(entity.entity_id) === 'cover' && Number.isFinite(Number(entity.supported_features)) && Boolean(Number(entity.supported_features) & 1) && !Boolean(Number(entity.supported_features) & 2);
const accessRoles = { popup: 'md_access_card', slide: 'md_access_slide_action_card', close: 'md_access_action_card', hold: 'md_access_hold_action_card' };

function accessRole(entity) {
  const role = entity.template;
  if (!Object.values(accessRoles).includes(role)) return role;
  const mode = entity.variables?.access_mode || 'auto';
  if (mode !== 'auto') return accessRoles[mode];
  return role === 'md_access_card' && !['lock', 'cover'].includes(domain(entity.entity_id)) ? domain(entity.entity_id) === 'script' ? accessRoles.slide : accessRoles.hold : role;
}

export function resolveSource(source, entities = []) {
  const metadata = new Map(entities.map(entity => [entity.entity_id, entity]));
  const resolved = copy(source);
  resolved.slug ||= slug(resolved.name);
  resolved.theme ||= 'Marao Dashboard';
  for (const page of resolved.pages) {
    let position = 0;
    const identities = new Set();
    page._sections = copy(sections(page));
    for (const section of page._sections) section.ordered_cards = entries(section.entities).map(saved => {
      const item = { ...metadata.get(saved.entity_id), ...saved, id: saved.id || `card-${++position}` };
      if (saved.id) position++;
      if (identities.has(item.id)) throw new Error('Conflicting local card identity.');
      identities.add(item.id);
      item.template = accessRole({ ...item, template: saved.template || (saved.page ? 'md_navigation_card' : defaultTemplate(item)) });
      if (!item.template) throw new Error('Choose a supported card template.');
      if (item.template === 'md_fan_card' && isAccess(item)) throw new Error('Use an access card for doors, garages and gates.');
      item._page_instance = page.id || page.path;
      if (saved.entity_id) {
        item.name = saved.name || metadata.get(saved.entity_id)?.name || friendly(saved.entity_id);
        item.unit_of_measurement = metadata.get(saved.entity_id)?.unit_of_measurement;
      }
      item.variables = copy(saved.variables || {});
      const prefix = `#page-${page.path}-${item.id}`, role = item.template;
      if (['md_media_card', 'md_camera_card', 'md_entity_group_card', 'md_scene_collection_card', 'md_energy_period_card', 'md_security_card'].includes(role) || item.entity_id && !['md_access_slide_action_card', 'md_access_action_card'].includes(role) && isAccess(item)) item.variables.popup_hash ??= prefix + '-popup';
      if (role === VALVE_TEMPLATE) {
        const error = valveConfigError(item, item.entity_id ?? null);
        if (error) throw new Error(error);
        item._valve_popup_hash = prefix + '-valve';
      }
      if (role === 'md_graph_card' && item.variables.history_popup) item.variables.popup_hash ??= prefix + '-history';
      if (role === 'md_climate_card') item.variables.mode_selector_hash ??= prefix + '-modes';
      if (role === 'md_entity_group_card') {
        item.popup_filter ||= item.entity_type === 'light' ? 'active' : 'all';
        const members = new Map();
        for (const member of entries(item.entities)) {
          const value = { ...metadata.get(member.entity_id), ...members.get(member.entity_id), ...member };
          value.name = member.name || value.name || friendly(member.entity_id);
          if (item.entity_type === 'cover' && (value.template || defaultTemplate(value)) === 'md_fan_card') continue;
          members.set(member.entity_id, value);
        }
        item.entities = [...members.values()];
      }
      return item;
    });
  }
  return resolved;
}


// Shared by import/conversion and each ordinary Home Assistant card occurrence.
export function createCardComposition({ root = 'marao-dashboard', language = 'en' } = {}) {
  const locale = languageCode(language);
  const t = key => labels[locale]?.[key] || labels.en[key] || key;
  const name = item => item.name_key && item.name === labels.en[item.name_key] ? t(item.name_key) : item.name || friendly(item.entity_id || item.path || item.id);
  const rawCards = new WeakSet();
  const header = (popupHash, entity, title, icon) => ({ type: 'custom:marao-popup-card', hash: popupHash, ...(entity ? { entity } : {}), name: title, icon, show_icon: true, show_name: true, show_state: true, height: 'auto', max_height: '100%' });
  const owned = card => !rawCards.has(card) && (card.type === 'custom:marao-card' ? Boolean(card.template) && !['md_title_card', 'md_navbar_card', 'md_popup_card'].includes(card.template) : ['custom:marao-timeline-card', 'custom:marao-energy-period-card', 'custom:marao-frigate-events-card', 'custom:marao-slide-to-open'].includes(card.type));
  const structural = card => ['custom:marao-navbar-card', 'custom:marao-popup-card'].includes(card.type);
  const grid = (cards, columns, groups) => cards.some(owned) ? { type: 'custom:marao-control-grid', columns, cards, ...(cards.some(card => rawCards.has(card)) ? { native_cards: cards.flatMap((card, index) => rawCards.has(card) ? [index] : []) } : {}), ...(groups ? { groups } : {}) } : { type: 'grid', columns, square: false, cards };
  const titleCard = title => ({ type: 'custom:marao-card', template: 'md_title_card', name: title, show_icon: false, show_state: false, tap_action: { action: 'none' }, hold_action: { action: 'none' } });
  const entityCard = entity => {
    const role = entity.template || defaultTemplate(entity), variables = copy(entity.variables || {});
    if (entity.graph_entity && !variables.graph_entity) variables.graph_entity = entity.graph_entity;
    if (role === 'md_timeline_card') return { type: 'custom:marao-state-timeline-card', entity: entity.entity_id, name: variables.timeline_name || entity.name || friendly(entity.entity_id) };
    return { type: 'custom:marao-card', template: role, entity: entity.entity_id, name: entity.name || friendly(entity.entity_id), ...(entity.icon ? { icon: entity.icon } : {}), ...(Object.keys(variables).length ? { variables } : domain(entity.entity_id) === 'climate' ? { variables: { show_graph: false, show_mode_buttons: true } } : {}) };
  };
  const accessAction = (entity, title, icon, service, label, color) => { const variables=copy(entity.variables || {}); delete variables.popup_hash; delete variables.access_mode; return { type: 'custom:marao-card', template: ['lock.unlock', 'cover.open_cover'].includes(service) ? 'md_access_slide_action_card' : 'md_access_action_card', entity: entity.entity_id, name: title, icon, variables: { ...variables, action_service: service, action_requires_hold: false, action_label_key: label, action_color: `var(--color-${color})` } }; };
  const roomCard = entity => {
    const role = entity.template;
    if (role === 'md_access_action_card') return entityCard({ ...entity, variables: { ...entity.variables, action_service: entity.variables?.action_service || (domain(entity.entity_id) === 'lock' ? 'lock.lock' : 'cover.close_cover') } });
    if (role === 'md_access_slide_action_card') return entityCard(entity);
    if (role === 'md_access_hold_action_card') return actionCard(entity);
    if (role === 'md_security_card' && !own(entity, 'tap_action')) return entityCard({ ...entity, variables: { popup_hash: hash('alarm', entity.entity_id), ...entity.variables } });
    if (isAccess(entity)) {
      if (openOnly(entity) && entity.variables?.access_mode !== 'popup') return accessAction(entity, entity.name || friendly(entity.entity_id), 'mdi:door-open', 'cover.open_cover', 'access.open', 'red');
      return entityCard({ ...entity, template: 'md_access_card', variables: { popup_hash: hash('access', entity.entity_id), ...entity.variables } });
    }
    if (domain(entity.entity_id) === 'climate') return entityCard({ ...entity, variables: { show_graph: false, mode_selector_hash: hash('climate-mode', entity.entity_id), ...entity.variables } });
    if (domain(entity.entity_id) === 'camera' || domain(entity.entity_id) === 'media_player' && entity.template === 'md_media_card') return entityCard({ ...entity, variables: { popup_hash: hash(domain(entity.entity_id) === 'camera' ? 'camera' : 'media', entity.entity_id), ...entity.variables } });
    return entityCard(entity);
  };
  const actionCard = entity => {if(domain(entity.entity_id)==='lock')entity={...entity,variables:{...entity.variables,action_service:entity.variables?.action_service||'lock.lock'}};return { type: 'custom:marao-card', template: 'md_access_hold_action_card', entity: entity.entity_id, name: entity.name || friendly(entity.entity_id), show_state: false, variables: copy(entity.variables || {}), tap_action: entity.variables?.action_service ? { action: 'call-service', service: entity.variables.action_service, entity_id: entity.entity_id, haptic: 'heavy' } : domain(entity.entity_id) === 'button' ? { action: 'perform-action', perform_action: 'button.press', target: { entity_id: entity.entity_id }, haptic: 'heavy' } : { action: 'toggle', haptic: 'heavy' }, ...(entity.icon ? { icon: entity.icon } : {}) };};
  const sceneCard = entity => ({ ...(Object.keys(entity.variables || {}).length ? {variables: copy(entity.variables)} : {}), type: 'custom:marao-card', template: entity.template || 'md_switch_card', entity: entity.entity_id, name: entity.name || friendly(entity.entity_id), icon: entity.icon || 'mdi:palette-outline', tap_action: domain(entity.entity_id) === 'scene' ? { action: 'perform-action', perform_action: 'scene.turn_on', target: { entity_id: entity.entity_id }, haptic: 'heavy' } : { action: 'toggle', haptic: 'heavy' } });
  const energyCard = (entity, popupHash, popup = false) => ({ type: 'custom:marao-energy-period-card', ...pick(entity.variables || {}, ['display_unit', 'display_precision', 'sub_entities', 'calculate_cost', 'cost_per_kwh']), entity: entity.entity_id, name: entity.name, period: entity.variables?.period || 'day', popup_hash: popupHash, popup, icon: entity.icon || 'mdi:flash' });
  const climatePopup = entity => ({ ...header(entity.variables?.mode_selector_hash || hash('climate-mode', entity.entity_id), entity.entity_id, `${entity.name || friendly(entity.entity_id)} ${t('climate.mode_suffix')}`, 'mdi:thermostat'), cards: [entityCard({ ...entity, variables: { show_graph: false, ...entity.variables, show_mode_buttons: true } })] });
  const accessPopup = entity => {
    const lock = domain(entity.entity_id) === 'lock', icon = lock ? 'mdi:lock' : entity.device_class === 'garage' ? 'mdi:garage' : 'mdi:door';
    const actions = lock ? [accessAction(entity, t('common.unlock'), 'mdi:lock-open-variant', 'lock.unlock', 'common.unlock', 'red'), accessAction(entity, t('common.lock'), 'mdi:lock', 'lock.lock', 'common.lock', 'green')] : [accessAction(entity, t('access.open'), icon === 'mdi:garage' ? 'mdi:garage-open' : 'mdi:door-open', 'cover.open_cover', 'access.open', 'red'), accessAction(entity, t('common.close'), icon === 'mdi:garage' ? icon : 'mdi:door-closed', 'cover.close_cover', 'common.close', 'green')];
    return { ...header(entity.variables?.popup_hash || hash('access', entity.entity_id), entity.entity_id, entity.name || friendly(entity.entity_id), icon), cards: [grid(openOnly(entity) ? actions.slice(0, 1) : actions, 1)] };
  };
  const groupHash = entity => entity.variables?.popup_hash || (['overview-lights', 'overview-blinds', 'overview-climate', 'overview-maintenance'].includes(entity.id) ? `#${entity.id}` : `#entity-group-${entity.id}`);
  const groupMembers = group => group.entities.map(member => {
    const historical = ["#" + group.id, '#entity-group-' + group.id].includes(groupHash(group));
    const prefix = (group._page_instance && !historical ? groupHash(group) : '#entity-group-' + group.id) + '-' + member.entity_id.replaceAll('.', '-');
    const variables = copy(member.variables || {});
    if (domain(member.entity_id) === 'climate') variables.mode_selector_hash ??= prefix + '-modes';
    if (isAccess(member)) variables.popup_hash ??= prefix + '-access';
    return { ...member, name: member.name || friendly(member.entity_id), variables };
  });
  const groupCard = entity => ({ type: 'custom:marao-card', template: 'md_entity_group_card', id: entity.id, name: name(entity), icon: entity.icon || ({ light: 'mdi:lightbulb-group-outline', cover: 'mdi:window-shutter', climate: 'mdi:thermostat', battery: 'mdi:battery' })[entity.entity_type], variables: { entity_type: entity.entity_type, summary_entities: entity.entities.map(member => member.entity_id) }, tap_action: navigate(groupHash(entity)) });
  const groupPopups = entity => [{ ...header(groupHash(entity), null, name(entity), entity.icon || 'mdi:view-list'), entity_group: { id: entity.id, entity_type: entity.entity_type, popup_filter: entity.popup_filter, ...(own(entity,'summary_sections')?{summary_sections:copy(entity.summary_sections)}:{}), members:copy(entity.entities), entities: entity.entities.map(member => member.entity_id) }, cards: groupMembers(entity).map(roomCard) }, ...groupMembers(entity).filter(member => domain(member.entity_id) === 'climate' && member.variables?.enable_popup!==false || isAccess(member) && !openOnly(member)).map(member => domain(member.entity_id) === 'climate' ? climatePopup(member) : accessPopup(member))];
  const cameraPopup = entity => {
    const options = entity.variables || {}, events = { type: 'custom:marao-camera-events-card', entity: entity.entity_id, title: t('camera.events') };
    for (const key of ['event_provider', 'frigate_camera', 'frigate_instance_id', 'unifi_protect_media_source']) if (entity[key] || options[key]) events[key] = entity[key] || options[key];
    if(own(options,'event_columns'))events.columns=options.event_columns;
    if (entity.event_limit || options.event_limit) events.limit = entity.event_limit || options.event_limit;
    return { ...header(options.popup_hash || hash('camera', entity.entity_id), entity.entity_id, entity.name || friendly(entity.entity_id), entity.icon || 'mdi:cctv'), cards: [{ type: 'custom:marao-card', template: 'md_camera_card', entity: options.popup_stream_entity || entity.entity_id, name: entity.name || friendly(entity.entity_id), show_name: false, tap_action: { action: 'fullscreen' } }, events] };
  };
  const mediaPopup = entity => createMediaPopup(entity, header, grid);
  const pageCard = entity => {
    const item = { ...entity, name: name(entity) }, role = item.template, variables = item.variables || {};
    if(role==='md_people_card')return {...(own(entity,'columns')?{columns:entity.columns}:{}),type:'custom:marao-card',template:role,entities:copy(item.entities),...(own(entity,'name')?{name:entity.name}:{})};
    if(role==='md_plex_library_card')return {type:'custom:marao-plex-watch-card',full:item.apple_tv?.plex?.display!=='popup',parent:{entity_id:item.entity_id,name:item.name,apple_tv:copy(item.apple_tv)}};
    if(role==='md_schedules_card')return {type:'custom:marao-schedules-runtime',...pick(item,['group_id','targets']),...(own(entity,'name')?{name:entity.name}:{})};
    if (role === 'md_floor_plan_card') return { type:'custom:marao-floor-plan-card', name:item.name, ...copy(variables), lights_popup:variables.lights_popup ?? `#page-${item._page_instance}-${item.id}-lights` };
    if (role === 'md_media_card' && variables.media_display === 'inline') {
      const summary = roomCard(item);
      summary.variables = { ...summary.variables, now_playing: true };
      summary.name = `${t('media.now_playing')} · ${item.name}`;
      summary.tap_action = copy(item.tap_action || { action: 'none' });
      for (const key of ['hold_action', 'double_tap_action']) if (own(item, key)) summary[key] = copy(item[key]);
      return { type: 'vertical-stack', cards: [summary, ...createMediaContent(item, grid)] };
    }
    const appearance=pick(item,['show_name','show_icon','show_state','show_label']),appearanceVariables=pick(variables,['custom_label','md_label_prefix','card_color','active_color']);
    if (role === 'md_entity_group_card') {const card=groupCard(item);return {...card,...appearance,variables:{...card.variables,...appearanceVariables}};}
    if (role === 'md_scene_collection_card') return { type: 'custom:marao-card', template: 'md_navigation_card', name: item.name, icon: item.icon || 'mdi:palette-outline', show_state: false, ...appearance,...(Object.keys(appearanceVariables).length?{variables:appearanceVariables}:{}), tap_action: navigate(variables.popup_hash) };
    let card;
    if (role === 'md_title_card') card = titleCard(item.name);
    else if (role === 'md_energy_period_card') card = energyCard(item, variables.popup_hash, item.popup===true);
    else if (item.page) card = { type: 'custom:marao-card', template: role, ...(item.entity_id ? { entity: item.entity_id } : {}), name: item.name || friendly(item.page), icon: item.icon || 'mdi:open-in-new', show_label: false, tap_action: navigate(`/${root}/${item.page}`), ...(object(item.variables) ? { variables: item.variables } : {}) };
    else if (['md_navigation_card', 'md_room_card', 'md_header_card', 'md_glance_card'].includes(role) && !item.entity_id) card = { type: 'custom:marao-card', template: role, variables: copy(variables) };
    else if (role === 'md_access_hold_action_card') card = actionCard(item);
    else if (role === 'md_access_slide_action_card') card = entityCard(item);
    else if (domain(item.entity_id) === 'scene') card = sceneCard(item);
    else card = roomCard(item);
    for (const key of ['name', 'icon', 'show_name', 'show_icon', 'show_state', 'show_label', 'tap_action', 'hold_action', 'double_tap_action']) {
      if (key === 'name' && role === 'md_timeline_card' && variables.timeline_name || key === 'tap_action' && item.page) continue;
      if (own(item, key)) card[key] = copy(item[key]);
    }
    if (role === VALVE_TEMPLATE) card.valve_popup_hash = item._valve_popup_hash;
    if (role === 'md_graph_card' && variables.history_popup) card.tap_action = navigate(variables.popup_hash);
    return card;
  };
  const popups = entity => {
    const item = { ...entity, name: name(entity) }, role = item.template, variables = item.variables || {};
    if (role === VALVE_TEMPLATE) return [{ ...header(item._valve_popup_hash, item.entity_id, item.name, 'mdi:valve'), owner_template: role, cards: [] }];
    if (['ha_card', 'md_access_slide_action_card', 'md_access_action_card', 'md_access_hold_action_card'].includes(role)) return [];
    if (role === 'md_security_card' && !own(item, 'tap_action')) return [{ ...header(variables.popup_hash || hash('alarm', item.entity_id), item.entity_id, item.name, 'mdi:shield-home'), cards: [{ type: 'custom:marao-card', template: 'md_alarm_controls_card', entity: item.entity_id, name: item.name, ...(own(variables, 'alarm_layout') ? { variables: { alarm_layout: variables.alarm_layout } } : {}) }] }];
    if (role === 'md_entity_group_card') return groupPopups(item);
    if (role === 'md_floor_plan_card') return [{ ...header(variables.lights_popup ?? `#page-${item._page_instance}-${item.id}-lights`, null, item.name, 'mdi:lightbulb-group-outline'), cards: variables.lights.map(light => entityCard({...light,template:'md_light_card',variables:{enable_slider:false}})) }];
    if (role === 'md_scene_collection_card') return [{ ...header(variables.popup_hash, null, item.name, item.icon || 'mdi:palette-outline'), cards: entries(item.entities).length ? entries(item.entities).map(sceneCard) : [{ type: 'markdown', content: t('overview.scenes_empty') }] }];
    if (role === 'md_energy_period_card' && item.popup!==true || role === 'md_graph_card' && variables.history_popup) {
      const card = role === 'md_energy_period_card' ? energyCard(item, null, true) : energyUnits[item.unit_of_measurement]?.[0] === 'power' || variables.power_devices?.length ? { type: 'custom:marao-power-history-card', entity: variables.graph_entity || item.graph_entity || item.entity_id, name: item.name, ...pick(variables, ['power_devices', 'display_unit', 'display_precision', 'graph_color']) } : { type: 'custom:marao-card', template: item.template || 'md_graph_card', entity: item.entity_id, name: item.name, icon: item.icon || 'mdi:flash', variables: { show_graph_fill: true, show_graph_line: true, show_icon: true, ...variables, ...(item.graph_entity && !variables.graph_entity ? { graph_entity: item.graph_entity } : {}) } };
      return [{ ...header(variables.popup_hash, item.entity_id, item.name, item.icon || 'mdi:flash'), cards: [card] }];
    }
    if (role === 'md_climate_card') return variables.enable_popup===false?[]:[climatePopup(item)];
    if (role === 'md_media_card') return variables.media_display === 'inline' ? [] : [mediaPopup(item)];
    if (role === 'md_camera_card') return [cameraPopup(item)];
    if (item.entity_id && isAccess(item) && (!openOnly(item) || variables.access_mode === 'popup')) return [accessPopup(item)];
    return [];
  };
  return { name, rawCards, pageCard, popups, grid, owned, structural };
}

function createMediaPopup(entity, header, grid) {
  return { ...header(entity.variables?.popup_hash || hash('media', entity.entity_id), entity.entity_id, entity.name || friendly(entity.entity_id), appleTVOptions(entity) ? 'mdi:remote-tv' : 'mdi:music'), cards: createMediaContent(entity, grid) };
}

function createMediaContent(entity, grid) {
  const options = appleTVOptions(entity);
  const button = (icon, label, service, { primary = false, dpad = false, target, data, seekOffset } = {}) => {
    const action = { action: 'perform-action', perform_action: service, target: { entity_id: target || entity.entity_id }, haptic: 'heavy', ...(data ? { data } : {}), ...(seekOffset !== undefined ? { seek_offset: seekOffset } : {}) };
    const key = ({ 'media_player.media_previous_track': 'media.previous', 'media_player.media_play_pause': 'media.play_pause', 'media_player.media_next_track': 'media.next' })[service];
    return { type: 'custom:marao-card', entity: entity.entity_id, name: label || '', icon, show_name: false, show_state: false, show_label: false, tap_action: action, styles: { grid: [{ 'grid-template-areas': "'i'" }], card: [{ height: dpad ? '88px' : '90px' }, { padding: dpad ? 0 : '14px 10px' }, { 'border-radius': dpad ? '30px' : '28px' }, { background: primary ? 'var(--primary-color)' : 'var(--ha-card-background)' }, { 'box-shadow': 'var(--ha-card-box-shadow)' }], icon: [{ width: primary ? '24px' : dpad ? '42px' : '34px' }, { color: primary ? 'var(--text-primary-color,var(--active-text-color))' : 'var(--primary-text-color)' }], img_cell: [{ width: dpad ? '100%' : '52px' }, { height: dpad ? '100%' : '52px' }, { 'border-radius': dpad ? '0' : '50%' }, { background: dpad ? 'none' : 'var(--opacity-contrast-100)' }, { 'justify-self': 'center' }, { 'align-self': 'center' }] }, ...(key ? { variables: { action_label_key: key } } : {}) };
  };
  const fixedGrid = cards => ({ type: 'grid', columns: 3, square: false, cards });
  const play = () => button('mdi:play', 'Play', 'media_player.media_play_pause', { primary: true });
  if (!options) return [fixedGrid([button('mdi:skip-previous', 'Previous', 'media_player.media_previous_track'), play(), button('mdi:skip-next', 'Next', 'media_player.media_next_track')])];
  const remote = (command, icon, label = '', extra = {}) => button(icon, label, 'remote.send_command', { ...extra, target: options.remote_entity, data: { command } });
  const cards = [], apps = options.apps.filter(app => object(app) && app.source);
  if (object(options.plex)) cards.push({type:'custom:marao-plex-watch-card',...(options.plex.display==='popup'?{full:false}:{}),parent:{entity_id:entity.entity_id,name:entity.name || friendly(entity.entity_id),apple_tv:{plex:copy(options.plex)}}});
  if (apps.length) cards.push({ type: 'custom:marao-control-grid', columns: 3, square: false, cards: apps.map(app => ({ type: 'custom:marao-card', template: 'md_media_app_card', entity: entity.entity_id, name: app.name || app.source, icon: app.icon || 'mdi:play-box-outline', show_state: false, variables: { app_source: app.source, ...(Object.hasOwn(app,'logo')?{app_logo:app.logo}:{}) } })) });
  cards.push(fixedGrid([remote('menu', 'mdi:arrow-u-left-top', 'Back'), remote('up', 'mdi:chevron-up', '', { dpad: true }), remote('top_menu', 'mdi:home-outline', 'Home')]), fixedGrid([remote('left', 'mdi:chevron-left', '', { dpad: true }), remote('select', 'mdi:checkbox-blank-circle', '', { primary: true, dpad: true }), remote('right', 'mdi:chevron-right', '', { dpad: true })]), fixedGrid([button('mdi:rewind-10', 'Back 10 seconds', 'media_player.media_seek', { seekOffset: -10 }), remote('down', 'mdi:chevron-down', '', { dpad: true }), button('mdi:fast-forward-30', 'Forward 30 seconds', 'media_player.media_seek', { seekOffset: 30 })]));
  const volume = (command, icon, label, service) => String(options.volume_remote_entity || '').startsWith('remote.') ? button(icon, label, 'remote.send_command', { target: options.volume_remote_entity, data: { command } }) : button(icon, label, service, { target: options.volume_remote_entity });
  cards.push(fixedGrid([volume('KEY_VOLDOWN', 'mdi:volume-minus', 'Volume down', 'media_player.volume_down'), play(), volume('KEY_VOLUP', 'mdi:volume-plus', 'Volume up', 'media_player.volume_up')]));
  return cards;
}
