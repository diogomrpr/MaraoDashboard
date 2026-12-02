import test from 'node:test';
import assert from 'node:assert/strict';
import {climateConfigError,climateManualState} from '../../custom_components/marao_dashboard/frontend/MaraoClimate.js';
import {composeNativeCard,validateNativeCardConfig} from '../../frontend_src/card-composition.js';
const config={type:'custom:marao-climate-card',template:'md_climate_card',entity:'climate.sample',variables:{temperature_entity:'sensor.sample',manual_heat_entity:'switch.sample'}};
const feedback=()=>({version:1,climate_entity:'climate.sample',temperature_entity:'sensor.sample',temperature_valid:false,heat_permitted:true,owner:'automatic',phase:'idle',requested:false,outputs:[{entity_id:'switch.a',state:'off'},{entity_id:'switch.b',state:'off'}]});
const fixture=()=>({connected:true,callService(){assert.fail('Model is read-only');},states:{'climate.sample':{state:'heat',attributes:{current_temperature:22,hvac_modes:['off','heat'],temperature:21}},'sensor.sample':{state:'unavailable'},'switch.sample':{state:'off',attributes:{marao_manual_heat:feedback()}}}});
test('manual climate ignores retained temperature, requires permission and preserves connected off with partial feedback',()=>{
 assert.equal(climateManualState(config,null).missing,true);
 const hass=fixture();let model=climateManualState(config,hass);assert.equal(model.missing,true);assert.equal(model.canStart,true);assert.equal(model.status,'off');
 const report=hass.states['switch.sample'].attributes.marao_manual_heat;report.outputs[0].state='on';report.outputs[1].state='unavailable';report.requested=true;report.owner='manual';report.phase='manual';
 model=climateManualState(config,hass);assert.equal(model.status,'partial');assert.equal(model.on,1);assert.equal(model.canStart,false);assert.equal(model.canStop,true);
 hass.states['sensor.sample'].state='20';report.temperature_valid=true;model=climateManualState(config,hass);assert.equal(model.missing,false);assert.equal(model.fallback,true);assert.equal(model.canStop,true);
 report.requested=false;report.owner='automatic';report.phase='idle';assert.equal(climateManualState(config,hass).fallback,false);
 hass.connected=false;assert.equal(climateManualState(config,hass).canStop,false);
});
test('manual climate fails closed for stale, mismatched and newer feedback while preserving legacy and optional fields',()=>{
 const hass=fixture(),report=hass.states['switch.sample'].attributes.marao_manual_heat;
 for(const value of ['', 'unknown','unavailable','NaN','Infinity']){hass.states['sensor.sample'].state=value;assert.equal(climateManualState(config,hass).missing,true);}
 hass.states['sensor.sample']={state:'68',attributes:{unit_of_measurement:'°F'}};hass.config={unit_system:{temperature:'°C'}};report.temperature_valid=true;assert.equal(climateManualState(config,hass).temperature,20);
 report.temperature_valid=false;assert.equal(climateManualState(config,hass).temperature,null);
 for(const patch of [{version:2},{heat_permitted:false},{climate_entity:'climate.other'},{temperature_entity:'sensor.other'},{outputs:[]},{outputs:[{entity_id:'switch.a',state:'on'},{entity_id:'switch.a',state:'off'}]}]){
  hass.states['switch.sample'].attributes.marao_manual_heat={...report,...patch};assert.equal(climateManualState(config,hass).canStart,false);
 }
 const legacy={...config,variables:{}};assert.equal(climateManualState(legacy,hass).configured,false);assert.equal(climateConfigError({temperature_entity:'switch.bad'}),'Choose a temperature sensor.');assert.ok(climateConfigError({manual_heat_entity:'light.bad'}));
 for(const value of [undefined,null,''])assert.equal(climateConfigError({temperature_entity:value,manual_heat_entity:value}),'');
 const original=structuredClone(config);validateNativeCardConfig(config);const result=composeNativeCard(config,{instanceId:'manual-test'});assert.equal(result.card.variables.temperature_entity,'sensor.sample');assert.equal(result.card.variables.manual_heat_entity,'switch.sample');assert.deepEqual(result.popups[0].cards[0].variables.temperature_entity,'sensor.sample');assert.deepEqual(config,original);
});

test('shared card and popup fallback retain confirmed status and deliberate, revalidated switch requests',async t=>{
 const fs=await import('node:fs/promises'),before=globalThis.HTMLElement;
 globalThis.HTMLElement=class{attachShadow(){this.shadowRoot={innerHTML:'',querySelector:()=>null,querySelectorAll:()=>[]};}};t.after(()=>{globalThis.HTMLElement=before;});
 const url=new URL('../../custom_components/marao_dashboard/frontend/MaraoCards.js',import.meta.url);
 const source=(await fs.readFile(url,'utf8')).replaceAll('import.meta.url',JSON.stringify(url.href));
 const {MaraoCard}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
 const card=new MaraoCard(),hass=fixture(),calls=[];let finish;
 hass.language='pt';hass.callService=(...args)=>{calls.push(args);return new Promise(resolve=>{finish=resolve;});};card.hass=hass;card.setConfig(config);
 for (const detail of [false, true]) {
   card.climateDetail = detail;
   card._render();
   const markup = card.shadowRoot.innerHTML.split('</style>')[1];
   assert.match(markup, /class="climate current-temperature" aria-label="Sem leitura de temperatura">--</);
   assert.match(markup, /Aquecimento desligado/);
   assert.match(markup, /class="control number-control climate-number-control"><button[^>]+data-manual-heat="on"[^>]+role="switch"[^>]+aria-checked="false"/);
   assert.doesNotMatch(markup, /number-stepper|data-climate-mode=/);
 }
 assert.equal(calls.length,0);const pending=card._requestManualHeat('on');card._requestManualHeat('on');assert.equal(calls.length,1);assert.deepEqual(calls[0].slice(0,3),['switch','turn_on',{entity_id:'switch.sample'}]);finish();await pending;
 const report=hass.states['switch.sample'].attributes.marao_manual_heat;report.requested=true;report.owner='manual';report.phase='manual';report.outputs[0].state='on';report.outputs[1].state='unavailable';card.hass={...hass};assert.match(card.shadowRoot.innerHTML,/Resposta parcial/);
 assert.match(card.shadowRoot.innerHTML, /data-manual-heat="off" aria-label="Desligar aquecimento">/);
 const off=card._requestManualHeat('off');assert.deepEqual(calls[1].slice(0,3),['switch','turn_off',{entity_id:'switch.sample'}]);finish();await off;
 hass.connected=false;card.hass={...hass};await card._requestManualHeat('on');await card._requestManualHeat('off');assert.equal(calls.length,2);
 hass.connected=true;card.hass={...hass};card.preview=true;await card._requestManualHeat('off');assert.equal(calls.length,2);
});

test('a thermostat with no bound sensor uses its supported power control while its reading is missing', () => {
  const ordinary = {...config, variables:{}};
  const hass = fixture();
  const thermostat = hass.states['climate.sample'];
  thermostat.attributes.current_temperature = null;
  let power = climateManualState(ordinary, hass);
  assert.equal(power.command, 'off');
  assert.equal(power.powerMode, 'off');
  assert.equal(power.canStop, true);
  thermostat.state = 'off';
  thermostat.attributes.supported_features = 256;
  power = climateManualState(ordinary, hass);
  assert.equal(power.command, 'on');
  assert.equal(power.powerService, 'turn_on');
  assert.equal(power.canStart, true);
  thermostat.attributes.supported_features = 0;
  thermostat.attributes.hvac_modes = ['off', 'heat', 'cool'];
  assert.equal(climateManualState(ordinary, hass).canStart, false);
  thermostat.attributes.hvac_modes = ['off', 'heat'];
  assert.equal(climateManualState(ordinary, hass).powerMode, 'heat');
  thermostat.attributes.current_temperature = 0;
  assert.equal(climateManualState(ordinary, hass).missing, false);
});
