// Scoped safe-controller integration check; never touches a household output.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),YAML=require('yaml');
const client=require('./client'),root=path.resolve(__dirname,'..');
const reference=YAML.parse(fs.readFileSync(root+'/docs/examples/manual-heating/package.yaml','utf8'));
const config=client.readConfig();assert.equal(new URL(config.url).hostname,'192.168.0.28');
const prefix='marao_manual_heat_check_'+Date.now().toString(36),created=[],scripts=[],automations=[];
let ws,climate,originalClimate,backup;
const api=(method,path,data)=>client.api(config,method,path,data);
const service=(domain,action,data)=>api('POST','/api/services/'+domain+'/'+action,data);
const state=id=>api('GET','/api/states/'+id);
const wait=async(id,predicate)=>{const deadline=Date.now()+12000;while(Date.now()<deadline){const value=await state(id);if(predicate(value))return value;await new Promise(done=>setTimeout(done,150));}throw Error('Safe fixture state did not settle: '+id);};
const memory=phase=>({v:1,phase,previous:'heat'});
(async()=>{
 ws=await client.connect(config);
 const states=await api('GET','/api/states');
 assert.ok(!states.some(s=>s.entity_id.startsWith('script.')&&s.state==='on'),'Wait for existing disposable scripts before fixture reload');
 climate=states.find(s=>s.entity_id.startsWith('climate.marao_dashboard_test_')&&['heat','off'].every(mode=>s.attributes?.hvac_modes?.includes(mode))&&!['unknown','unavailable'].includes(s.state));assert.ok(climate,'A safe fake climate fixture is required');originalClimate=climate;
 backup=path.join(os.tmpdir(),prefix+'-backup.json');fs.writeFileSync(backup,JSON.stringify({climate:originalClimate}),{mode:0o600});
 const helpers={};
 for(const [name,domain] of [['request','input_boolean'],['valid','input_boolean'],['permission','input_boolean'],['output_a','input_boolean'],['output_b','input_boolean'],['memory','input_text']]){
  const value=await ws.call({type:domain+'/create',name:prefix+' '+name,...(domain==='input_text'?{max:255}:{})});
  assert.equal(typeof value.id,'string');helpers[name]=domain+'.'+value.id;created.push({domain,id:value.id});
 }
 const controllerKey=prefix+'_controller',adapterKey=prefix+'_adapter',automationKey=prefix+'_reconcile';
 const z={climate:climate.entity_id,temperature:'sensor.'+prefix+'_temperature',valid:helpers.valid,permission:helpers.permission,request:helpers.request,memory:helpers.memory,adapter:'script.'+adapterKey,outputs:[helpers.output_a,helpers.output_b]};
 const controller=structuredClone(reference.script.marao_manual_heat);controller.alias=controllerKey;controller.variables.zones={sample_zone:z};
 const adapter=structuredClone(reference.script.sample_climate_dispatch);adapter.alias=adapterKey;adapter.variables.z=z;
 const convert=value=>{if(Array.isArray(value))return value.map(convert);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,convert(item)]));return value==='switch.turn_on'?'input_boolean.turn_on':value==='switch.turn_off'?'input_boolean.turn_off':value;};
 await api('POST','/api/config/script/config/'+adapterKey,convert(adapter));scripts.push(adapterKey);
 await api('POST','/api/config/script/config/'+controllerKey,controller);scripts.push(controllerKey);
 await service('script','reload',{});
 await service('input_text','set_value',{entity_id:helpers.memory,value:JSON.stringify({v:1,phase:'idle',previous:'off'})});
 await service('input_boolean','turn_on',{entity_id:helpers.permission});await service('climate','set_hvac_mode',{entity_id:climate.entity_id,hvac_mode:'heat'});
 await wait('script.'+controllerKey,s=>['on','off'].includes(s.state));
 const call=command=>service('script',controllerKey,{zone:'sample_zone',command});
 await call('on');await wait(helpers.output_a,s=>s.state==='on');await wait(helpers.output_b,s=>s.state==='on');assert.equal((await state(climate.entity_id)).state,'off');assert.equal(JSON.parse((await state(helpers.memory)).state).previous,'heat');
 await call('on');assert.equal((await state(helpers.output_a)).state,'on');
 // Clear one fake member: the request and its physically partial state persist.
 await service('input_boolean','turn_off',{entity_id:helpers.output_b});await call('reconcile');assert.equal((await state(helpers.output_a)).state,'on');assert.equal((await state(helpers.output_b)).state,'off');
 // No browser/card exists: the single backend automation must restore heat.
 const automation=structuredClone(reference.automation[0]);automation.id=automationKey;automation.alias=automationKey;automation.variables.zones={sample_zone:z};
 automation.triggers=automation.triggers.filter(t=>t.trigger==='state');automation.triggers[0].entity_id=[helpers.valid,helpers.permission,...z.outputs,helpers.request,climate.entity_id];automation.actions[0].repeat.sequence[0].action='script.'+controllerKey;
 await api('POST','/api/config/automation/config/'+automationKey,automation);automations.push(automationKey);await service('automation','reload',{});
 await service('input_boolean','turn_on',{entity_id:helpers.valid});await wait(climate.entity_id,s=>s.state==='heat');await wait(helpers.request,s=>s.state==='off');await wait(helpers.memory,s=>JSON.parse(s.state).phase==='idle');
 assert.equal((await state(helpers.output_a)).state,'off');assert.equal((await state(helpers.output_b)).state,'off');
 // Explicit stop wins and temperature recovery does not restore heat afterward.
 await service('input_boolean','turn_off',{entity_id:helpers.valid});await call('on');await service('input_boolean','turn_off',{entity_id:helpers.request});await call('off');await wait(climate.entity_id,s=>s.state==='off');await service('input_boolean','turn_on',{entity_id:helpers.valid});await new Promise(done=>setTimeout(done,250));assert.equal((await state(climate.entity_id)).state,'off');
 // Simulate restored persisted request with physically off outputs: startup must
 // not replay an energizing action, regardless of the previous heat mode.
 await service('input_boolean','turn_off',{entity_id:helpers.valid});await service('input_text','set_value',{entity_id:helpers.memory,value:JSON.stringify(memory('manual'))});await service('input_boolean','turn_on',{entity_id:helpers.request});await call('startup');assert.equal((await state(helpers.output_a)).state,'off');assert.equal((await state(helpers.output_b)).state,'off');
 console.log(JSON.stringify({target:'192.168.0.28',manualStart:true,partialFeedback:true,browserFreeRecovery:true,stopRemainsOff:true,startupNoReplay:true,backup}));
})().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(async()=>{
 const failures=[];
 for(const id of automations.reverse())try{await api('DELETE','/api/config/automation/config/'+id);}catch{failures.push('automation cleanup');}
 // Cut only the safe helpers created by this run before deleting their scripts.
 for(const item of created.filter(x=>x.domain==='input_boolean'))try{await service('input_boolean','turn_off',{entity_id:item.domain+'.'+item.id});}catch{failures.push('safe helper cleanup');}
 if(originalClimate)try{await service('climate','set_hvac_mode',{entity_id:originalClimate.entity_id,hvac_mode:originalClimate.state});}catch{failures.push('fake climate restoration');}
 for(const id of scripts.reverse())try{await api('DELETE','/api/config/script/config/'+id);}catch{failures.push('script cleanup');}
 try{if(scripts.length)await service('script','reload',{});if(automations.length)await service('automation','reload',{});}catch{failures.push('temporary definition unload');}
 for(const item of created.reverse())try{await ws.call({type:item.domain+'/delete',[item.domain+'_id']:item.id});}catch{failures.push('helper deletion');}
 ws?.close();if(failures.length){console.error('Cleanup incomplete: '+failures.join(', '));process.exitCode=1;}else console.log('Temporary safe fixtures removed; original fake climate mode restored.');
});
