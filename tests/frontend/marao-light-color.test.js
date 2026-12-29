import test from 'node:test';
import assert from 'node:assert/strict';
import { lightColorCapabilities, lightColorAppearance, prepareLightTint, observeLightToggle, clearLightToggle } from '../../custom_components/marao_dashboard/frontend/MaraoCardRendering.js';
import { MaraoCard } from '../../custom_components/marao_dashboard/frontend/MaraoCards.js';
import { MaraoFloorPlanCard } from '../../custom_components/marao_dashboard/frontend/MaraoFloorPlanCard.js';
import { createLightColorPicker } from '../../custom_components/marao_dashboard/frontend/MaraoLightColor.js';

class Element extends EventTarget {
  constructor(tag) {
    super(); this.tagName = tag; this.children = []; this.attributes = {}; this.dataset = {};
    this.style = { setProperty(name, value) { this[name] = value; } }; this.className = ''; this.disabled = false;
  }
  append(...elements) { for (const element of elements) { element.parentElement = this; this.children.push(element); } }
  remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  toggleAttribute(name, present) { if (present) this.setAttribute(name, ''); else delete this.attributes[name]; }
  querySelector(selector) { return this.children.find(child => selector.startsWith('.') ? child.className.split(' ').includes(selector.slice(1)) : child.tagName === selector) || this.children.map(child => child.querySelector(selector)).find(Boolean) || null; }
  getBoundingClientRect() { return { left:0, top:0, width:260, height:260 }; }
  setPointerCapture(id) { this.pointerId = id; }
  hasPointerCapture(id) { return this.pointerId === id; }
  releasePointerCapture() { this.pointerId = undefined; }
  focus() {}
  set innerHTML(html) {
    const container = new Element('div'), input = new Element('input'); container.className = 'slider';
    for (const key of ['min', 'max', 'step', 'value']) input[key] = html.match(new RegExp(` ${key}="([^"]+)"`))[1];
    input.dataset.sliderCurrent = html.match(/data-slider-current="([^"]+)"/)[1];
    input.dataset.sliderKey = html.match(/data-slider-key="([^"]+)"/)[1];
    input.disabled = html.includes(' disabled'); container.append(input); this.append(container);
  }
}
globalThis.document = { createElement:tag => new Element(tag) };
const light = (attributes = {}, value = 'on') => ({ state:value, attributes:{ supported_color_modes:['hs','color_temp'], min_color_temp_kelvin:2200, max_color_temp_kelvin:6000, hs_color:[120,50], brightness:128, color_temp_kelvin:3000, ...attributes } });
function setup(value = light(), service = () => Promise.resolve()) {
  const calls = [], host = new Element('div');
  const options = { entity:'light.fixture', hass:{ callService() {}, states:{ 'light.fixture':value } }, callService:data => { calls.push(data); return service(data); }, localize:(_key,_values,fallback) => fallback };
  const picker = createLightColorPicker(host, options);
  return { picker, host, options, calls, wheel:host.querySelector('.light-color-wheel'), status:host.querySelector('.light-color-status') };
}
function fire(element, type, props = {}) {
  const event = new Event(type, { cancelable:true }); Object.assign(event, { pointerId:1, button:0, isPrimary:true, clientX:130, clientY:130, ...props }); element.dispatchEvent(event); return event;
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('capabilities follow HA color modes and validated reported Kelvin limits', () => {
  for (const mode of ['hs','xy','rgb','rgbw','rgbww']) {
    assert.equal(lightColorCapabilities(light({ supported_color_modes:[mode] })).color, true);
    assert.equal(lightColorCapabilities(light({ supported_color_modes:[mode] })).temperature, false);
  }
  for (const mode of ['brightness','onoff','white','unknown']) assert.equal(lightColorCapabilities(light({ supported_color_modes:[mode] })).color, false);
  assert.deepEqual(lightColorCapabilities(light({ supported_color_modes:['color_temp'] })), { color:false, temperature:true, brightness:true, minKelvin:2200, maxKelvin:6000 });
  for (const limits of [{ min_color_temp_kelvin:null }, { max_color_temp_kelvin:Infinity }, { min_color_temp_kelvin:0 }, { min_color_temp_kelvin:7000 }, { max_color_temp_kelvin:2200 }, { min_color_temp_kelvin:'2200' }]) {
    const result = lightColorCapabilities(light(limits)); assert.equal(result.temperature, false); assert.equal(result.minKelvin, null); assert.equal(result.maxKelvin, null);
  }
  assert.deepEqual(lightColorCapabilities({}), { color:false, temperature:false, brightness:false, minKelvin:null, maxKelvin:null });
});

function confirmationFixture(t) {
  const preference = new EventTarget(), calls = [], haptics = [], entity = 'light.fixture';
  const window = new EventTarget(); window.addEventListener('haptic', event => haptics.push(event.detail));
  const previousWindow = globalThis.window;
  globalThis.window = window;
  t.after(() => { if (previousWindow) globalThis.window = previousWindow; else delete globalThis.window; });
  function surface() {
    const effects = [];
    const ring = {isConnected:true, animate(frames, options) {
      let resolve;
      const effect = {frames,options,finished:new Promise(done => { resolve=done; }),cancel(){this.cancelled=true;resolve();}};
      effects.push(effect);return effect;
    }};
    return {effects,isConnected:true,querySelector:key => key === '.light-toggle-ring' ? ring : null,
      ownerDocument:{defaultView:{matchMedia:() => preference}}};
  }
  const card = surface(), marker = surface(), states = {[entity]:{state:'off',attributes:{}}};
  const hass = {states,callService:(domain,service,data) => new Promise((resolve,reject) => calls.push({domain,service,data,resolve,reject}))};
  const owner = {_hass:hass,_config:{template:'md_light_card',entity},shadowRoot:{querySelector:()=>card},_render(){}};
  const floor = {_hass:hass,_config:{lights:[{entity_id:entity}]},_buttons:[marker],isConnected:true,_render(){}};
  const report = (state, id) => {
    const current = states[entity] = {state,attributes:{},context:{id}};
    for (const surface of [card,marker]) observeLightToggle(surface,current,['on','off'].includes(state));
  };
  return {card,marker,calls,haptics,preference,report,
    click:action => MaraoCard.prototype._performAction.call(owner,action || {action:'toggle'},entity),
    floorClick:() => MaraoFloorPlanCard.prototype._toggle.call(floor,0)};
}

test('only the card or floor bulb that sent the toggle rings for either HA delivery order', async t => {
  const f = confirmationFixture(t);
  const first = f.click(); f.report('on','card-toggle');
  assert.equal(f.card.effects.length,0);
  f.calls[0].resolve({context:{id:'card-toggle'}}); await first;
  f.report('on','card-toggle');
  assert.equal(f.card.effects.length,1); assert.equal(f.card.effects[0].options.duration,320);
  assert.equal(f.marker.effects.length,0);
  const next = f.floorClick();
  f.calls[1].resolve({context:{id:'floor-toggle'}}); await next;
  assert.equal(f.marker.effects.length,0);
  f.report('off','floor-toggle'); f.report('off','floor-toggle');
  assert.equal(f.card.effects.length,1); assert.equal(f.marker.effects.length,1);
  const dim = f.click({action:'call-service',service:'light.turn_on',data:{brightness_pct:55}});
  f.calls[2].resolve({context:{id:'dimmer'}}); await dim; f.report('on','dimmer');
  assert.deepEqual(f.haptics,['heavy','heavy','heavy']);
  assert.deepEqual(f.calls.map(c => [c.domain,c.service,c.data.entity_id]), [
    ['light','toggle','light.fixture'], ['light','toggle','light.fixture'], ['light','turn_on','light.fixture'],
  ]);
  assert.equal(f.card.effects.length,1); assert.equal(f.marker.effects.length,1);
});

test('new toggles supersede old responses; missing attribution, failure and removal leave the bulb still', async t => {
  const f = confirmationFixture(t);
  const old = f.click(), latest = f.click();
  f.report('on','first'); f.calls[1].resolve({context:{id:'second'}}); await latest;
  f.calls[0].resolve({context:{id:'first'}}); await old;
  assert.equal(f.card.effects.length,0);
  f.report('off','second'); assert.equal(f.card.effects.length,1);
  f.preference.matches=true; f.preference.dispatchEvent(new Event('change'));
  assert.equal(f.card.effects[0].cancelled,true);
  const reduced=f.click(); f.calls[2].resolve({context:{id:'reduce'}}); await reduced; f.report('on','reduce');
  f.preference.matches=false;
  const unverified=f.click(); f.report('off','other'); f.calls[3].resolve({}); await unverified;
  const failed=f.click(); f.report('on','rejected'); f.calls[4].reject(new Error('Fixture failed')); await failed;
  const external=f.click(); f.calls[5].resolve({context:{id:'local'}}); await external;
  f.report('off','automation'); f.report('off','local');
  const removed=f.click(); clearLightToggle(f.card); f.report('on','removed'); f.calls[6].resolve({context:{id:'removed'}}); await removed;
  const unavailable=f.click(); f.report('unavailable'); f.calls[7].resolve({context:{id:'unavailable'}}); await unavailable; f.report('off','unavailable');
  assert.equal(f.card.effects.length,1); assert.equal(f.marker.effects.length,0);
  assert.equal(f.haptics.length,8); assert.equal(f.calls.length,8);
});

test('reported light tints retarget from the drawn color and snap for contrast, reduced motion and recovery', () => {
  const preference = new EventTarget(), effects = [];
  const style = {getPropertyValue:() => ''};
  const labels = [];
  const target = {
    isConnected:true, ownerDocument:{defaultView:{matchMedia:() => preference, getComputedStyle:node => node === target ? style : node.style}},
    querySelectorAll:() => labels,
    animate(frames, options) {
      const effect = {frames, options, finished:Promise.resolve(), cancel() { this.cancelled = true; }};
      effects.push(effect);
      return effect;
    },
  };
  function report(background, text, ready = true) {
    const finish = prepareLightTint(target, 'light.demo', {background, text}, ready);
    Object.assign(style, {backgroundColor:background, color:text});
    finish?.(target);
  }
  const white = 'rgb(255, 255, 255)', black = 'rgb(0, 0, 0)', gold = 'rgb(226, 205, 145)';
  report(white, 'rgb(38, 51, 56)');
  report(gold, black);
  report(gold, black);
  assert.equal(effects.length, 1);
  assert.equal(effects[0].options.duration, 200);
  style.backgroundColor = 'rgb(246, 238, 213)';
  report(white, black);
  assert.equal(effects[1].frames[0].backgroundColor, 'rgb(246, 238, 213)');
  assert.equal(effects[0].cancelled, true);
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  assert.equal(effects[1].cancelled, true);
  report(gold, black);
  preference.matches = false;
  report(black, white);
  report(white, black, false);
  report(gold, black);
  assert.equal(effects.length, 2);
  report('rgb(255, 0, 0)', black);
  const before = effects.length;
  report('rgb(0, 140, 0)', black);
  assert.equal(effects.length, before, 'Each endpoint is readable in black, but the midpoint is too dark');
  report(white, black);
  labels.push({style:{color:'rgb(100, 100, 100)', opacity:'1'}});
  const beforeLabel = effects.length;
  report(gold, black);
  assert.equal(effects.length, beforeLabel, 'The secondary ink also needs to be readable throughout the blend');
});

test('wheel previews a color without sending, then sends once on release even when off', async () => {
  const { picker, wheel, calls, options, status } = setup(light({}, 'off'));
  assert.equal(calls.length, 0); assert.equal(status.textContent, 'Off');
  assert.equal(wheel.querySelector('.light-color-thumb').style.background, 'hsl(120 100% 75%)', 'HA saturation50 means a half-white blend, not muted HSL saturation50');
  fire(wheel, 'pointerdown', { clientX:236 });
  assert.equal(wheel.getAttribute('data-adjusting'), '');
  assert.equal(wheel.getAttribute('aria-valuenow'), '0'); assert.equal(calls.length, 0);
  fire(wheel, 'pointermove', { clientX:130, clientY:236 });
  assert.equal(wheel.getAttribute('aria-valuenow'), '90'); assert.equal(calls.length, 0);
  picker.update({ hass:{ ...options.hass, states:{ 'light.fixture':light({ hs_color:[220,30] }, 'off') } } });
  assert.equal(wheel.getAttribute('aria-valuenow'), '90', 'HA state must not replace an active drag');
  fire(wheel, 'pointerup', { clientX:130, clientY:236 }); fire(wheel, 'click'); fire(wheel, 'pointerup');
  assert.deepEqual(calls, [{ hs_color:[90,100] }]);
  assert.equal(wheel.getAttribute('data-adjusting'), null);
  assert.equal(wheel.getAttribute('aria-valuenow'), '220', 'After release the selector follows HA, not an optimistic guess');
  await tick(); picker.destroy();
});

test('wheel cancellation and removal never dispatch, including stale gesture events', () => {
  const { picker, wheel, calls } = setup();
  fire(wheel, 'pointerdown', { clientX:236 }); fire(wheel, 'pointercancel'); fire(wheel, 'pointerup');
  assert.equal(wheel.getAttribute('aria-valuenow'), '120'); assert.equal(calls.length, 0);
  fire(wheel, 'pointerdown', { clientX:236 }); picker.destroy(); fire(wheel, 'pointerup');
  assert.equal(calls.length, 0);
});

test('wheel paints the latest sample per frame, commits the release and discards cancelled moves', t => {
  const {picker, wheel, calls} = setup();
  const queued = new Map();
  let id = 0;
  const before = globalThis.requestAnimationFrame, cancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = callback => { queued.set(++id, callback); return id; };
  globalThis.cancelAnimationFrame = token => queued.delete(token);
  t.after(() => {
    picker.destroy();
    if (before) globalThis.requestAnimationFrame = before; else delete globalThis.requestAnimationFrame;
    if (cancel) globalThis.cancelAnimationFrame = cancel; else delete globalThis.cancelAnimationFrame;
  });
  fire(wheel, 'pointerdown');
  fire(wheel, 'pointermove', {clientX:236});
  fire(wheel, 'pointermove', {clientY:236});
  assert.equal(queued.size, 1);
  const [frame] = queued.values(); queued.clear(); frame();
  assert.equal(wheel.getAttribute('aria-valuenow'), '90');
  fire(wheel, 'pointermove', {clientX:24});
  fire(wheel, 'pointerup', {clientY:24});
  assert.equal(queued.size, 0);
  assert.deepEqual(calls.map(call => call.hs_color), [[270, 100]]);
  fire(wheel, 'pointerdown'); fire(wheel, 'pointermove'); fire(wheel, 'pointercancel');
  assert.equal(queued.size, 0);
  assert.equal(calls.length, 1);
});

test('wheel keyboard interaction commits once at key release and Escape cancels', () => {
  const { picker, wheel, calls } = setup();
  fire(wheel, 'keydown', { key:'ArrowRight' }); fire(wheel, 'keydown', { key:'ArrowRight', repeat:true });
  assert.equal(calls.length, 0); fire(wheel, 'keyup', { key:'ArrowRight' }); fire(wheel, 'click');
  assert.deepEqual(calls, [{ hs_color:[130,50] }]);
  fire(wheel, 'keydown', { key:'ArrowUp' }); fire(wheel, 'keydown', { key:'Escape' }); fire(wheel, 'keyup', { key:'ArrowUp' });
  assert.equal(calls.length, 1); picker.destroy();
});

test('unavailable/disconnected or removed capability cancels and disables controls before dispatch', () => {
  for (const change of [
    options => ({ ...options.hass, connected:false }),
    options => ({ ...options.hass, connection:{ connected:false } }),
    options => ({ ...options.hass, states:{ 'light.fixture':light({}, 'unavailable') } }),
    options => ({ ...options.hass, states:{ 'light.fixture':light({}, 'unknown') } }),
    options => ({ ...options.hass, states:{} }),
    options => ({ ...options.hass, states:{ 'light.fixture':light({ supported_color_modes:['onoff'] }) } }),
  ]) {
    const { picker, wheel, calls, options } = setup();
    fire(wheel, 'pointerdown', { clientX:236 }); picker.update({ hass:change(options) }); fire(wheel, 'pointerup', { clientX:236 });
    assert.equal(wheel.disabled, true); assert.equal(calls.length, 0); picker.destroy();
  }
});

test('brightness keeps the target while its reading stays authoritative, Kelvin retains the reported value', async () => {
  const { picker, host, calls, status, options } = setup();
  const brightness = host.querySelector('.light-brightness').querySelector('input');
  const temperature = host.querySelector('.light-temperature').querySelector('input');
  fire(brightness, 'pointerdown'); brightness.value = '75'; fire(brightness, 'input'); assert.equal(calls.length, 0);
  fire(brightness, 'pointerup'); fire(brightness, 'change'); assert.deepEqual(calls, [{ brightness_pct:75 }]);
  await tick();
  assert.equal(brightness.value, '75');
  assert.equal(status.textContent, 'Pending 75%');
  assert.equal(host.querySelector('.light-brightness').querySelector('.light-color-value').textContent, '50%');
  assert.equal(Number(brightness.dataset.sliderCurrent), 128 / 255 * 100);
  fire(temperature, 'pointerdown'); temperature.value = '4200'; fire(temperature, 'input'); fire(temperature, 'pointerup'); fire(temperature, 'change');
  assert.deepEqual(calls[1], { color_temp_kelvin:4200 }); assert.equal(Number(temperature.value), 3000);
  fire(temperature, 'pointerdown'); temperature.value = '5500'; fire(temperature, 'input'); fire(temperature, 'pointercancel'); fire(temperature, 'change');
  assert.equal(calls.length, 2);
  picker.update({ hass:{...options.hass, states:{...options.hass.states, 'light.other':light({brightness:191})}} });
  assert.equal(status.textContent, 'Pending 75%', 'Neither a service reply nor an unrelated light confirms the target');
  picker.update({ hass:{...options.hass, states:{'light.fixture':light({brightness:191})}} });
  assert.equal(status.textContent, '\u00a0');
  assert.equal(host.querySelector('.light-brightness').querySelector('.light-color-value').textContent, '75%');
  picker.destroy();
});

function brightnessFixture(t, service) {
  const fixture = setup(light(), service);
  const { host, picker, options } = fixture;
  t.after(() => picker.destroy());
  const section = host.querySelector('.light-brightness');
  const input = section.querySelector('input'), output = section.querySelector('.light-color-value');
  const drag = (target, cancel = false) => {
    fire(input, 'pointerdown'); input.value = String(target); fire(input, 'input');
    fire(input, cancel ? 'pointercancel' : 'pointerup'); fire(input, 'change');
  };
  const update = (brightness, seconds) => picker.update({ hass:{ ...options.hass,
    states:{'light.fixture':{...light({brightness}), last_updated:`2026-12-01T10:00:0${seconds}Z`}} } });
  return {...fixture, drag, update, input, output};
}

test('newest brightness wins over a prior rejection, a cancelled drag and out-of-order reports', async t => {
  const replies = [];
  const { drag, update, input, output, status, calls } = brightnessFixture(t, () => new Promise((resolve,reject) => replies.push({resolve,reject})));
  drag(60); drag(75); drag(90, true);
  assert.equal(calls.length, 2);
  replies[1].resolve(); replies[0].reject(new Error('Old request')); await tick();
  update(153, 2);
  assert.equal(status.textContent, 'Pending 75%');
  assert.equal(input.value, '75'); assert.equal(output.textContent, '60%');
  update(191, 1);
  assert.equal(status.textContent, 'Pending 75%', 'A stale matching report is not confirmation');
  update(191, 3); update(153, 2);
  assert.equal(status.textContent, '\u00a0'); assert.equal(output.textContent, '75%');
  drag(88); update(204, 4);
  replies[2].reject(new Error('Light is busy')); await tick();
  assert.equal(input.value, '80'); assert.equal(status.textContent, 'Light is busy');
  assert.equal(calls.length, 3);
});

test('brightness timeout rechecks once, reconciles the reported value and never retries the command', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const { drag, input, output, status, calls, options } = brightnessFixture(t);
  let checks = 0;
  options.hass.callWS = async command => {
    assert.deepEqual(command, {type:'get_states'}); checks++;
    return [{...light({brightness:191}), entity_id:'light.fixture'}];
  };
  drag(75);
  t.mock.timers.tick(4999); assert.equal(status.textContent, 'Pending 75%');
  t.mock.timers.tick(1);
  assert.equal(status.textContent, 'Brightness not confirmed.');
  assert.equal(Math.round(Number(input.value)), 50);
  await tick();
  assert.equal(output.textContent, '75%'); assert.equal(status.textContent, '\u00a0');
  t.mock.timers.tick(10000); assert.equal(checks, 1); assert.equal(calls.length, 1);
});

test('a rejection after the brightness timeout still reports the current service error', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let reject;
  const { drag, input, status, calls, options } = brightnessFixture(t,
    () => new Promise((_,fail) => { reject = fail; }));
  options.hass.callWS = async () => [{...light({brightness:51}), entity_id:'light.fixture'}];
  drag(75);
  t.mock.timers.tick(6000); await tick();
  assert.equal(status.textContent, 'Brightness not confirmed.');
  reject(new Error('Light is busy')); await tick();
  assert.equal(status.textContent, 'Light is busy');
  assert.equal(input.value, '20');
  assert.equal(calls.length, 1);
});

test('a different timeout reading is shown until a new action replaces unconfirmed feedback', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const replies = [];
  const { drag, input, output, status, calls, options, update } = brightnessFixture(t,
    () => new Promise((resolve,reject) => replies.push({resolve,reject})));
  let checks = 0;
  options.hass.callWS = async () => {
    checks++;
    return [{...light({brightness:51}), entity_id:'light.fixture', last_updated:'2026-12-01T10:00:02Z'}];
  };
  drag(75); t.mock.timers.tick(5000); await tick();
  assert.equal(input.value, '20'); assert.equal(output.textContent, '20%');
  assert.equal(status.textContent, 'Brightness not confirmed.');
  drag(80);
  assert.equal(status.textContent, 'Pending 80%');
  replies[0].reject(new Error('Late error')); await tick();
  assert.equal(status.textContent, 'Pending 80%');
  assert.equal(input.value, '80'); assert.equal(output.textContent, '20%');
  replies[1].resolve(); update(204, 3); await tick();
  assert.equal(status.textContent, '\u00a0'); assert.equal(output.textContent, '80%');
  assert.equal(calls.length, 2); assert.equal(checks, 1);
});

test('disconnect invalidates old readbacks, disables actions and keeps the saved light readable', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const original = globalThis.window;
  let fresh = false;
  globalThis.window = {__dashboardConnection:'online', __dashboardEntityReady:entity => fresh && entity === 'light.fixture'};
  t.after(() => {globalThis.window = original;});
  const { drag, input, output, status, calls, options, picker } = brightnessFixture(t);
  const checks = [];
  options.hass.callWS = () => new Promise(resolve => checks.push(resolve));
  assert.equal(input.disabled, true); assert.equal(output.textContent, '50%');
  fresh = true; picker.update({}); assert.equal(input.disabled, false);
  drag(75); t.mock.timers.tick(5000);
  window.__dashboardConnection = 'offline'; picker.update({});
  assert.equal(input.disabled, true); assert.equal(status.textContent, 'Brightness not confirmed.');
  window.__dashboardConnection = 'online'; picker.update({});
  assert.equal(checks.length, 2);
  checks[0]([{...light({brightness:191}), entity_id:'light.fixture'}]); await tick();
  assert.equal(output.textContent, '50%'); assert.equal(status.textContent, 'Brightness not confirmed.');
  checks[1]([{...light({brightness:51}), entity_id:'light.fixture'}]); await tick();
  assert.equal(output.textContent, '20%'); assert.equal(calls.length, 1);
  drag(65); window.__dashboardConnection = 'connecting'; picker.update({});
  assert.equal(input.disabled, true); assert.equal(status.textContent, 'Brightness not confirmed.');
  window.__dashboardConnection = 'online'; picker.update({});
  assert.equal(calls.length, 2); assert.equal(checks.length, 3);
  picker.destroy(); checks[2]([]); await tick();
});

test('reported Kelvin bound changes cancel the old drag and reframe the shared slider', () => {
  const { picker, host, calls, options } = setup();
  const temperature = host.querySelector('.light-temperature').querySelector('input');
  fire(temperature, 'pointerdown'); temperature.value = '5500'; fire(temperature, 'input');
  picker.update({ hass:{ ...options.hass, states:{ 'light.fixture':light({ min_color_temp_kelvin:2700, max_color_temp_kelvin:4000, color_temp_kelvin:3350 }) } } });
  fire(temperature, 'pointerup'); fire(temperature, 'change');
  assert.equal(calls.length, 0); assert.equal(temperature.min, '2700'); assert.equal(temperature.max, '4000');
  assert.equal(temperature.parentElement.style['--marao-slider-target-fraction'], '0.5');
  fire(temperature, 'pointerdown'); temperature.value = '3900'; fire(temperature, 'input'); fire(temperature, 'pointerup');
  assert.deepEqual(calls, [{ color_temp_kelvin:3900 }]); picker.destroy();
});

test('service failures remain readable until a successful change and stale results are ignored', async () => {
  let fail = true;
  const { picker, wheel, status } = setup(light(), () => fail ? Promise.reject(new Error('Fixture rejected the color')) : Promise.resolve());
  fire(wheel, 'pointerdown', { clientX:236 }); fire(wheel, 'pointerup', { clientX:236 }); await tick();
  assert.equal(status.textContent, 'Fixture rejected the color'); assert.equal(status.getAttribute('role'), 'alert');
  picker.update({}); assert.equal(status.textContent, 'Fixture rejected the color');
  fail = false; fire(wheel, 'pointerdown', { clientX:236 }); fire(wheel, 'pointerup', { clientX:236 }); await tick();
  assert.equal(status.textContent, '\u00a0'); picker.destroy();
  let reject; const later = setup(light(), () => new Promise((_resolve, failure) => { reject = failure; }));
  fire(later.wheel, 'pointerdown'); fire(later.wheel, 'pointerup'); later.picker.destroy(); reject(new Error('late')); await tick();
  assert.equal(later.status.textContent, '\u00a0');
});

test('native service errors preserve nested or string messages inside the picker', async () => {
  for (const cause of [{ body:{ message:'The light is busy' } }, 'The light is busy']) {
    const { picker, wheel, status } = setup(light(), () => Promise.reject(cause));
    fire(wheel, 'pointerdown'); fire(wheel, 'pointerup'); await tick();
    assert.equal(status.textContent, 'The light is busy'); assert.equal(status.getAttribute('role'), 'alert'); picker.destroy();
  }
});


test('reported light backgrounds use converted RGB with readable contrast and safe fallback', () => {
  for (const mode of ['hs', 'xy', 'rgb', 'rgbw', 'rgbww', 'color_temp']) {
    for (const rgb of [[255,0,0], [0,0,255], [255,255,255], [0,0,0], [255,180,90]]) {
      const appearance = lightColorAppearance(light({supported_color_modes:[mode], rgb_color:rgb}));
      assert.equal(appearance.background, `rgb(${rgb.join(', ')})`);
      const linear = rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      const luminance = linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
      assert.ok((appearance.text === '#000' ? (luminance + .05) / .05 : 1.05 / (luminance + .05)) >= 4.5);
      assert.equal(appearance.icon, appearance.text);
    }
  }
  for (const rgb_color of [undefined, null, [], [1,2], [1,2,3,4], ['255',0,0], [-1,0,0], [256,0,0], [NaN,0,0]])
    assert.equal(lightColorAppearance(light({rgb_color})), null);
  for (const state of ['off', 'unknown', 'unavailable']) assert.equal(lightColorAppearance(light({rgb_color:[255,0,0]}, state)), null);
  assert.equal(lightColorAppearance(light({supported_color_modes:['brightness'],rgb_color:[255,0,0]})), null);
});
