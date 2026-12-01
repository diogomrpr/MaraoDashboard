import test from 'node:test';
import assert from 'node:assert/strict';
import {installFeatureRuntime} from '../../custom_components/marao_dashboard/frontend/MaraoFeatureRuntime.js';
import {preloadCameras} from '../../custom_components/marao_dashboard/frontend/MaraoCameraPreloadConfig.js';

test('a failed optional module leaves siblings usable and retries when the popup opens again', async t => {
  const previous = {window:globalThis.window, customElements:globalThis.customElements};
  t.after(() => Object.assign(globalThis, previous));
  globalThis.window = {}; globalThis.customElements = {get:() => undefined};
  const failures = t.mock.method(console, 'error', () => {}), loads = [];
  let unavailable = true;
  const runtime = installFeatureRuntime(async file => {
    loads.push(file);
    if (file === 'MaraoSchedules.js' && unavailable) throw new Error('module unavailable');
  });
  const popup = {type:'custom:marao-popup-card', cards:[{type:'custom:marao-schedules-runtime'}]};
  const view = {sections:[{cards:[{type:'custom:marao-floor-plan-card'}, popup]}]};
  await runtime.loadViewContent(view);
  assert.deepEqual(loads, ['MaraoFloorPlanCard.js']);
  await runtime.loadViewContent({cards:[...popup.cards,{type:'custom:marao-energy-period-card'}]});
  assert.equal(failures.mock.callCount(), 1);
  assert.deepEqual(loads, ['MaraoFloorPlanCard.js','MaraoSchedules.js','MaraoRuntime.js']);
  unavailable = false;
  await Promise.all([runtime.loadViewContent({cards:popup.cards}),runtime.requestContent(['custom:marao-schedules-runtime'])]);
  assert.deepEqual(loads.slice(3), ['MaraoSchedules.js']);
});

test('ordinary cameras participate in preload only on explicit dashboard opt-in, never inside popups', () => {
  const camera = (id, optIn) => ({type:'custom:marao-camera-card', entity_id:'camera.' + id, variables:{preload_stream:optIn}});
  const cameras = preloadCameras({views:[{sections:[{cards:[camera('shown',true),camera('unused',false),
    {type:'custom:marao-popup-card',cards:[camera('sheet',true)]}]}]},
    {marao_popup:{family:'md_camera_card'}, cards:[camera('detail',true)]}]});
  assert.deepEqual([...cameras.values()].map(card => card.entity), ['camera.shown']);
});
