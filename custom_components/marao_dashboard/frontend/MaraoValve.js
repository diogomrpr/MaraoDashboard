export const VALVE_TEMPLATE = 'md_valve_card';
export const VALVE_BINDING_ERROR = 'Choose one valve or switch for the Valve card.';
export const VALVE_ACTION_ERROR = 'Valve uses fixed controls. Remove action overrides.';

export function valveConfigError(config, entity = config.entity_id ?? config.entity) {
  if (typeof entity !== 'string' || !/^(valve|switch)\.[a-z0-9_]+$/.test(entity)
    || (config.entity != null && config.entity !== entity) || config.entities != null) return VALVE_BINDING_ERROR;
  const options = config.variables || {};
  if (['tap_action', 'hold_action', 'double_tap_action'].some(key => config[key] != null && config[key]?.action !== 'none')
    || ['action_service', 'access_mode', 'summary_entities'].some(key => Object.hasOwn(options, key))
    || config.page || config.popup_view || config.popup_content?.mode === 'custom') return VALVE_ACTION_ERROR;
  return '';
}

const icons = { open: 'mdi:valve-open', closed: 'mdi:valve-closed' };

export function valvePresentation(entity, hass, connected) {
  const report = hass?.states?.[entity];
  const isSwitch = entity?.startsWith('switch.');
  const native = entity?.startsWith('valve.');
  const reported = isSwitch ? ({ on: 'open', off: 'closed', unknown: 'unknown' })[report?.state] : report?.state;
  const supportedStates = native ? ['open', 'closed', 'opening', 'closing', 'unknown'] : ['open', 'closed', 'unknown'];
  const state = !hass?.states ? 'loading' : !connected && report ? 'disconnected'
    : supportedStates.includes(reported) ? reported : 'unavailable';
  const moving = state === 'opening' || state === 'closing';
  const available = Boolean(connected && (moving || state === 'open' || state === 'closed'));
  const features = native ? report?.attributes?.supported_features : isSwitch ? 3 : 0;
  const mask = Number.isSafeInteger(features) && features >= 0 ? features : 0;
  return {
    state, icon: icons[state] || 'mdi:valve', available,
    color: state === 'open' ? 'var(--color-blue)' : moving ? 'var(--color-orange)' : '',
    open: Boolean(mask & 1), close: Boolean(mask & 2),
    canOpen: available && state === 'closed' && Boolean(mask & 1),
    canClose: available && state === 'open' && Boolean(mask & 2),
    canStop: available && moving && Boolean(mask & 8),
  };
}

export function valveService(entity, direction, hass, connected) {
  const valve = valvePresentation(entity, hass, connected);
  const isSwitch = entity?.startsWith('switch.');
  if (direction === 'open' && valve.canOpen) return isSwitch ? 'switch.turn_on' : 'valve.open_valve';
  if (direction === 'close' && valve.canClose) return isSwitch ? 'switch.turn_off' : 'valve.close_valve';
  if (direction === 'stop' && valve.canStop) return 'valve.stop_valve';
  return '';
}
