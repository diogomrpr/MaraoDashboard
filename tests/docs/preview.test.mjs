import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from '../../docs/playground/simulation.js';
import {browserEnvironment,cameraImage,safePreviewData} from '../../docs/playground/preview-assets.js';
import {fixtureStates} from '../../docs/examples/fixtures.js';
import {ScheduleSession} from '../../frontend_src/schedule-api.js';
import {getExample,getScenario} from '../../docs/examples/manifest.js';
import {browsePlex,plexHome,plexLaunchProblem,plexTarget} from '../../custom_components/marao_dashboard/frontend/MaraoPlexModel.js';

for (const [slug, id] of [['climate', 'countdown'], ['entity-group', 'climates']]) {
  test(`${slug} countdowns report remaining time, cancel independently and expire on the bound thermostat`, async t => {
    t.mock.timers.enable({apis:['Date','setTimeout'], now:Date.parse('2026-12-15T12:00:00Z')});
    const scenario = getScenario(slug, id);
    const thermostat = slug === 'entity-group' ? scenario.config.entities[0] : scenario.config;
    const climate = thermostat.entity_id;
    const {on_timer_entity:on, off_timer_entity:off} = thermostat.variables;
    const powerRequests = [];
    const demo = createSimulation({...scenario, onService: call => {
      if (call.domain === 'climate') powerRequests.push([call.service, call.data.entity_id]);
    }});
    t.after(() => demo.dispose());
    const remaining = helper => (Date.parse(demo.hass.states[helper].attributes.finishes_at) - Date.now()) / 1000;

    await demo.hass.callService('timer', 'start', {entity_id:on, duration:60});
    await demo.hass.callService('timer', 'start', {entity_id:off, duration:120});
    assert.equal(demo.hass.states[on].state, 'active');
    assert.equal(demo.hass.states[off].state, 'active');
    assert.equal(remaining(on), 60);
    assert.equal(remaining(off), 120);
    t.mock.timers.tick(1000);
    assert.equal(remaining(on), 59);

    await demo.hass.callService('timer', 'cancel', {entity_id:on});
    assert.equal(demo.hass.states[on].state, 'idle');
    assert.equal(demo.hass.states[on].attributes.finishes_at, null);
    assert.equal(demo.hass.states[off].state, 'active');
    assert.equal(remaining(off), 119);
    t.mock.timers.tick(119000);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(demo.hass.states[on].state, 'idle');
    assert.equal(demo.hass.states[off].state, 'idle');
    assert.equal(demo.hass.states[off].attributes.finishes_at, null);
    assert.equal(demo.hass.states[climate].state, 'off');
    assert.deepEqual(powerRequests, [['turn_off', climate]]);
  });
}

test('Plex galleries use real browse contracts, fictional artwork and visible partial failures',async()=>{
  const example=getExample('plex-library'),source=structuredClone(example.config);
  for(const id of ['default','empty','partial-failure']){
    const scenario=example.scenarios.find(s=>s.id===id),simulation=createSimulation({config:scenario.config,states:scenario.states,scenario});
    const mapping=scenario.config.apple_tv.plex;
    assert.equal(plexLaunchProblem({hass:simulation.hass,target:plexTarget(scenario.config)}),'');
    const home=await plexHome(mapping,folder=>browsePlex(simulation.hass,mapping.client_entity,folder,'demo-plex'));
    assert.deepEqual([home.resume.length,home.movies.length,home.shows.length],id==='empty'?[0,0,0]:id==='partial-failure'?[2,0,2]:[2,3,2]);
    if(id==='partial-failure')assert.match(home.failures.movies,/fictional movie library/);
    const signed=await simulation.hass.callWS({type:'auth/sign_path',path:'/api/plex_image_proxy/demo-plex/101'});
    assert.match(simulation.hass.hassUrl(signed.path),/^data:image\/svg\+xml,/);
    await assert.rejects(simulation.hass.callWS({type:'media_player/browse_media',entity_id:'media_player.private',media_content_id:'plex://demo-plex/server'}),/fictional Plex client/);
    await assert.rejects(browsePlex(simulation.hass,mapping.client_entity,{media_content_type:'server',media_content_id:'plex://another-server/server'},'demo-plex'),/selected server/);
    const series=await browsePlex(simulation.hass,mapping.client_entity,home.shows[0]||{media_content_type:'show',media_content_id:'plex://demo-plex/201'},'demo-plex');
    if(id!=='empty')assert.equal(series.children[0].media_content_type,'season');
    simulation.dispose();
  }
  assert.deepEqual(example.config,source);
});

test('dishwasher selection prepares a cycle and an independent device action starts it', async () => {
  const card=getExample('dishwasher'), ready=card.scenarios.find(s=>s.id==='ready');
  const demo=createSimulation(ready), {selected_program_entity:selected,active_program_entity:active}=ready.config.variables;
  const option='dishcare_dishwasher_program_quick_45', device=demo.hass.entities[selected].device_id;
  assert.equal(demo.states[active].state,'unknown');
  await demo.callService('select','select_option',{entity_id:selected,option});
  assert.equal(demo.states[ready.config.entity_id].state,'ready');
  assert.equal(demo.states[active].state,'unknown');
  await demo.callService('home_connect','start_selected_program',{device_id:device});
  assert.equal(demo.states[active].state,option);
  assert.equal(demo.states[ready.config.entity_id].state,'running');
  await demo.callService('button','press',{entity_id:ready.config.variables.stop_entity});
  assert.equal(demo.states[ready.config.entity_id].state,'ready');
  assert.equal(demo.states[active].state,'unknown');
  const blocked=createSimulation(card.scenarios.find(s=>s.id==='door-open'));
  await assert.rejects(blocked.callService('home_connect','start_selected_program',{device_id:device}), /not ready/);
  assert.equal(blocked.states[ready.config.entity_id].state,'ready');
  blocked.dispose();demo.dispose();
});

test('a powered-off dishwasher wakes before a named start and never runs the old selection', async () => {
  const sample=getExample('dishwasher').scenarios.find(s=>s.id==='power-off');
  const {power_entity:power, selected_program_entity:selected, active_program_entity:active, remote_start_entity:remote}=sample.config.variables;
  const operation=sample.config.entity_id;
  const calls=[], reports=[];
  const demo=createSimulation({...sample,onService:call=>calls.push(call),onChange:hass=>
    reports.push([hass.states[power].state,hass.states[operation].state,hass.states[active].state])});
  const device=demo.hass.entities[selected].device_id, powerBinding=demo.hass.entities[power];
  assert.deepEqual([powerBinding.platform,powerBinding.translation_key,powerBinding.device_id],['home_connect','power',device]);
  const program='dishcare_dishwasher_program_quick_45';
  const request={device_id:device,affects_to:'active_program',program};
  const namedStart=()=>demo.callService('home_connect','set_program_and_options',request);
  assert.equal(demo.states[power].state,'off');
  assert.equal(demo.states[selected].attributes.options.length,7);
  assert.equal(demo.states[selected].state,'dishcare_dishwasher_program_eco_50');
  await assert.rejects(namedStart(), /not ready/);
  await assert.rejects(demo.callService('select','select_option',{entity_id:selected,option:program}), /powered on/);
  await demo.callService('switch','turn_on',{entity_id:power});
  await assert.rejects(demo.callService('home_connect','set_program_and_options',{...request,program:'unsupported'}), /available dishwasher program/);
  await namedStart();
  assert.deepEqual(reports,[['on','ready','unknown'],['on','running',program]]);
  assert.deepEqual(calls.at(-1),{domain:'home_connect',service:'set_program_and_options',data:request});
  demo.dispose();

  const blocked=createSimulation({...sample,states:{...sample.states,[remote]:{...sample.states[remote],state:'off'}}});
  await blocked.callService('switch','turn_on',{entity_id:power});
  await assert.rejects(blocked.callService('home_connect','set_program_and_options',request), /not ready/);
  assert.equal(blocked.states[active].state,'unknown');
  blocked.dispose();
});

test('real card service boundary changes only cloned fictional state',async()=>{
  const original=structuredClone(fixtureStates),updates=[],actions=[];
  const simulation=createSimulation({states:original,onChange:hass=>updates.push(hass),onAction:text=>actions.push(text)});
  await simulation.hass.callService('light','turn_on',{entity_id:'light.kitchen',brightness_pct:60});
  assert.equal(simulation.hass.states['light.kitchen'].state,'on');
  assert.equal(simulation.hass.states['light.kitchen'].attributes.brightness,153);
  assert.equal(original['light.kitchen'].state,'off');assert.equal(updates.length,1);assert.deepEqual(actions,[],'state changes do not generate action narration');
  await assert.rejects(simulation.hass.callService('shell_command','run',{entity_id:'light.kitchen'}),/Not available/);
  await assert.rejects(simulation.hass.callWS({type:'lovelace/config/save',config:{}}),/Not available/);
  await assert.rejects(simulation.hass.callApi('POST','external/action',{}),/Not available/);
  simulation.dispose();
});

test('scenario failures and availability remain visible',async()=>{
  const simulation=createSimulation({states:fixtureStates,scenario:{simulation:{failure:true}}});
  await assert.rejects(simulation.hass.callService('light','toggle',{entity_id:'light.kitchen'}),/Simulated request failed/);
  assert.equal(simulation.states['light.kitchen'].state,'off');
  const offline=createSimulation({states:fixtureStates,scenario:{simulation:{disconnected:true}}});
  assert.equal(offline.hass.connected,false);await assert.rejects(offline.callWS({type:'get_states'}),/Disconnected/);
});

test('history, merged-provider metadata and preview images stay synthetic',async()=>{
  const simulation=createSimulation({states:fixtureStates,config:{cameras:[{entity:'camera.front_door',event_provider:'frigate'},{entity:'camera.garden',event_provider:'netatmo'}]}});
  const history=await simulation.hass.callApi('GET','history/period/2026-11-01T10:00:00Z?filter_entity_id=sensor.temperature&end_time=2026-11-02T10:00:00Z');
  assert.equal(history[0].length,49);assert.equal(history[0][0].entity_id,'sensor.temperature');
  assert.equal((await simulation.hass.callWS({type:'frigate/events/get',cameras:['front_door']})).length,4);
  const folders=await simulation.hass.callWS({type:'media_source/browse_media',media_content_id:'media-source://netatmo'});
  assert.equal(folders.children[0].media_content_id,'media-source://netatmo/events/garden');
  const signed=await simulation.hass.callWS({type:'auth/sign_path',path:'/api/frigate/demo/thumbnail/demo-1'});assert.equal(signed.path,cameraImage);
  await assert.rejects(simulation.hass.callWS({type:'auth/sign_path',path:'https://outside.invalid'}),/Not available/);
});

test('the actual schedule API can create and change a fictional collection',async()=>{
  const config={group_id:'docs_test_collection',targets:['switch.garden'],name:'Garden'};
  const simulation=createSimulation({states:fixtureStates,config,scenario:{id:'setup'}});
  const session=new ScheduleSession(simulation.hass,config.group_id);
  await session.setup(config.name,config.targets);await session.read();assert.equal(session.manifest.status,'ready');
  const group=await session.group('Evening');await session.select(group);assert.equal(session.selected,group);
  await session.timer({name:'Watering',timer_group_id:group,targets:['switch.garden'],days:['mon','wed'],time:'19:00',stop_mode:'after_duration',duration_minutes:15});
  assert.equal(session.timers.length,1);assert.equal(session.timers[0].name,'Watering');
  await session.enabled(session.timers[0],false);assert.equal(session.timers[0].enabled,false);
  simulation.dispose();
});

test('preview navigation and asset projection cannot mutate exported configuration',()=>{
  const actions=[],environment=browserEnvironment(message=>actions.push(message));
  environment.location.assign('https://outside.invalid');assert.equal(environment.location.origin,'https://marao.example');
  environment.history.pushState({},'', 'https://outside.invalid');assert.equal(environment.location.pathname,'/marao-dashboard/home');
  environment.history.pushState({},'', '/marao-dashboard/kitchen');assert.equal(environment.location.pathname,'/marao-dashboard/kitchen');
  const config={type:'custom:marao-media-card',entity_id:'media_player.personal',variables:{entity_picture:'https://private.invalid/image',opaque:[]}};
  const projected=safePreviewData(config);assert.equal(projected.variables.entity_picture,cameraImage);assert.equal(config.variables.entity_picture,'https://private.invalid/image');assert.deepEqual(projected.variables.opaque,[]);
  assert.deepEqual(actions,['External links are not available in this preview.','External links are not available in this preview.']);
});

test('navbar update checks read only the fictional installed manifest',async()=>{
  const environment=browserEnvironment();
  const response=await environment.fetch(environment.installedPackage.manifestURL);
  assert.deepEqual(await response.json(),environment.installedPackage);
  await assert.rejects(environment.fetch('https://outside.invalid/manifest.json'),/Not available/);
  await assert.rejects(environment.fetch(environment.installedPackage.manifestURL,{method:'POST'}),/Not available/);
});

test('color popup changes update the fictional light’s authoritative color and temperature',async()=>{
  const simulation=createSimulation({states:fixtureStates});
  await simulation.hass.callService('light','turn_on',{entity_id:'light.living_room',hs_color:[120,100]});
  assert.deepEqual(simulation.hass.states['light.living_room'].attributes.rgb_color,[0,255,0]);
  assert.deepEqual(simulation.hass.states['light.living_room'].attributes.hs_color,[120,100]);
  assert.equal(simulation.hass.states['light.living_room'].attributes.color_mode,'rgb');
  await simulation.hass.callService('light','turn_on',{entity_id:'light.living_room',color_temp_kelvin:6500});
  assert.equal(simulation.hass.states['light.living_room'].attributes.color_temp_kelvin,6500);
  assert.equal(simulation.hass.states['light.living_room'].attributes.color_mode,'color_temp');
  assert.deepEqual(simulation.hass.states['light.living_room'].attributes.rgb_color,[220,235,255]);
  assert.deepEqual(simulation.hass.states['light.living_room'].attributes.hs_color,[214.3,13.7]);
  assert.deepEqual(fixtureStates['light.living_room'].attributes.rgb_color,[255,190,100]);
});


test('energy preview statistics produce usable day and month consumption including timezone boundaries',async()=>{
  const {periodRange,statisticsBuckets,energyTotal}=await import('../../frontend_src/history-data.js');
  const simulation=createSimulation({states:fixtureStates});
  const metadata=await simulation.hass.callWS({type:'recorder/get_statistics_metadata',statistic_ids:['sensor.energy']});
  assert.equal(metadata[0].statistics_unit_of_measurement,'kWh');
  for(const period of ['day','month']){
    const range=periodRange('2026-03-29T12:00:00Z',0,period,'Europe/Lisbon');
    const response=await simulation.hass.callWS({type:'recorder/statistics_during_period',statistic_ids:['sensor.energy'],start_time:new Date(range.start).toISOString(),end_time:new Date(range.end).toISOString(),period:period==='month'?'day':'hour',types:['change']});
    const records=response['sensor.energy'];
    const result=statisticsBuckets(records,{range,period,timeZone:'Europe/Lisbon',now:range.end});
    assert.equal(records.length,period==='day'?23:31);
    assert.equal(records[0].start,+range.start);
    assert.equal(records.at(-1).end,+range.end);
    assert.ok(result.samples.every(sample=>Number.isFinite(sample.value)));
    assert.equal(result.limited,false);
    assert.ok(Math.abs(energyTotal(result.samples)-records.length*(period==='day'?.4:6.8))<1e-8);
  }
  const empty=createSimulation({states:fixtureStates,scenario:{simulation:{empty:true}}});
  assert.deepEqual(await empty.hass.callWS({type:'recorder/statistics_during_period',statistic_ids:['sensor.energy']}),{'sensor.energy':[]});
  empty.dispose();simulation.dispose();
});
