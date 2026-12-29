import test from "node:test";
import assert from "node:assert/strict";
import YAML from 'yaml';
import { climatePickerStyles } from '../../custom_components/marao_dashboard/frontend/MaraoClimate.js';
import { sliderStyles } from '../../custom_components/marao_dashboard/frontend/MaraoSlider.js';
import fs from "node:fs/promises";

globalThis.HTMLElement = class {
  attachShadow() { this.shadowRoot = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] }; }
};

const frontend = new URL('../../custom_components/marao_dashboard/frontend/', import.meta.url);
const source = await fs.readFile(new URL('MaraoCards.js', frontend), 'utf8');
globalThis.navigationTranslations = (await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js')).navigationTranslations;
const dashboardSource = await fs.readFile(new URL("../../custom_components/marao_dashboard/frontend/MaraoRuntimeCore.js", import.meta.url), "utf8");
// Test the editable rendering entry before the distribution bundle is generated.
const coreKey = Symbol.for('marao.frontendCore');
globalThis[coreKey] = {
  loadCoreModule: file => import(file === 'MaraoCardRendering.js' ? '../../frontend_src/card-rendering.js' : new URL(file, frontend)),
};
const { ACCESS_HOLD_MS, MaraoCard, MaraoPopupCard, callServiceWithNotification, climateDefaultAction, climateModeIcon, climateModeLabel, climateTemperatureChange, haptic, numberStepValue, performAction, serviceConnectionReady, stateAppearance } = await import(new URL('MaraoCards.js', frontend));
delete globalThis[coreKey];

const climateEntity = "climate.test";
function reportedClimate(mode = "heat", attributes = {}) {
  return { state: mode, attributes: { temperature: 21, current_temperature: 20, hvac_action: "idle", hvac_modes: ["off", "heat", "cool", "heat_cool"], target_temp_step: .5, min_temp: 10, max_temp: 30, ...attributes } };
}
function climateCard(t, hass, variables = {}) {
  const card = new MaraoCard();
  card.setConfig({ template: "md_climate_card", entity: climateEntity, variables });
  card.hass = hass;
  card.connectedCallback();
  t.after(() => card.disconnectedCallback());
  return card;
}
function displayedTarget(card) {
  return card.shadowRoot.innerHTML.match(/class="number-value"[^>]*>([^<]*)</)?.[1];
}

function controlFixture(t, template, entity, initial) {
  const calls = [], notifications = [], target = new EventTarget(), previous = globalThis.document;
  target.addEventListener("hass-notification", event => notifications.push(event.detail.message));
  globalThis.document = { querySelector: () => target };
  const card = new MaraoCard();
  const hass = { states: { [entity]: initial }, callService: (domain, service, data) =>
    new Promise((resolve, reject) => calls.push({domain, service, data, resolve, reject})) };
  card.setConfig({ template, entity });
  card.hass = hass;
  card.connectedCallback();
  t.after(() => { card.disconnectedCallback(); globalThis.document = previous; });
  const report = state => { card.hass = { ...hass, states: { [entity]: state } }; };
  const toggle = () => card._performAction({action:"toggle"}, entity);
  const markup = () => card.shadowRoot.innerHTML.split("</style>").at(-1);
  return { card, calls, notifications, report, toggle, markup };
}

const updated = second => `2026-10-10T12:00:0${second}Z`;

test("switch requests retain the confirmed state and ignore late responses after a reversal", async t => {
  const state = (state, time) => ({state, attributes:{}, last_updated:updated(time)});
  const {card, calls, notifications, report, toggle, markup} = controlFixture(t, "md_switch_card", "switch.test", state("off", 1));
  const first = toggle();
  assert.match(markup(), /role="status" aria-label="Reported Off. Requested On. Awaiting confirmation."/);
  assert.match(markup(), /Off → On…/);
  assert.equal(card.hass.states["switch.test"].state, "off");
  const second = toggle();
  assert.deepEqual(calls.map(call => call.service), ["toggle", "toggle"]);
  calls[1].resolve(); calls[0].reject(new Error("Earlier request")); await Promise.all([first,second]);
  assert.deepEqual(notifications, []);
  report(state("off", 1)); // Same timestamp, even though the object was copied.
  assert.match(markup(), /Off → Off…/);
  report(state("on", 3)); report(state("off", 2));
  assert.match(markup(), /On → Off…/);
  report(state("off", 4));
  assert.doesNotMatch(markup(), /Awaiting confirmation/);
  assert.equal(calls.length, 2);
});

test("switch confirmation and stale reads respect timestamps within one millisecond", async t => {
  const entity = "input_boolean.test";
  const first = {state:"off", attributes:{}, last_updated:"2026-10-10T12:00:00.123100Z"};
  const {card, calls, report, toggle, markup} = controlFixture(t, "md_switch_card", entity, first);
  const action = toggle(); calls[0].resolve(); await action;
  report({...first, state:"on", last_updated:"2026-10-10T12:00:00.123900Z"});
  assert.doesNotMatch(markup(), /Awaiting confirmation/);
  report(first);
  assert.equal(card.hass.states[entity].state, "on");
});

test("switch timeout, rejection, disconnect and removal end feedback without retrying", async t => {
  t.mock.timers.enable({apis:["setTimeout"]});
  const {card, calls, notifications, toggle, markup} = controlFixture(t, "md_switch_card", "input_boolean.test", {state:"on",attributes:{}});
  const first = toggle();
  t.mock.timers.tick(5000);
  assert.deepEqual(notifications, ["Change not confirmed: input_boolean.test"]);
  assert.doesNotMatch(markup(), /Awaiting confirmation/);
  calls[0].reject(new Error("Offline device")); await first;
  assert.match(markup(), /Offline device/);
  const second = toggle();
  calls[1].reject(new Error("Rejected switch")); await second;
  assert.match(markup(), /Rejected switch/);
  const third = toggle();
  assert.match(markup(), /On → Off…/);
  card.hass = {...card.hass, connected:false};
  assert.doesNotMatch(markup(), /Awaiting confirmation/);
  calls[2].reject(new Error("Old connection")); await third;
  card.hass = {...card.hass, connected:true};
  const fourth = toggle(); calls[3].resolve(); await fourth;
  card.disconnectedCallback(); t.mock.timers.tick(5000);
  assert.deepEqual(notifications, ["Change not confirmed: input_boolean.test", "Action failed: Offline device", "Action failed: Rejected switch"]);
  assert.equal(calls.length, 4);
});

test("blind fill follows real positions while the pending thumb reconciles, expires or rolls back", async t => {
  t.mock.timers.enable({apis:["setTimeout"]});
  const blind = (position, time) => ({state:"open", last_updated:updated(time), attributes:{current_position:position,supported_features:7}});
  const {card, calls, notifications, report, markup} = controlFixture(t, "md_cover_card", "cover.blind", blind(30, 1));
  const move = position => card._setRange("cover.blind", "md_cover_card", position);
  const first = move(50), second = move(80);
  calls[1].resolve(); calls[0].reject(new Error("Old position")); await Promise.all([first,second]);
  report(blind(45, 3)); report(blind(80, 2));
  assert.match(markup(), /data-slider-current="45"[^>]*value="80"/);
  assert.match(markup(), /aria-description="45% → 80%…"/);
  report(blind(80, 4));
  assert.doesNotMatch(markup(), /Awaiting confirmation/);
  const third = move(60);
  calls[2].reject(new Error("Blind unavailable")); await third;
  assert.match(markup(), /data-slider-current="80"[^>]*value="80"/);
  const last = move(20);
  calls[3].resolve(); await last;
  report(blind(65, 5)); t.mock.timers.tick(30000);
  assert.match(markup(), /data-slider-current="65"[^>]*value="65"/);
  assert.deepEqual(notifications, ["Action failed: Blind unavailable", "Change not confirmed: cover.blind"]);
  assert.deepEqual(calls.map(call => call.data.position), [50,80,60,20]);
});

test("an open-only blind previews its endpoint but access covers retain their strict slide", async t => {
  const {calls, report, toggle, markup} = controlFixture(t, "md_cover_card", "cover.blind", {state:"closed",attributes:{supported_features:3}});
  const first = toggle();
  assert.match(markup(), /Closed → Open…/);
  calls[0].resolve(); await first;
  report({state:"open",attributes:{supported_features:3}});
  assert.doesNotMatch(markup(), /Awaiting confirmation/);
  report({state:"closed",attributes:{device_class:"garage",supported_features:3}});
  await toggle();
  assert.doesNotMatch(markup(), /Awaiting confirmation/);
  assert.equal(calls.length, 1);
});

test("climate compares the last real target and mode with only the still pending settings", async t => {
  const state = (mode, temperature, time) => ({...reportedClimate(mode, {temperature}),last_updated:updated(time)});
  const {card, calls, notifications, report, markup} = controlFixture(t, "md_climate_card", climateEntity, state("heat", 21, 1));
  const mode = card._setClimateMode(climateEntity, "cool");
  const first = card._adjustNumber(climateEntity, "md_climate_card", 1);
  const second = card._adjustNumber(climateEntity, "md_climate_card", 1);
  assert.match(markup(), /Heat 21 → Cool 22/);
  calls[0].resolve(); calls[1].reject(new Error("Older target")); calls[2].resolve();
  await Promise.all([mode, first, second]);
  report(state("cool", 21.5, 3)); report(state("cool", 22, 2));
  assert.match(markup(), /Updating… 21.5 → 22/);
  assert.match(markup(), /class="climate current-temperature"[^>]*>20°</);
  report(state("cool", 22, 4));
  assert.doesNotMatch(markup(), /Awaiting confirmation/);
  assert.deepEqual(notifications, []);
});

test("mode feedback is immediate across cards, without changing measurements or confirming on acknowledgement", async t => {
  let acknowledge;
  const state = reportedClimate("off");
  const hass = { states: { [climateEntity]: state }, callService: () => new Promise(resolve => { acknowledge = resolve; }) };
  const main = climateCard(t, hass);
  const pending = main._setClimateMode(climateEntity, "cool");
  assert.match(main.shadowRoot.innerHTML, /class="state">Cool</);
  assert.match(main.shadowRoot.innerHTML, /role="status"[^>]*>Updating/);
  const sheet = climateCard(t, hass, { show_mode_buttons: true, enable_popup: false });
  assert.match(sheet.shadowRoot.innerHTML, /data-climate-mode-open[^>]*data-current-mode="cool"/);
  assert.match(sheet.shadowRoot.innerHTML, /class="climate current-temperature"[^>]*>20°</);
  assert.deepEqual(state, reportedClimate("off"));
  acknowledge(); await pending;
  assert.match(main.shadowRoot.innerHTML, /Updating/);
  sheet.disconnectedCallback();
  assert.match(main.shadowRoot.innerHTML, /Updating/);
  main.hass = { ...hass, states: { [climateEntity]: reportedClimate("cool") } };
  assert.doesNotMatch(main.shadowRoot.innerHTML, /Updating/);
});

test("rapid target steps accumulate absolute native requests, including reversals and duplicates", async t => {
  const calls = [];
  const hass = { states: { [climateEntity]: reportedClimate() }, callService: async (_domain, _service, data) => { calls.push(data); } };
  const card = climateCard(t, hass);
  const duplicate = climateCard(t, hass);
  for (const direction of [1, 1, 1, -1]) await card._adjustNumber(climateEntity, "md_climate_card", direction);
  assert.deepEqual(calls.map(data => data.temperature), [21.5, 22, 22.5, 22]);
  assert.equal(displayedTarget(card), "22");
  assert.equal(displayedTarget(duplicate), "22");
  assert.equal(hass.states[climateEntity].attributes.temperature, 21);
});

test("null, missing and incomplete range targets never become zero or generate a request", async t => {
  for (const attributes of [{ temperature: null }, { target_temperature: null }, { target_temp_low: 18 }, { target_temp_high: 24 }]) {
    assert.equal(climateTemperatureChange(attributes, "heat_cool", 1), null);
  }
  assert.equal(climateTemperatureChange({ temperature: null }, "heat", 1), null);
  let calls = 0;
  const hass = { states: { [climateEntity]: reportedClimate("heat_cool", { temperature: null, target_temp_low: 18, target_temp_high: null }) }, callService: async () => { calls += 1; } };
  const card = climateCard(t, hass);
  await card._adjustNumber(climateEntity, "md_climate_card", 1);
  await card._setClimateMode(climateEntity, "unsupported");
  assert.equal(calls, 0);
  assert.equal(displayedTarget(card), "—");
  assert.match(card.shadowRoot.innerHTML, /data-number-step="increase"[^>]* disabled/);
});


test("fractional climate ranges can reflow while scalar targets keep their numeric layout", t => {
  const ranged = climateCard(t, { states: { [climateEntity]: reportedClimate("heat_cool", { target_temp_low: 18.5, target_temp_high: 24.5 }) } });
  assert.match(ranged.shadowRoot.innerHTML, /<output class="number-value" data-number-range[^>]*>18\.5–24\.5<\/output>/);
  const single = climateCard(t, { states: { [climateEntity]: reportedClimate("heat", { temperature: 21.5 }) } });
  assert.match(single.shadowRoot.innerHTML, /<output class="number-value" aria-live="polite">21\.5<\/output>/);
  assert.match(source, /\.number-value\[data-number-range\] \{ min-width:0; white-space:normal; overflow-wrap:normal; \}/);
});

test("requested range targets preserve their gap and bounds, and mode changes use the new reported shape", async t => {
  const calls = [];
  const hass = { states: { [climateEntity]: reportedClimate("heat_cool", { temperature: 21, target_temp_low: 18, target_temp_high: 24 }) }, callService: async (_domain, _service, data) => { calls.push(data); } };
  const card = climateCard(t, hass);
  for (const direction of [1, 1, -1]) await card._adjustNumber(climateEntity, "md_climate_card", direction);
  assert.deepEqual(calls.map(({ target_temp_low, target_temp_high }) => [target_temp_low, target_temp_high]), [[18.5, 24.5], [19, 25], [18.5, 24.5]]);
  await card._setClimateMode(climateEntity, "heat");
  assert.equal(displayedTarget(card), "21");
  await card._adjustNumber(climateEntity, "md_climate_card", 1);
  assert.equal(calls.at(-1).temperature, 21.5);
  assert.deepEqual(climateTemperatureChange({ target_temperature: "21.1", target_temperature_step: .1 }, "heat", 1), { temperature: 21.2 });
  assert.deepEqual(climateTemperatureChange({ target_temp_low: 10, target_temp_high: 16, target_temp_step: .5, min_temp: 10, max_temp: 30 }, "heat_cool", -1), { target_temp_low: 10, target_temp_high: 16 });
});

test("mode and target confirm independently, while old rejections cannot erase a newer intent", async t => {
  const requests = [];
  const hass = { states: { [climateEntity]: reportedClimate("off") }, callService: () => new Promise((resolve, reject) => requests.push({ resolve, reject })) };
  const card = climateCard(t, hass);
  const first = card._setClimateMode(climateEntity, "heat");
  const second = card._setClimateMode(climateEntity, "cool");
  const third = card._adjustNumber(climateEntity, "md_climate_card", 1);
  requests[0].reject(new Error("Old request rejected")); await first;
  assert.match(card.shadowRoot.innerHTML, /class="state">Cool</);
  card.hass = { ...hass, states: { [climateEntity]: reportedClimate("cool") } };
  assert.equal(displayedTarget(card), "21.5");
  assert.match(card.shadowRoot.innerHTML, /Updating/);
  requests[1].resolve(); requests[2].resolve(); await Promise.all([second, third]);
  card.hass = { ...hass, states: { [climateEntity]: reportedClimate("cool", { temperature: 21.5 }) } };
  assert.doesNotMatch(card.shadowRoot.innerHTML, /Updating/);
});

test("expiry uses each setting's latest deadline and unrelated updates do not extend it", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const hass = { states: { [climateEntity]: reportedClimate("off") }, callService: async () => {} };
  const card = climateCard(t, hass);
  await card._setClimateMode(climateEntity, "heat");
  t.mock.timers.tick(10000);
  await card._adjustNumber(climateEntity, "md_climate_card", 1);
  t.mock.timers.tick(10000);
  await card._setClimateMode(climateEntity, "cool");
  card.hass = { ...hass };
  t.mock.timers.tick(10000);
  assert.match(card.shadowRoot.innerHTML, /class="state">Cool</);
  assert.equal(displayedTarget(card), "21.5");
  t.mock.timers.tick(10000);
  assert.equal(displayedTarget(card), "21");
  assert.match(card.shadowRoot.innerHTML, /Updating/);
  t.mock.timers.tick(10000);
  assert.match(card.shadowRoot.innerHTML, /class="state">Off</);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /Updating/);
});

test("disconnect, target loss, configuration changes and the final subscriber clear pending state", async t => {
  const hass = { states: { [climateEntity]: reportedClimate() }, callService: async () => {} };
  const card = climateCard(t, hass);
  for (const updated of [ { ...hass, connected: false }, { ...hass, states: {} }, { ...hass, states: { [climateEntity]: reportedClimate("unknown") } }, { ...hass, states: { [climateEntity]: reportedClimate("unavailable") } } ]) {
    card.hass = hass; await card._adjustNumber(climateEntity, "md_climate_card", 1);
    card.hass = updated;
    card.hass = hass;
    assert.equal(displayedTarget(card), "21");
  }
  await card._adjustNumber(climateEntity, "md_climate_card", 1);
  card.setConfig({ template: "md_number_card", entity: "number.test" });
  const replacement = climateCard(t, hass);
  assert.equal(displayedTarget(replacement), "21");
  await replacement._adjustNumber(climateEntity, "md_climate_card", 1);
  replacement.disconnectedCallback(); replacement.connectedCallback();
  assert.equal(displayedTarget(replacement), "21");
});

test("explicit native climate actions preview but arbitrary scripts do not infer settings", async t => {
  const calls = [];
  const hass = { states: { [climateEntity]: reportedClimate("off"), "script.test": { state: "off" } }, callService: async (...args) => { calls.push(args); } };
  const card = climateCard(t, hass);
  await performAction(hass, climateDefaultAction(["heat"]), climateEntity);
  assert.match(card.shadowRoot.innerHTML, /class="state">Heat</);
  await performAction(hass, { action: "perform-action", perform_action: "climate.set_hvac_mode", target: { entity_id: climateEntity }, data: { hvac_mode: "cool" } }, climateEntity);
  assert.match(card.shadowRoot.innerHTML, /class="state">Cool</);
  await performAction(hass, { action: "call-service", service: "script.turn_on", data: { entity_id: "script.test", hvac_mode: "heat" } }, climateEntity);
  assert.match(card.shadowRoot.innerHTML, /class="state">Cool</);
  assert.equal(calls.length, 3);
});

test("opt-in outcomes distinguish skipped, sent, successful and rejected calls without changing returns", async () => {
  const outcomes = [];
  const report = status => outcomes.push(status);
  assert.equal(await callServiceWithNotification({ connected: false, callService() {} }, "light", "toggle", {}, report), undefined);
  assert.equal(await callServiceWithNotification({ callService: async () => 42 }, "light", "toggle", {}, report), 42);
  await callServiceWithNotification({ callService: async () => { throw new Error("Rejected"); } }, "light", "toggle", {}, report);
  assert.deepEqual(outcomes, ["skipped", "sent", "success", "sent", "error"]);
});

test("a rapid reversal stays pending on unrelated updates and when another sheet subscribes", async t => {
  const hass = { states: { [climateEntity]: reportedClimate() }, callService: async () => {} };
  const card = climateCard(t, hass);
  await card._adjustNumber(climateEntity, "md_climate_card", 1);
  await card._adjustNumber(climateEntity, "md_climate_card", -1);
  card.hass = { ...hass };
  assert.equal(displayedTarget(card), "21");
  assert.match(card.shadowRoot.innerHTML, /Updating/);
  const sheet = climateCard(t, hass);
  assert.match(sheet.shadowRoot.innerHTML, /Updating/);
  card.hass = { ...hass, states: { [climateEntity]: reportedClimate() } };
  assert.doesNotMatch(card.shadowRoot.innerHTML, /Updating/);
  assert.doesNotMatch(sheet.shadowRoot.innerHTML, /Updating/);
});

test("current rejection restores the latest differing report and notifies once; expiry and cleanup are bounded", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const previous = globalThis.document;
  const target = new EventTarget(), notifications = [];
  target.addEventListener("hass-notification", event => notifications.push(event.detail.message));
  globalThis.document = { querySelector: () => target };
  t.after(() => { globalThis.document = previous; });
  let reject;
  const hass = { states: { [climateEntity]: reportedClimate() }, callService: () => new Promise((_resolve, fail) => { reject = fail; }) };
  const card = climateCard(t, hass);
  const request = card._adjustNumber(climateEntity, "md_climate_card", 1);
  card.hass = { ...hass, states: { [climateEntity]: reportedClimate("heat", { temperature: 24 }) } };
  assert.equal(displayedTarget(card), "21.5");
  reject(new Error("Fixture rejected")); await request;
  assert.equal(displayedTarget(card), "24");
  assert.deepEqual(notifications, ["Action failed: Fixture rejected"]);
  t.mock.timers.tick(30000);
  assert.equal(notifications.length, 1);
  card.hass = { ...hass, callService: async () => {} };
  await card._adjustNumber(climateEntity, "md_climate_card", 1);
  t.mock.timers.tick(30000);
  assert.equal(displayedTarget(card), "21");
  assert.deepEqual(notifications, ["Action failed: Fixture rejected", "Change not confirmed: climate.test"]);
  await card._adjustNumber(climateEntity, "md_climate_card", 1);
  card.disconnectedCallback();
  t.mock.timers.tick(30000);
  assert.equal(notifications.length, 2);
});

test("area and device targets dispatch native targeting without inferring a card's requested mode", async t => {
  const calls = [];
  const hass = { states: { [climateEntity]: reportedClimate("off") }, callService: async (...args) => { calls.push(args); } };
  const card = climateCard(t, hass);
  for (const target of [{ area_id: "test-room" }, { device_id: "test-device" }]) {
    await performAction(hass, { action: "call-service", service: "climate.set_hvac_mode", data: { hvac_mode: "cool" }, target }, climateEntity);
    assert.deepEqual(calls.at(-1), ["climate", "set_hvac_mode", { hvac_mode: "cool" }, target, false]);
    assert.match(card.shadowRoot.innerHTML, /class="state">Off</);
    assert.doesNotMatch(card.shadowRoot.innerHTML, /Updating/);
  }
});

test("native range payloads retain their capability contract outside the heat-cool display shape", async t => {
  const calls = [];
  const hass = { states: { [climateEntity]: reportedClimate('auto', { supported_features: 2, temperature: null, target_temp_low: 18, target_temp_high: 24, hvac_modes: ['auto', 'heat_cool'] }) }, callService: async (...args) => { calls.push(args); } };
  const card = climateCard(t, hass);
  const data = { entity_id: climateEntity, target_temp_low: 19, target_temp_high: 25 };
  await callServiceWithNotification(hass, 'climate', 'set_temperature', data);
  assert.deepEqual(calls, [['climate', 'set_temperature', data, undefined, false]]);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /Updating/);
  await card._adjustNumber(climateEntity, 'md_climate_card', 1);
  assert.equal(calls.length, 1, 'a range-only entity must not receive a fabricated single target');
});

test("strong haptics use Home Assistant's haptic event", () => {
  const previousWindow = globalThis.window;
  let detail;
  globalThis.window = new EventTarget();
  globalThis.window.addEventListener("haptic", (event) => { detail = event.detail; });
  haptic("heavy");
  globalThis.window = previousWindow;
  assert.equal(detail, "heavy");
});

test("success haptics retain the HA event and use a distinct strong vibration", () => {
  const previousWindow = globalThis.window;
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  let detail;
  let vibration;
  globalThis.window = new EventTarget();
  globalThis.window.addEventListener("haptic", (event) => { detail = event.detail; });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { vibrate: (value) => { vibration = value; } } });
  try {
    haptic("success");
  } finally {
    globalThis.window = previousWindow;
    if (navigatorDescriptor) Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
    else delete globalThis.navigator;
  }
  assert.equal(detail, "success");
  assert.deepEqual(vibration, [50, 35, 75]);
});

test("service actions stop while Home Assistant is disconnected", async () => {
  let calls = 0;
  const disconnected = { connected: false, callService: () => { calls += 1; } };
  assert.equal(serviceConnectionReady(disconnected), false);
  assert.equal(serviceConnectionReady({ connection: { connected: false }, callService() {} }), false);
  assert.equal(serviceConnectionReady({ connected: true, callService() {} }), true);
  await performAction(disconnected, { action: "toggle" }, "light.test");
  assert.equal(calls, 0);
});

test("service rejections produce one localized notification without HA's duplicate", async () => {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  const homeAssistant = new EventTarget();
  const notifications = [];
  homeAssistant.addEventListener("hass-notification", (event) => { notifications.push(event.detail); });
  globalThis.document = { querySelector: () => homeAssistant };
  globalThis.window = {
    dispatchEvent() {},
    MaraoDashboard: {
      localize: (key, _hass, placeholders) => key === "actions.failed"
        ? `A ação falhou: ${placeholders.error}`
        : key,
    },
  };
  try {
    await assert.doesNotReject(() => performAction(
      {
        language: "pt",
        callService: async (domain, service, data, target, notifyOnError = true) => {
          assert.deepEqual([domain, service, data, target], ["light", "toggle", { entity_id: "light.test" }, undefined]);
          if (notifyOnError) homeAssistant.dispatchEvent(new CustomEvent("hass-notification", { detail: { message: "Native error" } }));
          throw new Error("Sem permissão");
        },
      },
      { action: "toggle" },
      "light.test",
    ));
  } finally {
    globalThis.document = previousDocument;
    globalThis.window = previousWindow;
  }
  assert.deepEqual(notifications, [{ message: "A ação falhou: Sem permissão" }]);
});

test("every card service path uses the shared rejection boundary", () => {
  assert.equal(source.match(/\.callService\(/g)?.length, 1);
  assert.equal(dashboardSource.match(/\.callService\(/g)?.length || 0, 0);
  assert.match(dashboardSource, /callServiceWithNotification\(hass, domain, service/);
});

test("climate modes have readable labels", () => {
  assert.equal(climateModeLabel("heat"), "Heat");
  assert.equal(climateModeLabel("heat_cool"), "Heat cool");
  assert.equal(climateModeLabel("fan_only"), "Fan only");
});

test("climate modes expose a representative icon", () => {
  const expected = {
    heat: "mdi:fire",
    cool: "mdi:snowflake",
    heat_cool: "mdi:sun-snowflake-variant",
    auto: "mdi:autorenew",
    dry: "mdi:water-percent",
    fan_only: "mdi:fan",
    off: "mdi:power",
  };
  for (const [mode, icon] of Object.entries(expected)) assert.equal(climateModeIcon(mode), icon);
  assert.equal(climateModeIcon("custom_mode"), "mdi:thermostat");
  assert.match(source, /<ha-icon icon="\$\{esc\(climateModeIcon\(mode\)\)\}" aria-hidden="true"><\/ha-icon>/);
});

test("climate tap behavior distinguishes zero, single, and multiple modes", () => {
  assert.equal(climateDefaultAction([], { mode_selector_hash: "#modes" }), null);
  assert.deepEqual(climateDefaultAction(["heat"], { mode_selector_hash: "#modes" }), {
    action: "call-service",
    service: "climate.set_hvac_mode",
    data: { hvac_mode: "heat" },
    haptic: "heavy",
  });
  assert.deepEqual(climateDefaultAction(["heat", "cool"], { mode_selector_hash: "#modes" }), {
    action: "navigate",
    navigation_path: "#modes",
    haptic: "heavy",
  });
  assert.equal(climateDefaultAction(["heat", "cool"], {}), null);
});

test("climate modes use the theme state palette", () => {
  const expected = {
    heat: "var(--color-orange)",
    heating: "var(--color-orange)",
    cool: "var(--color-blue)",
    cooling: "var(--color-blue)",
    heat_cool: "var(--color-lilac,var(--color-blue))",
    auto: "var(--color-gold)",
    dry: "var(--color-yellow)",
    fan_only: "var(--color-teal,var(--color-blue))",
  };
  for (const [state, background] of Object.entries(expected)) {
    assert.equal(stateAppearance("md_climate_card", state, {}, {}).background, background);
  }
  assert.equal(stateAppearance("md_climate_card", "off", {}, {}).background, undefined);
  assert.equal(stateAppearance("md_climate_card", "auto", {}, {}).text, "var(--color-black)");
});

test("seasonal backgrounds follow active device state and preserve custom colors", () => {
  for (const [kind, entity, activeState, inactiveState, color] of [
    ['md_light_card', 'light.test', 'on', 'off', 'var(--color-gold)'],
    ['md_fan_card', 'fan.test', 'on', 'off', 'var(--color-teal,var(--color-blue))'],
    ['md_cover_card', 'cover.test', 'open', 'closed', 'var(--color-blue)'],
    ['md_climate_card', 'climate.test', 'heat', 'off', 'var(--color-orange)'],
  ]) {
    const config = { entity };
    assert.equal(stateAppearance(kind, activeState, config, {}).background, color);
    for (const state of [inactiveState, 'unknown', 'unavailable']) {
      assert.equal(stateAppearance(kind, state, config, {}).background, undefined, `${kind}: ${state} remains neutral`);
    }
  }
  for (const config of [
    { entity: 'light.test', variables: { summary_entities: ['light.test'] } },
    { variables: { entity_type: 'light', summary_entities: ['light.test'] } },
  ]) {
    assert.equal(stateAppearance('md_navigation_card', 'on', config, {}).background, 'var(--color-gold)');
    assert.equal(stateAppearance('md_navigation_card', 'off', config, {}).background, undefined);
    assert.equal(stateAppearance('md_navigation_card', 'on', { ...config, variables: { ...config.variables, md_color: '#234567' } }, {}).background, '#234567');
  }
  for (const key of ['active_color', 'card_color', 'md_card_color']) {
    assert.equal(stateAppearance('md_light_card', 'on', { variables: { [key]: '#234567' } }, {}).background, '#234567');
  }
  assert.equal(stateAppearance('md_sensor_card', '150', { entity: 'sensor.power' }, {}).background, undefined);
  assert.equal(stateAppearance('md_security_card', 'triggered', {}, {}).background, 'var(--color-red)');
  assert.equal(stateAppearance('md_access_card', 'unlocked', {}, {}).background, 'var(--color-red)');
});

test("inline climate shows one mode trigger, keeps choices in the modal and retains temperature controls", t => {
  const card = climateCard(t, { states: { [climateEntity]: reportedClimate("heat") } }, { enable_popup: false });
  const html=card.shadowRoot.innerHTML.split('</style>')[1];
  const [visible, choices] = html.split('<template>');
  assert.equal((visible.match(/data-climate-mode-open/g) || []).length, 1);
  assert.match(visible, /aria-label="Mode - Heat" aria-haspopup="dialog"/);
  assert.doesNotMatch(visible, /data-climate-mode=/);
  assert.match(choices, /data-climate-mode="heat" aria-pressed="true"/);
  assert.equal((html.match(/data-climate-mode=/g)||[]).length,4);
  assert.match(html, /class="climate current-temperature" aria-label="[^"]*20°">20°</);
  assert.match(html, /class="climate-activity">Idle</);
  assert.equal(displayedTarget(card), "21");
  card.setConfig({template:"md_climate_card",entity:climateEntity,variables:{enable_popup:false,show_mode_buttons:false}});
  assert.doesNotMatch(card.shadowRoot.innerHTML.split('</style>')[1], /data-climate-mode-open/);
  assert.equal(climateDefaultAction(['heat','cool'],{enable_popup:false,mode_selector_hash:'#saved'}),null);
  assert.equal(climateDefaultAction(['heat'],{enable_popup:false}).data.hvac_mode,'heat');
});

test('climate popup countdowns start and cancel the selected helper once', async t => {
  const variables = {enable_timers:true, on_timer_entity:'timer.room_on', off_timer_entity:'timer.room_off'};
  const calls = [];
  let release;
  const hass = {
    states:{[climateEntity]:reportedClimate(), 'timer.room_on':{state:'idle'}, 'timer.room_off':{state:'idle'}},
    callService:(...args) => { calls.push(args.slice(0,3)); return new Promise(resolve => { release = resolve; }); }
  };
  const card = climateCard(t, hass, variables);
  const markup = () => card.shadowRoot.innerHTML.split('</style>')[1];
  assert.doesNotMatch(markup(), /data-climate-timer=/);
  assert.equal(climateDefaultAction(['heat'], {...variables, mode_selector_hash:'#room'}).action,'navigate');
  card.climateDetail = true;
  card._render();
  assert.match(markup(), /data-climate-mode-open[^>]*aria-label="Mode - Heat" aria-haspopup="dialog"/);
  const options = [...markup().matchAll(/data-climate-mode="([^"]+)"[^>]*aria-pressed="(true|false)"[^>]*><ha-icon icon="([^"]+)"[^>]*><\/ha-icon><span>([^<]+)<\/span>/g)];
  assert.deepEqual(options.map(match => match.slice(1)), [
    ['off', 'false', 'mdi:power', 'Off'], ['heat', 'true', 'mdi:fire', 'Heat'],
    ['cool', 'false', 'mdi:snowflake', 'Cool'], ['heat_cool', 'false', 'mdi:sun-snowflake-variant', 'Heat cool'],
  ]);
  assert.match(markup(), /data-climate-timer="on"/);
  assert.match(markup(), /data-climate-timer="off"/);
  assert.doesNotMatch(markup(), /data-timer-duration/);
  assert.match(markup(), /data-climate-timer="off"[^>]+aria-haspopup="dialog"/);
  for (const [action, minutes, expected] of [['off',30,1800], ['on',75,4500], ['off',2880,172800]]) {
    const helper = variables[action + '_timer_entity'];
    const pending = card._requestClimateTimer(action,'start',minutes);
    await card._requestClimateTimer(action,'start',minutes);
    assert.deepEqual(calls.splice(0), [['timer','start',{entity_id:helper,duration:expected}]]);
    release(); await pending;
    hass.states = {...hass.states, [helper]:{state:'active', attributes:{finishes_at:'2026-12-01T22:30:00Z'}}};
    card.hass = {...hass};
    assert.match(markup(), new RegExp('Cancel ' + action + ' timer'));
    assert.match(markup(), /<marao-climate-countdown data-until="/);
    assert.doesNotMatch(markup(), /class="climate-timer-status"/);
    await card._requestClimateTimer(action,'start',minutes);
    const cancel = card._requestClimateTimer(action,'cancel');
    assert.deepEqual(calls.splice(0), [['timer','cancel',{entity_id:helper}]]);
    release(); await cancel;
    hass.states = {...hass.states, [helper]:{state:'idle'}};
    card.hass = {...hass};
    assert.doesNotMatch(markup(), /<marao-climate-countdown/);
  }
  assert.deepEqual(card._timerDurations, {off:2880, on:75});
  await card._requestClimateTimer('on','start',0);
  assert.deepEqual(calls, []);
  card.setConfig({template:'md_climate_card',entity:climateEntity,variables:{...variables,enable_timers:false}});
  assert.doesNotMatch(markup(), /data-climate-timer=/);
  assert.match(markup(), /data-climate-mode-open[^>]*aria-label="Mode - Heat" aria-haspopup="dialog"/);
  await card._requestClimateTimer('off','cancel');
  assert.deepEqual(calls, []);
});

test('only the open duration picker borrows the managed thermostat palette and contrasting header controls', async t => {
  const f = timerPickerFixture(t, {managed:true});
  const {sheet} = f;
  const authored = {background:'var(--ha-card-background)', color:'var(--primary-text-color)'};
  assert.deepEqual(sheet.style, authored);
  assert.equal(sheet.dataset.climateSurface, undefined);
  f.tap();
  assert.equal(sheet.dataset.climateSurface, 'managed');
  assert.equal(sheet.style.background, 'var(--color-orange)');
  const rule = climatePickerStyles.match(/\.marao-popup-sheet\[data-climate-surface\]>\.marao-popup-head :is\(\.climate-picker-back,\.marao-popup-close\)\{([^}]+)\}/)?.[1];
  assert.match(rule, /color:inherit/);
  const mix = Number(rule.match(/background:color-mix\(in srgb,currentColor (\d+)%,transparent\)/)?.[1]) / 100;
  const theme = YAML.parse(await fs.readFile(new URL('../../custom_components/marao_dashboard/frontend/themes/MaraoDashboard/marao-dashboard.yaml', import.meta.url), 'utf8'))['Marao Dashboard'];
  const dark = {...theme, ...theme.modes.dark};
  const rgb = token => dark[token.slice(6, -1)].slice(1).match(/../g).map(hex => parseInt(hex, 16) / 255);
  const ink = rgb(sheet.style.color);
  const button = rgb(sheet.style.background).map((value, i) => value * (1 - mix) + ink[i] * mix);
  const luminance = channels => channels.reduce((sum, c, i) =>
    sum + [.2126, .7152, .0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4), 0);
  assert.ok((luminance(button) + .05) / (luminance(ink) + .05) >= 4.5);
  f.card.hass = {...f.hass, states:{...f.hass.states, [climateEntity]:reportedClimate('cool')}};
  assert.equal(sheet.style.background, 'var(--color-blue)');
  assert.equal(f.animations.length, 2);
  f.back.onclick();
  f.finishReturn();
  assert.deepEqual(sheet.style, authored);
  assert.equal(sheet.dataset.climateSurface, undefined);

  f.tapMode();
  assert.equal(f.title.textContent, 'Mode');
  assert.match(f.animations.at(-1).frames[0].clipPath, /^inset\(/);
  assert.deepEqual(sheet.style, authored);
  assert.equal(sheet.dataset.climateSurface, undefined);
  f.back.onclick();
  assert.deepEqual(f.calls, []);
});

function timerPickerFixture(t, {
  reducedMotion = false, action = 'on', wrapped = false, managed = false, detail = true,
  thermostatOff = false, sheetHeight = 344, expandedHeight = sheetHeight,
} = {}) {
  const animations = [], observers = [], calls = [];
  const document = {createElement: tag => tag === 'section' ? view : heading};
  function node(localName, properties = {}) {
    const attrs = new Map();
    return Object.assign({
      localName, isConnected: true, style: {}, dataset: {},
      getAttribute: name => attrs.get(name) ?? null,
      getAttributeNames: () => [...attrs.keys()],
      hasAttribute: name => attrs.has(name),
      setAttribute: (name, value) => attrs.set(name, value),
      removeAttribute: name => attrs.delete(name),
      focus(options) { this.focusOptions = options; document.activeElement = this; },
      animate(frames, timing) {
        let finish;
        const finished = new Promise(resolve => { finish = resolve; });
        const motion = {target: this, frames, timing, finished, finish, cancel() { this.cancelled = true; }};
        animations.push(motion);
        return motion;
      },
    }, properties);
  }
  const wheel = length => node('div', {
    children: Array.from({length}, () => node('span', {getBoundingClientRect: () => ({height:48})})),
    scrollTop: 0,
  });
  const hours = wheel(121), minutes = wheel(60), confirm = node('button');
  const labels = node('div'), wheels = node('div');
  const form = node('div', {
    children:[labels, wheels, confirm],
    querySelector: selector => selector === '.duration-wheels' ? wheels : null,
    paint: {opacity:'.25', translate:'-12px 8px'},
    getBoundingClientRect() {
      const {left, top} = view.getBoundingClientRect();
      const [x, y] = this.paint.translate.split(' ').map(parseFloat);
      return {left:left + 16 + x - view.scrollLeft, top:top + (parseFloat(view.style.paddingTop) || 0) + y - view.scrollTop};
    },
  });
  const clipped = 'path("M 12 0 H 240 L 168 144 H 12 Z")';
  const neutral = 'rgb(255, 255, 255)';
  let headerHeight = 64;
  let currentHeight = sheetHeight;
  let currentWidth = 304;
  const view = node('section', {
    classList: {contains: name => name === 'climate-duration-sheet', add() {}},
    scrollLeft:0, scrollTop:0,
    firstElementChild: form, paint: {clipPath:clipped, backgroundColor:thermostatOff ? neutral : 'rgb(220, 100, 30)'},
    querySelector: selector => ({'[data-wheel="hours"]':hours, '[data-wheel="minutes"]':minutes, '.duration-confirm':confirm})[selector],
    getBoundingClientRect() {
      const top = 480 - currentHeight + headerHeight + (parseFloat(this.style.marginTop) || 0);
      return {left:8, top, width:currentWidth, height:480 - top};
    },
    remove() { sheet.picker = this.parentNode = null; currentHeight = sheetHeight; },
  });
  const back = node('button'), title = node('h2'), close = node('button');
  const heading = node('div', {querySelector: selector => selector === 'h2' ? title : back, remove() { this.removed = true; header.height = 64; }});
  const header = node('header', {
    style:{translate:''},
    height:64, paint:{translate:'0px 0px'},
    querySelectorAll: () => [back, title, close],
    prepend() {
      if (wrapped) {
        this.expandedAtReflow = trigger().getAttribute('aria-expanded');
        this.height = 112;
      }
    },
    getBoundingClientRect() {
      const [x, y] = this.paint.translate.split(' ').map(parseFloat);
      return {left:8 + x, top:480 - layoutHeight() + y, height:layoutHeader()};
    },
  });
  function positionChild(child, parent, offset, height = () => 48, width = () => 48) {
    child.paint = {translate:'0px 0px'};
    child.getBoundingClientRect = () => {
      const {left, top} = parent.getBoundingClientRect();
      const [x, y] = (child.style.translate || child.paint.translate).split(' ').map(parseFloat);
      const [dx, dy] = offset();
      return {left:left + dx + x, top:top + dy + y, height:height(), width:width()};
    };
  }
  positionChild(back, header, () => [16, (layoutHeader() - 48) / 2]);
  positionChild(close, header, () => [currentWidth - 64, (layoutHeader() - 48) / 2]);
  positionChild(title, header, () => [76, 8]);
  const labelWrap = () => headerHeight > 112 ? 20 : 0;
  const centered = () => Math.max(0, (currentHeight - headerHeight - 190 - labelWrap()) / 2);
  positionChild(labels, form, () => [0, centered()], () => 16 + labelWrap());
  positionChild(wheels, form, () => [0, centered() + 26 + labelWrap()], () => 106);
  positionChild(confirm, form, () => [0, centered() + 142 + labelWrap()]);
  const wheelWidth = () => (currentWidth - 32) / 2;
  wheels.children = [hours, minutes];
  for (const [column, wheel] of wheels.children.entries()) {
    positionChild(wheel, wheels, () => [column * wheelWidth(), 0], () => 106, wheelWidth);
    wheel.children.forEach((row, value) => {
      positionChild(row, wheel, () => [0, 29 + value * 48 - wheel.scrollTop], () => 48, wheelWidth);
    });
  }
  const measuring = () => sheet.hasAttribute('data-climate-return-measure');
  const layoutHeight = () => measuring() ? sheetHeight : currentHeight;
  const layoutHeader = () => measuring() ? 64 : header.height;
  const scroll = Object.assign(new EventTarget(), {
    inert:false, scrollTop:wrapped ? 106 : 0, scrollLeft:0, clientTop:0, clientLeft:0,
    getBoundingClientRect: () => ({left:8, top:480 - layoutHeight() + layoutHeader()}),
  });
  Object.defineProperties(scroll, {
    clientWidth:{get:() => currentWidth},
    clientHeight:{get:() => layoutHeight() - layoutHeader()},
  });
  const sheet = Object.assign(new EventTarget(), node('section', {
    classList: {contains: name => name === 'marao-popup-sheet'},
    paint: {transform:'none', clipPath:'inset(40px 0 0 round 36px)', backgroundColor:'rgb(220, 100, 30)', color:'rgb(20, 20, 20)'},
    getBoundingClientRect: () => ({top:480 - layoutHeight(), height:layoutHeight()}),
    append(picker) { picker.inert = false; back.disabled = false; currentHeight = expandedHeight; this.picker = picker; picker.parentNode = this; },
    querySelector: selector => ({'.marao-popup-head':header, '.marao-popup-scroll':scroll, ':scope > .climate-duration-sheet':sheet.picker, '.marao-popup-close':close})[selector],
  }));
  const overlay = node('div', {
    style: {setProperty(name, value) { if (name === '--marao-popup-header-height') headerHeight = parseFloat(value); }}, paint: {opacity:'1'},
    querySelector: selector => selector === '.marao-popup-sheet' ? sheet : sheet.querySelector(selector),
    remove() { this.removed = true; },
  });
  sheet.parentElement = overlay;
  const previous = {window:globalThis.window, document:globalThis.document, getComputedStyle:globalThis.getComputedStyle, ResizeObserver:globalThis.ResizeObserver};
  t.after(() => Object.assign(globalThis, previous));
  Object.assign(globalThis, {
    document, window:{matchMedia: () => ({matches:reducedMotion}), location:{pathname:'/marao-dashboard'}},
    getComputedStyle: element => element.paint,
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; }
      observe() { if (!observers.includes(this)) observers.push(this); }
      unobserve() {}
      disconnect() { this.disconnected = true; }
    },
  });
  const helper = `timer.room_${action}`;
  const hass = {
    language:wrapped ? 'pt' : 'en',
    states:{[climateEntity]:reportedClimate(thermostatOff ? 'off' : 'heat'), 'timer.room_on':{state:'idle'}, 'timer.room_off':{state:'idle'}},
    callService: async (...args) => { calls.push(args.slice(0, 3)); },
  };
  const card = climateCard(t, hass, {enable_timers:true, on_timer_entity:'timer.room_on', off_timer_entity:'timer.room_off'});
  card.climateDetail = detail;
  if (managed) {
    card.climateTimerSheet = sheet;
    sheet.style = {background:'var(--ha-card-background)', color:'var(--primary-text-color)'};
  }
  const root = card.shadowRoot;
  const selector = `[data-climate-timer="${action}"]`;
  const buttons = new Map();
  let markup;
  Object.defineProperty(root, 'innerHTML', {
    get: () => markup,
    set(html) {
      markup = html;
      for (const button of buttons.values()) button.isConnected = false;
      buttons.clear();
      for (const [htmlButton, timer, source] of html.matchAll(/<button [^>]*data-climate-timer="(on|off)" data-picker-source="([^"]*)"[^>]*>/g)) {
        const left = 24 + buttons.size * 92;
        const button = node('button', {
          dataset:{climateTimer:timer, pickerSource:source, timerCommand:htmlButton.includes('data-timer-command="cancel"') ? 'cancel' : 'start'},
          disabled:htmlButton.includes(' disabled'),
          getRootNode: () => root,
          getBoundingClientRect() {
            const top = Math.max(254, 496 - sheetHeight) + layoutHeader() - scroll.scrollTop + (this.layoutOffset ?? 0);
            return {left, right:left + 86, top, bottom:top + 48, width:86, height:48};
          },
          paint: {borderTopLeftRadius:'999px', backgroundColor:thermostatOff ? neutral : 'rgb(230, 120, 45)'},
        });
        button.setAttribute('data-climate-timer', timer);
        if (htmlButton.includes('aria-haspopup')) button.setAttribute('aria-haspopup', 'dialog');
        buttons.set(`[data-climate-timer="${timer}"]`, button);
      }
      if (managed && html.includes('data-climate-mode-open')) {
        const modeView = node('section', {
          classList:{contains:() => false, add() {}}, querySelectorAll:() => [],
          getBoundingClientRect:() => ({left:8, top:200, right:312, bottom:480}),
          remove:view.remove,
        });
        modeView.setAttribute('aria-label', 'Mode');
        const mode = node('button', {
          dataset:{pickerSource:'mode'}, getRootNode:() => root, paint:{borderTopLeftRadius:'16px'},
          getBoundingClientRect:() => ({left:24, top:260, right:200, bottom:308}),
          parentElement:{querySelector:() => ({content:{firstElementChild:{cloneNode:() => modeView}}})},
        });
        mode.setAttribute('aria-haspopup', 'dialog');
        buttons.set('[data-climate-mode-open]', mode);
      }
    },
  });
  root.querySelector = query => buttons.get(query) ?? null;
  root.querySelectorAll = query => ['[data-climate-mode-open], [data-climate-timer]', 'button'].includes(query) ? [...buttons.values()] : [];
  card._render();
  const popup = new MaraoPopupCard();
  popup._open = true;
  popup._overlay = overlay;
  const trigger = () => buttons.get(selector);
  const tap = (button = trigger()) => button.onclick({stopPropagation() {}, composedPath: () => [button, sheet]});
  const tapMode = () => tap(buttons.get('[data-climate-mode-open]'));
  function resize(height, headingHeight = header.height, width = currentWidth) {
    currentHeight = height;
    currentWidth = width;
    header.height = headerHeight = headingHeight;
    observers[0].callback();
  }
  function finishReturn() {
    const motion = animations.filter(animation => animation.target === view).at(-1);
    motion?.onfinish?.();
  }
  return {tap, tapMode, finishReturn, card, hass, helper, popup, overlay, sheet, header, heading, scroll, view, hours, minutes, confirm, title, back, close, document, animations, observers, calls, clipped, trigger, resize};
}

test('a short managed Climate sheet caps the picker height and keeps the body scrollable', t => {
  const f = timerPickerFixture(t, {managed:true, sheetHeight:200});
  assert.match(source, /--marao-popup-max-height:min\(\$\{esc\(this\._config\.max_height\)\}, 100%\);max-height:var\(--marao-popup-max-height\)/);
  assert.match(climatePickerStyles, /min-block-size:min\(var\(--marao-popup-max-height\),calc\(var\(--marao-popup-header-height\) \+ max\(260px,16\.5rem\)\)\)/);
  assert.match(climatePickerStyles, /\.climate-duration-sheet\{[^}]*overflow:auto;/);
  f.tap();
  const bodyHeight = 200 - f.header.height;
  assert.equal(f.view.getBoundingClientRect().height, bodyHeight);
  const [clip] = f.animations;
  assert.ok(clip.frames.at(-1).clipPath.includes(` ${bodyHeight} H 0 C `));
  assert.equal(f.document.activeElement, f.hours);
  assert.equal(f.confirm.disabled, false);
  f.back.onclick();
  f.finishReturn();
  assert.equal(f.document.activeElement, f.trigger());
});


test('Climate timer entrance unfolds a growing sheet and retargets a reflow without jumping', t => {
  const f = timerPickerFixture(t, {managed:true, sheetHeight:240, expandedHeight:344});
  f.tap();
  const [clip, content, shell, heading] = f.animations;
  assert.equal(shell.frames[0].clipPath, 'inset(104px 0 0 round 36px)');
  assert.equal(heading.frames[0].translate, '0px 104px');
  f.header.paint.translate = '0px 40px';
  clip.currentTime = 100;
  f.resize(364);
  assert.ok([clip, content, shell, heading].every(motion => motion.cancelled));
  const [nextClip, nextContent, nextShell, nextHeading] = f.animations.slice(4);
  assert.equal(nextClip.timing.duration, 200);
  assert.match(nextClip.frames[0].clipPath, /^path\(/);
  assert.notEqual(nextClip.frames[0].clipPath, nextClip.frames[1].clipPath);
  assert.deepEqual(nextContent.frames[0], {opacity:'.25', translate:'-12px 28px'});
  assert.equal(nextShell.frames[0].clipPath, 'inset(60px 0 0 round 36px)');
  assert.equal(nextHeading.frames[0].translate, '0px 60px');
  assert.equal(f.document.activeElement, f.hours);
  assert.deepEqual(f.calls, []);
  f.back.onclick();
  const returnShell = f.animations.findLast(motion => motion.target === f.sheet);
  const returnHeading = f.animations.findLast(motion => motion.target === f.header);
  assert.deepEqual(returnShell.frames.map(frame => frame.clipPath), [
    'inset(40px 0 0 round 36px)', 'inset(124px 0 0 round 36px)',
  ]);
  assert.deepEqual(returnHeading.frames.map(frame => frame.translate), ['0px 40px', '0px 124px']);
  f.finishReturn();
  assert.ok(f.animations.every(motion => motion.cancelled));
  assert.equal(f.sheet.style.clipPath || '', '');
  assert.equal(f.header.style.translate, '');
  assert.equal(f.scroll.inert, false);
});

test('a narrower Climate picker keeps both selected values in place when its title wraps mid-entrance', t => {
  const f = timerPickerFixture(t, {managed:true, wrapped:true, action:'off'});
  f.tap();
  assert.equal(f.title.textContent, 'Temporizador para desligar');
  assert.equal(f.animations.length, 2, 'the sheet did not grow on opening');
  const [clip, content] = f.animations;
  const previousPaint = f.view.getBoundingClientRect();
  const controls = [f.back, f.close, f.confirm];
  const positions = () => controls.map(control => control.getBoundingClientRect());
  const selectedCenters = () => [f.hours, f.minutes].map(wheel => {
    const {left, top, width, height} = wheel.children[Number(wheel.getAttribute('aria-valuenow'))].getBoundingClientRect();
    return [left + width / 2, top + height / 2];
  });
  const before = positions();
  const beforeValues = selectedCenters();
  clip.currentTime = 120;
  f.resize(364, 160, 272);
  assert.ok(clip.cancelled && content.cancelled);
  const [nextClip, nextContent, shell, heading, ...controlMotions] = f.animations.slice(2);
  assert.equal(nextClip.timing.duration, 180);
  const paint = f.view.getBoundingClientRect();
  assert.equal(paint.top, previousPaint.top, 'the moving outline still fits above the resized body');
  assert.equal(nextClip.frames[0].clipPath, f.clipped);
  assert.deepEqual(nextContent.frames[0], {opacity:'.25', translate:'-12px -20px'});
  assert.equal(shell.frames[0].clipPath, 'inset(20px 0 0 round 36px)');
  assert.equal(heading.frames[0].translate, '0px 20px');
  for (const motion of [nextContent, heading, ...controlMotions]) {
    motion.target.paint.translate = motion.frames[0].translate;
  }
  assert.deepEqual(positions(), before, 'Back, Close and Start retain their painted positions');
  assert.deepEqual(selectedCenters(), beforeValues, 'both selected digits retain their painted centers');
  const bodyTop = 480 - 364 + 160;
  assert.ok(nextClip.frames.at(-1).clipPath.startsWith(`path("M 0 ${bodyTop - paint.top} H 272 `));
  assert.equal(nextClip.timing.fill, 'both');
  nextClip.onfinish();
  assert.ok(controlMotions.every(motion => motion.cancelled));
  assert.equal(f.view.getBoundingClientRect().top, bodyTop);
  assert.equal(f.view.style.paddingTop, '');
  assert.equal(f.observers[0].disconnected, true);
  assert.equal(f.document.activeElement, f.hours);
  assert.equal(f.minutes.scrollTop, 30 * 48);
  f.back.onclick();
  f.finishReturn();
  assert.equal(f.document.activeElement, f.trigger());
  assert.equal(f.scroll.inert, false);
  assert.deepEqual(f.calls, []);
});

test('saved timer settings remain inactive on a thermostat without existing detail eligibility', async t => {
  const f = timerPickerFixture(t, {detail:false});
  const markup = f.card.shadowRoot.innerHTML.split('</style>')[1];
  assert.doesNotMatch(markup, /data-climate-timer="/);
  await f.card._requestClimateTimer('on', 'start', 30);
  f.card.hass = {...f.hass, states:{...f.hass.states, [f.helper]:{state:'active'}}};
  await f.card._requestClimateTimer('on', 'cancel');
  assert.deepEqual(f.calls, []);
});

for (const [action, left] of [['on', 24], ['off', 116]]) {
  test(`Climate ${action} timer outlines its neutral button on the first frame`, t => {
    const f = timerPickerFixture(t, {action, thermostatOff:true});
    const trigger = f.trigger();
    const origin = trigger.getBoundingClientRect();
    const surface = getComputedStyle(f.view).backgroundColor;
    assert.equal(getComputedStyle(trigger).backgroundColor, surface);
    assert.equal(origin.left, left);
    f.tap();
    assert.equal(f.header.height, 64);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    const [clip, content] = f.animations;
    const [first, unfolding] = clip.frames;
    assert.equal(first.backgroundColor, `color-mix(in srgb,${surface} 70%,currentColor)`);
    assert.equal(unfolding.backgroundColor, `color-mix(in srgb,${surface} 90%,currentColor)`);
    assert.equal(content.frames[0].opacity, 0);
    const paint = f.view.getBoundingClientRect();
    const x = origin.left - paint.left, y = origin.top - paint.top;
    assert.ok(first.clipPath.startsWith(`path("M ${x + 24} ${y} H ${x + 62} C `));
    assert.ok(first.clipPath.includes(` ${x + 62} ${y + 48} H ${x + 24} `));
    f.back.onclick();
    assert.deepEqual(f.calls, []);
  });

  test(`Climate ${action} timer lifts from its rounded origin when the Portuguese heading wraps`, t => {
    const f = timerPickerFixture(t, {action, wrapped:true});
    const origin = f.trigger().getBoundingClientRect();
    assert.equal(origin.left, left);
    f.tap();
    assert.equal(f.header.expandedAtReflow, 'true', 'the source is concealed before the title changes height');
    assert.equal(f.trigger().getBoundingClientRect().top, origin.top + 48, 'the wrapped title moves the underlying layout');
    assert.equal(f.trigger().getAttribute('aria-expanded'), 'true');
    assert.match(f.card.shadowRoot.innerHTML, /\.climate-timers button\[aria-expanded="true"\]\s*\{visibility:hidden;/);
    assert.equal(f.title.textContent, action === 'on' ? 'Temporizador para ligar' : 'Temporizador para desligar');
    const [clip] = f.animations;
    const paint = f.view.getBoundingClientRect();
    const bodyTop = paint.top + parseFloat(f.view.style.paddingTop);
    assert.equal(bodyTop, 248);
    const x = origin.left - paint.left, y = origin.top - paint.top;
    assert.ok(y >= 0 && y + 48 <= paint.height, 'the entire pill fits inside the painted area');
    const path = clip.frames[0].clipPath;
    assert.ok(path.startsWith(`path("M ${x + 24} ${y} H ${x + 62} C `));
    assert.ok(path.includes(` ${x + 86} ${y + 24} C `));
    assert.ok(path.includes(` ${x + 62} ${y + 48} H ${x + 24} `));
    assert.ok(path.includes(` ${x} ${y + 24} C `));
    const [lifted, settling] = clip.frames.slice(1, 3).map(frame =>
      paint.top + Number(frame.clipPath.match(/^path\("M \S+ (\S+) H /)[1]));
    assert.ok(lifted >= paint.top && lifted < origin.top, 'the upper edge lifts visibly above the tapped button');
    assert.ok(lifted < settling && settling < bodyTop, 'the edge settles down beneath the taller title');
    assert.ok(clip.frames.at(-1).clipPath.startsWith(`path("M 0 ${bodyTop - paint.top} H 304 `));
    clip.onfinish();
    assert.equal(f.view.getBoundingClientRect().top, bodyTop);
    assert.equal(f.view.style.paddingTop, '');
    assert.equal(f.minutes.scrollTop, 30 * 48);
    f.back.onclick();
    const returned = f.animations.findLast(motion => motion.target === f.view);
    const returnTop = f.view.getBoundingClientRect().top;
    const landingY = Number(returned.frames.at(-1).clipPath.match(/^path\("M \S+ (\S+) H /)[1]);
    assert.equal(returnTop + landingY, origin.top);
    f.finishReturn();
    assert.equal(f.trigger().getAttribute('aria-expanded'), 'false');
    assert.equal(f.document.activeElement, f.trigger());
    assert.equal(f.scroll.inert, false);
    assert.deepEqual(f.calls, []);
  });
}

test('Escape interrupts the tapered entrance and discards the draft', t => {
  const f = timerPickerFixture(t);
  f.tap();
  const [clip] = f.animations;
  const [upper, lower] = [...clip.frames[1].clipPath.matchAll(/([\d.]+) [\d.]+ H ([\d.]+)/g)]
    .map(([, from, to]) => Math.abs(Number(to) - Number(from)));
  assert.ok(upper > 2 * lower, 'the top widens while the lower edge stays near the trigger');
  f.minutes.onkeydown({key:'ArrowUp', preventDefault() {}});
  const escape = Object.assign(new Event('keydown', {cancelable:true}), {key:'Escape'});
  f.sheet.dispatchEvent(escape);
  assert.ok(escape.defaultPrevented);
  assert.ok(f.animations.slice(0, 2).every(motion => motion.cancelled));
  const contraction = f.animations.findLast(motion => motion.target === f.view);
  assert.equal(contraction.frames[0].clipPath, f.clipped);
  assert.equal(f.sheet.picker, f.view);
  assert.equal(f.scroll.inert, true);
  assert.equal(f.document.activeElement, f.close);
  f.sheet.dispatchEvent(Object.assign(new Event('keydown', {cancelable:true}), {key:'Escape'}));
  assert.equal(f.animations.findLast(motion => motion.target === f.view), contraction);
  f.finishReturn();
  assert.ok(f.animations.every(motion => motion.cancelled));
  assert.equal(f.document.activeElement, f.trigger());
  assert.equal(f.scroll.inert, false);
  assert.equal(f.sheet.picker, null);
  assert.deepEqual(f.calls, []);
});

test('Climate timer return targets the latest button and Start dispatches while closing', t => {
  const f = timerPickerFixture(t, {action:'off'});
  f.tap();
  f.animations[0].onfinish();
  f.confirm.onclick();
  f.confirm.onclick();
  assert.deepEqual(f.calls, [['timer','start',{entity_id:f.helper,duration:1800}]]);
  assert.equal(f.sheet.picker, f.view);
  assert.equal(f.scroll.inert, true);
  const clip = () => f.animations.findLast(motion => motion.target === f.view);
  const initialReturn = clip();
  assert.equal(initialReturn.frames.length, 4);
  f.scroll.scrollTop = 12;
  f.scroll.dispatchEvent(new Event('scroll'));
  assert.ok(initialReturn.cancelled);
  const trigger = f.trigger().getBoundingClientRect();
  const picker = f.view.getBoundingClientRect();
  assert.ok(clip().frames.at(-1).clipPath.startsWith(`path("M ${trigger.left - picker.left + 24} ${trigger.top - picker.top} H `));
  f.card.hass = {...f.hass, states:{...f.hass.states, [f.helper]:{state:'active'}}};
  assert.equal(f.sheet.picker, f.view);
  const previousLanding = clip();
  f.trigger().layoutOffset = 8;
  previousLanding.currentTime = previousLanding.timing.duration;
  f.finishReturn();
  assert.ok(previousLanding.cancelled);
  assert.equal(clip().timing.duration, 1);
  const landed = f.trigger().getBoundingClientRect();
  assert.match(clip().frames.at(-1).clipPath, new RegExp(`^path\\("M \\S+ ${landed.top - f.view.getBoundingClientRect().top} H `));
  assert.equal(f.sheet.picker, f.view);
  f.finishReturn();
  assert.equal(f.scroll.inert, false);
  assert.equal(f.sheet.picker, null);
  assert.equal(f.document.activeElement, f.close);
});

test('Climate timer return keeps its neutral outline and falls back to Close when scrolled out', t => {
  const f = timerPickerFixture(t, {thermostatOff:true});
  f.tap();
  const entrance = f.animations[0];
  entrance.onfinish();
  f.back.onclick();
  const contraction = f.animations.findLast(motion => motion.target === f.view);
  assert.equal(contraction.frames.at(-1).backgroundColor, entrance.frames[0].backgroundColor);
  f.scroll.scrollTop = 300;
  f.scroll.dispatchEvent(new Event('scroll'));
  assert.ok(contraction.cancelled);
  assert.equal(f.sheet.picker, null);
  assert.equal(f.scroll.inert, false);
  assert.equal(f.document.activeElement, f.close);
});

test('Climate timer loss and full popup dismissal cancel a pending return', t => {
  const f = timerPickerFixture(t);
  f.tap();
  f.back.onclick();
  const firstReturn = f.animations.findLast(motion => motion.target === f.view);
  f.card.hass = {...f.hass, states:{...f.hass.states, [f.helper]:{state:'unavailable'}}};
  assert.ok(firstReturn.cancelled);
  assert.equal(f.sheet.picker, null);
  assert.equal(f.scroll.inert, false);
  assert.equal(f.document.activeElement, f.close);

  f.card.hass = f.hass;
  f.tap();
  f.back.onclick();
  const secondReturn = f.animations.findLast(motion => motion.target === f.view);
  f.popup._dismiss(false);
  assert.ok(secondReturn.cancelled);
  f.popup._close(false);
  assert.equal(f.sheet.picker, null);
  assert.equal(f.overlay.removed, true);
  assert.deepEqual(f.calls, []);
});

test('Climate timer Reduced Motion opens at final size and only a positive duration starts the selected helper', t => {
  const f = timerPickerFixture(t, {reducedMotion:true, action:'off'});
  f.tap();
  assert.equal(f.sheet.picker, f.view);
  assert.equal(f.title.textContent, 'Off timer');
  assert.deepEqual(f.animations, []);
  assert.deepEqual(f.calls, []);
  assert.equal(f.document.activeElement, f.hours);
  assert.deepEqual(f.hours.focusOptions, {preventScroll:true});
  f.minutes.onkeydown({key:'Home', preventDefault() {}});
  assert.equal(f.confirm.disabled, true);
  f.confirm.onclick();
  assert.deepEqual(f.calls, []);
  f.minutes.onkeydown({key:'ArrowUp', preventDefault() {}});
  assert.equal(f.confirm.disabled, false);
  f.confirm.onclick();
  f.confirm.onclick();
  assert.deepEqual(f.calls, [['timer','start',{entity_id:f.helper,duration:60}]]);
  assert.equal(f.sheet.picker, null);
});

test('Climate timer state updates keep the draft, while trigger invalidation cancels the entrance', t => {
  const f = timerPickerFixture(t);
  f.tap();
  f.minutes.onkeydown({key:'ArrowUp', preventDefault() {}});
  const liveTrigger = f.trigger();
  f.card.hass = {...f.hass, states:{...f.hass.states, [climateEntity]:reportedClimate('heat', {current_temperature:20.5})}};
  assert.notEqual(f.trigger(), liveTrigger);
  assert.equal(f.trigger().getAttribute('aria-expanded'), 'true');
  assert.equal(f.sheet.picker, f.view);
  assert.equal(f.minutes.getAttribute('aria-valuenow'), '31');
  assert.equal(f.minutes.scrollTop, 31 * 48);
  assert.equal(f.document.activeElement, f.hours);
  assert.equal(f.animations.length, 2);
  assert.ok(f.animations.every(motion => !motion.cancelled));
  f.card.hass = {...f.hass, states:{...f.hass.states, [f.helper]:{state:'paused', attributes:{remaining:'0:29:00'}}}};
  assert.ok(f.animations.every(motion => motion.cancelled));
  assert.equal(f.observers[0].disconnected, true);
  assert.equal(f.sheet.picker, null);
  assert.equal(f.scroll.inert, false);
  assert.equal(f.document.activeElement, f.trigger());
  assert.deepEqual(f.calls, []);
  f.tap();
  assert.deepEqual(f.calls, [['timer','cancel',{entity_id:f.helper}]]);
  assert.equal(f.sheet.picker, null);
  assert.equal(f.animations.length, 2);
});

test('Closing the thermostat mid-entrance freezes the timer picker and blocks confirmation until removal', async t => {
  const f = timerPickerFixture(t);
  f.tap();
  f.popup._dismiss(false);
  assert.equal(f.view.inert, true);
  assert.equal(f.scroll.inert, true);
  assert.equal(f.document.activeElement, f.close);
  const [clip, content, sheetExit, overlayExit] = f.animations;
  assert.ok(clip.cancelled && content.cancelled);
  assert.equal(f.view.style.clipPath, f.clipped);
  assert.equal(f.view.firstElementChild.style.opacity, '.25');
  assert.equal(f.view.firstElementChild.style.translate, '-12px 8px');
  assert.equal(f.observers[0].disconnected, true);
  assert.ok(sheetExit.frames.every(frame => frame.height === '344px' && frame.backgroundColor === f.sheet.paint.backgroundColor));
  f.confirm.onclick();
  f.back.onclick();
  assert.deepEqual(f.calls, []);
  assert.equal(f.sheet.picker, f.view);
  f.card.disconnectedCallback();
  assert.equal(f.sheet.picker, f.view);
  sheetExit.finish(); overlayExit.finish();
  await Promise.allSettled([sheetExit.finished, overlayExit.finished]);
  assert.equal(f.sheet.picker, null);
  assert.equal(f.overlay.removed, true);
  assert.equal(f.popup._open, false);
});

test('removing the Climate owner keeps the frozen picker until the popup exit is cancelled', t => {
  const f = timerPickerFixture(t, {managed:true});
  f.tap();
  f.animations[0].currentTime = 120;
  f.resize(364, 112);
  const closeMotion = f.animations.find(motion => motion.target === f.close);
  f.close.paint.translate = closeMotion.frames[0].translate;
  f.popup._dismiss(false);
  f.card.disconnectedCallback();
  assert.equal(f.sheet.picker, f.view);
  assert.equal(f.heading.removed, undefined);
  assert.equal(f.sheet.dataset.climateSurface, 'managed');
  assert.equal(f.view.style.clipPath, f.clipped);
  assert.equal(f.view.inert, true);
  assert.equal(f.scroll.inert, true);
  assert.equal(f.document.activeElement, f.close);
  assert.equal(f.close.style.translate, closeMotion.frames[0].translate);
  assert.ok(closeMotion.cancelled);
  f.popup._openSheet();
  assert.equal(f.sheet.picker, null);
  assert.equal(f.heading.removed, true);
  assert.equal(f.sheet.dataset.climateSurface, undefined);
  assert.equal(f.sheet.style.background, 'var(--ha-card-background)');
  assert.equal(f.view.style.clipPath, '');
  assert.equal(f.close.style.translate, '');
  assert.equal(f.scroll.inert, false);
  assert.equal(f.popup._open, true);
  assert.ok(f.animations.every(motion => motion.cancelled));
  assert.deepEqual(f.calls, []);
});

test('humidity follows only the selected sensor and retains usable thermostat controls',t=>{
  const hass={callService:async()=>{},states:{[climateEntity]:reportedClimate(),'sensor.humidity':{state:'48.5'}}};
  const card=climateCard(t,hass,{humidity_entity:'sensor.humidity'});
  assert.doesNotThrow(()=>climateCard(t,hass,null));
  const html=()=>card.shadowRoot.innerHTML.split('</style>')[1];
  assert.match(html(),/climate-humidity[^>]*>48.5%/);
  const previous=card.shadowRoot.innerHTML;card.hass={...hass,states:{...hass.states,'sensor.unrelated':{state:'1'}}};assert.equal(card.shadowRoot.innerHTML,previous);
  for(const state of ['62','unknown','unavailable','101','-1','','bad']) {
    card.hass={...hass,states:{...hass.states,'sensor.humidity':{state}}};
    assert.match(html(),new RegExp(`climate-humidity[^>]*>${state==='62'?'62%':'—'}<`));
    assert.doesNotMatch(html(),/data-number-step="increase"[^>]* disabled/);
  }
  card.climateDetail=true;card.hass={...hass,language:'pt'};assert.match(html(),/climate-detail/);assert.match(html(),/climate-humidity[^>]*>48,5/);assert.match(html(),/Modo -/);
  card.setConfig({template:'md_climate_card',entity:climateEntity,variables:{}});assert.doesNotMatch(html(),/climate-humidity/);
});

test("light state palette colors share a dark foreground across card families", () => {
  for (const [kind, state, color] of [
    ["md_cover_card", "open", "blue"],
    ["md_light_card", "on", "gold"],
    ["md_fan_card", "on", "teal,var(--color-blue)"],
    ["md_climate_card", "cool", "blue"],
    ["md_battery_card", "50", "yellow"],
    ["md_access_card", "opening", "orange"],
    ["md_climate_card", "auto", "gold"],
  ]) {
    const appearance = stateAppearance(kind, state, {}, {});
    assert.equal(appearance.background, `var(--color-${color})`, `${kind}: preserve palette hue`);
    assert.equal(appearance.text, "var(--color-black)", kind);
    assert.equal(appearance.icon, appearance.text, kind);
    assert.equal(appearance.iconBackground, "var(--active-overlay-color)", kind);
  }
  for (const color of ["blue", "yellow", "orange", "gold", "peach", "teal", "lilac"]) {
    const active_color = `var(--color-${color}, #abcdef)`;
    const appearance = stateAppearance("md_wallbox_current_card", "16", { variables: { active_color } }, {});
    assert.equal(appearance.background, active_color);
    assert.equal(appearance.text, "var(--color-black)", "the Wallbox default does not override its light palette");
  }
  for (const [kind, state] of [["md_access_card", "locked"], ["md_switch_card", "on"]]) {
    assert.equal(stateAppearance(kind, state, {}, {}).text, "var(--active-text-color)", `${kind}: green keeps white text`);
  }
  const current = stateAppearance("md_wallbox_current_card", "16", {}, {});
  assert.equal(current.text, "var(--primary-text-color)");
  assert.equal(current.background, "var(--ha-card-background,var(--card-background-color))");
  for (const [kind, state] of [["md_sensor_card", "on"], ["md_room_card", "on"]]) {
    const appearance = stateAppearance(kind, state, {}, {});
    assert.equal(appearance.text, "var(--text-primary-color,var(--active-text-color))");
    assert.equal(appearance.icon, appearance.text);
  }
});

test('lock and cover access actions use the same action palette across reported states', () => {
  for (const kind of ['md_access_action_card', 'md_access_hold_action_card', 'md_access_slide_action_card']) {
    for (const color of ['var(--color-red)', 'var(--color-green)']) {
      const lock = { entity: 'lock.fixture', variables: { action_color: color } };
      const cover = { entity: 'cover.fixture', variables: { action_color: color } };
      for (const [lockState, coverState] of [['locked', 'closed'], ['unlocked', 'open']]) {
        assert.deepEqual(stateAppearance(kind, lockState, lock, {}), stateAppearance(kind, coverState, cover, {}));
        assert.equal(stateAppearance(kind, lockState, lock, {}).background, color);
      }
      for (const state of ['unknown', 'unavailable']) assert.deepEqual(stateAppearance(kind, state, lock, {}), { unavailable: true });
    }
  }
});

test("number buttons use the entity step and limits", () => {
  const attributes = { min: 0, max: 10, step: 0.5 };
  assert.equal(numberStepValue(4, attributes, 1), 4.5);
  assert.equal(numberStepValue(4, attributes, -1), 3.5);
  assert.equal(numberStepValue(10, attributes, 1), 10);
  assert.equal(numberStepValue(0, attributes, -1), 0);
});

test("climate temperature buttons use the entity step", () => {
  const attributes = { temperature: 21, target_temp_step: 0.5 };
  assert.deepEqual(climateTemperatureChange(attributes, "heat", 1), { temperature: 21.5 });
  assert.deepEqual(climateTemperatureChange(attributes, "heat", -1), { temperature: 20.5 });
});

test("heat/cool temperature buttons move both targets", () => {
  const attributes = { target_temp_low: 19, target_temp_high: 24, target_temp_step: 1 };
  assert.deepEqual(climateTemperatureChange(attributes, "heat_cool", 1), {
    target_temp_low: 20,
    target_temp_high: 25,
  });
});

test("heat/cool limits preserve the target range", () => {
  const attributes = { target_temp_low: 25, target_temp_high: 30, target_temp_step: 1, min_temp: 10, max_temp: 30 };
  assert.deepEqual(climateTemperatureChange(attributes, "heat_cool", 1), {
    target_temp_low: 25,
    target_temp_high: 30,
  });
});

test("number controls and slider hit areas expose at least 48px touch targets", () => {
  assert.match(source, /\.number-stepper button \{[^}]*width:48px; height:48px/);
  assert.match(source, /\.climate-stepper button \{ width:52px; height:48px; \}/);
  assert.match(sliderStyles, /input\[type=range\] \{[^}]*min-height:48px; height:48px/);
});

test("new card control text has English and Portuguese translations", () => {
  for (const key of [
    "common.loading",
    "actions.failed",
    "actions.for_target",
    "controls.increase",
    "controls.decrease",
    "climate.current_temperature",
    "climate.set_mode",
    "climate.updating",
    "climate.not_confirmed",
    "access.hold_to_activate",
    "popup.close",
  ]) {
    assert.equal(dashboardSource.match(new RegExp(`^\\s+"${key.replace(".", "\\.")}"\\s*:`, "gm"))?.length, 2, key);
  }
  assert.doesNotMatch(source, /°C|ºC/);
  assert.equal(ACCESS_HOLD_MS, 1200);
});
