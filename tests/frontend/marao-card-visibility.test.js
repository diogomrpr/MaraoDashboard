import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { bindDropdown } from '../../custom_components/marao_dashboard/frontend/MaraoDropdown.js';
import { color as chartColor } from 'chart.js/helpers';

globalThis.HTMLElement = class {
  getRootNode() { return {}; }
  attachShadow() {
    this.shadowRoot = {
      innerHTML: "",
      querySelector: () => null,
      querySelectorAll: () => [],
    };
  }
};

globalThis.ResizeObserver = class {
  constructor(callback) { this.callback = callback; }
  observe() {}
  disconnect() { this.disconnected = true; }
};
function popupOverlay(close) {
  const overlay = new EventTarget(), properties = new Map();
  overlay.style = { setProperty: (key, value) => properties.set(key, value), getPropertyValue: key => properties.get(key) || '' };
  overlay.header = Object.assign(new EventTarget(), { height: 80, getBoundingClientRect() { return { height: this.height }; } });
  overlay.querySelector = selector => selector === '.marao-popup-close' ? close : selector === '.marao-popup-head' ? overlay.header : null;
  overlay.remove = () => {};
  return overlay;
}

const source = (await fs.readFile(new URL("../../custom_components/marao_dashboard/frontend/MaraoCards.js", import.meta.url), "utf8")).replaceAll('import.meta.url', JSON.stringify(new URL('../../custom_components/marao_dashboard/frontend/MaraoCards.js', import.meta.url).href));
globalThis.navigationTranslations = (await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js')).navigationTranslations;
const dashboardSource = await fs.readFile(new URL("../../custom_components/marao_dashboard/frontend/MaraoRuntime.js", import.meta.url), "utf8");
const { bindReconnect, reconnectTarget, resolveEntry, ACCESS_HOLD_MS, MaraoCard, MaraoPopupCard, callServiceWithNotification, focusRestorer, performAction, registerMaraoCards, binaryState, cardProblem, problemStyle, serviceOutcome, stateAppearance, summaryState, entityGroupState, vacuumActions, mediaAppBrand, updateCardSurface } = await import(`data:text/javascript;base64,${Buffer.from(source + '\nexport {bindReconnect,reconnectTarget,resolveEntry};').toString("base64")}#visibility`);

function retainedCardDOM(t, card) {
  const makeSurface = attributes => ({
    attributes: Object.entries(attributes).map(([name, value]) => ({ name, value })),
    localName: 'ha-card', childNodes: [], shadowRoot: { slot: true }, style: { setProperty() {} }, classList: { remove() {} },
    getAttribute(name) { return this.attributes.find(attribute => attribute.name === name)?.value ?? null; },
    hasAttribute(name) { return this.getAttribute(name) !== null; },
    removeAttribute(name) { this.attributes = this.attributes.filter(attribute => attribute.name !== name); },
    setAttribute(name, value) { this.removeAttribute(name); this.attributes.push({ name, value }); },
    append(...children) { this.childNodes.push(...children); },
  });
  const surface = makeSurface({ class: 'obsolete', role: 'group', 'aria-busy': 'true', style: 'old' });
  let replacement;
  const style = { textContent: '' };
  const root = {
    querySelector: selector => selector === 'ha-card' ? surface : selector === 'style' ? style : surface.childNodes[0]?.controls.get(selector) || null,
    querySelectorAll: selector => selector === 'ha-state-icon' && surface.childNodes.length ? [surface.childNodes[0].symbol] : [],
  };
  Object.defineProperty(root, 'innerHTML', { set() { assert.fail('Replacing the shadow root detaches the live HA surface'); } });
  const previousDocument = globalThis.document, previousFrame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = callback => queueMicrotask(callback);
  t.after(() => { globalThis.document = previousDocument; globalThis.requestAnimationFrame = previousFrame; });
  globalThis.document = { createElement(tag) {
    assert.equal(tag, 'template');
    return { set innerHTML(markup) {
      const attributes = Object.fromEntries([...markup.match(/<ha-card([^>]*)>/)[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(match => [match[1], match[2]]));
      replacement = makeSurface(attributes);
      const controls = new Map(['data-card-action', 'data-history-open'].filter(name => markup.includes(` ${name}`)).map(name => [`[${name}]`, new EventTarget()]));
      replacement.childNodes = [{ markup, controls, symbol: { dataset: {} }, remove() { surface.childNodes = surface.childNodes.filter(node => node !== this); } }];
      this.content = { querySelector: selector => selector === 'ha-card' ? replacement : { textContent: markup.match(/<style>([\s\S]*?)<\/style>/)[1] } };
    } };
  } };
  card.shadowRoot = root;
  root.host = card; card.style = { minHeight: '24px' }; card.getBoundingClientRect = () => ({ height: 180 });
  return { surface, style, get replacement() { return replacement; } };
}

test('rerenders never detach the native surface while replacing content and obsolete attributes', t => {
  const card = new MaraoCard();
  card._config = { entity: 'sensor.test', name: 'Reading' };
  const dom = retainedCardDOM(t, card), { surface, style } = dom;
  for (const state of ['unavailable', '21']) {
    card._hass = { states: { 'sensor.test': { state, attributes: {} } } };
    card._render();
    assert.equal(card.shadowRoot.querySelector('ha-card'), surface);
    assert.equal(surface.shadowRoot.slot, true);
    assert.deepEqual(Object.fromEntries(surface.attributes.map(({name,value}) => [name,value])), Object.fromEntries(dom.replacement.attributes.map(({name,value}) => [name,value])));
    assert.equal(surface.childNodes[0], dom.replacement.childNodes[0]);
    assert.equal(surface.childNodes.length, 1, 'Old card content must be removed after mounting the replacement');
    assert.equal(surface.attributes.some(attribute => attribute.name === 'data-problem'), state === 'unavailable');
    assert.equal(surface.attributes.some(attribute => attribute.name === 'aria-busy' || attribute.name === 'role' || attribute.name === 'class'), false);
    assert.equal(surface.attributes.some(attribute => attribute.name === 'style'), state === 'unavailable');
    const content = surface.childNodes[0];
    card._hass = { ...card._hass, states: { 'sensor.test': { state, attributes: {}, last_reported: '2026-10-21T14:00:00Z' } } };
    card._render();
    assert.equal(surface.childNodes[0], content, 'An equivalent report must keep the scrolling content mounted');
  }
  card._config = { template: 'md_alarm_controls_card', entity: 'alarm_control_panel.test' };
  card._hass = { states: { 'alarm_control_panel.test': { state: 'disarmed', attributes: {} } } };
  card._render();
  assert.equal(card.shadowRoot.querySelector('ha-card'), surface);
  assert.match(style.textContent, /\.alarm-body/);
});

test('surface updates reserve height through native layout and restore it even on failure', async t => {
  const card = new MaraoCard(), {surface} = retainedCardDOM(t, card);
  const append = surface.append;
  let appends = 0, height = 180;
  card.getBoundingClientRect = () => ({height});
  surface.append = function(...children) {
    assert.equal(card.style.minHeight, `${height}px`, 'WebKit must never see the card collapse during mutation');
    appends++; append.apply(this, children);
  };
  const markup = '<style>card</style><ha-card data-history-state="ready"><div>Updated reading</div></ha-card>';
  updateCardSurface(card.shadowRoot, markup);
  assert.equal(appends, 1);
  assert.equal(card.style.minHeight, '180px', 'Reserve height through the native slot layout');
  height = 240; updateCardSurface(card.shadowRoot, markup);
  assert.equal(card.style.minHeight, '240px', 'A second update reserves the current height without losing the original minimum');
  await Promise.resolve();
  assert.equal(card.style.minHeight, '24px', 'Normal responsive height resumes after native layout');
  assert.equal(card.shadowRoot.querySelector('ha-card'), surface);
  assert.throws(() => updateCardSurface(card.shadowRoot, markup, 'ha-card', () => {
    assert.equal(card.style.minHeight, '240px'); throw new Error('Failed content');
  }), /Failed content/);
  await Promise.resolve();
  assert.equal(card.style.minHeight, '24px');
});

test('graph cards open history from the whole card without a redundant visible button', t => {
  const card = new MaraoCard();
  card._config = { template: 'md_graph_card', entity: 'sensor.test', name: 'Reading' };
  const { surface } = retainedCardDOM(t, card);
  const opened = [];
  card._openHistory = opener => opened.push(opener);
  let button;
  for (let report = 0; report < 4; report++) {
    card._hass = { states: { 'sensor.test': { state: '21', attributes: {}, last_reported: String(report) } } };
    card._render();
    assert.doesNotMatch(surface.childNodes[0].markup, /class="history-control"/);
    assert.match(surface.childNodes[0].markup, /class="card-action" type="button" data-card-action/);
    button ||= card.shadowRoot.querySelector('[data-card-action]');
    assert.equal(card.shadowRoot.querySelector('[data-card-action]'), button);
  }
  button.dispatchEvent(new Event('click'));
  assert.deepEqual(opened, [button], 'One tap must open History only once');
});

test('retained card actions dispatch once with current service context and changed bindings', t => {
  const card = new MaraoCard(), calls = [];
  card._config = { template: 'md_switch_card', entity: 'switch.test', name: 'Switch', tap_action: { action: 'call-service', service: 'switch.turn_on' } };
  retainedCardDOM(t, card);
  let button;
  for (let report = 0; report < 4; report++) {
    card._hass = { states: { 'switch.test': { state: 'off', attributes: {}, last_reported: String(report) } }, callService: async (...args) => calls.push([report, ...args.slice(0, 3)]) };
    card._render();
    button ||= card.shadowRoot.querySelector('[data-card-action]');
    assert.equal(card.shadowRoot.querySelector('[data-card-action]'), button);
  }
  button.dispatchEvent(new Event('click'));
  assert.deepEqual(calls, [[3, 'switch', 'turn_on', { entity_id: 'switch.test' }]]);
  card._config.tap_action = { action: 'call-service', service: 'switch.turn_off' };
  card._render();
  const updated = card.shadowRoot.querySelector('[data-card-action]');
  assert.notEqual(updated, button, 'Changed bindings must replace the old action');
  updated.dispatchEvent(new Event('click'));
  assert.deepEqual(calls, [[3, 'switch', 'turn_on', { entity_id: 'switch.test' }], [3, 'switch', 'turn_off', { entity_id: 'switch.test' }]]);
});

test('retained native icons receive fresh Home Assistant context and state', t => {
  const card = new MaraoCard();
  card._config = { template: 'md_switch_card', entity: 'switch.test', name: 'Switch' };
  const { surface } = retainedCardDOM(t, card);
  card._hass = { states: { 'switch.test': { state: 'off', attributes: {} } } };
  card._render();
  const content = surface.childNodes[0], symbol = card.shadowRoot.querySelectorAll('ha-state-icon')[0];
  const state = { state: 'off', attributes: { last_report: 'new' } };
  card._hass = { states: { 'switch.test': state } };
  card._render();
  assert.equal(surface.childNodes[0], content);
  assert.equal(card.shadowRoot.querySelectorAll('ha-state-icon')[0], symbol);
  assert.equal(symbol.hass, card._hass);
  assert.equal(symbol.stateObj.attributes, state.attributes);
});

test('unrelated state updates preserve scrolling cards while their own inputs still refresh', () => {
  const card = new MaraoCard();
  let renders = 0;
  card._render = () => { renders++; };
  card.setConfig({
    template: 'md_dishwasher_card', entity: 'sensor.operation',
    variables: { progress_entity: 'sensor.progress', remaining_time_entity: 'sensor.remaining', active_program_entity: 'sensor.program', salt_entity: 'binary_sensor.salt' },
    tap_action: { action: 'call-service', service: 'switch.turn_on', target: { entity_id: ['switch.target'] } },
  });
  let hass = { connected: true, connection: { connected: true }, callService() {}, states: {
    'sensor.operation': { state: 'ready' }, 'sensor.progress': { state: 'unavailable' },
    'sensor.remaining': { state: 'unavailable' }, 'sensor.program': { state: 'unknown' },
    'binary_sensor.salt': { state: 'off' }, 'switch.target': { state: 'off' },
  } };
  card.hass = hass;
  const initial = renders;
  for (let i = 0; i < 5; i++) {
    hass = { ...hass, states: { ...hass.states, 'sensor.unrelated': { state: String(i) } } };
    card.hass = hass;
  }
  assert.equal(renders, initial, 'An unchanged card must keep the elements under a scrolling finger');
  for (const entity of ['sensor.operation', 'sensor.progress', 'sensor.remaining', 'sensor.program', 'binary_sensor.salt', 'switch.target']) {
    const before = renders;
    hass = { ...hass, states: { ...hass.states, [entity]: { state: 'unavailable' } } };
    card.hass = hass;
    assert.equal(renders, before + 1, entity + ' must refresh the card immediately');
  }
  const before = renders;
  card.hass = { ...hass, language: 'pt' };
  card.hass = { ...hass, connected: false };
  assert.equal(renders, before + 2, 'Localization and disconnection must still refresh');
});

test('typed groups count complete membership independently of filtering and duplicate references', () => {
  for (const [type, values, active, label] of [
    ['light', ['off', 'on', 'unknown'], ['member.1'], '1 active'],
    ['cover', ['closed', 'opening', 'closing', 'open'], ['member.1', 'member.3'], '2 active'],
    ['climate', ['off', 'heat', 'auto', 'unavailable'], ['member.1', 'member.2'], '2 active'],
  ]) {
    const states = Object.fromEntries(values.map((state, index) => [`member.${index}`, { state, attributes: { hvac_action: 'idle' } }]));
    const ids = [...Object.keys(states), 'member.1'];
    const summary = entityGroupState(type, ids, { states });
    assert.deepEqual(summary.activeEntities, active); assert.equal(summary.label, label);
    assert.equal(summary.available, values.filter(state => !['unknown', 'unavailable'].includes(state)).length);
    assert.equal(summary.state, 'on');
  }
  assert.equal(entityGroupState('cover', ['cover.closed', 'cover.closing'], { states: { 'cover.closed': { state: 'closed' }, 'cover.closing': { state: 'closing' } } }).label, '0 active');
  assert.equal(entityGroupState('climate', ['climate.off'], { states: { 'climate.off': { state: 'off' } } }).label, '0 active');
  assert.equal(entityGroupState('light', ['light.unknown'], { states: { 'light.unknown': { state: 'unknown' } } }).state, 'unknown');
  assert.equal(entityGroupState('light', ['light.unavailable'], { states: { 'light.unavailable': { state: 'unavailable' } } }).state, 'unavailable');
  assert.equal(entityGroupState('light', [], { states: {} }).label, 'No entities configured');
  assert.equal(entityGroupState('light', ['light.on'], {}).state, 'loading');
  assert.deepEqual(summaryState(['climate.idle'], { states: { 'climate.idle': { state: 'idle' } } }), { state: 'off', label: 'All off' });
});

test('battery groups retain first usable reading and count secondary lows and invalid readings', () => {
  const readings = ['unavailable', '75', '10', '20', '80', '0', '100', '-1', '101', '', 'bad', 'unknown'];
  const states = Object.fromEntries(readings.map((state, index) => [`sensor.${index}`, { state }]));
  const summary = entityGroupState('battery', [...Object.keys(states), 'sensor.2'], { states });
  assert.equal(summary.reading, 75); assert.equal(summary.available, 6);
  assert.deepEqual(summary.activeEntities, ['sensor.2', 'sensor.5']);
  assert.equal(summary.label, '75% · 2 low');
  const invalid = { states: { 'sensor.invalid': { state: 'not a number' } } };
  assert.equal(entityGroupState('battery', ['sensor.invalid'], invalid).state, 'unavailable');
  const card = new MaraoCard();
  card.setConfig({ template: 'md_entity_group_card', name: 'Maintenance', variables: { entity_type: 'battery', summary_entities: ['sensor.invalid'] }, tap_action: { action: 'navigate', navigation_path: '#group' } });
  card.hass = invalid;
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  assert.match(card.shadowRoot.innerHTML, /Unavailable/);
});

test('battery group severity uses all valid readings without changing the first reading', () => {
  for (const [values, expected, low, unavailable] of [
    [['75', '10', '10'], 10, 2, 0], [['100', '0'], 0, 1, 0], [['80', '19.99'], 19.99, 1, 0],
    [['80', '20'], 20, 0, 0], [['100', '79.99'], 79.99, 0, 0], [['100', '80'], 80, 0, 0],
    [['100', 'unknown', '', '-1', '101', 'bad'], 100, 0, 5], [['unavailable', 'bad'], null, 0, 2], [[], null, 0, 0],
  ]) {
    const states = Object.fromEntries(values.map((state, i) => ['sensor.' + i, { state }]));
    const ids = Object.keys(states);
    const group = entityGroupState('battery', [...ids, ...ids], { states });
    assert.equal(group.minimumReading, expected);
    assert.equal(group.activeEntities.length, low);
    assert.equal(group.unavailableEntities.length, unavailable);
    assert.equal(entityGroupState('battery', [...ids].reverse(), { states }).minimumReading, expected);
    if (expected !== null) assert.equal(group.reading, Number(values[0]));
  }
  assert.equal(entityGroupState('battery', ['sensor.first'], {}).minimumReading, null);
});

test('battery group rendered surfaces reconcile thresholds, partial availability and reported errors', () => {
  const card = new MaraoCard(), colors = {};
  card._setMarkup = markup => { card.shadowRoot.innerHTML = markup; for (const key of Object.keys(colors)) delete colors[key]; };
  card.shadowRoot.querySelector = selector => selector === 'ha-card' ? { classList: { remove() {} }, style: { setProperty: (key, value) => { colors[key] = value; } } } : null;
  const config = { template: 'md_entity_group_card', name: 'Independent battery group', variables: { entity_type: 'battery', summary_entities: ['sensor.first', 'sensor.second'] }, tap_action: { action: 'navigate', navigation_path: '#batteries' } };
  card.setConfig(config);
  const render = (first, second, extra = {}) => { card.hass = { callService() {}, connected: true, states: { 'sensor.first': { state: first }, 'sensor.second': { state: second } }, ...extra }; return card.shadowRoot.innerHTML.split('</style>')[1]; };
  for (const [second, color] of [['10', 'red'], ['20', 'yellow'], ['80', 'green'], ['19.99', 'red']]) {
    render('100', second);
    assert.equal(colors['--marao-card-background'], 'var(--color-' + color + ')');
  }
  let markup = render('10', 'unavailable');
  assert.doesNotMatch(markup, /data-problem=|class="problem"/);
  assert.equal(colors['--marao-card-background'], 'var(--color-red)');
  assert.match(markup, /1 low/);
  assert.doesNotMatch(markup, /data-card-action[^>]* disabled/);
  assert.doesNotMatch(render('80', 'unavailable'), /data-problem=|class="problem"/);
  assert.equal(colors['--marao-card-background'], 'var(--color-green)');
  assert.match(render('unavailable', 'unknown'), /data-problem="neutral"/);
  assert.match(render('10', '80', { connected: false }), /data-problem="neutral"/);
  card._actionError = 'Reported failure';
  markup = render('10', 'unknown');
  assert.match(markup, /data-problem="error" style="background:var\(--marao-problem-error-background/);
  assert.match(markup, /Reported failure/);
  card._actionError = '';
  render('80', '100');
  assert.equal(colors['--marao-card-background'], 'var(--color-green)');
  card.setConfig({ ...config, variables: { ...config.variables, summary_entities: ['sensor.first'] } });
  assert.equal(colors['--marao-card-background'], 'var(--color-green)');
  assert.equal(stateAppearance('md_battery_card', '10', { variables: { card_color: '#123456' } }).background, '#123456');
});

test('entity-free group cards preserve counts, readable inactive/empty states and connection guards', () => {
  const card = new MaraoCard();
  card.setConfig({ template: 'md_entity_group_card', name: 'Lights', variables: { entity_type: 'light', summary_entities: ['light.on', 'light.off'] }, tap_action: { action: 'navigate', navigation_path: '#group' } });
  card.hass = { states: { 'light.on': { state: 'on' }, 'light.off': { state: 'off' } } };
  assert.match(card.shadowRoot.innerHTML, /1 active/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  card.hass = { ...card._hass, connected: false };
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  assert.match(card.shadowRoot.innerHTML, /Disconnected/);
  card.hass = { states: { 'light.on': { state: 'off' }, 'light.off': { state: 'off' } } };
  assert.match(card.shadowRoot.innerHTML, /<div class="state">0 active<\/div>/);
  card.setConfig({ ...card._config, variables: { entity_type: 'light', summary_entities: [] } });
  assert.match(card.shadowRoot.innerHTML, /No entities configured/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
});

test("actions disable and decline unavailable service targets independent of their displayed entity", async () => {
  const calls = [];
  const hass = { callService: async (...args) => calls.push(args), states: { "media_player.test": { state: "playing", attributes: {} }, "remote.test": { state: "unavailable" } } };
  const card = new MaraoCard();
  card.setConfig({ entity: "media_player.test", tap_action: { action: "perform-action", perform_action: "remote.send_command", target: { entity_id: "remote.test" } } });
  card.hass = hass;
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  await performAction(hass, card._config.tap_action, "media_player.test");
  await callServiceWithNotification(hass, "light", "turn_off", { entity_id: ["media_player.test", "missing.entity"] });
  assert.equal(calls.length, 0);
  hass.states["remote.test"] = { state: "on" };
  card.hass = { ...hass };
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  await performAction(hass, card._config.tap_action, "media_player.test");
  assert.equal(calls.length, 1);
});

test("summaries count every device and keep mixed-availability navigation actionable", () => {
  const states = { "light.off": { state: "off" }, "light.on": { state: "on" }, "light.unavailable": { state: "unavailable" } };
  assert.deepEqual(summaryState(["light.off", "light.on", "light.on"], { states }), { state: "on", label: "1 active" });
  assert.deepEqual(summaryState(["light.unavailable", "light.on"], { states }), { state: "on", label: "1 active" });
  assert.deepEqual(summaryState(["light.off"], { states }), { state: "off", label: "All off" });
  const card = new MaraoCard();
  card.setConfig({ template: "md_navigation_card", entity: "light.unavailable", variables: { summary_entities: ["light.unavailable", "light.on"] }, tap_action: { action: "navigate", navigation_path: "#lights" } });
  card.hass = { states, callService() {} };
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  assert.match(card.shadowRoot.innerHTML, /1 active/);
  card.hass = { states: { "light.unavailable": states["light.unavailable"] }, callService() {} };
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
});

test("vacuum commands honor native capabilities and send each configured segment intact", async () => {
  const state = { state: "docked", attributes: { supported_features: 8192 | 4 | 16 | 256 } };
  const actions = vacuumActions(state, { action_1: { segment: 0 }, action_2: { segment: 22, icon: "mdi:sofa" }, action_3: { segment: 23, on_action: "vacuum.start" } });
  assert.deepEqual(actions.map((action) => action.service), ["vacuum.start", "vacuum.pause", "vacuum.return_to_base", "vacuum.send_command", "vacuum.send_command", "vacuum.start"]);
  assert.deepEqual(actions[3].data, { command: "app_segment_clean", params: [0] });
  assert.deepEqual(actions[5].data, {});
  const calls = [];
  await performAction({ callService: async (...args) => calls.push(args) }, { action: "call-service", service: actions[4].service, data: actions[4].data }, "vacuum.test");
  assert.deepEqual(calls[0].slice(0, 3), ["vacuum", "send_command", { command: "app_segment_clean", params: [22], entity_id: "vacuum.test" }]);
  assert.deepEqual(vacuumActions({ attributes: { supported_features: 8192 } }, { action_1: { segment: 21 } }).map((entry) => entry.key), ["start"]);
});

test("shared builder settings change the rendered labels, icons and power reading", () => {
  const card = new MaraoCard();
  card.setConfig({ template: "md_switch_card", entity: "switch.test", variables: { custom_label: "Status: ", power_entity: "sensor.power", power_unit: "kW" } });
  card.hass = { callService() {}, states: { "switch.test": { state: "on", attributes: {} }, "sensor.power": { state: "2", attributes: {} } } };
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<div class="state">/);
  assert.match(card.shadowRoot.innerHTML, /2 kW/);
  card.setConfig({ template: "md_sensor_card", entity: "binary_sensor.test", variables: { on_icon: "mdi:check", off_icon: "mdi:close" } });
  card.hass = { callService() {}, states: { "binary_sensor.test": { state: "off", attributes: {}, last_updated: "2026-10-09T12:00:00Z" } } };
  assert.match(card.shadowRoot.innerHTML, /icon="mdi:close"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /Updated /);assert.match(card.shadowRoot.innerHTML,/data-activity-open/);
});

test("unknown custom colors remain neutral and toggle graph presentation honors its builder fields", () => {
  const variables = { toggle_entity: "switch.test", active_content_color: "#111", active_icon_background: "#eee", inactive_background: "#ddd", inactive_name_color: "#222", inactive_state_color: "#333", inactive_icon_color: "#444", inactive_icon_background: "#ccc" };
  assert.deepEqual(stateAppearance("md_toggle_graph_card", "unknown", { variables }, { states: { "switch.test": { state: "on" } } }), { unavailable: true });
  const active = stateAppearance("md_toggle_graph_card", "2", { variables }, { states: { "switch.test": { state: "on" } } });
  assert.equal(active.text, "#111"); assert.equal(active.iconBackground, "#eee");
  const inactive = stateAppearance("md_toggle_graph_card", "2", { variables }, { states: { "switch.test": { state: "off" } } });
  assert.equal(inactive.background, "#ddd"); assert.equal(inactive.stateText, "#333"); assert.equal(inactive.icon, "#444");
});

test("native on-off devices do not offer unsupported value sliders", () => {
  const card = new MaraoCard();
  assert.equal(card._range("light.test", { state: "on", attributes: { supported_color_modes: ["onoff"] } }, "md_light_card"), "");
  assert.equal(card._range("fan.test", { state: "on", attributes: { supported_features: 0 } }, "md_fan_card"), "");
  assert.match(card._range("light.test", { state: "off", attributes: { supported_color_modes: ["brightness"] } }, "md_light_card"), /type="range"/);
});

test("relative media seek uses live position and elapsed playback while respecting both bounds", async () => {
  const calls = [];
  const state = { state: "paused", attributes: { media_position: 5, media_duration: 120 } };
  const hass = { callService: async (...args) => calls.push(args), states: { "media_player.test": state } };
  const action = { action: "perform-action", perform_action: "media_player.media_seek", seek_offset: -10 };
  await performAction(hass, action, "media_player.test");
  assert.equal(calls.at(-1)[2].seek_position, 0);
  state.attributes.media_position = 110;
  await performAction(hass, { ...action, seek_offset: 30 }, "media_player.test");
  assert.equal(calls.at(-1)[2].seek_position, 120);
  state.state = "playing"; state.attributes.media_position = 40;
  state.attributes.media_position_updated_at = new Date(Date.now() - 10000).toISOString();
  await performAction(hass, action, "media_player.test");
  assert.ok(calls.at(-1)[2].seek_position >= 40 && calls.at(-1)[2].seek_position <= 41);
});

test("a dual-action hold dispatches either the tap or the hold and never both", () => {
  const originalTimeout = globalThis.setTimeout;
  const originalClear = globalThis.clearTimeout;
  let timer;
  globalThis.setTimeout = (callback) => { timer = callback; return 1; };
  globalThis.clearTimeout = () => { timer = null; };
  try {
    const card = new MaraoCard(); const button = new EventTarget(); const calls = [];
    button.getBoundingClientRect = () => ({ left: 0, top: 0, right: 50, bottom: 50 });
    card._bindHoldAction(button, null, () => calls.push("hold"), () => calls.push("tap"));
    button.dispatchEvent(pointerEvent("pointerdown", { button: 0 }));
    button.dispatchEvent(pointerEvent("pointerup")); button.dispatchEvent(new Event("click"));
    assert.deepEqual(calls, ["tap"]);
    button.dispatchEvent(pointerEvent("pointerdown", { button: 0 })); timer();
    button.dispatchEvent(pointerEvent("pointerup")); button.dispatchEvent(new Event("click"));
    assert.deepEqual(calls, ["tap", "hold"]);
    button.dispatchEvent(pointerEvent("pointerdown", { button: 0 }));
    button.dispatchEvent(pointerEvent("pointermove", { clientX: 60, clientY: 25 }));
    button.dispatchEvent(pointerEvent("pointerup")); button.dispatchEvent(new Event("click"));
    assert.deepEqual(calls, ["tap", "hold"]);
    button.dispatchEvent(new Event("click"));
    assert.deepEqual(calls, ["tap", "hold", "tap"], "native semantic click also activates a safe tap");
  } finally { globalThis.setTimeout = originalTimeout; globalThis.clearTimeout = originalClear; }
});

function pointerEvent(type, values = {}) {
  const event = new Event(type, { cancelable: true });
  for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value });
  return event;
}

test("card registration can be retried after the custom-element registry becomes available", () => {
  const previousRegistry = globalThis.customElements;
  const registered = new Map();
  globalThis.customElements = {
    get: (name) => registered.get(name),
    define: (name, klass) => {
      assert.equal(registered.has(name), false, name + " was registered twice");
      registered.set(name, klass);
    },
  };
  try {
    registerMaraoCards();
    registerMaraoCards();
    assert.deepEqual([...registered.keys()], ["marao-summary-actions", "marao-card", "marao-dishwasher-controls", "marao-power-history-card", "marao-control-grid", "marao-navbar-card", "marao-popup-card"]);
  } finally {
    globalThis.customElements = previousRegistry;
  }
});

test("energy period cards provide calendar history navigation", () => {
  assert.match(dashboardSource, /history\/period\/\$\{start\.toISOString\(\)\}/);
  assert.match(dashboardSource, /data-period="previous"/);
  assert.match(dashboardSource, /data-period="next"/);
  assert.match(dashboardSource, /period === "month"/);
});

test("graph cards keep a single recorder history request and append live data", async () => {
  let requests = 0, query;
  const end=Date.now()-1000;
  const records=[
    { state: "80", attributes: { unit_of_measurement: "W" }, last_updated: new Date(end-60_000).toISOString() },
    { state: "120", attributes: { unit_of_measurement: "W" }, last_updated: new Date(end-10_000).toISOString() },
  ];
  const original=JSON.stringify(records);
  const card = new MaraoCard();
  card.setConfig({ entity: "sensor.power", template: "md_graph_card", name: "House Power" });
  card.hass = {
    callService() {},
    callApi: async (_method,url) => {
      requests += 1;
      query=url;
      return [records];
    },
    states: { "sensor.power": { state: "125", attributes: { unit_of_measurement: "W" }, last_updated:new Date(end-5_000).toISOString() } },
  };
  await new Promise((resolve) => setImmediate(resolve));
  card.hass = {
    ...card.hass,
    states: { "sensor.power": { state: "130", attributes: { unit_of_measurement: "W" }, last_updated:new Date(end).toISOString() } },
  };

  assert.equal(requests, 1);
  assert.doesNotMatch(query,/no_attributes|minimal_response/,'Energy history must retain each original unit');
  const values=card._graphValues('sensor.power');
  assert.equal(values.error,false);assert.deepEqual(values.values.map(sample=>sample.value),[80,120,125,130]);
  assert.deepEqual(values.values.map(sample=>sample.time),[end-60_000,end-10_000,end-5_000,end]);
  assert.equal(values.values.at(-1).live,true);assert.equal(JSON.stringify(records),original);
  assert.match(card.shadowRoot.innerHTML, /class="graph-background"/);
  assert.match(card.shadowRoot.innerHTML, /<polyline class="line"/);
  assert.match(card.shadowRoot.innerHTML, /130 W/);
  assert.match(source, /history\/period\/\$\{start\.toISOString\(\)\}/);
});

test('background graph colors follow the rendered card surface, active states and transparent tint', t => {
  const card = new MaraoCard(), { surface } = retainedCardDOM(t, card);
  const properties = new Map(), graphProperties = new Map(), graph = { style: { setProperty: (key, value) => graphProperties.set(key, value) } };
  surface.style = { setProperty: (key, value) => properties.set(key, value) };
  surface.ownerDocument = { createElement: () => ({ style: {}, remove() { surface.childNodes = surface.childNodes.filter(node => node !== this); } }) };
  const query = card.shadowRoot.querySelector;
  card.shadowRoot.querySelector = selector => selector === '.graph-background' ? graph : query(selector);
  const theme = { '--ha-card-background':'#fff', '--primary-color':'#506F79', '--primary-text-color':'#263338', '--marao-chart-2':'#8E5B83' };
  const previousComputedStyle = globalThis.getComputedStyle;
  t.after(() => { globalThis.getComputedStyle = previousComputedStyle; });
  globalThis.getComputedStyle = element => ({
    color: chartColor(element === surface ? properties.get('--marao-card-text-color') || theme['--primary-text-color'] : theme[/^var\((--[^,)]+)/.exec(element.style.color)?.[1]] || element.style.color || theme['--primary-text-color']).rgbString(),
    backgroundColor: chartColor(properties.get('--marao-card-background') || theme['--ha-card-background']).rgbString(),
    getPropertyValue: key => theme[key] || '',
  });
  const now = Date.now(), samples = [{ time:now-1000, value:1 }, { time:now, value:2 }];
  card._config = { template:'md_toggle_graph_card', entity:'sensor.power', variables:{ toggle_entity:'switch.safe', graph_color:'#fff', active_color:'#fff', active_content_color:'#263338', inactive_background:'#fff', inactive_name_color:'#263338' } };
  const state = enabled => ({ states: { 'sensor.power':{ state:'2', attributes:{} }, 'switch.safe':{ state:enabled, attributes:{} } } });
  card._graphHistory.set('sensor.power', []);
  card._graphValues = () => ({ values:samples, error:false });
  card._hass = state('off'); card._render();
  assert.equal(graphProperties.get('--marao-graph-color'), chartColor('#506F79').rgbString());
  card._config.variables.active_color = '#17282E'; card._config.variables.active_content_color = '#fff';
  card._hass = state('on'); card._render();
  assert.equal(graphProperties.get('--marao-graph-color'), chartColor('#fff').rgbString(), 'White stays visible on an active dark card');
  card._config.variables.graph_color = '#17282E'; card._render();
  assert.equal(graphProperties.get('--marao-graph-color'), chartColor('#fff').rgbString(), 'A graph matching the active surface uses contrasting text');
  card._config.variables.graph_color = '#777'; card._config.variables.graph_background = '#000';
  card._hass = state('off'); card._render();
  assert.equal(graphProperties.get('--marao-graph-color'), chartColor('#263338').rgbString(), 'Tint composition must be included in contrast');
  card._config.variables.graph_color = '#AD4E6C'; card._config.variables.graph_background = '';
  card._render();
  assert.equal(graphProperties.get('--marao-graph-color'), chartColor('#AD4E6C').rgbString());
  delete card._config.variables.graph_color;
  card._render();
  assert.equal(graphProperties.get('--marao-graph-color'), chartColor('#8E5B83').rgbString(), 'Default graphs use muted purple rather than the switch accent');
  theme['--marao-chart-2'] = '#CCA2C4';
  card._config.variables.inactive_background = '#17282E'; card._render();
  assert.equal(graphProperties.get('--marao-graph-color'), chartColor('#CCA2C4').rgbString());
  assert.deepEqual(samples, [{ time:now-1000, value:1 }, { time:now, value:2 }]);
});

test('dense card traces stay in the background without adding a separate plot area', () => {
  const card = new MaraoCard(), now = Date.now();
  card._config = { template:'md_switch_card', entity:'switch.safe', name:'Switch + graph', variables:{ power_entity:'sensor.power', show_graph:true } };
  card._hass = { states: { 'switch.safe':{ state:'off', attributes:{} }, 'sensor.power':{ state:'145', attributes:{ unit_of_measurement:'W' } } } };
  card._graphValues = () => ({ values:[{ time:now-1000, value:0 }, { time:now, value:145 }], error:false });
  card._graphHistory.set('sensor.power', [{ state:'145' }]);card._render();
  const content = card.shadowRoot.innerHTML.split('</style>')[1];
  assert.match(content, /^<ha-card[^>]*><svg class="graph-background"/);
  assert.ok(content.indexOf('class="graph-background"') < content.indexOf('class="title"'));
  assert.ok(content.indexOf('class="graph-background"') < content.indexOf('data-history-open'));
  assert.doesNotMatch(content, /graph-space/);
  for (const state of ['loading','empty','error','unavailable']) {
    card._graphHistory.delete('sensor.power');card._graphErrors.clear();
    if (state === 'empty') card._graphHistory.set('sensor.power', []);
    if (state === 'error') card._graphErrors.add('sensor.power');
    if (state === 'unavailable') card._hass.states['sensor.power'].state = 'unavailable';
    card._render();
    assert.doesNotMatch(card.shadowRoot.innerHTML, /graph-space/, state);
    assert.doesNotMatch(card.shadowRoot.innerHTML, /class="graph-background"/, state);
  }
});

test("graph cards sample full history to a card-scale trace", () => {
  const card = new MaraoCard();
  const now = Date.now();
  card.setConfig({ entity: "sensor.power", template: "md_graph_card" });
  card.hass = {
    callService() {},
    states: { "sensor.power": { state: "100", attributes: {} } },
  };
  card._graphHistory.set("sensor.power", Array.from({ length: 1_000 }, (_, index) => ({
    state: String(index % 2 ? 1_000 : 0),
    last_updated: new Date(now - (1_000 - index) * 60_000).toISOString(),
  })));
  const markup = card._graphMarkup("sensor.power");
  const points = markup.match(/<polyline class="line" points="([^"]+)"/)?.[1].split(" ") || [];
  assert.ok(points.length <= 240);
  assert.match(markup, /<polygon class="fill"/);
});

function mountHistoryGraph(hass, entity = 'sensor.power', variables = {}) {
  const card = new MaraoCard();
  card.setConfig({entity, template:'md_graph_card', variables});
  card.hass = hass;
  return card;
}

test('duplicate graphs share only the pending read and retain independent live histories', async t => {
  t.mock.timers.enable({apis:['Date'], now:Date.parse('2026-10-31T12:00:00.990Z')});
  const entity = 'sensor.power', pending = Promise.withResolvers(), urls = [];
  const stamp = ago => new Date(Date.now() - ago).toISOString();
  const reading = (value, ago) => ({state:value, attributes:{unit_of_measurement:'W'}, last_updated:stamp(ago)});
  const hass = {connection:{}, user:{id:'one'}, states:{[entity]:reading('4', 1000)},
    callApi: (_method, url) => { urls.push(url); return pending.promise; }};
  const first = mountHistoryGraph(hass);
  t.mock.timers.tick(20);
  const second = mountHistoryGraph({...hass, states:{...hass.states}});
  assert.equal(urls.length, 1, 'Nearly simultaneous starts also share across a wall-clock second');
  const records = [reading('3', 2000)];
  pending.resolve([records]);
  await new Promise(resolve => setImmediate(resolve));
  first._rememberGraphReading(entity, reading('5', 0));
  assert.deepEqual(first._graphHistory.get(entity).map(r => r.state), ['3','5']);
  assert.deepEqual(second._graphHistory.get(entity).map(r => r.state), ['3']);
  assert.deepEqual(records.map(r => r.state), ['3']);
  mountHistoryGraph(hass);
  assert.equal(urls.length, 2, 'New cards read fresh history after settlement');
  await new Promise(resolve => setImmediate(resolve));
});

test('graph reads isolate query flags, connection, user, entity, new observations and later windows', async t => {
  t.mock.timers.enable({apis:['Date'], now:Date.parse('2026-10-31T12:00:00Z')});
  const calls = [];
  const state = {state:'4', attributes:{}, last_updated:new Date().toISOString()};
  const hass = {connection:{}, user:{id:'one'}, states:{'sensor.power':state, 'sensor.other':state},
    callApi: (_method, url) => { const call = Promise.withResolvers(); calls.push({url, ...call}); return call.promise; }};
  const graph = mountHistoryGraph(hass);
  mountHistoryGraph(hass, 'sensor.power', {display_precision:2});
  assert.match(calls[0].url, /no_attributes=/);
  assert.doesNotMatch(calls[1].url, /no_attributes=/);
  mountHistoryGraph({...hass, connection:{}});
  mountHistoryGraph({...hass, user:{id:'two'}});
  mountHistoryGraph(hass, 'sensor.other');
  const newer = mountHistoryGraph({...hass, states:{'sensor.power':{...state, last_updated:'2026-10-31T12:00:00.001Z'}}});
  t.mock.timers.tick(1001);
  mountHistoryGraph(newer._hass);
  assert.equal(calls.length, 7);
  calls[0].reject(new Error('Recorder unavailable'));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(graph._graphErrors.has('sensor.power'));
  const joined = mountHistoryGraph(newer._hass);
  assert.equal(calls.length, 7, 'Settling the older window preserves the newer pending read');
  for (const call of calls.slice(1, -1)) call.resolve([]);
  calls.at(-1).reject(new Error('Recorder unavailable'));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(joined._graphErrors.has('sensor.power'));
  const retry = mountHistoryGraph(newer._hass);
  assert.equal(calls.length, 8, 'Failed reads leave no shared cache entry');
  calls.at(-1).resolve([]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(retry._graphStatus('sensor.power'), 'empty');
});

test('a graph switching users discards the former user’s pending history', async () => {
  const calls = [];
  const entity = 'sensor.power';
  const hass = {connection:{}, user:{id:'one'}, states:{[entity]:{state:'4', attributes:{}}},
    callApi: () => { const call = Promise.withResolvers(); calls.push(call); return call.promise; }};
  const graph = mountHistoryGraph(hass);
  hass.user.id = 'two';
  graph.hass = hass;
  assert.equal(calls.length, 2);
  calls[1].resolve([]);
  calls[0].resolve([[{state:'125', attributes:{}, last_updated:new Date().toISOString()}]]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(graph._graphStatus(entity), 'empty');
});

test("graph history failures remain readable without repeated requests and recover after reconnect", async () => {
  const card = new MaraoCard();
  card.setConfig({ entity: "sensor.power", template: "md_graph_card" });
  let requests = 0;
  let reject = true;
  const hass = {
    callService() {},
    states: { "sensor.power": { state: "125", attributes: { unit_of_measurement: "W" } } },
    callApi: async () => { requests += 1; if (reject) throw new Error("history failed"); return []; },
  };
  card.hass = hass;
  assert.match(card.shadowRoot.innerHTML, /data-graph-history-state="loading"/);
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(card.shadowRoot.innerHTML, /data-graph-history-state="error"/);
  assert.match(card.shadowRoot.innerHTML, /data-problem-details aria-label="[^"]*History unavailable"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="history-control"/);
  assert.match(card.shadowRoot.innerHTML, /data-history-open/);
  assert.match(card.shadowRoot.innerHTML, /125 W/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="graph-background"/);
  for (let i = 0; i < 5; i += 1) card.hass = { ...hass };
  assert.equal(requests, 1);
  card.hass = { ...hass, connected: false };
  assert.match(card.shadowRoot.innerHTML, /data-graph-history-state="unavailable"/);
  reject = false;
  card.hass = hass;
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(requests, 2);
  assert.match(card.shadowRoot.innerHTML, /data-graph-history-state="empty"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /role="alert"/);
});

test("graph history ignores responses after its source becomes neutral or its card detaches", async () => {
  for (const transition of ["unknown", "unavailable", "disconnect", "detach"]) {
    const card = new MaraoCard();
    card.setConfig({ entity: "sensor.power", template: "md_graph_card" });
    let finish;
    let requests = 0;
    const hass = {
      callService() {},
      states: { "sensor.power": { state: "125", attributes: {} } },
      callApi: () => { requests += 1; return new Promise((resolve) => { finish = resolve; }); },
    };
    card.hass = hass;
    if (transition === "detach") { card.isConnected = false; card.disconnectedCallback(); }
    else card.hass = transition === "disconnect" ? { ...hass, connected: false }
      : { ...hass, states: { "sensor.power": { state: transition, attributes: {} } } };
    finish([[{ state: "125", last_updated: new Date().toISOString() }]]);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(card._graphHistory.size, 0, transition);
    assert.equal(requests, 1, transition);
    if (transition !== "detach") {
      assert.doesNotMatch(card.shadowRoot.innerHTML, /class="graph-background"/);
      card.hass = { ...card.hass };
      assert.equal(requests, 1, transition);
    }
    card.isConnected = true;
    card.hass = { ...hass, callApi: async () => [] };
    await new Promise((resolve) => setImmediate(resolve));
    assert.match(card.shadowRoot.innerHTML, /data-graph-history-state="empty"/, transition);
  }
});

test("idle ranges and graph requests detect mutation of Home Assistant's shared connection", async () => {
  const card = new MaraoCard();
  card.setConfig({ entity: "light.main", template: "md_light_card", variables: { show_graph: true, graph_entity: "sensor.power" } });
  let finish;
  let requests = 0;
  const connection = { connected: true };
  const hass = {
    connected: true, connection, callService() {},
    callApi: () => { requests += 1; return new Promise((resolve) => { finish = resolve; }); },
    states: { "light.main": { state: "on", attributes: { brightness: 128 } }, "sensor.power": { state: "125", attributes: {} } },
  };
  card.hass = hass;
  // The idle-input branch is normally reached through the real shadow DOM.
  card.shadowRoot.querySelector = (selector) => selector === 'input[data-slider-key],.camera-live,.media-artwork img' ? {} : null;
  connection.connected = false;
  card.hass = { ...hass, connected: false };
  assert.match(card.shadowRoot.innerHTML, /type="range"[^>]* disabled/);
  assert.equal(card._graphRequests.size, 0);
  finish([[{ state: "125", last_updated: new Date().toISOString() }]]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(card._graphHistory.size, 0);
  connection.connected = true;
  card.hass = hass;
  assert.doesNotMatch(card.shadowRoot.innerHTML, /type="range"[^>]* disabled/);
  assert.equal(requests, 2);
  card.disconnectedCallback();
});

test("room cards preserve navigation and expose an all-lights-off control", () => {
  const card = new MaraoCard();
  card.setConfig({
    entity: "light.main",
    template: "md_room_card",
    name: "Living Room",
    icon: "mdi:sofa",
    variables: { light_entities: ["light.main", "light.accent"] },
    tap_action: { action: "navigate", navigation_path: "/marao-dashboard/living-room" },
  });
  card.hass = {
    callService() {},
    states: {
      "light.main": { state: "on", attributes: {} },
      "light.accent": { state: "on", attributes: {} },
    },
  };
  assert.match(card.shadowRoot.innerHTML, /data-room-lights-off/);
  assert.match(card.shadowRoot.innerHTML, /aria-label="Turn off all lights in Living Room"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-room-lights-off[^>]*>[\s\S]*?<span>/);
  assert.match(card.shadowRoot.innerHTML, /class="room-artwork" aria-hidden="true"><ha-icon icon="mdi:sofa"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<div class="icon"/);
  assert.match(source, /\.room-lights-off \{[^}]*width:48px; height:48px;[^}]*border-radius:50%;/);
  assert.match(card.shadowRoot.innerHTML, /icon="mdi:sofa"/);
  assert.match(source, /\.room-lights-off \{[^}]*background:var\(--ha-card-background,var\(--card-background-color\)\); color:var\(--primary-text-color\);/);
  assert.match(source, /\.room-lights-off:disabled \{ opacity:\.6; cursor:default;/);

  card.hass = { ...card.hass, connected: false };
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  assert.match(card.shadowRoot.innerHTML, /data-room-lights-off[^>]* disabled/);

  card.hass = {
    ...card.hass,
    states: {
      "light.main": { state: "on", attributes: {} },
      "light.accent": { state: "unavailable", attributes: {} },
    },
  };
  assert.match(card.shadowRoot.innerHTML, /data-room-lights-off[^>]* disabled/);
});

test("room all-lights-off actions target every configured light", async () => {
  const calls = [];
  const lights = ["light.main", "light.accent"];
  await performAction(
    { callService: (...args) => calls.push(args) },
    { action: "call-service", service: "light.turn_off", data: { entity_id: lights } },
    lights[0],
  );
  assert.deepEqual(calls, [["light", "turn_off", { entity_id: lights }, undefined, false]]);
});

test('room lighting uses every unique selected light and ignores an unrelated primary', () => {
  const card = new MaraoCard();
  card._setMarkup = markup => { card.shadowRoot.innerHTML = markup; };
  const colors = {};
  const surface = { classList: { remove() {} }, style: { setProperty(key, value) { colors[key] = value; } } };
  card.shadowRoot.querySelector = selector => selector === 'ha-card' ? surface : null;
  card.setConfig({ template: 'md_room_card', entity: 'sensor.unrelated', name: 'Bedroom',
    variables: { light_entities: ['light.first', 'light.second', 'light.second', 'sensor.unrelated'] },
    tap_action: { action: 'navigate', navigation_path: '/marao-dashboard/bedroom' } });
  const states = { 'sensor.unrelated': { state: 'unavailable', attributes: {} },
    'light.first': { state: 'off', attributes: {} }, 'light.second': { state: 'on', attributes: {} } };
  card.hass = { callService() {}, states };
  assert.equal(colors['--marao-card-background'], 'var(--room-card-active-background,var(--primary-color))');
  assert.match(card.shadowRoot.innerHTML, /1 active/);
  assert.match(card.shadowRoot.innerHTML, /aria-description="Lighting: 1 active"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<div class="state">|class="binary-cue"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-problem="|data-room-lights-off[^>]* disabled/);
  states['light.second'] = { state: 'off', attributes: {} };
  for (const key of Object.keys(colors)) delete colors[key];
  card.hass = { ...card.hass, states: { ...states } };
  assert.equal(colors['--marao-card-background'], undefined);
  assert.match(card.shadowRoot.innerHTML, /aria-description="Lighting: All off"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<div class="state">|class="binary-cue"/);
  for (const value of ['unknown', 'unavailable', null]) {
    const second = value === null ? undefined : { state: value, attributes: {} };
    card.hass = { ...card.hass, states: { ...states, 'light.second': second } };
    assert.match(card.shadowRoot.innerHTML, /data-problem="warning"/);
    assert.match(card.shadowRoot.innerHTML, /data-room-lights-off[^>]* disabled/);
    assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  }
  card.setConfig({ ...card._config, variables: { light_entities: [] } });
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-room-lights-off|binary-cue\"|<div class="state">|data-problem="/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  card.setConfig({ ...card._config, show_icon: false, variables: { light_entities: [], custom_label: 'Reading corner' } });
  assert.match(card.shadowRoot.innerHTML, /<div class="state">Reading corner<\/div>/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="room-artwork"|data-room-lights-off|aria-description="Lighting:/);
  card.setConfig({ ...card._config, tap_action: { action: 'none' }, variables: { light_entities: ['light.first'], custom_label: 'Reading corner' } });
  assert.match(card.shadowRoot.innerHTML, /<ha-card data-room role="group" aria-label="Bedroom" aria-description="Lighting: All off"/);
  assert.match(card.shadowRoot.innerHTML, /<div class="state">Reading corner<\/div>/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action|class="binary-cue"/);
});

test('room child activation dispatches once and rechecks targets without navigating', async () => {
  const previousWindow = globalThis.window;
  const calls = [], haptics = [], routes = [];
  globalThis.window = { dispatchEvent(event) { if (event.type === 'haptic') haptics.push(event.detail); },
    location: { pathname: '/marao-dashboard/rooms' }, history: { pushState(_state, _title, route) { routes.push(route); } } };
  try {
    const card = new MaraoCard();
    const button = { disabled: false };
    const activate = event => button.onclick(event);
    card.shadowRoot.querySelector = selector => selector === '[data-room-lights-off]' ? button : null;
    card.setConfig({ template: 'md_room_card', entity: 'sensor.unrelated', name: 'Bedroom',
      variables: { light_entities: ['light.first', 'light.second', 'light.first'] },
      tap_action: { action: 'navigate', navigation_path: '/marao-dashboard/bedroom' } });
    card.hass = { connected: true, callService: async (...args) => calls.push(args),
      states: { 'light.first': { state: 'off', attributes: {} }, 'light.second': { state: 'on', attributes: {} } } };
    let prevented = 0, stopped = 0;
    const event = { currentTarget: button, preventDefault() { prevented++; }, stopPropagation() { stopped++; } };
    activate(event);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, [['light', 'turn_off', { entity_id: ['light.first', 'light.second'] }, undefined, false]]);
    assert.deepEqual(haptics, ['heavy']);
    assert.deepEqual(routes, []);
    assert.equal(prevented, 1); assert.equal(stopped, 1);
    card._hass.states['light.second'] = { state: 'unavailable', attributes: {} };
    activate(event);
    card._hass = { ...card._hass, connected: false };
    activate(event);
    button.disabled = true;
    card._hass = { ...card._hass, connected: true, states: { 'light.first': { state: 'on' }, 'light.second': { state: 'off' } } };
    activate(event);
    assert.equal(calls.length, 1); assert.equal(haptics.length, 1); assert.deepEqual(routes, []);
    card._hass.connected = false;
    await card._performAction(card._config.tap_action, card._config.entity);
    assert.deepEqual(routes, ['/marao-dashboard/bedroom']);
    assert.equal(calls.length, 1);
  } finally { globalThis.window = previousWindow; }
});

test("toggle graph cards use their toggle availability for control state", () => {
  const card = new MaraoCard();
  card.setConfig({
    entity: "sensor.power",
    template: "md_toggle_graph_card",
    variables: { toggle_entity: "switch.heater" },
  });
  card.hass = {
    callService() {},
    states: {
      "sensor.power": { state: "unavailable", attributes: {} },
      "switch.heater": { state: "on", attributes: {} },
    },
  };
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);

  card.hass = {
    ...card.hass,
    states: {
      "sensor.power": { state: "130", attributes: { unit_of_measurement: "W" } },
      "switch.heater": { state: "unavailable", attributes: {} },
    },
  };
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
});

test("action cards honor icon-only visibility flags", () => {
  const card = new MaraoCard();
  card.setConfig({
    entity: "remote.apple_tv",
    icon: "mdi:chevron-up",
    show_name: false,
    show_state: false,
    show_label: false,
    tap_action: {
      action: "perform-action",
      perform_action: "remote.send_command",
      data: { command: "up" },
    },
  });
  card.hass = { callService() {}, states: { "remote.apple_tv": { state: "on", attributes: { friendly_name: "Apple TV" } } } };

  assert.match(card.shadowRoot.innerHTML, /class="body icon-only"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="title"|class="state"/);
  assert.match(card.shadowRoot.innerHTML, /icon="mdi:chevron-up"/);
  assert.match(card.shadowRoot.innerHTML, /<button class="card-action" type="button" data-card-action aria-label="Up Apple TV" title="Up Apple TV">/);
  assert.match(source, /\.body\.icon-only \{[^}]*display:flex;[^}]*align-items:center;[^}]*justify-content:center;[^}]*gap:0;/);
});

test('informational cards stay passive unless an action or problem needs details', () => {
  const card = new MaraoCard();
  const hass = { states: { 'sensor.test': { state: '21', attributes: {} } } };
  for (const template of ['md_sensor_card', 'md_glance_card', 'md_number_card']) {
    for (const tap_action of [undefined, { action: 'none' }]) {
      card.setConfig({ template, entity: 'sensor.test', name: 'Reading', tap_action });
      card.hass = hass;
      assert.doesNotMatch(card.shadowRoot.innerHTML, /<button\b[^>]*data-card-(?:details|action)\b/, template);
    }
  }
  card.setConfig({ template: 'md_sensor_card', entity: 'sensor.test', tap_action: { action: 'more-info' } });
  card.hass = hass;
  assert.match(card.shadowRoot.innerHTML, /<button\b[^>]*data-card-action\b/);
  card.setConfig({ template: 'md_sensor_card', entity: 'sensor.test' });
  card.hass = { states: { 'sensor.test': { state: 'unavailable', attributes: {} } } };
  assert.match(card.shadowRoot.innerHTML, /<button\b[^>]*data-problem-details\b/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<button\b[^>]*data-card-details\b/);
});

test("title cards render as text-only section headings", () => {
  const card = new MaraoCard();
  card.setConfig({
    template: "md_title_card",
    name: "Living Room",
    tap_action: { action: "none" },
  });
  card.hass = { states: {} };

  assert.match(card.shadowRoot.innerHTML, /<ha-card class="title-surface">/);
  assert.match(card.shadowRoot.innerHTML, /class="body title-card"/);
  assert.match(card.shadowRoot.innerHTML, /class="title">Living Room/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="state"|class="icon"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-card-action/);
  assert.match(source, /\.body\.title-card \{[^}]*padding:0;/);
});

test("slider headers follow family and preserve optional controls and hidden fields", () => {
  const cases = [
    ["md_light_card", "light.test", { supported_color_modes: ["brightness"], brightness: 128 }, {}, true],
    ["md_light_card", "light.test", { supported_color_modes: ["brightness"] }, { enable_slider: false }, false],
    ["md_light_card", "light.test", { supported_color_modes: ["onoff"] }, {}, false],
    ["md_fan_card", "fan.test", { supported_features: 1, percentage: 50 }, {}, true],
    ["md_fan_card", "fan.test", { supported_features: 1 }, { enable_slider: false }, false],
    ["md_fan_card", "fan.test", { supported_features: 0 }, {}, false],
    ["md_cover_card", "cover.test", { current_position: 50, supported_features: 4 }, {}, true],
    ["md_access_slide_action_card", "lock.test", {}, { action_service: "lock.unlock" }, false],
    ["md_access_action_card", "lock.test", {}, { action_service: "lock.unlock" }, false],
  ];
  for (const [template, entity, attributes, variables, range] of cases) {
    const card = new MaraoCard();
    const config = { template, entity, name: "Long localized title", variables };
    card.setConfig(config);
    card.hass = { states: { [entity]: { state: entity.startsWith("lock.") ? "locked" : "on", attributes } } };
    const markup = () => card.shadowRoot.innerHTML.split("</style>")[1];
    assert.match(markup(), /class="body[^"\n]* slider-header/, template);
    assert.equal(markup().includes('type="range"'), range, template);
    if (entity.startsWith("lock.")) {
      assert.match(markup(), /<marao-slide-to-open/);
      assert.doesNotMatch(markup(), /data-card-action/);
    }
    card.setConfig({ ...config, show_icon: false });
    assert.doesNotMatch(markup(), /class="icon"/);
    card.setConfig({ ...config, variables: { ...variables, show_icon: false } });
    assert.doesNotMatch(markup(), /class="icon"/);
    card.setConfig({ ...config, show_name: false, show_state: false, show_label: false });
    assert.match(markup(), /class="body icon-only/);
    assert.doesNotMatch(markup(), /slider-header|class="title"/);
    for (const state of ["unknown", "unavailable"]) {
      card.setConfig(config);
      card.hass = { states: { [entity]: { state, attributes } } };
      assert.match(markup(), /class="body[^"\n]* slider-header/);
    }
  }
  for (const template of ["md_switch_card", "md_navigation_card", "md_media_card", "md_climate_card"]) {
    const card = new MaraoCard();
    card.setConfig({ template, name: "Other family" });
    assert.doesNotMatch(card.shadowRoot.innerHTML.split("</style>")[1], /slider-header/);
  }
});

test('cover state moves into the position bar while unsupported and hidden-state variants remain correct', () => {
  const card = new MaraoCard();
  const config = { template: 'md_cover_card', entity: 'cover.test', name: 'Bedroom blind', variables: { custom_label: 'State: ' } };
  const report = (state, attributes) => { card.hass = { connected: true, states: { 'cover.test': { state, attributes } } }; };
  const markup = () => card.shadowRoot.innerHTML.split('</style>')[1];
  card.setConfig(config);
  for (const state of ['open', 'opening', 'closing', 'closed', 'unknown', 'unavailable']) {
    report(state, { current_position: 50, supported_features: 4 });
    assert.match(markup(), /<span class="slider-state"[^>]*>State: [^<]+<\/span>/);
    assert.match(markup(), /aria-description="State: /);
    assert.doesNotMatch(markup(), /<div class="state/);
    if (['unknown', 'unavailable'].includes(state)) assert.match(markup(), /type="range"[^>]* disabled/);
  }
  report('closed', { supported_features: 3 });
  assert.match(markup(), /<div class="state">State: closed<\/div>/);
  assert.doesNotMatch(markup(), /slider-state|type="range"/);
  report('open', { current_position: 50, supported_features: 4 });
  card.setConfig({ ...config, show_state: false });
  assert.match(markup(), /type="range"/);
  assert.doesNotMatch(markup(), /slider-state|<div class="state/);
});

test("media app shortcuts fill the card with artwork without a visible title", () => {
  const card = new MaraoCard();
  card.setConfig({
    entity: "media_player.apple_tv",
    template: "md_media_app_card",
    name: "YouTube",
    icon: "mdi:youtube",
    variables: { app_source: "YouTube" },
    tap_action: { action: "call-service", service: "media_player.select_source", data: { source: "YouTube" } },
  });
  card.hass = { callService() {}, states: { "media_player.apple_tv": { state: "idle", attributes: {} } } };

  assert.match(card.shadowRoot.innerHTML, /class="body media-app-card"/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<div class="(?:state|title)">/);
  assert.match(card.shadowRoot.innerHTML, /data-card-action aria-label="YouTube"/);
  card.hass = { ...card.hass, states: { "media_player.apple_tv": { state: "unavailable", attributes: {} } } };
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  assert.match(card.shadowRoot.innerHTML, /class="fault-reason"/);
  const unnamed = { ...card._config }; delete unnamed.name;
  card.setConfig(unnamed);
  assert.match(card.shadowRoot.innerHTML, /data-card-action aria-label="YouTube"/);
});

test("media app branding recognizes sources, ships real icons and preserves custom shortcuts", async () => {
  for (const [source, id, extension = "png"] of [["HBO Max", "hbo-max"], ["Max", "hbo-max"], ["HBO Max: Stream Movies & TV", "hbo-max"], ["F1 TV", "f1-tv"], ["F1 TV: Stream F1® Live", "f1-tv"], ["NETFLIX", "netflix", "svg"], ["Spotify", "spotify", "svg"], ["com.google.ios.youtube", "youtube"], ["Disney+", "disney-plus"], ["Amazon Prime Video", "prime-video"], ["com.apple.TVWatchList", "apple-tv"], ["Plex", "plex", "svg"], ["MEO", "meo", "svg"], ["meo go", "meo", "svg"], ["pt.sapo.mobile.iphone.tmn.meomobile", "meo", "svg"]]) {
    const config = { template: "md_media_app_card", entity: "media_player.apple_tv", name: "My app", icon: "mdi:play-box-outline", show_state: false, variables: { app_source: source } };
    const before = structuredClone(config);
    assert.equal(mediaAppBrand(config).id, id);
    const card = new MaraoCard();
    card.setConfig(config);
    card.hass = { states: { "media_player.apple_tv": { state: "idle", attributes: {} } } };
    assert.match(card.shadowRoot.innerHTML, new RegExp(`<img class="app-icon(?: app-symbol)?" src="[^"]*/media-apps/${id}\\.${extension}"`));
    assert.doesNotMatch(card.shadowRoot.innerHTML, /<div class="title">/);
    const bytes = await fs.readFile(new URL(`../../custom_components/marao_dashboard/frontend/media-apps/${id}.${extension}`, import.meta.url));
    if (extension === "svg") assert.match(bytes.toString(), /<svg\b[^>]+viewBox=/);
    else assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.ok(stateAppearance("md_media_app_card", "idle", config).background);
    assert.deepEqual(stateAppearance("md_media_app_card", "unavailable", config), { unavailable: true });
    assert.deepEqual(config, before);
  }
  const custom = { template: "md_media_app_card", name: "Netflix", icon: "mdi:television", variables: { app_source: "My private app" } };
  assert.equal(mediaAppBrand(custom), undefined, "The actual source takes priority over a nickname");
  const card = new MaraoCard(); card.setConfig(custom);
  assert.match(card.shadowRoot.innerHTML, /<ha-icon icon="mdi:television"/);
  assert.equal(stateAppearance("md_media_app_card", "idle", { variables: { app_source: "Netflix", active_color: "#123456" } }).background, "#123456");
});

test('media app explicit artwork preserves launch data, semantic names and problem priority',async()=>{
  const calls=[],config={template:'md_media_app_card',entity:'media_player.test',name:'Custom shortcut',icon:'mdi:television',variables:{app_source:'Custom TV app',app_logo:'netflix'},tap_action:{action:'call-service',service:'media_player.select_source',data:{source:'Custom TV app'}}},before=structuredClone(config);
  const card=new MaraoCard();card.setConfig(config);const hass={callService:async(...args)=>calls.push(args),states:{'media_player.test':{state:'idle',attributes:{}}}};card.hass=hass;
  assert.equal(mediaAppBrand(config).id,'netflix');assert.match(card.shadowRoot.innerHTML,/media-apps\/netflix\.svg/);assert.match(card.shadowRoot.innerHTML,/aria-label="Custom shortcut"/);
  await performAction(hass,card._config.tap_action,config.entity);assert.deepEqual(calls,[['media_player','select_source',{source:'Custom TV app',entity_id:'media_player.test'},undefined,false]]);
  assert.equal(stateAppearance('md_media_app_card','idle',config).background,'#000');assert.deepEqual(stateAppearance('md_media_app_card','unavailable',config),{unavailable:true});
  card.hass={...hass,states:{'media_player.test':{state:'unavailable',attributes:{}}}};
  assert.match(card.shadowRoot.innerHTML,/data-card-action[^>]* disabled/);
  assert.match(card.shadowRoot.innerHTML,/<strong>media_player.test<\/strong>/);
  assert.match(card.shadowRoot.innerHTML,/class="fault-reason" role="status">Unavailable/);
  assert.doesNotMatch(card.shadowRoot.innerHTML.split('</style>')[1],/mdi:help-circle-outline/);
  card.hass={...hass,states:{'media_player.test':{state:'unknown',attributes:{}}}};
  assert.doesNotMatch(card.shadowRoot.innerHTML.split('</style>')[1],/mdi:help-circle-outline/);
  assert.match(card.shadowRoot.innerHTML,/data-problem-details aria-label="[^"]*Unknown"/);

  assert.equal(mediaAppBrand({...config,variables:{app_source:'MEO Go',app_logo:''}}).id,'meo');assert.equal(mediaAppBrand({...config,name:'Netflix',variables:{app_source:'Custom TV app',app_logo:''}}),undefined);
  assert.throws(()=>card.setConfig({...config,variables:{...config.variables,app_logo:'https://invalid/logo'}}),/supported app logo/);card._hass={language:'pt'};assert.throws(()=>card.setConfig({...config,variables:{app_logo:'bad'}}),/logótipo/);assert.deepEqual(config,before);
});

test("wallbox current card uses a large stepper and optional shortcuts", () => {
  const calls = [];
  const card = new MaraoCard();
  card.setConfig({
    entity: "input_number.wallbox_current",
    template: "md_wallbox_current_card",
    name: "Charging Current",
    variables: { shortcuts: [6, 12, 16, 20] },
  });
  const hass = {
    callService: (...args) => calls.push(args),
    states: { "input_number.wallbox_current": { state: "22", attributes: { unit_of_measurement: "A" } } },
  };
  card.hass = hass;
  assert.equal((card.shadowRoot.innerHTML.match(/data-current-shortcut=/g) || []).length, 3);
  assert.match(card.shadowRoot.innerHTML, /class="number-stepper wallbox-stepper"/);
  assert.match(card.shadowRoot.innerHTML, />22<small> A<\/small><\/output>/);
  assert.match(card.shadowRoot.innerHTML, /data-current-shortcut="12"/);
  assert.deepEqual(stateAppearance("md_wallbox_current_card", "10", {}, card.hass), {
    background: "var(--ha-card-background,var(--card-background-color))",
    text: "var(--primary-text-color)",
    icon: "var(--primary-text-color)",
    accent: "var(--primary-color)",
    unavailable: false,
  });
  assert.match(card.shadowRoot.innerHTML, /<output class="number-value wallbox-value"[^>]*>22<small> A<\/small><\/output><div class="number-stepper wallbox-stepper"/);
  assert.match(source, /\.number-stepper \{[^}]*min-width:84px;[^}]*width:auto;/);
  assert.match(source, /\.body\.wallbox-card \{[^}]*grid-template-areas:'value icon' 'title icon'/);
  assert.doesNotMatch(source, /^\s*\.climate-stepper \{[^}]*min-width:/m);
  assert.match(source, /\.wallbox-stepper \{[^}]*background:var\(--ha-card-background,var\(--card-background-color,#fff\)\);[^}]*color:var\(--primary-text-color,#141414\);/);
  assert.match(source, /\.wallbox-shortcuts \{[^}]*pointer-events:auto;/);
  const update = (value, extra = {}) => {
    card.hass = { ...hass, ...extra, states: { "input_number.wallbox_current": { state: value, attributes: { unit_of_measurement: "A" } } } };
    return card.shadowRoot.innerHTML;
  };
  for (const value of ['12', '16']) {
    const markup = update(value);
    for (const shortcut of [6, 12, 16]) assert.match(markup, new RegExp(`data-current-shortcut="${shortcut}" aria-pressed="${shortcut === Number(value)}"`));
  }
  for (const [value, extra] of [['10', {}], ['unknown', {}], ['unavailable', {}], ['12', { connected: false }]]) {
    const markup = update(value, extra);
    assert.doesNotMatch(markup, /data-current-shortcut="[^"]+" aria-pressed="true"/);
    if (value !== '10') for (const shortcut of [6, 12, 16]) assert.match(markup, new RegExp(`data-current-shortcut="${shortcut}" aria-pressed="false" disabled`));
  }
  assert.deepEqual(calls, [], 'Reported state updates must never send a preset');
  card.hass = hass;
  return card._setNumberValue("input_number.wallbox_current", 12).then(() => {
    assert.deepEqual(calls, [["input_number", "set_value", { entity_id: "input_number.wallbox_current", value: 12 }, undefined, false]]);
  });
});

test("climate and Wallbox cards share the same minimum stepper width", () => {
  const climate = new MaraoCard();
  climate.setConfig({ entity: "climate.test", template: "md_climate_card" });
  climate.hass = {
    callService() {},
    states: {
      "climate.test": {
        state: "heat",
        attributes: { temperature: 22, current_temperature: 20, hvac_modes: ["heat"] },
      },
    },
  };
  assert.match(climate.shadowRoot.innerHTML, /class="number-stepper climate-stepper"/);
  assert.match(climate.shadowRoot.innerHTML, />22<\/output>/);
});

test("scene dropdowns retain every option and the authoritative selection", () => {
  const card = new MaraoCard();
  for (const domain of ["input_select", "select"]) {
    const entity = `${domain}.scene`;
    card.setConfig({ entity, template: "md_scene_card", name: "Room scene" });
    for (const count of [1, 5, 200]) {
      const options = ["Relax", "Movie & Night", ...Array.from({length:198}, (_,index)=>`Option ${index+3}`)].slice(0,count);
      card.hass = {callService() {}, states:{[entity]:{state:"Relax",attributes:{options}}}};
      const markup = card.shadowRoot.innerHTML.split("</style>")[1];
      assert.equal((markup.match(/data-scene-select /g) || []).length,1);
      assert.equal((markup.match(/role="menuitemradio"/g) || []).length,count);
      assert.match(markup, /data-scene-option="Relax" aria-checked="true"/);
      assert.match(markup, /data-scene-select aria-label="Room scene"/);
      assert.doesNotMatch(markup, /data-card-action|<select\b/);
      if(count>1) assert.match(markup, /data-scene-option="Movie &amp; Night" aria-checked="false"/);
    }
  }
});

test('the shared dropdown floats above clipping, scrolls to a distant choice and closes safely on removal', t => {
  const doc=globalThis.document,win=globalThis.window;
  t.after(()=>{globalThis.document=doc;globalThis.window=win;});
  globalThis.document=new EventTarget();globalThis.window=Object.assign(new EventTarget(),{innerWidth:320,innerHeight:600});
  let active,shown=false;
  const control=()=>Object.assign(new EventTarget(),{attributes:{},setAttribute(key,value){this.attributes[key]=value;},toggleAttribute(key,on){if(on)this.attributes[key]="";else delete this.attributes[key];},focus(){active=this;}});
  const picker=control(),trigger=control(),menu=Object.assign(control(),{style:{},offsetWidth:280,offsetHeight:360,clientHeight:360,
    showPopover(){shown=true;},hidePopover(){shown=false;},matches(){return shown;}});
  trigger.getBoundingClientRect=()=>({left:20,width:280,top:500,bottom:548});
  const choices=Array.from({length:200},(_,index)=>({value:String(index),button:Object.assign(control(),{offsetTop:index*52,offsetHeight:48})}));
  const dropdown=bindDropdown(picker,{trigger,menu,choices,value:()=>"199",activeElement:()=>active,haptic(){},onSelect(){}});
  try{
    trigger.dispatchEvent(new Event('click'));
    assert.equal(shown,true);assert.equal(active,choices[199].button);assert.ok(menu.scrollTop>0);
    assert.ok(parseFloat(menu.style.top)>=0&&parseFloat(menu.style.top)+menu.offsetHeight<=600);
    assert.ok(parseFloat(menu.style.left)>=0&&parseFloat(menu.style.left)+menu.offsetWidth<=320);
    shown=false; // Removing an element makes the browser close its popover first.
    assert.doesNotThrow(()=>dropdown.destroy());assert.equal(menu.hidden,true);
    trigger.dispatchEvent(new Event('click'));assert.equal(shown,false);
  }finally{dropdown.destroy();}
});

test('scene rerenders retain the attached dropdown while replacing surrounding content', t => {
  class Node {
    constructor(attributes={}){this.attributes=Object.entries(attributes).map(([name,value])=>({name,value}));this.childNodes=[];}
    getAttribute(name){return this.attributes.find(item=>item.name===name)?.value;}
    removeAttribute(name){this.attributes=this.attributes.filter(item=>item.name!==name);}
    setAttribute(name,value){this.removeAttribute(name);this.attributes.push({name,value});}
    append(...nodes){for(const node of nodes){node.remove();node.parentNode=this;this.childNodes.push(node);}}
    insertBefore(node,before){node.remove();node.parentNode=this;this.childNodes.splice(this.childNodes.indexOf(before),0,node);}
    remove(){if(this.parentNode)this.parentNode.childNodes=this.parentNode.childNodes.filter(node=>node!==this);this.parentNode=null;}
  }
  const identity={'data-scene-identity':'same-options'}, picker=new Node(identity), replacement=new Node(identity);
  const surface=new Node(),body=new Node({class:'old'}),next=new Node(),nextBody=new Node({class:'new'});
  body.append(new Node(),picker,new Node());surface.append(new Node(),body,new Node());
  const heading=new Node(),note=new Node(),before=new Node(),after=new Node();
  nextBody.append(heading,replacement,note);next.append(before,nextBody,after);
  picker.scrollTop=200;picker.remove=()=>assert.fail('An open dropdown must not be detached or reparented');
  surface.querySelector=()=>picker;next.querySelector=()=>replacement;
  const style={textContent:'old'},card=new MaraoCard(),doc=globalThis.document;
  t.after(()=>{globalThis.document=doc;});
  globalThis.document={createElement:()=>({set innerHTML(_markup){},content:{querySelector:selector=>selector==='ha-card'?next:{textContent:'new'}}})};
  card._config={template:'md_scene_card'};card.shadowRoot.querySelector=selector=>selector==='ha-card'?surface:style;
  card._setMarkup('updated','bindings');
  assert.deepEqual(surface.childNodes,[before,body,after]);
  assert.deepEqual(body.childNodes,[heading,picker,note]);
  assert.equal(body.getAttribute('class'),'new');assert.equal(picker.scrollTop,200);assert.equal(picker.parentNode,body);
});

test("the themed scene dropdown dispatches once, retains HA state and disables unavailable choices", async () => {
  const calls = [], card = new MaraoCard(), entity = "input_select.scene";
  card.setConfig({entity,template:"md_scene_card"});
  card.hass={callService:(...args)=>calls.push(args),states:{[entity]:{state:"Relax",attributes:{options:["Relax","Movie"]}}}};
  const doc=globalThis.document;
  globalThis.document=new EventTarget();
  const control=()=>Object.assign(new EventTarget(),{attributes:{},setAttribute(key,value){this.attributes[key]=value;},getAttribute(key){return this.attributes[key];},focus(){card.shadowRoot.activeElement=this;}});
  const trigger=control(),menu=control(),label={},picker=control();
  const buttons=["Relax","Movie"].map(value=>{const button=control();button.setAttribute('data-scene-option',value);return button;});
  picker.querySelector=selector=>selector==='[data-scene-select]'?trigger:selector==='[data-scene-menu]'?menu:label;
  picker.querySelectorAll=()=>buttons;
  card.shadowRoot.querySelector=selector=>selector==='[data-scene-picker]'?picker:null;
  try{
    card._syncSceneDropdown(entity,false);
    trigger.dispatchEvent(new Event('click'));assert.equal(menu.hidden,false);
    buttons[1].dispatchEvent(new Event('click'));assert.equal(menu.hidden,true);
    assert.deepEqual(calls,[["input_select","select_option",{entity_id:entity,option:"Movie"},undefined,false]]);
    assert.equal(label.textContent,"Relax");assert.equal(buttons[0].attributes['aria-checked'],'true');
    trigger.dispatchEvent(new Event('click'));menu.scrollTop=150;
    const owner=card._sceneDropdown;
    card._hass={...card._hass,states:{[entity]:{state:"Movie",attributes:{options:["Relax","Movie"]}}}};
    card._syncSceneDropdown(entity,false);
    assert.equal(card._sceneDropdown,owner);assert.equal(menu.hidden,false);assert.equal(menu.scrollTop,150);
    assert.equal(label.textContent,"Movie");assert.equal(buttons[1].attributes['aria-checked'],'true');
    buttons[1].dispatchEvent(new Event('click'));assert.equal(calls.length,1,'Choosing the current item is a no-op');
    await card._selectSceneOption(entity,"Missing option");
    for(const state of ["unknown","unavailable"]){
      card._hass={...card._hass,states:{[entity]:{state,attributes:{options:["Relax","Movie"]}}}};
      card._syncSceneDropdown(entity,true);
      assert.equal(trigger.disabled,true);assert.equal(menu.hidden,true);
      assert.ok(buttons.every(button=>button.disabled&&button.attributes['aria-checked']==='false'));
      buttons[0].dispatchEvent(new Event('click'));await card._selectSceneOption(entity,"Relax");
    }
    card._hass={...card._hass,connected:false,states:{[entity]:{state:"Relax",attributes:{options:["Relax","Movie"]}}}};
    await card._selectSceneOption(entity,"Movie");assert.equal(calls.length,1);
  }finally{card._sceneDropdown?.destroy();globalThis.document=doc;}
});

test("native select scene failures use the shared readable error notification", async () => {
  const previousDocument = globalThis.document;
  const target = new EventTarget();
  let message;
  target.addEventListener("hass-notification", (event) => { message = event.detail.message; });
  globalThis.document = { querySelector: () => target };
  try {
    const card = new MaraoCard();
    card.setConfig({ entity: "select.scene", template: "md_scene_card" });
    card.hass = {
      callService: async (domain, service, data) => {
        assert.equal(domain, "select");
        assert.equal(service, "select_option");
        assert.deepEqual(data, { entity_id: "select.scene", option: "Movie" });
        throw new Error("Selection refused");
      },
      states: { "select.scene": { state: "Relax", attributes: { options: ["Relax", "Movie"] } } },
    };
    await assert.doesNotReject(() => card._selectSceneOption("select.scene", "Movie"));
    assert.match(message, /Selection refused/);
  } finally {
    globalThis.document = previousDocument;
  }
});

test("loading, unknown, and unavailable states stay distinct and disabled", () => {
  const card = new MaraoCard();
  card.setConfig({ entity: "light.test", template: "md_light_card" });
  assert.match(card.shadowRoot.innerHTML, /<div class="state">Loading…<\/div>/);
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);

  card.hass = { callService() {}, states: {} };
  assert.match(card.shadowRoot.innerHTML, /data-problem="neutral"[^>]*>[\s\S]*Entity missing/);
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);

  card.hass = { callService() {}, states: { "light.test": { state: "unavailable", attributes: {} } } };
  assert.match(card.shadowRoot.innerHTML, /data-problem="neutral"[^>]*>[\s\S]*Unavailable/);
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
});

test("access actions use tap or a cancellable 1.2 second hold as configured", () => {
  const safe = new MaraoCard();
  safe.setConfig({ entity: "lock.test", name: "Lock", template: "md_access_action_card", variables: { action_service: "lock.lock" } });
  safe.hass = { callService() {}, states: { "lock.test": { state: "unlocked", attributes: {} } } };
  const safeMarkup = safe.shadowRoot.innerHTML.split("</style>")[1];
  assert.match(safeMarkup, /data-card-action/);
  assert.doesNotMatch(safeMarkup, /data-hold-action|class="hold-progress"/);

  const held = new MaraoCard();
  held.setConfig({ entity: "lock.test", name: "Lock", template: "md_access_hold_action_card", variables: { action_service: "lock.lock" } });
  held.hass = { callService() {}, states: { "lock.test": { state: "unlocked", attributes: {} } } };
  const heldMarkup = held.shadowRoot.innerHTML.split("</style>")[1];
  assert.match(heldMarkup, /data-card-action data-hold-action aria-label="Hold to Lock"/);
  assert.match(heldMarkup, /class="hold-progress"/);
  assert.match(heldMarkup, /<div class="climate">Hold to Lock<\/div>/);
  assert.equal(ACCESS_HOLD_MS, 1200);
  assert.match(source, /this\._holdCompleted = false;\s+haptic\("heavy"\);/);
  assert.match(source, /variables\?\.action_label_key/);
});

test("hold completion runs once while release, departure, and cancellation stop it", () => {
  const original = {
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
  };
  let scheduled;
  let delay;
  globalThis.setTimeout = (callback, timeout) => { scheduled = callback; delay = timeout; return 1; };
  globalThis.clearTimeout = () => { scheduled = null; };
  globalThis.requestAnimationFrame = () => 2;
  globalThis.cancelAnimationFrame = () => {};
  try {
    const card = new MaraoCard();
    const button = new EventTarget();
    button.disabled = false;
    button.getBoundingClientRect = () => ({ left: 0, right: 100, top: 0, bottom: 100 });
    const surface = { classList: { add() {}, remove() {} }, querySelector: selector => selector === ".hold-progress rect" ? progressLine : null };
    const progressLine = { style: {} };
    card.shadowRoot.querySelector = (selector) => selector === ".hold-progress rect" ? progressLine : null;
    let completions = 0;
    card._bindHoldAction(button, surface, () => { completions += 1; });

    button.dispatchEvent(pointerEvent("pointerdown", { button: 0 }));
    assert.equal(delay, ACCESS_HOLD_MS);
    assert.equal(progressLine.style.strokeDashoffset, "100");
    assert.equal(progressLine.style.opacity, "0", "idle hold has no stray stroke");
    card._setHoldProgress(25);
    assert.equal(progressLine.style.strokeDashoffset, "75");
    assert.equal(progressLine.style.opacity, "1", "active progress stays visible");
    const complete = scheduled;
    complete();
    complete();
    assert.equal(completions, 1);
    assert.equal(progressLine.style.strokeDashoffset, "0");
    button.dispatchEvent(pointerEvent("pointerup"));
    assert.equal(progressLine.style.strokeDashoffset, "100");
    assert.equal(progressLine.style.opacity, "0");

    for (const eventName of ["pointerup", "pointerleave", "pointercancel"]) {
      button.dispatchEvent(pointerEvent("pointerdown", { button: 0 }));
      assert.equal(typeof scheduled, "function");
      card._setHoldProgress(50);
      button.dispatchEvent(pointerEvent(eventName));
      assert.equal(scheduled, null, eventName);
      assert.equal(progressLine.style.strokeDashoffset, "100", eventName);
    }
    button.dispatchEvent(pointerEvent("pointerdown", { button: 0 }));
    button.dispatchEvent(pointerEvent("pointermove", { clientX: 101, clientY: 50 }));
    assert.equal(scheduled, null);
    assert.equal(completions, 1);
  } finally {
    Object.assign(globalThis, original);
  }
});

test("active holds survive unrelated HA updates but cancel when their target or lifecycle changes", () => {
  const original = {
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
  };
  let scheduled;
  globalThis.setTimeout = (callback) => { scheduled = callback; return 1; };
  globalThis.clearTimeout = () => { scheduled = null; };
  globalThis.requestAnimationFrame = () => 2;
  globalThis.cancelAnimationFrame = () => {};
  try {
    const card = new MaraoCard();
    const entity = "alarm_control_panel.test";
    const state = { state: "disarmed", attributes: {} };
    const config = { entity, template: "md_access_hold_action_card", variables: { action_service: "alarm_control_panel.alarm_arm_away" } };
    const calls = [];
    const hass = { connected: true, callService: (...args) => { calls.push(args); }, states: { [entity]: state } };
    card.setConfig(config);
    card.hass = hass;
    const button = new EventTarget();
    button.disabled = false;
    card._bindHoldAction(button, null, () => performAction(card.hass, { action: "call-service", service: config.variables.action_service }, entity));
    button.dispatchEvent(pointerEvent("pointerdown", { button: 0 }));
    const complete = scheduled;
    card.shadowRoot.innerHTML = "pressed control";
    card.hass = { ...hass, states: { ...hass.states, "sensor.other": { state: "42" } } };
    assert.equal(card.shadowRoot.innerHTML, "pressed control");
    assert.equal(scheduled, complete);
    assert.equal(card._holdActive, true);
    complete();
    complete();
    assert.deepEqual(calls, [["alarm_control_panel", "alarm_arm_away", { entity_id: entity }, undefined, false]]);
    button.dispatchEvent(pointerEvent("pointerup"));

    const invalidations = {
      changed: () => { card.hass = { ...hass, states: { [entity]: { ...state, state: "armed_away" } } }; },
      unavailable: () => { card.hass = { ...hass, states: { [entity]: { ...state, state: "unavailable" } } }; },
      unknown: () => { card.hass = { ...hass, states: { [entity]: { ...state, state: "unknown" } } }; },
      missing: () => { card.hass = { ...hass, states: {} }; },
      disconnected: () => { card.hass = { ...hass, connection: { connected: false } }; },
      offline: () => { card.hass = { ...hass, connected: false }; },
      configuration: () => card.setConfig({ ...config, name: "Changed action" }),
      removal: () => card.disconnectedCallback(),
    };
    for (const [reason, invalidate] of Object.entries(invalidations)) {
      card.hass = hass;
      button.dispatchEvent(pointerEvent("pointerdown", { button: 0 }));
      const cancelledCompletion = scheduled;
      invalidate();
      assert.equal(scheduled, null, reason);
      assert.equal(card._holdActive, false, reason);
      cancelledCompletion();
      assert.equal(calls.length, 1, reason);
    }
  } finally {
    Object.assign(globalThis, original);
  }
});

test("popup owns an inert background, trapped focus, and a 48px close button", () => {
  assert.match(source, /for \(const \{ element \} of this\._backgroundState\) element\.inert = true/);
  assert.match(source, /event\.key === "Tab"\) this\._trapFocus\(event\)/);
  assert.match(source, /\.marao-popup-close\{flex:0 0 48px;width:48px;height:48px/);
  assert.match(source, /\.marao-popup-content\{[^}]*isolation:isolate/);
  assert.doesNotMatch(source, /focus-visible/);
});

test("popup headings use the configured name while respecting explicit titles and climate mode sheets", () => {
  const previous = { document: globalThis.document, window: globalThis.window };
  const close = new EventTarget();
  close.focus = () => {};
  const overlay = popupOverlay(close);
  globalThis.document = { querySelectorAll: () => [], createElement: () => overlay, body: { children: [], append() {} } };
  globalThis.window = { location: { hash: "#lights" } };
  try {
    for (const [config, heading] of [
      [{ name: "Lights" }, "Lights"],
      [{ name: "Lights", title: "Room lights" }, "Room lights"],
      [{ name: "Lights", title: "" }, ""],
      [{ name: "Climate", cards: [{ template: "md_climate_card", variables: { show_mode_buttons: true } }] }, ""],
    ]) {
      const popup = new MaraoPopupCard();
      popup._config = config;
      overlay.header.height = 80;
      popup._openSheet();
      assert.ok(overlay.innerHTML.includes(`<h2>${heading}</h2>`));
      assert.equal(overlay.style.getPropertyValue('--marao-popup-header-height'), '80px');
      const observer = popup._headerObserver;
      overlay.header.height = 112; observer.callback();
      assert.equal(overlay.style.getPropertyValue('--marao-popup-header-height'), '112px', 'Pinned controls follow a wrapped header');
      popup._close(false);
      assert.equal(observer.disconnected, true);
    }
  } finally { Object.assign(globalThis, previous); }
});

test("popups inherit native Home Assistant context while blocking and restoring the background", () => {
  const previous = { document: globalThis.document, window: globalThis.window };
  const close = new EventTarget(); close.focus = () => {};
  const overlay = popupOverlay(close);
  const background = { inert: false };
  const external = { inert: true };
  const app = { inert: false };
  const root = { host: app, children: [background], append(element) { this.children.push(element); } };
  app.shadowRoot = root;
  globalThis.document = { querySelector: () => app, querySelectorAll: () => [], createElement: () => overlay, body: { children: [app, external], append() { throw new Error("Popup escaped the native context provider."); } } };
  globalThis.window = { location: { hash: "#lights" } };
  try {
    const popup = new MaraoPopupCard(); popup._config = { name: "Lights" }; popup._openSheet();
    assert.equal(root.children.at(-1), overlay);
    assert.equal(app.inert, false, "the popup's ancestor must remain interactive");
    assert.equal(background.inert, true);
    popup._close(false);
    assert.equal(background.inert, false);
    assert.equal(external.inert, true, "preserve an existing inert state");
  } finally { Object.assign(globalThis, previous); }
});

test("popup locks dashboard scroll ancestors and restores their exact overflow settings", () => {
  const previousDocument = globalThis.document;
  const previousComputedStyle = globalThis.getComputedStyle;
  const scroller = (value = '', priority = '') => ({
    scrollHeight: 600, clientHeight: 600, overflowY: 'auto',
    style: {
      value, priority,
      getPropertyValue() { return this.value; },
      getPropertyPriority() { return this.priority; },
      setProperty(name, next, importance) { assert.equal(name, 'overflow-y'); this.value = next; this.priority = importance; },
      removeProperty(name) { assert.equal(name, 'overflow-y'); this.value = ''; this.priority = ''; },
    },
  });
  const page = scroller('auto', 'important');
  const dashboard = scroller('scroll');
  const shell = scroller();
  const layout = scroller(); layout.overflowY = 'visible'; layout.scrollHeight = 1200;
  shell.parentElement = page;
  const view = { getRootNode: () => ({ host: dashboard }) };
  dashboard.getRootNode = () => ({ host: layout });
  layout.parentElement = shell;
  const overlay = {};
  const root = { children: [dashboard, overlay] };
  globalThis.document = { body: root, scrollingElement: page };
  globalThis.getComputedStyle = element => ({ overflowY: element.overflowY });
  try {
    const popup = new MaraoPopupCard(); popup._viewOwner = { view };
    popup._setBackgroundInert(overlay, root);
    for (const element of [page, dashboard, shell]) {
      assert.equal(element.style.value, 'hidden');
      assert.equal(element.style.priority, 'important');
    }
    assert.equal(view.style, undefined, 'popup content is not part of the background scroll lock');
    assert.equal(layout.style.value, '', 'visible-overflow layout ancestors must not be clipped or collapse the dashboard');
    popup._restoreBackground();
    assert.equal(dashboard.inert, false);
    assert.deepEqual([page.style.value, page.style.priority], ['auto', 'important']);
    assert.deepEqual([dashboard.style.value, dashboard.style.priority], ['scroll', '']);
    assert.deepEqual([shell.style.value, shell.style.priority], ['', '']);
    assert.equal(popup._backgroundScrollState.length, 0);
  } finally { globalThis.document = previousDocument; globalThis.getComputedStyle = previousComputedStyle; }
});

test("popup freezes the document at its current offset and restores exact body styles on close", () => {
  const previous = { document: globalThis.document, window: globalThis.window };
  const values = new Map([['position', ['relative', 'important']], ['top', ['3px', '']]]);
  const body = { children: [], style: {
    getPropertyValue: property => values.get(property)?.[0] || '',
    getPropertyPriority: property => values.get(property)?.[1] || '',
    setProperty: (property, value, priority) => values.set(property, [value, priority]),
    removeProperty: property => values.delete(property),
  } };
  const restored = [];
  globalThis.document = { body };
  globalThis.window = { scrollX: 24, scrollY: 380, scrollTo: options => restored.push(options) };
  try {
    const popup = new MaraoPopupCard();
    popup._setBackgroundInert({}, body);
    assert.deepEqual([...values], [
      ['position', ['fixed', 'important']], ['top', ['-380px', 'important']],
      ['left', ['-24px', 'important']], ['width', ['100%', 'important']],
    ]);
    popup._restoreBackground();
    assert.deepEqual([...values], [['position', ['relative', 'important']], ['top', ['3px', '']]]);
    assert.deepEqual(restored, [{ left: 24, top: 380, behavior: 'instant' }]);
    popup._restoreBackground();
    assert.equal(restored.length, 1, 'cleanup must not move the page again');
  } finally { Object.assign(globalThis, previous); }
});

test("popup replacement preserves the original opener and installs inert state after closing the old sheet", () => {
  const previous = { document: globalThis.document, window: globalThis.window, ResizeObserver: globalThis.ResizeObserver };
  const close = new EventTarget(); close.focus = () => {};
  const background = { inert: false };
  const root = { children: [background], append(element) { this.children.push(element); } };
  const popups = [new MaraoPopupCard(), new MaraoPopupCard()];
  const view = { shadowRoot: { querySelector: () => null, querySelectorAll: selector => selector === 'marao-popup-card' ? popups : [] } };
  let restored = 0;
  globalThis.document = { querySelectorAll: () => [], createElement: () => {
    const overlay = popupOverlay(close);
    overlay.remove = () => root.children.splice(root.children.indexOf(overlay), 1);
    return overlay;
  }, body: root };
  globalThis.window = { location: { pathname: '/marao-dashboard/card-test', hash: '#child' } };
  try {
    for (const firstListener of [0, 1]) {
      const [parent, child] = popups;
      for (const [index, popup] of popups.entries()) {
        popup._config = { hash: index ? '#child' : '#group' };
        popup._viewOwner = { view }; popup._viewPath = window.location.pathname;
        popup.isConnected = true;
        popup._renderChildren = () => {}; popup._columnObserver = null;
      }
      // Geometry observation is independent of the focus handoff under test.
      globalThis.ResizeObserver = class { observe() {} disconnect() {} };
      parent._open = true; parent._focus = () => { restored += 1; };
      parent._overlay = document.createElement('div'); root.append(parent._overlay);
      parent._setBackgroundInert(parent._overlay, root);
      popups[firstListener]._sync(); popups[1 - firstListener]._sync();
      assert.equal(parent._open, false);
      assert.equal(child._open, true);
      assert.equal(root.children.length, 2, 'only the new overlay remains');
      assert.equal(background.inert, true, 'the new popup keeps the background inert');
      assert.equal(restored, firstListener, 'replacement must not restore focus behind the new popup');
      child._close(false);
      assert.equal(restored, firstListener + 1);
      assert.equal(background.inert, false);
    }
  } finally { Object.assign(globalThis, previous); }
});

test("popup URLs open after attachment and reopen after a native remount", () => {
  const previousWindow = globalThis.window;
  globalThis.window = { location: { hash: "#lights" }, addEventListener() {}, removeEventListener() {} };
  try {
    const popup = new MaraoPopupCard();
    let opened = 0;
    popup._openSheet = () => { opened += 1; };
    popup._close = () => {};
    popup.isConnected = false;
    popup.setConfig({ hash: "#lights" });
    assert.equal(opened, 0, "detached helper cards must not open an overlay");
    popup.isConnected = true;
    popup.connectedCallback();
    assert.equal(opened, 1, "the current popup URL opens on attachment");
    popup.isConnected = false;
    popup.disconnectedCallback();
    popup.isConnected = true;
    popup.connectedCallback();
    assert.equal(opened, 2, "a remount restores the matching popup");
  } finally { globalThis.window = previousWindow; }
});

test("closing a directly linked popup clears only its hash and keeps the dashboard page", () => {
  const previousWindow = globalThis.window;
  let destination;
  globalThis.window = {
    location: { hash: "#lights", pathname: "/marao-dashboard/overview", search: "?preview=1" },
    history: { replaceState(_state, _title, url) { destination = url; }, back() { throw new Error("Closing a direct link must not navigate back."); } },
    dispatchEvent() {},
  };
  try {
    const popup = new MaraoPopupCard();
    popup._config = { hash: "#lights" };
    popup._open = true;
    // A linked sheet without a duration picker still participates in popup cleanup.
    const sheet = { querySelector: () => null };
    popup._overlay = { querySelector: selector => selector === ".marao-popup-sheet" ? sheet : null, remove() {} };
    popup._close(true);
    assert.equal(destination, "/marao-dashboard/overview?preview=1");
    assert.equal(popup._open, false);
  } finally { globalThis.window = previousWindow; }
});

test("glance readings show names, values and units independently of missing entities", () => {
  const card = new MaraoCard();
  card.setConfig({ template: "md_glance_card", variables: {
    entity1: "sensor.temperature", entity1_name: "Temperature", entity1_icon: "mdi:thermometer",
    entity2: "sensor.missing", entity2_name: "Humidity",
    entity3: "sensor.power", entity3_name: "Power",
  } });
  card.hass = { states: {
    "sensor.temperature": { state: "21", attributes: { unit_of_measurement: "°C" } },
    "sensor.power": { state: "120", attributes: { unit_of_measurement: "W" } },
  } };
  const markup = card.shadowRoot.innerHTML.split("</style>")[1];
  assert.match(markup, /<dt>Temperature<\/dt><dd>21 °C<\/dd>/);
  assert.match(markup, /<dt>Humidity<\/dt><dd>unknown<\/dd>/);
  assert.match(markup, /<dt>Power<\/dt><dd>120 W<\/dd>/);
  assert.doesNotMatch(markup, /md_glance_card|aria-disabled="true"/);
  assert.match(markup, /<ha-card data-glance/);assert.equal((markup.match(/class="reading(?: neutral)?"/g)||[]).length,3);
  card.hass={connected:false,states:{'sensor.temperature':{state:'21',attributes:{}}}};
  const disconnected=card.shadowRoot.innerHTML.split('</style>')[1];assert.match(disconnected,/Disconnected/);assert.doesNotMatch(disconnected,/<dd>21/);
  card.setConfig({template:'md_glance_card',show_icon:false,variables:{entity1:'sensor.temperature',entity3:'sensor.power'}});card.hass={states:{'sensor.temperature':{state:'21',attributes:{}},'sensor.power':{state:'120',attributes:{}}}};
  const reduced=card.shadowRoot.innerHTML.split('</style>')[1];assert.equal((reduced.match(/class="reading(?: neutral)?"/g)||[]).length,2);assert.doesNotMatch(reduced,/<ha-(?:state-)?icon/);

});

test("state labels use native domain translations and preserve unitless climate values", () => {
  const formatted = [];
  const hass = { states: {}, formatEntityState: (state) => { formatted.push(state.entity_id); return state.entity_id.startsWith("weather.") ? "Ensolarado" : "21 °C"; } };
  const card = new MaraoCard();
  card.setConfig({ entity: "sensor.weather", template: "md_weather_card" });
  card.hass = { ...hass, states: { "sensor.weather": { state: "sunny", attributes: {} } } };
  assert.match(card.shadowRoot.innerHTML, /<p class="weather-condition">Ensolarado<\/p>/);
  assert.deepEqual(formatted, ["weather.weather"]);
  card.setConfig({ entity: "climate.room", template: "md_climate_card" });
  card.hass = { ...hass, states: { "climate.room": { state: "heat", attributes: { temperature: 22, current_temperature: 21, unit_of_measurement: "°C" } } } };
  assert.doesNotMatch(card.shadowRoot.innerHTML.split("</style>")[1], /°C/);
});

test("configured weather, header, dishwasher and camera details reach the visible card", () => {
  const states = {
    "sensor.weather": { state: "sunny", attributes: { temperature: 21, temperature_unit: "°C", forecast: [{ datetime: "2026-10-10T12:00:00Z", condition: "cloudy", temperature: 22, templow: 14 }] } },
    "sensor.person": { state: "home", attributes: { friendly_name: "Person" } },
    "sensor.progress": { state: "40", attributes: { unit_of_measurement: "%" } },
    "sensor.dishwasher": { state: "run", attributes: {} },
    "camera.front": { state: "idle", attributes: { entity_picture: "/synthetic-camera.svg" } },
  };
  const card = new MaraoCard();
  card.hass = { states, language: "en" };
  card.setConfig({ entity: "sensor.weather", template: "md_weather_card" });
  assert.match(card.shadowRoot.innerHTML, /data-weather-forecast/);
  card.setConfig({ entity: "sensor.weather", template: "md_weather_card", variables: { show_forecast: false } });
  assert.doesNotMatch(card.shadowRoot.innerHTML.split("</style>")[1], /data-weather-forecast/);
  card.setConfig({ entity: "sensor.weather", template: "md_header_card", variables: { person_entity: "sensor.person" } });
  assert.match(card.shadowRoot.innerHTML, /<dt>Person<\/dt><dd>home<\/dd>/);
  assert.match(card.shadowRoot.innerHTML, new RegExp(new Date().getFullYear()));
  card.setConfig({ entity: "sensor.dishwasher", template: "md_dishwasher_card", variables: { progress_entity: "sensor.progress" } });
  assert.match(card.shadowRoot.innerHTML, /40 %/);
  card.setConfig({ entity: "camera.front", template: "md_camera_card" });
  assert.doesNotMatch(card.shadowRoot.innerHTML, /<img class="camera"/); // Native camera is mounted only when connected; browser harness covers playback.
  for (const state of ["unknown", "unavailable"]) {
    card.hass = { states: { ...states, "camera.front": { state, attributes: states["camera.front"].attributes } } };
    assert.doesNotMatch(card.shadowRoot.innerHTML.split("</style>")[1], /<img /);
  }
  card.hass = { states, connected: false };
  assert.doesNotMatch(card.shadowRoot.innerHTML.split("</style>")[1], /<img /);
  card.hass = { states, connection: { connected: false } };
  assert.doesNotMatch(card.shadowRoot.innerHTML.split("</style>")[1], /<img /);
});

test("media artwork and summary respect the configured opt-out and neutral states", () => {
  const attributes = { entity_picture: "/synthetic-art.svg", media_title: "Test programme", media_artist: "Test artist" };
  const card = new MaraoCard();
  card.setConfig({ entity: "media_player.audio", template: "md_media_card" });
  card.hass = { states: { "media_player.audio": { state: "playing", attributes } } };
  const markup = () => card.shadowRoot.innerHTML.split("</style>")[1];
  assert.match(markup(), /class="media-artwork"/);
  assert.match(markup(), /Test programme · Test artist/);
  card.setConfig({ entity: "media_player.audio", template: "md_media_card", variables: { md_show_background_art: false, md_background_color: "var(--color-blue)" } });
  assert.doesNotMatch(markup(), /class="media-artwork"/);
  assert.match(markup(), /Test programme · Test artist/);
  assert.equal(stateAppearance("md_media_card", "playing", card._config).background, "var(--color-blue)");
  card.setConfig({ entity: "media_player.audio", template: "md_media_card" });
  for (const state of ["off", "unknown", "unavailable"]) {
    card.hass = { states: { "media_player.audio": { state, attributes } } };
    assert.doesNotMatch(markup(), /class="media-artwork"|Test programme/);
    assert.equal(stateAppearance("md_media_card", state, card._config).background, undefined);
  }
  for (const connection of [{ connected: false }, { connection: { connected: false } }]) {
    card.hass = { states: { "media_player.audio": { state: "playing", attributes } }, ...connection };
    assert.doesNotMatch(markup(), /class="media-artwork"|Test programme/);
  }
});

test("navigation without a primary entity remains available when entity services disconnect", () => {
  const card = new MaraoCard();
  card.setConfig({ template: "md_navigation_card", name: "Rooms", tap_action: { action: "navigate", navigation_path: "/marao-dashboard/rooms" } });
  card.hass = { states: {}, connected: false };
  const markup = card.shadowRoot.innerHTML.split("</style>")[1];
  assert.match(markup, /data-card-action/);
  assert.doesNotMatch(markup, / disabled|class="state"/);
});

test("popup restores its original control or the live replacement after HA rerenders", () => {
  const previous = { document: globalThis.document, window: globalThis.window };
  try {
    for (const replaced of [false, true]) for (const attributes of [
      { "data-card-action": "", "aria-label": "Open climate" },
      { "aria-label": "Energy history" },
    ]) {
      const root = { activeElement: null, querySelectorAll: () => controls };
      const host = { shadowRoot: root };
      const control = (attrs) => ({
        localName: "button", isConnected: true,
        getRootNode: () => root,
        getAttributeNames: () => Object.keys(attrs),
        getAttribute: (name) => attrs[name] ?? null,
        focus() { root.activeElement = this; document.activeElement = host; },
      });
      const original = control(attributes);
      const replacement = control(attributes);
      let controls = [replacement, original];
      const close = new EventTarget();
      close.focus = () => { root.activeElement = null; document.activeElement = close; };
      const overlay = popupOverlay(close);
      globalThis.document = {
        activeElement: host, querySelectorAll: () => [],
        createElement: () => overlay,
        body: { children: [], append() {} },
      };
      globalThis.window = { location: { hash: "#climate" } };
      original.focus();
      const popup = new MaraoPopupCard();
      popup._openSheet();
      assert.equal(document.activeElement, close, "focus enters the popup");
      if (replaced) {
        original.isConnected = false;
        controls = [control({ "aria-label": "Unrelated action" }), replacement];
      }
      popup._close(false);
      assert.equal(root.activeElement, replaced ? replacement : original);
    }
  } finally {
    Object.assign(globalThis, previous);
  }
});

test('popup history restores the content scroller while the header shell stays stationary', () => {
  const previous={document:globalThis.document,window:globalThis.window};
  const sheet={scrollTop:17},scroll={scrollTop:240},parent={hidden:false,inert:false,after(){}},close={focus(){}};
  const node=()=>Object.assign(new EventTarget(),{style:{},remove(){}});
  globalThis.document={createElement:node};globalThis.window={history:{back(){}}};
  try{
    const popup=new MaraoPopupCard();let restored=0;
    popup._overlay={querySelector:selector=>({'.marao-popup-sheet':sheet,'.marao-popup-scroll':scroll,'.marao-popup-content':parent,'.marao-popup-close':close})[selector]};
    popup._historyContext={owner:{},kind:'sensor',restoreFocus(){restored++;}};popup._transientHistory=true;popup._refreshHistory=()=>{};
    popup._showHistory();
    assert.equal(popup._historyScroll,240);assert.equal(scroll.scrollTop,0);assert.equal(sheet.scrollTop,17);
    assert.equal(parent.hidden,true);assert.equal(parent.inert,true);
    scroll.scrollTop=80;popup._hideHistory(true);
    assert.equal(scroll.scrollTop,240);assert.equal(sheet.scrollTop,17);
    assert.equal(parent.hidden,false);assert.equal(parent.inert,false);assert.equal(restored,1);
  }finally{Object.assign(globalThis,previous);}
});

test("popup preserves child cards while forwarding Home Assistant state updates", () => {
  const popup = new MaraoPopupCard();
  let updates = 0, themes = 0;
  popup._updateChildrenHass = () => updates++;
  popup._syncTheme = () => themes++;
  const hass = { states: {} }; popup.hass = hass;
  assert.equal(popup._hass, hass);
  assert.equal(updates, 1);
  assert.equal(themes, 1);
  const children=[{},{}],host={children};
  popup._overlay={querySelector:()=>host};
  MaraoPopupCard.prototype._updateChildrenHass.call(popup);
  assert.equal(host.children,children);
  for(const child of children){assert.equal(child.hass,hass);assert.equal(child.nativeOwner,popup);assert.equal(child.preview,false);}
  popup.nativeOwner={preview:true};
  MaraoPopupCard.prototype._updateChildrenHass.call(popup);
  for(const child of children){assert.equal(child.nativeOwner,popup.nativeOwner);assert.equal(child.preview,true);}

  assert.doesNotMatch(source, /set hass\(value\) \{ this\._hass = value; this\._renderChildren\(\); \}/);
});

test('live group filtering retains eligible nodes, cancels removed controls and relocates focus', async () => {
  const previousDocument = globalThis.document;
  const host = { children: [], insertions: 0,
    append(card) { this.insertBefore(card, null); },
    insertBefore(card, before) { this.insertions++; this.children = this.children.filter(item => item !== card); const index = before ? this.children.indexOf(before) : this.children.length; this.children.splice(index, 0, card); card.isConnected = true; },
  };
  const node = () => ({ isConnected: false, setAttribute() {}, contains(active) { return active === this.control; },
    remove() { this.cancelled = true; this.isConnected = false; host.children = host.children.filter(item => item !== this); } });
  const close = { getRootNode: () => ({}), focus() { globalThis.document.activeElement = this; } };
  globalThis.document = { activeElement: null, createElement: node };
  try {
    const popup = new MaraoPopupCard();
    popup._config = { entity_group: { entity_type: 'light', popup_filter: 'active', entities: ['light.first', 'light.second'] },
      cards: [{ entity: 'light.first' }, { entity: 'light.second' }] };
    popup._overlay = { querySelector: selector => selector === '.marao-popup-content' ? host : close };
    // This fixture represents an already opened group with its renderer mounted.
    popup._renderGroup = (await import('../../custom_components/marao_dashboard/frontend/MaraoGroupDetails.js')).reconcileGroup;
    popup._groupChildren = new Map(); popup._groupHelpers = { createCardElement: node };
    popup._groupLayout=new Map([['',{cells:host,buttons:[],info:{},entities:['light.first','light.second']}]]);
    popup.hass = { states: { 'light.first': { state: 'on' }, 'light.second': { state: 'on' } } };
    const [first, second] = host.children; const insertions = host.insertions;
    second.control = { getRootNode: () => ({ host: second }) };
    globalThis.document.activeElement = second.control;
    popup.hass = { states: { 'light.first': { state: 'on' }, 'light.second': { state: 'off' } } };
    assert.deepEqual(host.children, [first]); assert.equal(first.cancelled, undefined);
    assert.equal(host.insertions, insertions); assert.equal(second.cancelled, true);
    assert.equal(globalThis.document.activeElement, close);
    popup.hass = { states: { 'light.first': { state: 'off' }, 'light.second': { state: 'off' } } };
    assert.equal(host.children.length, 1); assert.equal(host.children[0].textContent, 'No active entities');
    popup.hass = { states: { 'light.first': { state: 'on' }, 'light.second': { state: 'off' } } };
    assert.equal(host.children.length, 1); assert.notEqual(host.children[0], first);
    popup._config.entity_group.popup_filter = 'all';
    popup.hass = { states: { 'light.first': { state: 'on' }, 'light.second': { state: 'unavailable' } } };
    assert.equal(host.children.length, 2); assert.equal(host.children[1].hass.states['light.second'].state, 'unavailable');
    popup._config.entity_group.entities = []; popup._config.cards = [];
    popup.hass = { states: {} };
    assert.equal(host.children[0].textContent, 'No entities configured');
  } finally { globalThis.document = previousDocument; }
});

test('popup ignores stale helpers after teardown and shows a readable helper failure', async () => {
  const previousDocument = globalThis.document, previousHelpers = globalThis.loadCardHelpers;
  const host = { children: [], replaceChildren() { this.children = []; }, append(card) { this.children.push(card); } };
  globalThis.document = { createElement: () => ({ setAttribute() {} }) };
  try {
    const popup = new MaraoPopupCard();
    popup._config = { cards: [] };
    popup._overlay = { querySelector: () => host };
    let resolve;
    globalThis.loadCardHelpers = () => new Promise(done => { resolve = done; });
    const rendering = popup._renderChildren();
    assert.equal(host.children[0].textContent, 'Loading…');
    popup._childrenRenderId++; popup._overlay = null;
    resolve({ createCardElement() { assert.fail('A closed popup must not mount children'); } });
    await rendering;
    assert.equal(host.children[0].textContent, 'Loading…', 'Stale completion must not mutate the detached host');
    popup._overlay = { querySelector: () => host };
    globalThis.loadCardHelpers = async () => { throw new Error('Controls unavailable'); };
    await popup._renderChildren();
    assert.equal(host.children[0].textContent, 'Controls unavailable');
  } finally { globalThis.document = previousDocument; globalThis.loadCardHelpers = previousHelpers; }
});

test("focus waits for Home Assistant's native slot render and skips a detached control", async () => {
  for (const detached of [false, true]) {
    let completeRender;
    let rendered = false;
    let focused = false;
    const nativeCard = { updateComplete: new Promise((resolve) => { completeRender = () => { rendered = true; resolve(true); }; }) };
    const button = {
      isConnected: true,
      closest: (selector) => selector === "ha-card" ? nativeCard : null,
      focus() { assert.equal(rendered, true, "unslotted controls cannot receive native focus"); focused = true; },
    };
    const restoration = focusRestorer(button)();
    assert.equal(focused, false);
    if (detached) button.isConnected = false;
    completeRender();
    await restoration;
    assert.equal(focused, !detached);
  }
});

test("focus follows the live replacement when HA rerenders during native slot rendering", async () => {
  let completeRender;
  let focused;
  const nativeCard = { updateComplete: new Promise((resolve) => { completeRender = resolve; }) };
  let controls;
  const root = { querySelectorAll: () => controls };
  const control = (card) => ({
    localName: "button", isConnected: true,
    getRootNode: () => root, getAttributeNames: () => ["data-card-action"],
    getAttribute: () => "", closest: () => card,
    focus() { focused = this; },
  });
  const original = control(nativeCard);
  const replacement = control({ updateComplete: Promise.resolve() });
  controls = [original];
  const restoration = focusRestorer(original)();
  original.isConnected = false;
  controls = [replacement];
  completeRender();
  await restoration;
  assert.equal(focused, replacement);
});

test("touch actions establish their live invoking control before opening a popup", () => {
  const button = new EventTarget();
  let focused = false, calls = 0;
  button.focus = () => { focused = true; };
  new MaraoCard()._bindTapAction(button, null, () => {assert.equal(focused, true);calls++;});
  button.dispatchEvent(new Event("click"));
  assert.equal(calls,1,'Action runs immediately, without waiting for feedback');
  button.disabled=true;button.dispatchEvent(new Event('click'));assert.equal(calls,1);
});

test("HA updates retain focus on the corresponding live card action", () => {
  const previousDocument = globalThis.document;
  try {
    globalThis.document = { activeElement: null };
    const card = new MaraoCard();
    card.setConfig({ entity: "light.test", template: "md_light_card", variables: { enable_slider: false } });
    let button;
    const root = {
      activeElement: null,
      querySelector: (selector) => selector === "[data-card-action]" ? button : null,
      querySelectorAll: (selector) => selector === "button" ? [button] : [],
      set innerHTML(_value) {
        if (button) button.isConnected = false;
        this.activeElement = null;
        button = Object.assign(new EventTarget(), {
          localName: "button", isConnected: true,
          getRootNode: () => root,
          getAttributeNames: () => ["data-card-action", "aria-label"],
          getAttribute: (name) => name === "data-card-action" ? "" : "Light",
          focus() { root.activeElement = this; document.activeElement = card; },
        });
      },
    };
    card.shadowRoot = root;
    card.hass = { callService() {}, states: { "light.test": { state: "on", attributes: {} } } };
    button.focus();
    const original = button;
    card.hass = { ...card.hass, states: { "light.test": { state: "off", attributes: {} } } };
    assert.equal(original.isConnected, false);
    assert.notEqual(button, original);
    assert.equal(root.activeElement, button);
  } finally {
    globalThis.document = previousDocument;
  }
});

test("light and fan can omit their sliders while cover positions use the native service", async () => {
  const card = new MaraoCard();
  const calls = [];
  card.setConfig({ template: "md_light_card", variables: { enable_slider: false } });
  card.hass = { callService: (...args) => { calls.push(args); return Promise.resolve(); }, states: { "cover.test": { state: "open", attributes: { current_position: 50, supported_features: 4 } } } };
  const state = { state: "on", attributes: { brightness: 128, percentage: 50 } };
  assert.equal(card._range("light.test", state, "md_light_card"), "");
  assert.equal(card._range("fan.test", state, "md_fan_card"), "");
  card.setConfig({ template: "md_light_card" });
  assert.match(card._range("light.test", state, "md_light_card"), /type="range"/);
  card.setConfig({ entity: "cover.test", template: "md_cover_card" });
  await card._setRange("cover.test", "md_cover_card", 60);
  assert.deepEqual(calls, [["cover", "set_cover_position", { entity_id: "cover.test", position: 60 }, undefined, false]]);
});

test("value slider drags retain their native input across unrelated and confirmed-state updates", () => {
  const card = new MaraoCard();
  const entity = "cover.test";
  card.setConfig({ entity, template: "md_cover_card" });
  card.hass = { callService() {}, states: { [entity]: { state: "open", attributes: { current_position: 50, supported_features: 4 } } } };
  const markup = card.shadowRoot.innerHTML;
  const refreshed = [];
  const gesture = { input: { isConnected: true }, key: `md_cover_card:${entity}`, refresh: (state) => refreshed.push(state) };
  card._sliderGesture = gesture;
  card.hass = { ...card.hass, states: { ...card.hass.states } };
  const confirmed = { state: "open", attributes: { current_position: 40, supported_features: 4 } };
  card.hass = { ...card.hass, states: { [entity]: confirmed } };
  card._render();
  assert.equal(card._sliderGesture, gesture);
  assert.equal(card.shadowRoot.innerHTML, markup);
  assert.equal(refreshed.length, 2, 'Only confirmed-state updates and explicit refreshes update the held slider');
  assert.equal(refreshed.at(-1), confirmed);
});

test("idle value sliders skip unrelated updates but refresh their state, graph, metadata and connection", () => {
  for (const change of ["unrelated", "own", "graph", "themes", "locale", "language", "localize", "entities", "connection"]) {
    const entity = "light.test", graph = "sensor.power";
    const card = new MaraoCard();
    card.setConfig({ entity, template: "md_light_card", variables: { graph_entity: graph, show_graph: true } });
    card.hass = { callService() {}, states: { [entity]: { state: "on", attributes: { brightness: 128 } }, [graph]: { state: "20" } } };
    card.shadowRoot.querySelector = (selector) => selector === 'input[data-slider-key],.camera-live,.media-artwork img' ? {} : null;
    let renders = 0;
    card._render = () => { renders += 1; };
    const next = { ...card.hass, states: { ...card.hass.states } };
    if (change === "own") next.states[entity] = { state: "on", attributes: { brightness: 100 } };
    else if (change === "graph") next.states[graph] = { state: "40" };
    else if (change === "connection") next.connected = false;
    else if (change !== "unrelated") next[change] = {};
    card.hass = next;
    assert.equal(renders, change === "unrelated" ? 0 : 1, change);
    assert.equal(card.hass, next, "native service context stays current without rebuilding");
  }
});

test("invalid targets, disconnects and lifecycle changes cancel value slider targets", () => {
  for (const reason of ["unknown", "unavailable", "disconnect", "config", "detach"]) {
    const card = new MaraoCard();
    const entity = "fan.test", config = { entity, template: "md_fan_card" };
    card.setConfig(config);
    card.hass = { callService() {}, states: { [entity]: { state: "on", attributes: { percentage: 50 } } } };
    const gesture = { input: { isConnected: true }, key: `md_fan_card:${entity}`, refresh() {} };
    card._sliderGesture = gesture;
    card._sliderTargets.set(gesture.key, 60);
    if (reason === "config") card.setConfig({ ...config, variables: { enable_slider: false } });
    else if (reason === "detach") card.disconnectedCallback();
    else if (reason === "disconnect") card.hass = { ...card.hass, connected: false };
    else card.hass = { ...card.hass, states: { [entity]: { state: reason, attributes: {} } } };
    assert.equal(gesture.cancelled, true, reason);
    assert.equal(card._sliderGesture, null, reason);
    assert.equal(card._sliderTargets.has(gesture.key), false, reason);
  }
});

test("legacy access opening actions always render the strict slider without a tap overlay", () => {
  for (const [entity, service, state] of [["lock.test", "lock.unlock", "locked"], ["cover.test", "cover.open_cover", "closed"]]) {
    for (const template of ["md_access_action_card", "md_access_hold_action_card", "md_access_slide_action_card"]) {
      const card = new MaraoCard();
      card.setConfig({ entity, template, variables: { action_service: service }, tap_action: { action: "call-service", service } });
      card.hass = { callService() {}, states: { [entity]: { state, attributes: {} } } };
      const markup = card.shadowRoot.innerHTML.split("</style>")[1];
      assert.match(markup, /<marao-slide-to-open/);
      assert.doesNotMatch(markup, /data-card-action|data-hold-action/);
    }
  }
});

function renderBinary(config, states, language='en') {
 const card=new MaraoCard(); card.setConfig(config); card.hass={language,callService(){},states}; return card.shadowRoot.innerHTML;
}
test('binary meaning follows native domains and explicit appliance contracts',()=>{
 for(const domain of ['light','fan','switch','input_boolean','binary_sensor']) for(const value of ['on','off']) assert.equal(binaryState(`${domain}.test`,{state:value}),value==='on');
 for(const domain of ['sensor','number','select','input_select','climate','media_player','cover','vacuum','alarm_control_panel']) for(const value of ['on','off']) assert.equal(binaryState(`${domain}.test`,{state:value}),null);
 for(const value of ['unknown','unavailable','locking','unlocking','open','opening','jammed']) assert.equal(binaryState('lock.test',{state:value}),null);
 for(const value of ['locked','unlocked']) assert.equal(binaryState('lock.test',{state:value}),value==='unlocked');
 for(const [value,expected] of [['running',true],['idle',false],['paused',null],['error',null]]) assert.equal(binaryState('sensor.test',{state:value},'md_washing_machine_card'),expected);
 for(const kind of ['md_cover_card','md_climate_card','md_media_card','md_media_app_card','md_camera_card','md_security_card','md_weather_card','md_vacuum_card','md_dishwasher_card','md_scene_card','md_number_card','md_wallbox_current_card','md_battery_card']) assert.equal(binaryState('switch.test',{state:'on'},kind),null);
});
test('binary cards omit the round badge and preserve state for native, static and hidden icons',()=>{
 for(const domain of ['light','fan','switch','input_boolean','binary_sensor','lock']) for(const value of domain==='lock'?['locked','unlocked']:['on','off']) for(const variant of [{},{icon:'mdi:test'},{show_icon:false}]) {
  const entity=`${domain}.test`,html=renderBinary({entity,name:'Target',show_state:true,...variant},{[entity]:{state:value,attributes:{device_class:'motion'}}});
  assert.doesNotMatch(html,/<div class="state">|class="binary-cue"/); assert.match(html,/role="img" aria-label="Target:/);
  assert.match(html,new RegExp(`data-binary-state="${value==='on'||value==='unlocked'}"`));
  if (variant.show_icon === false) assert.match(html, /class="binary-state" role="img"/);
 }
});
test('lock access summaries keep localized state visible and respect explicit state hiding',()=>{
 const entity='lock.test';
 for(const [language,labels] of [['en',{locked:'Locked',unlocked:'Unlocked'}],['pt',{locked:'Trancado',unlocked:'Destrancado'}]]) {
  const card=new MaraoCard();card.setConfig({template:'md_access_card',entity,name:'Door',show_icon:false,variables:{popup_hash:'#access'}});
  for(const value of ['locked','unlocked']) {
   card.hass={language,callService(){assert.fail('Rendering must not actuate a lock');},formatEntityState:state=>labels[state.state],states:{[entity]:{state:value,attributes:{}}}};
   assert.match(card.shadowRoot.innerHTML,new RegExp(`<div class="state">${labels[value]}<\\/div>`));
   assert.match(card.shadowRoot.innerHTML,/navigation_path|data-card-action/);
  }
  card.setConfig({...card._config,show_state:false});
  assert.doesNotMatch(card.shadowRoot.innerHTML,/<div class="state">/);
 }
});
test('binary state hiding retains configured labels, numeric readings and metadata without dangling prefixes',()=>{
 const entity='switch.test', states={[entity]:{state:'on',attributes:{}},'sensor.power':{state:'120',attributes:{unit_of_measurement:'W'}}};
 for(const variables of [{custom_label:'Status: ',md_label_prefix:'Power: '},{md_label_prefix:'Status '}]) assert.doesNotMatch(renderBinary({entity,variables},states),/<div class="state">/);
 assert.match(renderBinary({entity,variables:{custom_label:'Night lighting',power_entity:'sensor.power'}},states),/<div class="state">Night lighting<\/div>/);
 assert.match(renderBinary({template:'md_switch_card',entity,variables:{power_entity:'sensor.power'}},states),/120 W/);
 const sensor=renderBinary({template:'md_sensor_card',entity:'binary_sensor.test',variables:{on_icon:'mdi:check',off_icon:'mdi:close'}},{'binary_sensor.test':{state:'off',last_updated:'2026-10-10T12:00:00Z',attributes:{}}});
 assert.match(sensor,/icon="mdi:close"/);assert.doesNotMatch(sensor,/Updated /);assert.match(sensor,/data-activity-open/);
});
test('binary hiding preserves explicit title-hidden and icon-only roles',()=>{
 const entity='switch.test',states={[entity]:{state:'on',attributes:{}}};
 assert.doesNotMatch(renderBinary({entity,show_name:false,show_state:true,show_label:false},states),/body icon-only/);
 assert.match(renderBinary({entity,show_name:false,show_state:false,show_label:false},states),/body icon-only/);
});
test('summaries retain usable counts without member warnings and omit known All off',()=>{
 const entity='switch.test',config={template:'md_navigation_card',entity,variables:{summary_entities:[entity,'switch.other']}};
 for(const [first,second,expected] of [['on','off','1 active'],['on','unavailable','1 active'],['off','unavailable','All off']]) assert.match(renderBinary(config,{[entity]:{state:first},'switch.other':{state:second}}),new RegExp(`<div class="state">${expected}<`));
 assert.doesNotMatch(renderBinary(config,{[entity]:{state:'off'},'switch.other':{state:'off'}}),/<div class="state">/);
});
test('toggle graphs use their actual toggle while preserving numeric state and header details',()=>{
 const entity='sensor.power',toggle='switch.test',states={[entity]:{state:'42',attributes:{unit_of_measurement:'W'}},[toggle]:{state:'on'}};
 const html=renderBinary({template:'md_toggle_graph_card',entity,variables:{toggle_entity:toggle}},states);
 assert.match(html,/<div class="state">42 W<\/div>/);assert.match(html,/data-binary-state="true"/);assert.doesNotMatch(html,/class="binary-cue"/);
 const binary=renderBinary({template:'md_toggle_graph_card',entity:toggle,variables:{toggle_entity:toggle,graph_entity:entity}},states);
 assert.doesNotMatch(binary,/<div class="state">/);
 const header=renderBinary({template:'md_header_card',entity:toggle},states);
 assert.doesNotMatch(header,/<div class="state">/);assert.match(header,/<div class="climate">/);
});
test('nonbinary and transitional content stays visible, including configured prefixes',()=>{
 for(const [entity,value,template] of [['cover.test','opening','md_cover_card'],['climate.test','heat','md_climate_card'],['media_player.test','paused','md_media_card'],['lock.test','locking','md_access_card'],['vacuum.test','returning','md_vacuum_card'],['sensor.test','on','md_base_card'],['input_select.test','on','md_scene_card']]) assert.match(renderBinary({entity,template,variables:{custom_label:'State: '}},{[entity]:{state:value,attributes:{}}}),/<div class="state">State: /);
});
test('binary backgrounds distinguish normal active and inactive states through shared and navigation paths',()=>{
 for(const kind of ['md_base_card','md_navigation_card','md_washing_machine_card','md_room_card']) {
  const config={entity:'binary_sensor.test',variables:{md_color:'var(--color-orange)'}};
  assert.notEqual(stateAppearance(kind,'on',config).background,stateAppearance(kind,'off',config).background);
 }
});
test('binary accessible state uses Home Assistant localized device-class meanings',()=>{
 for(const [deviceClass,on,off] of [['motion','Detected','Clear'],['moisture','Molhado','Seco'],['opening','Aberto','Fechado']]) for(const value of ['on','off']) for(const template of ['md_sensor_card','md_header_card']) {
  const card=new MaraoCard();card.setConfig({template,entity:'binary_sensor.test',name:'Target'});
  card.hass={language:deviceClass==='motion'?'en':'pt',states:{'binary_sensor.test':{state:value,attributes:{device_class:deviceClass}}},formatEntityState:state=>{assert.equal(state.entity_id,'binary_sensor.test');return state.state==='on'?on:off}};
  assert.match(card.shadowRoot.innerHTML,new RegExp(`aria-(?:label|description)="Target: ${value==='on'?on:off}"`));assert.doesNotMatch(card.shadowRoot.innerHTML,/<div class="state">/);
 }
});

const owner=()=>({_config:{},_actionError:'',_hass:{},renders:0,_render(){this.renders++}});
test('local outcomes persist until an explicit successful retry and remain isolated',()=>{
 const first=owner(),second=owner();const old=serviceOutcome(first);old('error',new Error('Rejected'));assert.equal(first._actionError,'Rejected');assert.equal(second._actionError,'');
 const newer=serviceOutcome(first);newer('skipped');assert.equal(first._actionError,'Rejected');old('success');assert.equal(first._actionError,'Rejected');newer('success');assert.equal(first._actionError,'');old('error',new Error('Late'));assert.equal(first._actionError,'');assert.equal(first.renders,2);
});
test('configuration replacement and removal reject obsolete action callbacks',()=>{
 const card=owner();const old=serviceOutcome(card);card._config={entity:'switch.other'};old('error',new Error('Wrong card'));assert.equal(card._actionError,'');const removed=serviceOutcome(card);card._actionLive=false;removed('error',new Error('Removed'));assert.equal(card._actionError,'');
});
test('card service and action paths reuse the centralized single-dispatch error notification',async()=>{
 const card=new MaraoCard();card.setConfig({entity:'switch.test'});let calls=0,notifications=0;
 globalThis.document={querySelector:()=>({dispatchEvent(){notifications++}})};globalThis.window={MaraoDashboard:{}};
 card.hass={states:{'switch.test':{state:'off'}},callService:async()=>{calls++;throw new Error('Fixture rejection')}};
 await card._performAction({action:'toggle'},'switch.test');assert.equal(calls,1);assert.equal(notifications,1);assert.equal(card._actionError,'Fixture rejection');
 card.hass={...card._hass,callService:async()=>{calls++}};await card._performAction({action:'toggle'},'switch.test');assert.equal(calls,2);assert.equal(notifications,1);assert.equal(card._actionError,'');
});
test('native area and device targets retain outcome reporting and skipped connection guards',async()=>{
 const outcomes=[],calls=[];await performAction({connected:false,callService(){}},{action:'toggle'},'switch.test',status=>outcomes.push(status));assert.deepEqual(outcomes,['skipped']);
 await performAction({callService:async(...args)=>calls.push(args)},{action:'perform-action',perform_action:'light.turn_off',target:{area_id:'gallery'}},'',status=>outcomes.push(status));assert.deepEqual(outcomes,['skipped','sent','success']);assert.deepEqual(calls[0].slice(0,4),['light','turn_off',{}, {area_id:'gallery'}]);
});

test('outcome rendering failures cannot invent or hide native service errors',async()=>{
 let notifications=0,calls=0;globalThis.document={querySelector:()=>({dispatchEvent(){notifications++}})};
 const callback=()=>{throw new Error('Rendering failed')};
 await assert.rejects(callServiceWithNotification({callService:async()=>{calls++}},'switch','toggle',{},status=>{if(status==='success')callback()}),/Rendering failed/);
 assert.equal(calls,1);assert.equal(notifications,0);
 await assert.rejects(callServiceWithNotification({callService:async()=>{calls++;throw new Error('Reported failure')}},'switch','toggle',{},status=>{if(status==='error')callback()}),/Rendering failed/);
 assert.equal(calls,2);assert.equal(notifications,1);
});

const entity='light.test';const state=value=>({state:value,attributes:{}});const normal={states:{[entity]:state('on'),'sensor.reading':state('21')}};
test('complete availability has priority over retained action and content errors',()=>{
 for(const [states,reason] of [[{},'Entity missing'],[{[entity]:state('unknown')},'Unknown'],[{[entity]:state('unavailable')},'Unavailable']]) {
  const problem=cardProblem({entity},{states},{error:'Rejected',contentError:'History unavailable'});assert.equal(problem.kind,'neutral');assert.equal(problem.complete,true);assert.equal(problem.description,reason);assert.deepEqual(problem.sources,[entity]);
 }
 const disconnected=cardProblem({entity},{...normal,connected:false});assert.equal(disconnected.kind,'neutral');assert.equal(disconnected.reason,'Disconnected');
 assert.equal(cardProblem({entity},{},{error:'Rejected'}).kind,'loading');assert.equal(cardProblem({template:'md_title_card'},{connected:false}),null);
});
test('usable summaries omit availability warnings while glance data retains a compact cue',()=>{
 const summary={template:'md_navigation_card',entity,variables:{summary_entities:[entity,'light.missing']}};
 assert.equal(cardProblem(summary,normal),null);
 assert.equal(cardProblem(summary,{states:{}}).kind,'neutral');
 const glance={template:'md_glance_card',entity:'sensor.missing',variables:{entity1:'sensor.reading'}};assert.equal(cardProblem(glance,normal).kind,'warning');
 assert.equal(cardProblem({template:'md_room_card',entity,variables:{light_entities:[entity,'light.missing']}},normal).kind,'warning');
});
test('actual toggle, remote and graph failures remain distinct from readable primary content',()=>{
 for(const config of [
  {template:'md_toggle_graph_card',entity:'sensor.reading',variables:{toggle_entity:'switch.missing'}},
  {template:'md_climate_card',entity,variables:{show_graph:true,graph_entity:'sensor.missing'}},
  {entity,tap_action:{action:'perform-action',perform_action:'remote.send_command',target:{entity_id:'remote.missing'}}},
 ])assert.equal(cardProblem(config,normal).kind,'warning');
 assert.equal(cardProblem({entity,variables:{graph_entity:'sensor.missing',show_graph:false}},normal),null);
 assert.equal(cardProblem({entity,tap_action:{action:'navigate',navigation_path:'#missing'}},normal),null);
});
test('only recognized operational faults take error priority over partial content',()=>{
 for(const [template,id,value] of [['md_vacuum_card','vacuum.test','error'],['md_dishwasher_card','sensor.test','actionrequired'],['md_washing_machine_card','sensor.test','error'],['md_access_card','lock.test','jammed'],['md_security_card','alarm_control_panel.test','triggered']]) assert.equal(cardProblem({template,entity:id},{states:{[id]:state(value)}}).kind,'error');
 assert.equal(cardProblem({entity:'sensor.test'},{states:{'sensor.test':state('error')}}),null);
 assert.equal(cardProblem({entity},normal,{contentError:'History unavailable',loading:true}).kind,'error');
 assert.equal(cardProblem({entity},normal,{loading:true}).kind,'loading');assert.equal(cardProblem({entity},normal),null);
});

test('problem surfaces override custom colors and hidden normal fields without hiding usable readings', () => {
  const card = new MaraoCard();
  card.setConfig({ entity: 'light.test', template: 'md_light_card', show_state: false, show_icon: false, variables: { active_color: '#123456' } });
  card.hass = { callService() {}, states: { 'light.test': { state: 'unknown', attributes: {} } } };
  assert.match(card.shadowRoot.innerHTML, /data-problem="neutral" style="background:var\(--marao-problem-neutral-background/);
  assert.match(card.shadowRoot.innerHTML, /class="fault-reason" role="status">Unknown/);
  assert.match(card.shadowRoot.innerHTML, /data-card-action[^>]* disabled/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /style="[^"]*#123456/);
  card.setConfig({ entity: 'media_player.test', template: 'md_media_card', variables: { md_background_color: '#123456' } });
  card._actionError = 'Reported rejection';
  card.hass = { callService() {}, states: { 'media_player.test': { state: 'playing', attributes: { entity_picture: '/synthetic-artwork', media_title: 'Safe programme' } } } };
  assert.match(card.shadowRoot.innerHTML, /data-problem="error" style="background:var\(--marao-problem-error-background/);
  assert.match(card.shadowRoot.innerHTML, /Reported rejection/);
  assert.match(card.shadowRoot.innerHTML, /Safe programme/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="media-artwork"/);
  card.setConfig({ entity: 'sensor.value', template: 'md_glance_card', variables: { entity1: 'sensor.value', entity2: 'sensor.missing' } });
  card.hass = { states: { 'sensor.value': { state: '21', attributes: { unit_of_measurement: 'W' } } } };
  assert.match(card.shadowRoot.innerHTML, /data-problem="warning"/);
  assert.match(card.shadowRoot.innerHTML, /21 W/);
  assert.match(card.shadowRoot.innerHTML, /Entity missing/);
});

test('failed media stays local, waits for explicit retry, and ignores old resource callbacks', () => {
  const card = new MaraoCard();
  card.setConfig({ entity: 'media_player.test', template: 'md_media_card' });
  const images = [], retries = [];
  card.shadowRoot.querySelectorAll = selector => {
    if (selector !== 'img.camera,.media-artwork img' || !card.shadowRoot.innerHTML.includes('class="media-artwork"')) return [];
    const image = { isConnected: true, addEventListener(_event, callback) { this.error = callback; } };
    images.push(image); return [image];
  };
  card.shadowRoot.querySelector = selector => {
    if (selector !== '[data-media-retry]' || !card.shadowRoot.innerHTML.includes('data-media-retry')) return null;
    const button = { addEventListener(_event, callback) { this.click = () => callback({ stopPropagation() {} }); } };
    retries.push(button); return button;
  };
  const hass = { callService() {}, states: { 'media_player.test': { state: 'playing', attributes: { entity_picture: '/safe-image' } } } };
  card.hass = hass;
  assert.equal(images.length, 1);
  const firstError = images[0].error;
  firstError();
  assert.match(card.shadowRoot.innerHTML, /data-problem="error"/);
  assert.match(card.shadowRoot.innerHTML, /Media unavailable/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="media-artwork"/);
  card.hass = { ...hass, states: { ...hass.states } };
  assert.equal(images.length, 1);
  retries.at(-1).click();
  assert.equal(images.length, 2);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /data-problem="error"/);
  images[0].isConnected = false;
  firstError();
  assert.equal(card._mediaError, '');
  card.setConfig({ entity: 'media_player.other', template: 'md_media_card' });
  images[1].error();
  assert.equal(card._mediaError, '');
});

for (const fail of [false, true]) test(`graph history survives a temporary HA shell move (${fail ? 'error' : 'ready'})`, async () => {
  const card = new MaraoCard();
  card.isConnected = true;
  card.setConfig({entity: 'sensor.power', template: 'md_graph_card'});
  let calls = 0, finish, reject;
  card.hass = {states: {'sensor.power': {state: '125', attributes: {}}}, callApi: () => {calls++; return new Promise((resolve, fail) => {finish = resolve; reject = fail;});}};
  card.isConnected = false;
  card.disconnectedCallback();
  card.isConnected = true;
  card.connectedCallback();
  assert.equal(calls, 1);
  if (fail) reject(new Error('history failed')); else finish([]);
  await new Promise(resolve => setImmediate(resolve));
  card.isConnected = false;
  card.disconnectedCallback();
  card.isConnected = true;
  card.connectedCallback();
  assert.equal(calls, 1);
  assert.match(card.shadowRoot.innerHTML, new RegExp(`data-graph-history-state="${fail ? 'error' : 'empty'}"`));
});

test('unrelated HA updates retain idle and active strict access slides with the current service context', () => {
  for (const pointerId of [null, 1]) for (const change of ['unrelated', 'target', 'unknown', 'disconnect', 'locale']) {
    const card = new MaraoCard();
    card.setConfig({entity: 'lock.test', template: 'md_access_slide_action_card', variables: {action_service: 'lock.unlock'}});
    const state = {state: 'locked', attributes: {}};
    const hass = {states: {'lock.test': state}, callService() {}, language: 'en'};
    card.hass = hass;
    const slide = {_pointerId: pointerId};
    card.shadowRoot.querySelector = selector => selector === 'marao-slide-to-open' ? slide : null;
    let renders = 0; card._render = () => renders++;
    const next = {...hass, states: {...hass.states, 'sensor.other': {state: '20'}}};
    if (change === 'target') next.states['lock.test'] = {...state, state: 'unlocked'};
    if (change === 'unknown') next.states['lock.test'] = {...state, state: 'unknown'};
    if (change === 'disconnect') next.connected = false;
    if (change === 'locale') next.language = 'pt';
    card.hass = next;
    assert.equal(renders, change === 'unrelated' ? 0 : 1, change);
    if (change === 'unrelated') assert.equal(slide.hass, next);
  }
});


test('availability labels identify long member names and recover retained errors when the device returns', () => {
  const name = 'A very long auxiliary device name '.repeat(8);
  const hass = { states: { 'switch.main': { state: 'on' }, 'sensor.power': { state: 'unavailable', attributes: { friendly_name: name } } } };
  const config = { entity: 'switch.main', template: 'md_switch_card', variables: { power_entity: 'sensor.power' } };
  assert.equal(cardProblem(config, hass).description, 'Unavailable');
  const card = new MaraoCard();card.setConfig(config);card.hass = hass;
  assert.match(card.shadowRoot.innerHTML, /class="problem"[^>]*><ha-icon[^>]*><\/ha-icon><span>[^<]*Unavailable<\/span>/);
  assert.match(card.shadowRoot.innerHTML, new RegExp(name));
  card._actionError = 'Reported failure';
  card.hass = { states: { 'switch.main': { state: 'unavailable' } } };
  assert.equal(cardProblem(config, card._hass, { error: card._actionError }).description, 'Unavailable');
  assert.doesNotMatch(card.shadowRoot.innerHTML, /Reported failure/);
  card.hass = hass;
  assert.match(card.shadowRoot.innerHTML, /Reported failure/);
});

test('partially available group tiles keep their counts without adding warning rows', () => {
  for (const type of ['light','cover','climate','battery']) {
    const card = new MaraoCard(), ids = ['sensor.first','sensor.missing'];
    card.setConfig({ template: 'md_entity_group_card', name: 'Group', variables: { entity_type: type, summary_entities: ids }, tap_action: { action: 'navigate', navigation_path: '#group' } });
    const state = { light: 'on', cover: 'open', climate: 'heat', battery: '10' }[type];
    for (const failure of ['unknown','unavailable',null]) {
      card.hass = { states: { [ids[0]]: { state }, ...(failure ? { [ids[1]]: { state: failure, attributes: { friendly_name: 'Long member name '.repeat(10) } } } : {}) } };
      const markup = card.shadowRoot.innerHTML.split('</style>')[1];
      assert.doesNotMatch(markup, /class="problem"|data-problem=|unavailable|Unknown|Entity missing|Long member name/);
      assert.match(markup, type === 'battery' ? /10% · 1 low/ : /1 active/);
      assert.doesNotMatch(markup, /data-card-action[^>]* disabled/);
      assert.deepEqual(card._config.variables.summary_entities, ids);
    }
  }
});


test('light color background is opt-in, authoritative and limited to available lights', () => {
  const config = {template:'md_light_card',entity:'light.fixture',variables:{use_light_color:true,card_color:'#abcdef'}};
  const hass = {states:{'light.fixture':{state:'on',attributes:{supported_color_modes:['rgb'],rgb_color:[0,0,255]}}}};
  const appearance = () => stateAppearance('md_light_card','on',config,hass);
  assert.equal(appearance().background,'rgb(0, 0, 255)');
  hass.states['light.fixture'].attributes.rgb_color=[255,255,0];
  assert.equal(appearance().background,'rgb(255, 255, 0)');
  for (const option of [false,undefined]) {
    config.variables.use_light_color=option;
    assert.equal(appearance().background,'#abcdef');
  }
  config.variables.use_light_color=true;
  delete hass.states['light.fixture'].attributes.rgb_color;
  assert.equal(appearance().background,'#abcdef');
  for (const value of ['off','unknown','unavailable']) assert.equal(stateAppearance('md_light_card',value,config,hass).background,undefined);
  assert.throws(()=>new MaraoCard().setConfig({...config,variables:{use_light_color:'true'}}),/boolean/);
});

test('sensor thresholds match source boundaries, contrast and live availability without altering other families', () => {
  const config = {template:'md_sensor_card',entity:'sensor.humidity',variables:{background_thresholds:[{value:-5.5,color:'#ffffff'},{value:0,color:'#000000'},{value:40,color:'#75C89B'},{value:60,color:'#BD4242'}]}};
  for (const [reading,color] of [['-6',undefined],['-5.5','#ffffff'],['0','#000000'],['39.9','#000000'],['40','#75C89B'],['59.96','#75C89B'],['60','#BD4242']]) {
    const result=stateAppearance('md_sensor_card',reading,config);
    assert.equal(result.background,color,reading);
    if(color) assert.equal(result.stateText,result.text);
  }
  assert.equal(stateAppearance('md_sensor_card','-5.5',config).text,'#000');
  assert.equal(stateAppearance('md_sensor_card','0',config).text,'#fff');
  for(const reading of ['','  ','not numeric','Infinity','NaN','unknown','unavailable']) assert.equal(stateAppearance('md_sensor_card',reading,config).background,undefined);
  assert.equal(stateAppearance('md_battery_card','10',config).background,'var(--color-red)');
  const card=new MaraoCard(); card.setConfig(config); card.hass={states:{'sensor.humidity':{state:'60',attributes:{unit_of_measurement:'%'}}}};
  card.hass={...card.hass,states:{'sensor.humidity':{state:'unknown',attributes:{}}}};
  assert.match(card.shadowRoot.innerHTML,/data-problem="neutral"/);
  assert.throws(()=>card.setConfig({...config,variables:{background_thresholds:[{value:'40',color:'#ffffff'}]}}),/finite numbers/);
});

test('builder history cards use compact independent icon triggers and retain explicit and hidden choices', () => {
  for(const template of ['md_switch_card','md_climate_card','md_toggle_graph_card','md_graph_card']) {
    const entity=template==='md_switch_card'?'switch.safe':template==='md_climate_card'?'climate.safe':'sensor.power';
    const card=new MaraoCard(); let held=false;
    card._bindHoldAction=(_button,_surface,_run,_tap,duration)=>{held=duration===600;};
    const actionButton={addEventListener(){},focus(){}};
    card.shadowRoot.querySelector=selector=>selector==='[data-card-action]'?actionButton:null;
    card.setConfig({template,entity,variables:{show_graph:true,graph_entity:'sensor.power',toggle_entity:'switch.safe'}});
    card.hass={callService(){throw Error('Opening history cannot send a service');},states:{[entity]:{state:'on',attributes:{}},'sensor.power':{state:'55',attributes:{unit_of_measurement:'W'}},'switch.safe':{state:'on',attributes:{}}}};
    assert.match(card.shadowRoot.innerHTML,/data-history-open[^>]*class="icon"/);
    assert.doesNotMatch(card.shadowRoot.innerHTML,/class="history-control"/);
    assert.equal(held,true,template);
    held=false;card.setConfig({...card._config,hold_action:{action:'none'}});assert.equal(held,false);
    card.setConfig({...card._config,show_icon:false});assert.doesNotMatch(card.shadowRoot.innerHTML,/data-history-open[^>]*class="icon"/);
  }
  const light=new MaraoCard();light.setConfig({template:'md_light_card',entity:'light.safe'});light.hass={states:{'light.safe':{state:'on',attributes:{supported_color_modes:['hs']}}}};
  assert.match(light.shadowRoot.innerHTML,/data-light-color/);assert.doesNotMatch(light.shadowRoot.innerHTML.split('</style>')[1],/data-history-open/);
});

test('access popup owns the live state and action cards retain only their action presentation', () => {
  const entity = 'lock.safe', popup = new MaraoPopupCard();
  popup._config = {entity, cards:[{type:'grid',cards:[
    {type:'custom:marao-card',template:'md_access_slide_action_card',entity},
    {type:'custom:marao-card',template:'md_access_action_card',entity},
  ]}]};
  const saved = JSON.stringify(popup._config), label = {textContent:''}, icon = {};
  assert.equal(popup._accessEntity(), entity);
  popup._overlay = {querySelector: selector => selector === '.marao-popup-sheet' ? {dataset:{accessEntity:entity}} : selector === '[data-access-state]' ? {querySelector: () => label} : selector === '[data-access-icon]' ? icon : null};
  for (const state of ['locked','unlocked','unlocking','unknown','unavailable']) {
    popup._hass = {states:{[entity]:{state,attributes:{}}}};
    popup._updateAccessHeader();
    assert.equal(label.textContent, ({unknown:'lock.safe · Unknown',unavailable:'lock.safe · Unavailable'})[state] || state);
    assert.equal(icon.stateObj.state, state);
    assert.equal(icon.hass, popup._hass);
  }
  for (const template of ['md_access_slide_action_card','md_access_action_card']) {
    const card = new MaraoCard(); card._inAccessPopup = () => true;
    card.setConfig({template,entity,name:template === 'md_access_action_card' ? 'Lock' : 'Unlock'});
    card.hass = {states:{[entity]:{state:'locked',attributes:{}}},callService(){}};
    assert.doesNotMatch(card.shadowRoot.innerHTML, /<div class="state|<div class="icon"/);
    assert.match(card.shadowRoot.innerHTML, /<button type="button" class="access-action-icon" data-activity-open=/);
    assert.doesNotMatch(card.shadowRoot.innerHTML.match(/class="body([^"]*)"/)[1], /slider-header/);
    if (template === 'md_access_action_card') {
      assert.match(card.shadowRoot.innerHTML, /class="body[^\"]*access-close-action/);
      assert.match(card.shadowRoot.innerHTML, /icon="mdi:lock"/);
      assert.match(card.shadowRoot.innerHTML, /<div class="title">Lock<\/div>/);
    } else {
      assert.match(card.shadowRoot.innerHTML, /icon="mdi:lock-open-variant"/);
      assert.doesNotMatch(card.shadowRoot.innerHTML, /<div class="title">/);
      assert.match(card.shadowRoot.innerHTML, /<marao-slide-to-open /);
    }
  }
  assert.equal(JSON.stringify(popup._config), saved);
  popup._config = {entity,cards:[{type:'custom:marao-card',template:'md_sensor_card',entity}]};
  assert.equal(popup._accessEntity(), '');
});

test('saved access layouts use the shared header only for an unambiguous configured target', () => {
  const popup = new MaraoPopupCard();
  const entity = 'lock.safe';
  const view = {type:'sections',path:'access',sections:[{cards:[
    {type:'custom:marao-access-slide-action-card',entity_id:entity},
    {type:'custom:marao-access-action-card',entity_id:entity},
  ]}]};
  const before = structuredClone(view);
  popup._config = {entity:'lock.opener',popup_content:{version:1,mode:'custom',layout:view}};
  assert.equal(popup._accessEntity(), entity);
  popup.nativeOwner = {localName:'hui-root',lovelace:{rawConfig:{views:[view]}}};
  popup._config = {entity:'lock.opener',popup_view:'access'};
  assert.equal(popup._accessEntity(), entity);
  assert.deepEqual(view, before);

  view.sections[0].cards[1].entity_id = 'lock.other';
  assert.equal(popup._accessEntity(), '');
  popup._config.popup_view = 'missing';
  assert.equal(popup._accessEntity(), '');
});

test('inline Now playing follows current media, clears stale items and honors artwork preferences',()=>{
 const card=new MaraoCard();card.setConfig({entity:'media_player.safe',template:'md_media_card',tap_action:{action:'none'},variables:{now_playing:true,media_display:'inline'}});
 const attributes={media_title:'First item',media_artist:'Artist',source:'App',entity_picture:'/synthetic-art.png'};
 const report=(state,attrs=attributes,extra={})=>{card.hass={states:{'media_player.safe':{state,attributes:attrs}},...extra};return card.shadowRoot.innerHTML.split('</style>')[1];};
 assert.match(report('playing'),/data-now-playing>First item · Artist · App/);
 assert.match(report('paused'),/First item/);
 assert.match(report('playing',{...attributes,media_title:'Next item'}),/Next item/);
 for(const state of ['idle','off','standby'])assert.doesNotMatch(report(state),/First item|media-artwork/);
 assert.match(report('playing',{}),/Media details unavailable/);
 assert.doesNotMatch(report('unknown'),/First item|media-artwork/);
 assert.doesNotMatch(report('playing',attributes,{connected:false}),/First item|media-artwork/);
 card._config.variables.md_show_background_art=false;assert.doesNotMatch(report('playing'),/class="media-artwork"/);
});

test('room climate uses reported activity and four color endpoints without mixing light membership',async()=>{
 const {roomClimate,roomColors}=await import('../../custom_components/marao_dashboard/frontend/MaraoCards.js');
 const config={template:'md_room_card',variables:{light_entities:['light.first','light.second'],climate_entity:'climate.room'}},hass={states:{'light.first':{state:'off'},'light.second':{state:'off'},'climate.room':{state:'off',attributes:{hvac_action:'heating',supported_features:128,hvac_modes:['off','heat','cool']}}}};
 assert.equal(roomClimate(config,hass).enabled,false);const neutral=roomColors(config,hass);assert.equal(neutral[0],neutral[1]);
 hass.states['climate.room'].state='heat';assert.equal(roomClimate(config,hass).activity,'heating');assert.equal(roomClimate(config,hass).icon,'mdi:fire');const heat=roomColors(config,hass);assert.equal(heat[0],heat[1]);assert.notEqual(heat[0],neutral[0]);
 hass.states['climate.room'].attributes.hvac_action='idle';assert.equal(roomClimate(config,hass).color,'var(--color-orange)');
 delete hass.states['climate.room'].attributes.hvac_action;assert.equal(roomClimate(config,hass).activity,'heat');hass.states['climate.room'].state='cool';assert.equal(roomClimate(config,hass).icon,'mdi:snowflake');
 hass.states['light.second'].state='on';const both=roomColors(config,hass);assert.notEqual(both[0],both[1]);assert.match(both[0],/color-mix/);hass.states['climate.room'].state='off';assert.equal(roomColors(config,hass)[0],roomColors(config,hass)[1]);
 hass.states['climate.room'].state='unavailable';const problem=cardProblem(config,hass);assert.equal(problem.kind,'warning');assert.match(problem.reason,/Unavailable/);
});
test('room climate off dispatches one advertised command and rejects changed, unavailable and already-off targets',async t=>{
 const old=globalThis.window;t.after(()=>{globalThis.window=old;});globalThis.window={dispatchEvent(){}};
 const button={disabled:false},card=new MaraoCard(),calls=[];card.shadowRoot.querySelector=selector=>selector==='[data-room-climate-off]'?button:null;
 card.setConfig({template:'md_room_card',variables:{light_entities:[],climate_entity:'climate.room'}});
 card.hass={connected:true,callService:async(...args)=>calls.push(args),states:{'climate.room':{state:'heat',attributes:{supported_features:128,hvac_modes:['off','heat']}}}};
 const event={currentTarget:button,preventDefault(){},stopPropagation(){this.stopped=true;}};
 button.onclick(event);await new Promise(resolve=>setImmediate(resolve));assert.equal(event.stopped,true);assert.deepEqual(calls[0].slice(0,3),['climate','turn_off',{entity_id:'climate.room'}]);assert.equal(card.hass.states['climate.room'].state,'heat','No fabricated off acknowledgement');
 card._hass.states['climate.room'].attributes.supported_features=0;button.onclick(event);await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(calls[1].slice(0,3),['climate','set_hvac_mode',{entity_id:'climate.room',hvac_mode:'off'}]);
 for(const state of ['off','unknown','unavailable']){card._hass.states['climate.room'].state=state;button.onclick(event);}card._hass.states['climate.room'].state='heat';card._hass.connected=false;button.onclick(event);card._hass.connected=true;card._config={...card._config,variables:{climate_entity:'climate.other'}};button.onclick(event);assert.equal(calls.length,2);
});
test('activity icons replace automatic timestamps across sensor, access, activation and glance without consuming date readings',()=>{
 const stamp='2026-11-04T12:00:00Z';
 for(const template of ['md_sensor_card','md_base_card','md_switch_card','md_access_card','md_access_slide_action_card','md_access_hold_action_card','md_access_action_card']){
  const card=new MaraoCard();card.setConfig({template,entity:'button.gate',variables:{custom_label:'Gate label'}});card.hass={connected:true,callService(){assert.fail('Rendering activity must not actuate');},states:{'button.gate':{state:stamp,attributes:{}}}};
  const html=card.shadowRoot.innerHTML.split('</style>')[1];assert.match(html,/data-activity-open="button.gate"/);assert.doesNotMatch(html,/>2026-11-04[^<]*<|Updated /);assert.match(html,/Gate label/);
 }
 const card=new MaraoCard();card.setConfig({template:'md_glance_card',name:'Overview',variables:{entity1:'sensor.date',entity2:'button.gate',entity3:'sensor.missing'}});card.hass={connected:true,states:{'sensor.date':{state:stamp,attributes:{}},'button.gate':{state:stamp,attributes:{}}}};
 const html=card.shadowRoot.innerHTML.split('</style>')[1];assert.match(html,/data-activity-open="button.gate"/);assert.match(html,/2026-11-04T12:00:00Z/);assert.match(html,/Entity missing|Unknown/);assert.match(card.shadowRoot.innerHTML,/glance-card.has-problem>\.readings \{visibility:visible/);
});

test('idle cover reports retain the attached range, SVG and binding while updating confirmed position',t=>{
 const old={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame};t.after(()=>Object.assign(globalThis,old));globalThis.requestAnimationFrame=()=>1;
 class Node extends EventTarget {
  constructor(tag,attributes={},children=[]){super();this.localName=tag;this._attrs={...attributes};this.childNodes=[];this.style={setProperty(){},removeProperty(){}};this.dataset={sliderKey:attributes['data-slider-key'],sliderCurrent:attributes['data-slider-current']};this.value=attributes.value;this.min='0';this.max='100';this.append(...children);}
  get attributes(){return Object.entries(this._attrs).map(([name,value])=>({name,value}));}get children(){return this.childNodes;}
  get parentElement(){return this.parentNode;}getAttribute(name){return this._attrs[name]??null;}hasAttribute(name){return name in this._attrs;}setAttribute(name,value){this._attrs[name]=String(value);}removeAttribute(name){delete this._attrs[name];}
  append(...nodes){for(const node of nodes){node.remove();node.parentNode=this;this.childNodes.push(node);}}insertBefore(node,before){node.remove();node.parentNode=this;this.childNodes.splice(this.childNodes.indexOf(before),0,node);}remove(){if(this.parentNode)this.parentNode.childNodes=this.parentNode.childNodes.filter(node=>node!==this);this.parentNode=null;}
  contains(node){return this.childNodes.some(child=>child===node||child.contains(node));}
  querySelector(selector){if(selector==='ha-card'&&this.localName==='ha-card')return this;if(selector==='input[type=range]'&&this.localName==='input')return this;if(selector==='.slider-state'&&this._attrs.class==='slider-state')return this;for(const child of this.childNodes){const found=child.querySelector(selector);if(found)return found;}return null;}
 }
 const make=(current=30,state='open')=>{const label=new Node('span',{class:'slider-state'});label.textContent=state;const input=new Node('input',{'data-slider-key':'md_cover_card:cover.blind','data-slider-current':String(current),min:'0',max:'100',step:'1',value:String(current),'aria-label':'Position',title:'Position'}),svg=new Node('svg'),slider=new Node('div',{class:'slider'},[svg,label,input]),surface=new Node('ha-card',{},[new Node('div',{class:'body'},[new Node('div',{class:'control'},[slider])])]);return {surface,input,svg,slider};};
 const initial=make(),css={textContent:''};let next;
 globalThis.document={createElement:tag=>{assert.equal(tag,'template');return {set innerHTML(markup){const current=Number(/data-slider-current="([^"]+)"/.exec(markup)?.[1]||0);next=make(current,/class="slider-state"[^>]*>([^<]*)/.exec(markup)?.[1]);this.content={querySelector:selector=>selector==='style'?{textContent:markup.match(/<style>([\s\S]*?)<\/style>/)[1]}:next.surface};}};}};
 const card=new MaraoCard();card._config={template:'md_cover_card',entity:'cover.blind'};card._stateEntities=['cover.blind'];card._ensurePress=()=>{};card._press={cancel(){}};
 card.shadowRoot={querySelector:selector=>selector==='style'?css:selector==='ha-card'?initial.surface:initial.surface.querySelector(selector),querySelectorAll:()=>[]};
 card._sliderInput=initial.input;const updates=[],binding={update:(...values)=>updates.push(values),destroy(){assert.fail('Compatible idle reports must retain the binding');}};card._sliderControl=binding;
 for(const position of [40,60])card.hass={connected:true,callService(){},states:{'cover.blind':{state:'opening',attributes:{current_position:position,supported_features:7}}}};
 assert.equal(card.shadowRoot.querySelector('input[type=range]'),initial.input);assert.equal(initial.slider.children[0],initial.svg);assert.equal(card._sliderControl,binding);assert.deepEqual(updates.map(args=>args[0]),[40,60]);assert.equal(updates[1][2].follow,true);assert.equal(initial.slider.querySelector('.slider-state').textContent,'opening');assert.equal(initial.input.getAttribute('aria-description'),'opening');
});

test('activating an Activity icon opens one read-only detail and never starts its access action',()=>{
 let binding=false;const card=new MaraoCard(),button=new EventTarget(),opened=[],calls=[];button.getAttribute=()=> 'button.gate';button.disabled=false;let stopped=0;
 card.shadowRoot.querySelectorAll=selector=>binding&&selector==='[data-activity-open]'?[button]:[];
 card._detailPopup=()=>({openHistory:(owner,opener,kind)=>opened.push({owner,opener,kind})});
 card.setConfig({template:'md_access_slide_action_card',entity:'button.gate',variables:{activity_entities:['binary_sensor.contact']}});
 binding=true;card.hass={connected:true,callApi:async()=>[],callService:(...args)=>calls.push(args),states:{'button.gate':{state:'2026-11-04T12:00:00Z',attributes:{}}}};
 card._setMarkup=()=>false;card._render();
 const event=new Event('click',{cancelable:true});event.stopPropagation=()=>{stopped++;};button.dispatchEvent(event);assert.equal(opened.length,1);assert.equal(opened[0].kind,'activity');assert.equal(opened[0].opener,button);assert.equal(stopped,1);assert.equal(event.defaultPrevented,true);assert.deepEqual(calls,[]);
 card._preview=true;button.dispatchEvent(new Event('click'));assert.equal(opened.length,1);assert.deepEqual(calls,[]);
});

test('glance can hide reading labels independently of its title and accessible Activity names',()=>{
 const config={template:'md_glance_card',name:'Summary',variables:{entity1:'sensor.temperature',entity1_name:'Temperature',entity2:'button.recall',entity2_name:'Recall scene'}},card=new MaraoCard();
 const hass={states:{'sensor.temperature':{state:'21',attributes:{unit_of_measurement:'°C'}},'button.recall':{state:'2026-11-04T12:00:00Z',attributes:{}}}};
 card.setConfig(config);card.hass=hass;assert.doesNotMatch(card.shadowRoot.innerHTML.split('</style>')[1],/reading-name-hidden|<dt class="binary-state"/);
 card.setConfig({...config,variables:{...config.variables,show_reading_names:false}});card.hass=hass;const hidden=card.shadowRoot.innerHTML.split('</style>')[1];
 assert.match(hidden,/<div class="title">Summary<\/div>/);assert.match(hidden,/<dt class="binary-state">Temperature<\/dt><dd>21 °C<\/dd>/);assert.match(hidden,/aria-label="Activity: Recall scene"/);assert.equal((hidden.match(/reading-name-hidden/g)||[]).length,2);
 card.setConfig({...config,variables:{...config.variables,show_reading_names:true}});card.hass=hass;assert.match(card.shadowRoot.innerHTML.split('</style>')[1],/<dt>Temperature<\/dt>/);
 assert.throws(()=>card.setConfig({...config,variables:{...config.variables,show_reading_names:'false'}}),/boolean/);
});

test('default app shortcut taps vibrate once and power on before selecting the app',async t=>{
 const previous=globalThis.window,haptics=[],calls=[];globalThis.window={dispatchEvent:event=>{if(event.type==='haptic')haptics.push(event.detail);}};t.after(()=>{globalThis.window=previous;});
 const entity='media_player.apple_tv',card=new MaraoCard(),config={template:'md_media_app_card',entity,name:'Video',variables:{app_source:'YouTube'}};
 card.setConfig(config);const button=Object.assign(new EventTarget(),{disabled:false,focus(){}});card.shadowRoot.querySelector=selector=>selector==='[data-card-action]'?button:null;
 let release,pending;const original=card._performAction.bind(card);card._performAction=(...args)=>(pending=original(...args));
 card.hass={user:{id:'viewer'},connection:{connected:true},states:{[entity]:{state:'off',attributes:{}}},callService:async(domain,service,data)=>{calls.push([domain,service,data]);if(service==='turn_on')await new Promise(resolve=>{release=resolve;});}};
 assert.match(card.shadowRoot.innerHTML,/data-card-action aria-label="Video"/);button.dispatchEvent(new Event('click'));
 assert.deepEqual(haptics,['heavy']);assert.deepEqual(calls,[['media_player','turn_on',{entity_id:entity}]]);
 release();await pending;assert.deepEqual(calls,[['media_player','turn_on',{entity_id:entity}],['media_player','select_source',{source:'YouTube',entity_id:entity}]]);assert.deepEqual(haptics,['heavy']);assert.deepEqual(card._config,config);
});

test('app shortcut launch skips redundant wake and stops on failed or stale wake requests',async t=>{
 const previous=globalThis.window;globalThis.window={dispatchEvent(){}};t.after(()=>{globalThis.window=previous;});
 const entity='media_player.apple_tv',action={action:'call-service',service:'media_player.select_source',data:{source:'Netflix'}},make=(state,callService)=>{const card=new MaraoCard();card.setConfig({template:'md_media_app_card',entity,variables:{app_source:'Netflix'}});card.hass={user:{id:'viewer'},connection:{connected:true},states:{[entity]:{state,attributes:{}}},callService};return card;};
 const calls=[],card=make('idle',async(...args)=>calls.push(args));await card._performAction(action,entity);assert.equal(calls.length,1);assert.equal(calls[0][1],'select_source');
 calls.length=0;card.hass={...card.hass,states:{[entity]:{state:'off',attributes:{}}},callService:async(...args)=>{calls.push(args);throw new Error('Power rejected');}};await card._performAction(action,entity);assert.equal(calls.length,1);assert.match(card._actionError,/Power rejected/);
 for(const invalidate of [card=>card.setConfig({...card._config,name:'Changed'}),card=>{card._hass={...card._hass,user:{id:'other'}};},card=>{card._actionLive=false;},card=>{card._hass={...card._hass,connected:false};},card=>{card._hass.states[entity].state='unavailable';}]){
  const requests=[];let release;const current=make('off',async(...args)=>{requests.push(args);await new Promise(resolve=>{release=resolve;});});const pending=current._performAction(action,entity);invalidate(current);release();await pending;assert.equal(requests.length,1,'Stale wake cannot launch an app');
 }
 for(const state of ['unknown','unavailable']){const current=make(state,()=>assert.fail('Unavailable shortcut must not send'));await current._performAction(action,entity);}
 const preview=make('off',()=>assert.fail('Preview must not send'));preview._preview=true;await preview._performAction(action,entity);
});
test('Plex component retains browse content on HA updates, navigates within one sheet and switches TV without actions',async t=>{
  const {MaraoPlexWatchCard}=await import('../../custom_components/marao_dashboard/frontend/MaraoPlex.js');
  const beforeDocument=globalThis.document,beforeWindow=globalThis.window;
  t.after(()=>{globalThis.document=beforeDocument;globalThis.window=beforeWindow;});
  const node=tag=>Object.assign(new EventTarget(),{tagName:tag,children:[],dataset:{},style:{},get classList(){return {toggle(){},contains:name=>(this.className||"").split(" ").includes(name)};},attributes:new Map(),isConnected:true,
    append(...items){for(const item of items){item.parentNode=this;this.children.push(item);}},replaceChildren(...items){this.children=[];this.append(...items);},
    setAttribute(key,value){this.attributes.set(key,value);},getAttribute(key){return this.attributes.get(key);},removeAttribute(key){this.attributes.delete(key);},
    focus(){},remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(child=>child!==this);},
    closest(selector){return selector==='[data-shelf]'&&this.dataset.shelf!==undefined ? this : this.parentNode?.closest(selector);},
    querySelectorAll(selector){return this.children.flatMap(child=>[...(selector==='button'&&child.tagName==='button'||selector==='[data-play]'&&child.dataset.play!==undefined||selector==='[data-navigation]'&&child.dataset.navigation!==undefined?[child]:[]),...child.querySelectorAll(selector)]);},
    querySelector(selector){return this.querySelectorAll(selector)[0]||null;}});
  globalThis.document=Object.assign(new EventTarget(),{createElement:node});globalThis.window=Object.assign(new EventTarget(),{innerHeight:800,innerWidth:360});
  const root={media_content_id:'plex://safe/server',media_content_type:'server'},folder={media_content_id:'plex://safe/1',media_content_type:'library',title:'Movies',can_expand:true};
  const mapping={client_entity:'media_player.plex_safe',scan_clients_entity:'button.scan',app_source:'Plex',library_root:root};
  const parent={type:'custom:marao-media-card',entity_id:'media_player.safe',name:'Living',apple_tv:{plex:mapping}};
  const bedroom={...parent,name:'Bedroom',entity_id:'media_player.bedroom',apple_tv:{plex:{...mapping,client_entity:'media_player.plex_bedroom'}}};
  const series={media_content_id:'plex://safe/100',media_content_type:'show',media_class:'tv_show',title:'Series',can_expand:true};
  const calls=[],connection={},hass={connected:true,user:{id:'one'},language:'en',connection,states:{'media_player.safe':{state:'idle',attributes:{}},'media_player.bedroom':{state:'idle',attributes:{}}},callService:()=>assert.fail('browsing must not actuate'),callWS:async command=>{calls.push(command);return command.media_content_id===root.media_content_id?{...root,title:'Library',children:[folder]}:command.media_content_id===folder.media_content_id?{...folder,children:[series]}:{...series,children:[]};}};
  const card=new MaraoPlexWatchCard();card.setConfig({parent,full:true});card.isConnected=true;
  card.nativeOwner={localName:'hui-root',lovelace:{config:{views:[{title:'Media',cards:[parent,bedroom]}]}}};
  card._surface=node('ha-card');card._toolbar=node('div');card._targetHost=node('div');card._body=node('div');card._status=node('p');card.hass=hass;await new Promise(resolve=>setImmediate(resolve));
  card._inSheet=()=>true;
  const grid=card._body.children;assert.equal(card._home.libraries[0].title,'Movies');
  card.hass={...hass,states:{...hass.states,'sensor.other':{state:'2'}}};assert.equal(card._body.children,grid);assert.equal(calls.length,2);
  const movieButton=card._body.querySelectorAll('button').find(button=>button.textContent==='Series'||button.children.some(child=>child.textContent==='Series'));
  movieButton.onclick(new Event('click'));await new Promise(resolve=>setImmediate(resolve));assert.equal(card._folder.title,'Series');
  card._toolbar.querySelectorAll('button').find(button=>button.textContent==='Back').onclick(new Event('click'));assert.equal(card._folder,null);
  card._inSheet=()=>true;card._openBrowser(node('button'));assert.equal(card._expanded,true);assert.equal(card._popup,undefined);
  const choice=card._targetHost.querySelectorAll('button').find(button=>button.textContent.includes('Bedroom'));
  choice.dispatchEvent(new Event('click'));await new Promise(resolve=>setImmediate(resolve));assert.equal(card._selected.entity_id,'media_player.bedroom');assert.ok(calls.every(command=>command.type==='media_player/browse_media'));
  card.preview=true;assert.equal(card._home,null);assert.equal(card._launch.request,undefined);
});

test('Plex component does not automatically retry failed reads or accept obsolete account results',async t=>{
  const {MaraoPlexWatchCard}=await import('../../custom_components/marao_dashboard/frontend/MaraoPlex.js');
  const parent={entity_id:'media_player.safe',apple_tv:{plex:{client_entity:'media_player.plex_safe',scan_clients_entity:'button.scan',app_source:'Plex',library_root:{media_content_type:'server',media_content_id:'plex://safe/server'}}}};
  let calls=0,release;const connection={},hass={connected:true,user:{id:'one'},connection,states:{'media_player.safe':{state:'idle',attributes:{}}},callService(){},callWS:async()=>{calls++;throw new Error('Browse rejected');}};
  const card=new MaraoPlexWatchCard();card.setConfig({parent});card.isConnected=true;card.hass=hass;await new Promise(resolve=>setImmediate(resolve));
  assert.equal(card._contentError,'');assert.deepEqual(card._home.failures,{resume:'Browse rejected',movies:'Browse rejected',shows:'Browse rejected'});for(let index=0;index<4;index++){card.hass={...hass};card.preview=false;}assert.equal(calls,1);
  const delayed={...hass,callWS:()=>new Promise(resolve=>{release=resolve;})};card._reset();card.hass=delayed;await new Promise(resolve=>setImmediate(resolve));
  delayed.user.id='two';
  const freshReads=[],fresh={...delayed,callWS:async command=>{freshReads.push(command);return{media_content_type:'server',media_content_id:'plex://safe/server',title:'New account',children:[]};}};card.hass=fresh;await new Promise(resolve=>setImmediate(resolve));
  release({media_content_type:'server',media_content_id:'plex://safe/server',title:'Old account',children:[{media_content_type:'server',media_content_id:'plex://safe/server/Recommended',title:'Old private recommendations'}]});await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(card._home.libraries,[]);assert.equal(freshReads.length,1,'obsolete account work must not start recommendation reads in a new account');assert.doesNotMatch(JSON.stringify(card._home),/Old/);card._launch.cancel();
});

test('Number uses shared Climate stepper with a separate large value and preserves bounded native steps',async()=>{
  const card=new MaraoCard(),calls=[];
  const state={state:'2.5',attributes:{min:0,max:3,step:.5,unit_of_measurement:'%'}};
  card.hass={states:{'number.level':state},callService:async(...args)=>calls.push(args)};
  card.setConfig({template:'md_number_card',entity:'number.level',name:'Target level'});
  let markup=card.shadowRoot.innerHTML.split('</style>')[1];
  assert.match(markup,/number-card-value[^>]*>2.5<small> %<\/small><\/output><div class="number-stepper climate-stepper number-card-stepper"/);
  assert.equal((markup.match(/<output /g)||[]).length,1);
  assert.doesNotMatch(markup,/<div class="state/);
  assert.match(markup,/mdi:chevron-up/);assert.match(markup,/mdi:chevron-down/);
  await card._adjustNumber('number.level','md_number_card',1);
  assert.deepEqual(calls[0].slice(0,3),['number','set_value',{entity_id:'number.level',value:3}]);
  assert.equal(state.state,'2.5','The reported value stays authoritative');
  card.hass={...card.hass,states:{'number.level':{state:'unavailable',attributes:state.attributes}}};
  markup=card.shadowRoot.innerHTML.split('</style>')[1];
  assert.match(markup,/number-card-value[^>]*>—/);
  assert.match(markup,/data-number-step="increase"[^>]* disabled/);
});

test('dishwasher indicators use reported progress and program-specific icons, keeping missing readings neutral', () => {
  const card = new MaraoCard();
  const config = {template:'md_dishwasher_card',entity:'sensor.dishwasher',variables:{progress_entity:'sensor.progress',active_program_entity:'sensor.program'}};
  const states = {'sensor.dishwasher':{state:'running',attributes:{}},'sensor.progress':{state:'42',attributes:{unit_of_measurement:'%'}},'sensor.program':{state:'Eco',attributes:{}}};
  card.hass = {states,language:'en'};card.setConfig(config);
  let markup = card.shadowRoot.innerHTML.split('</style>')[1];
  assert.match(markup,/role="progressbar"[^>]*aria-valuenow="42"/);
  assert.match(markup,/stroke-dasharray="42 100"/);
  assert.match(markup,/mdi:leaf/);
  for(const [program,icon] of [['Quick 45','timer-fast-outline'],['Intensive 70','pot-steam'],['Glass 40','glass-wine'],['Auto 45–65','autorenew'],['Unrecognized cycle','dishwasher']]) {
    card.hass={states:{...states,'sensor.program':{state:program,attributes:{}}},language:'en'};
    assert.match(card.shadowRoot.innerHTML.split('</style>')[1],new RegExp('mdi:'+icon));
  }
  for(const value of ['unknown','unavailable','','-1','101']) {
    card.hass={states:{...states,'sensor.progress':{state:value,attributes:{}}},language:'en'};
    markup=card.shadowRoot.innerHTML.split('</style>')[1];
    assert.doesNotMatch(markup,/role="progressbar"/);
    assert.match(markup,/dishwasher-stat neutral/);
  }
  assert.equal(config.variables.active_program_entity,'sensor.program');
  card.setConfig({...config,variables:{...config.variables,remaining_time_entity:'sensor.remaining',show_reading_names:false}});
  card.hass={states:{...states,'sensor.progress':{state:'42',attributes:{}},'sensor.remaining':{state:'35',attributes:{unit_of_measurement:'min'}}},language:'en'};
  markup=card.shadowRoot.innerHTML.split('</style>')[1];
  assert.match(markup,/dishwasher-stat no-label/);assert.match(markup,/<dt>Remaining<\/dt>/);
  assert.match(markup,/mdi:timer-sand/);assert.match(markup,/35 min/);
  assert.throws(()=>card.setConfig({...config,variables:{...config.variables,show_reading_names:'false'}}),/boolean/);

});

test('shared weekday dropdown keeps multiple choices checked until explicitly closed',t=>{
 const old={document:globalThis.document,window:globalThis.window};t.after(()=>Object.assign(globalThis,old));globalThis.document=new EventTarget();globalThis.window=new EventTarget();
 let active,selected=['mon'];const node=()=>Object.assign(new EventTarget(),{attributes:{},setAttribute(k,v){this.attributes[k]=v;},focus(){active=this;}});
 const picker=node(),trigger=node(),menu=node(),choices=['mon','tue','wed'].map(value=>({value,button:node()}));
 const dropdown=bindDropdown(picker,{trigger,menu,choices,multiple:true,value:()=>selected,activeElement:()=>active,haptic(){},onSelect:value=>{selected=selected.includes(value)?selected.filter(day=>day!==value):[...selected,value];}});
 trigger.dispatchEvent(new Event('click'));choices[1].button.dispatchEvent(new Event('click'));
 assert.deepEqual(selected,['mon','tue']);assert.equal(dropdown.open,true);assert.equal(choices[0].button.attributes['aria-checked'],'true');assert.equal(choices[1].button.attributes['aria-checked'],'true');
 choices[0].button.dispatchEvent(new Event('click'));assert.deepEqual(selected,['tue']);assert.equal(choices[0].button.attributes['aria-checked'],'false');
 picker.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}));assert.equal(dropdown.open,false);assert.equal(active,trigger);dropdown.destroy();
});

test('dishwasher idle and active transitions keep optional cycle data separate from actual machine problems', () => {
  const config = {template:'md_dishwasher_card',entity:'sensor.operation',name:'Dishwasher',variables:{progress_entity:'sensor.progress',remaining_time_entity:'sensor.remaining',active_program_entity:'sensor.program',salt_entity:'sensor.salt',rinse_aid_entity:'sensor.rinse'}};
  const before=structuredClone(config),card=new MaraoCard();
  const state=value=>({state:value,attributes:{}}),consumable=value=>({state:value,attributes:{options:['confirmed','off','present']}});
  let hass={language:'en',connected:true,states:{'sensor.operation':state('ready'),'sensor.progress':state('unavailable'),'sensor.remaining':state('unavailable'),'sensor.program':state('unknown'),'sensor.salt':consumable('off'),'sensor.rinse':consumable('off')},callService(){assert.fail('Rendering never operates the dishwasher');}};
  card.hass=hass;card.setConfig(config);
  const markup=()=>card.shadowRoot.innerHTML.split('</style>')[1];
  const report=(operation,readings={})=>{hass={...hass,states:{...hass.states,'sensor.operation':state(operation),...readings}};card.hass=hass;return markup();};
  for(const operation of ['ready','inactive','idle','finish','finished','off','aborting']) {
    const html=report(operation);
    assert.equal(cardProblem(config,hass),null,operation);
    assert.match(html,/<div class="title">Dishwasher<\/div>/);
    assert.doesNotMatch(html,/data-problem=|dishwasher-readings|role="progressbar"|has-problem/);
  }
  // A selected/reported program outside a cycle is not an active program.
  let html=report('ready',{'sensor.program':state('Eco'),'sensor.progress':state('100'),'sensor.remaining':{state:'35',attributes:{unit_of_measurement:'min'}}});
  assert.doesNotMatch(html,/dishwasher-readings|Eco|100 %|35 min/);
  for(const operation of ['run','running','pause','paused','delayedstart']) {
    html=report(operation,{'sensor.progress':state('42'),'sensor.remaining':state('unavailable'),'sensor.program':state('unknown')});
    assert.equal(cardProblem(config,hass),null,operation);assert.match(html,/aria-valuenow="42"/);
    assert.match(html,/<div class="title">Dishwasher<\/div>/);assert.doesNotMatch(html,/has-problem|data-problem=|>0 %</);
  }
  html=report('run',{'sensor.progress':state('unavailable'),'sensor.remaining':{state:'35',attributes:{unit_of_measurement:'min'}},'sensor.program':state('Eco')});
  assert.match(html,/35 min/);assert.match(html,/Eco/);assert.doesNotMatch(html,/role="progressbar"|has-problem/);
  html=report('inactive');assert.doesNotMatch(html,/dishwasher-readings|35 min|Eco/);assert.match(html,/<div class="state">inactive<\/div>/);
  for(const [entity,value] of [['sensor.salt','confirmed'],['sensor.rinse','present']]) {
    report('ready',{[entity]:consumable(value)});assert.equal(cardProblem(config,hass).kind,'warning');assert.match(markup(),/data-problem="warning"/);
    report('ready',{[entity]:consumable('off')});
  }
  for(const operation of ['error','actionrequired','attention']) {report(operation);assert.equal(cardProblem(config,hass).kind,'error');}
  for(const operation of ['unknown','unavailable']) {report(operation);assert.equal(cardProblem(config,hass).kind,'neutral');assert.equal(cardProblem(config,hass).complete,true);}
  report('ready');
  for(const entity of ['sensor.progress','sensor.remaining','sensor.program'])delete hass.states[entity];
  assert.equal(cardProblem(config,hass),null);assert.equal(cardProblem(config,hass,{error:'Rejected'}).kind,'error');
  delete hass.states['sensor.operation'];assert.equal(cardProblem(config,hass).complete,true);assert.equal(cardProblem(config,hass).description,'Entity missing');
  report('ready');hass={...hass,connected:false};card.hass=hass;assert.equal(cardProblem(config,hass).reason,'Disconnected');
  assert.deepEqual(config,before);
});


test('generic embedded popup keeps stored config and isolates repeated occurrence routes',()=>{
  const source={type:'custom:marao-card',template:'md_climate_card',entity:'climate.safe',name:'Keep name',styles:{card:[{padding:'12px'}]},variables:{mode_selector_hash:'#shared',future:[]},tap_action:{action:'navigate',navigation_path:'#shared'},popup_content:{version:1,mode:'custom',layout:{type:'sections',sections:[]}}};
  const before=structuredClone(source);
  const first=new MaraoCard(),second=new MaraoCard();
  for(const card of [first,second]){card._render=()=>{};card.setConfig(source);}
  assert.deepEqual(source,before);
  assert.notEqual(first._config.variables.mode_selector_hash,second._config.variables.mode_selector_hash);
  assert.equal(first._config.tap_action.navigation_path,first._genericPopupConfig.hash);
  assert.deepEqual(first._config.styles,source.styles);assert.equal(first._genericPopupConfig.name,'Keep name');
  assert.throws(()=>first.setConfig({...source,popup_content:{...source.popup_content,version:99}}),/compatible/);
});

test('reload resolves the exact source entry and rechecks authorization before dispatch', async () => {
  const calls = [];
  const hass = {connected:true, user:{is_admin:true}, services:{homeassistant:{reload_config_entry:{}}},
    entities:{'sensor.rinse':{config_entry_id:'entry-rinse'}},
    devices:{device:{config_entries:['entry-device']}, ambiguous:{config_entries:['a','b']}},
    callService:async (...args) => { calls.push(args); if (calls.length === 1) throw Error('Rejected'); }};
  assert.equal(await resolveEntry({...hass,entities:{'sensor.rinse':{}},callWS:async message=>{
    assert.deepEqual(message,{type:'config/entity_registry/get',entity_id:'sensor.rinse'});
    return {entity_id:'sensor.rinse',config_entry_id:'entry-rinse'};
  }},'sensor.rinse'),'entry-rinse');
  const label = {textContent:''};
  const button = {dataset:{reconnect:'sensor.rinse'}, querySelector:key=>key==='span'?label:null,
    hasAttribute:()=>false, setAttribute(){}, toggleAttribute(){}};
  const owner = {_hass:hass, _faultSourceIds:['sensor.rinse'], shadowRoot:{querySelectorAll:()=>[button]}};
  assert.equal(reconnectTarget(owner,'device'),'entry-device');
  assert.equal(reconnectTarget(owner,'ambiguous'),null);
  assert.equal(reconnectTarget(owner,'unregistered'),null);
  bindReconnect(owner,button);
  const event = {stopPropagation(){}};
  const first = button.onclick(event);
  await button.onclick(event);
  await first;
  assert.equal(label.textContent,'Rejected');
  assert.equal(button.disabled,false);
  await button.onclick(event);
  assert.equal(label.textContent,'Integration reload requested');
  assert.deepEqual(calls,Array(2).fill(['homeassistant','reload_config_entry',{entry_id:'entry-rinse'},undefined,false]));
  owner._reconnectFeedback.clear();
  bindReconnect(owner,button);
  const revoked = button.onclick(event);
  hass.user.is_admin = false;
  await revoked;
  assert.equal(calls.length,2);
});
