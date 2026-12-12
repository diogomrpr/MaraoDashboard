import test from 'node:test';
import assert from 'node:assert/strict';
import { MaraoCard, MaraoPopupCard, stateAppearance, valveCardPresentation } from '../../custom_components/marao_dashboard/frontend/MaraoCards.js';
import { valvePopupTarget } from '../../custom_components/marao_dashboard/frontend/MaraoPopupView.js';

const entity = 'valve.safe';
const switchEntity = 'switch.safe';
const present = (state, mask, id = entity, connected = true) => valveCardPresentation(id, {
  connected, callService() {},
  states: state == null ? {} : { [id]: { state, attributes: { supported_features: mask, current_position: 50 } } },
});

test('Valve presentation derives directions, Stop and state only from the report', () => {
  for (const [state, mask, expected] of [
    ['closed', undefined, [false, false, false, false, false]],
    ['open', 0, [false, false, false, false, false]],
    ['closed', 1, [true, false, true, false, false]],
    ['open', 1, [true, false, false, false, false]],
    ['open', 2, [false, true, false, true, false]],
    ['closed', 2, [false, true, false, false, false]],
    ['open', 4, [false, false, false, false, false]],
    ['closed', 11, [true, true, true, false, false]],
    ['open', 11, [true, true, false, true, false]],
    ['opening', 3, [true, true, false, false, false]],
    ['closing', 3, [true, true, false, false, false]],
    ['opening', 11, [true, true, false, false, true]],
    ['closing', 11, [true, true, false, false, true]],
    ['closing', 8, [false, false, false, false, true]],
    ['unknown', 11, [true, true, false, false, false]],
    ['unavailable', 11, [true, true, false, false, false]],
  ]) {
    const view = present(state, mask);
    assert.deepEqual([view.open, view.close, view.canOpen, view.canClose, view.canStop], expected, `${state} with ${mask}`);
    assert.equal(view.state, state);
    assert.equal(Object.hasOwn(view, 'current_position'), false);
  }
  for (const [state, expected, direction] of [['on', 'open', 'canClose'], ['off', 'closed', 'canOpen']]) {
    const view = present(state, undefined, switchEntity);
    assert.equal(view.state, expected);
    assert.equal(view[direction], true);
    assert.equal(view.canStop, false);
  }
  assert.equal(present('on', 8, switchEntity).canStop, false);
  assert.equal(present(null, 11).state, 'unavailable');
  assert.equal(present('closing', 11, entity, false).canStop, false);
});

test('Valve uses distinct status icons and colors with neutral disabled fallbacks', () => {
  const template = 'md_valve_card';
  for (const [state, icon, color] of [
    ['open', 'mdi:valve-open', 'var(--color-blue)'],
    ['closed', 'mdi:valve-closed', ''],
    ['opening', 'mdi:valve', 'var(--color-orange)'],
    ['closing', 'mdi:valve', 'var(--color-orange)'],
    ['unknown', 'mdi:valve', ''],
    ['unavailable', 'mdi:valve', ''],
  ]) {
    const view = present(state, 11);
    assert.equal(view.icon, icon);
    assert.equal(view.color, color);
    const hass = { states: { [entity]: { state } }, callService() {} };
    assert.equal(stateAppearance(template, state, { entity, template }, hass).background || '', color);
  }
  assert.equal(present('open', 11, entity, false).icon, 'mdi:valve');
});

test('Valve raw cards reject conflicting targets and authored commands', () => {
  const config = { type: 'custom:marao-card', template: 'md_valve_card', entity };
  for (const patch of [
    { entity: 'cover.safe' }, { entity: 'lock.safe' }, { entity: 'input_boolean.safe' },
    { entity_id: switchEntity }, { entities: [entity, switchEntity] },
    { tap_action: { action: 'perform-action', perform_action: 'valve.open_valve' } },
    { hold_action: { action: 'toggle' } }, { variables: { action_service: 'valve.close_valve' } },
  ]) assert.throws(() => new MaraoCard().setConfig({ ...config, ...patch }), /Valve/);
  assert.equal(valvePopupTarget({ _config: { entity: switchEntity } }), '');
  assert.equal(valvePopupTarget({ _config: { owner_template: 'md_valve_card', entity: switchEntity, cards: [] } }), switchEntity);
});

test('Valve Stop dispatches once to the live moving native target and surfaces rejection', async () => {
  const owner = new MaraoPopupCard();
  owner._open = true;
  owner._config = { owner_template: 'md_valve_card', entity };
  const calls = [];
  let reject;
  owner._hass = {
    states: { [entity]: { state: 'closing', attributes: { supported_features: 11 } } },
    callService: (...args) => { calls.push(args.slice(0, 3)); return new Promise((_, fail) => { reject = fail; }); },
  };
  const controls = { _actionLive: true, _render() {} };
  owner._updateValveControls = () => controls._render();
  const first = owner._stopValve(entity, controls);
  await owner._stopValve(entity, controls);
  await owner._stopValve('valve.other', controls);
  reject(new Error('Stop rejected'));
  await first;
  assert.equal(controls._actionError, 'Stop rejected');
  assert.equal(controls.busy, false);
  assert.equal(owner._hass.states[entity].state, 'closing');
  owner._updateValveControls();
  owner._hass.states[entity].attributes.supported_features = 3;
  await owner._stopValve(entity, controls);
  owner._hass.states[entity] = { state: 'closed', attributes: { supported_features: 11 } };
  await owner._stopValve(entity, controls);
  assert.deepEqual(calls, [['valve', 'stop_valve', { entity_id: entity }]]);
  owner._hass.states[entity].state = 'opening';
  owner._hass.callService = (...args) => calls.push(args.slice(0, 3));
  await owner._stopValve(entity, controls);
  assert.deepEqual(calls, Array(2).fill(['valve', 'stop_valve', { entity_id: entity }]));
  assert.equal(owner._hass.states[entity].state, 'opening');
  assert.equal(controls._actionError, '');
});

test('Valve tile opens its own details with zero device calls', t => {
  const calls = [], popups = [];
  const original = globalThis.document;
  t.after(() => { globalThis.document = original; });
  globalThis.document = { createElement: type => {
    assert.equal(type, 'marao-popup-card');
    return { setConfig(config) { this._config = config; }, _openSheet() { popups.push(this._config); } };
  } };
  for (const [id, state] of [[entity, 'closed'], [switchEntity, 'on']]) {
    const card = new MaraoCard();
    card.append = () => {};
    card.setConfig({ template: 'md_valve_card', entity: id, name: id + ' fixture' });
    card._hass = { states: { [id]: { state } }, callService: (...args) => calls.push(args) };
    card._openValve(null);
    card._hass.states[id].state = 'unavailable';
    card._openValve(null);
  }
  assert.deepEqual(calls, []);
  assert.deepEqual(popups.map(popup => [valvePopupTarget({ _config: popup }), popup.name, popup.cards.length]),
    [[entity, entity + ' fixture', 0], [switchEntity, switchEntity + ' fixture', 0]]);
});
