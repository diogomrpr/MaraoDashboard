import {cameraImage,safePreviewData} from './preview-assets.js';
import {dishwasherPrograms} from '../examples/fixtures.js';
import {browsePlexFixture,plexPoster} from '../examples/plex-library.js';
import {periodRange} from '../../frontend_src/history-data.js';
import {controllerConfig,startConfig,controllerId,DAYS} from '../../frontend_src/schedule-model.js';

const clone=value=>structuredClone(value);
const entityPattern=/^[a-z_]+\.[a-z0-9_]+$/;
const hueSaturation=rgb=>{
  const [r,g,b]=rgb,max=Math.max(...rgb),delta=max-Math.min(...rgb);
  const sector=!delta?0:max===r?(g-b)/delta:max===g?(b-r)/delta+2:(r-g)/delta+4;
  return [Math.round(((sector*60+360)%360)*10)/10,max?Math.round(delta/max*1000)/10:0];
};
const serviceNames={
  light:['turn_on','turn_off','toggle'],switch:['turn_on','turn_off','toggle'],input_boolean:['turn_on','turn_off','toggle'],
  fan:['turn_on','turn_off','toggle','set_percentage','set_preset_mode','oscillate','set_direction'],cover:['open_cover','close_cover','stop_cover','set_cover_position'],
  lock:['lock','unlock','open'],valve:['open_valve','close_valve','stop_valve','set_valve_position'],climate:['turn_on','turn_off','set_hvac_mode','set_temperature','set_fan_mode','set_preset_mode','set_swing_mode'],
  home_connect:['start_selected_program','set_program_and_options'],number:['set_value'],input_number:['set_value'],input_select:['select_option'],select:['select_option'],scene:['turn_on'],script:['turn_on','turn_off','toggle'],button:['press'],
  alarm_control_panel:['alarm_arm_home','alarm_arm_away','alarm_arm_night','alarm_arm_vacation','alarm_arm_custom_bypass','alarm_disarm','alarm_trigger'],
  media_player:['turn_on','turn_off','toggle','media_play','media_pause','media_play_pause','media_stop','media_next_track','media_previous_track','media_seek','volume_set','volume_mute','volume_up','volume_down','select_source','play_media'],
  remote:['send_command','turn_on','turn_off'],vacuum:['start','pause','stop','return_to_base','locate','set_fan_speed','send_command'],automation:['turn_on','turn_off','toggle','trigger'],timer:['start','cancel','finish'],homeassistant:['turn_on','turn_off','toggle','reload_config_entry'],
};
export const simulatedServices=Object.fromEntries(Object.entries(serviceNames).map(([domain,names])=>[domain,Object.fromEntries(names.map(name=>[name,{name,fields:{}}]))]));
export const unsupported=operation=>new Error(`Not available in the website preview: ${operation}`);

export function createSimulation({states={},config={},scenario={},language='en',theme='light',dashboard={},onChange=()=>{},onService}={}) {
  const flags=scenario.simulation||{}, store=clone(safePreviewData(states)), records=new Map(),helpers={input_select:[],timer:[]},subscriptions=new Set();let helperCount=0,disposed=false;
  const climateTimeouts = new Map();
  const climateMembers = config.entity_type === 'climate' && Array.isArray(config.entities) ? config.entities : [];
  const climateCountdowns = new Map();
  for (const card of [config, ...climateMembers]) {
    const climate = card?.entity_id || card?.entity;
    if (typeof climate !== 'string' || !climate.startsWith('climate.') || !store[climate]) continue;
    for (const action of ['on', 'off']) {
      const helper = card.variables?.[action + '_timer_entity'];
      if (helper && !climateCountdowns.has(helper)) climateCountdowns.set(helper, {climate, action});
    }
  }
  const now=()=>new Date().toISOString();
  const cycleFinish='sensor.demo_dishwasher_finish';
  const finishIn=minutes=>new Date(Date.now()+minutes*60_000).toISOString();
  if(store[cycleFinish]&&Number.isFinite(Date.parse(store[cycleFinish].state)))store[cycleFinish].state=finishIn(35);
  const registry=Object.fromEntries(Object.values(store).map(s=>[s.entity_id,{entity_id:s.entity_id,unique_id:s.entity_id.replace('.','_'),device_id:s.entity_id,config_entry_id:'demo-'+s.entity_id.split('.')[0],platform:s.entity_id.startsWith('camera.')?'frigate':s.entity_id.split('.')[0],name:s.attributes?.friendly_name}]));
  const dishwasherDevice='demo-dishwasher';
  const selectedProgram='select.demo_dishwasher_next', activeProgram='select.demo_dishwasher_active';
  const dishwasherPower='switch.demo_dishwasher_power';
  const cameras=Array.isArray(config.cameras)?config.cameras:[{entity:config.entity_id||config.entity,...config.variables}];
  for(const camera of cameras){if(!camera?.entity||!registry[camera.entity])continue;const platform=camera.event_provider||camera.provider||'frigate';registry[camera.entity].platform=platform==='unifi_protect'?'unifiprotect':platform;registry[camera.entity].unique_id=camera.entity.split('.')[1]+'-outdoor';if(store[camera.entity])store[camera.entity].attributes={...store[camera.entity].attributes,client_id:camera.frigate_instance_id||'demo',camera_name:camera.frigate_camera||camera.entity.split('.')[1],entity_picture:cameraImage};}
  for(const entry of Object.values(registry)){
    if(store[selectedProgram]&&/^[^.]+\.(?:demo_)?dishwasher(?:_|$)/.test(entry.entity_id))
      Object.assign(entry,{platform:'home_connect',device_id:dishwasherDevice});
  }
  if(registry[selectedProgram])registry[selectedProgram].translation_key='selected_program';
  if(registry[activeProgram])registry[activeProgram].translation_key='active_program';
  if(registry[dishwasherPower])registry[dishwasherPower].translation_key='power';
  const emit=()=>{if(disposed)return;hass={...hass,states:flags.loading?undefined:{...store}};onChange(hass);for(const cb of subscriptions)cb({event_type:'state_changed',data:{}});};
  let lightRequest = 0;
  const write=(id,value,attributes={},contextId='documentation')=>{if(!entityPattern.test(id))throw unsupported('invalid entity');const prior=store[id]||{entity_id:id,attributes:{friendly_name:id.split('.')[1].replaceAll('_',' ')},last_changed:now()};store[id]={...prior,state:String(value),attributes:{...prior.attributes,...attributes},last_updated:now(),...(prior.state!==String(value)?{last_changed:now()}:{}),context:{id:contextId,parent_id:null,user_id:'demo-user'}};};
  const dataGuard=async(operation)=>{if(flags.loading)return new Promise(()=>{});if(flags.failure)throw new Error('Simulated request failed. Choose another scenario to retry.');if(flags.disconnected)throw new Error('Disconnected');};
  const connection={connected:!flags.disconnected,subscribeEvents:async(callback)=>{subscriptions.add(callback);return()=>subscriptions.delete(callback);},subscribeMessage:async(callback,message)=>{if(message.type==='weather/subscribe_forecast'){queueMicrotask(()=>callback({forecast:forecast(message.forecast_type)}));return()=>{};}throw unsupported(message.type);}};
  const forecast=(type='daily')=>Array.from({length:type==='hourly'?24:7},(_,i)=>({datetime:new Date(Date.now()+i*(type==='hourly'?3600000:86400000)).toISOString(),condition:['sunny','partlycloudy','cloudy','rainy'][i%4],temperature:20+i%4,...(type==='hourly'?{}:{templow:12+i%3}),precipitation:i%3,precipitation_probability:(i%4)*20,wind_speed:8+i}));
  let hass={language,locale:{language,number_format:'language',time_format:'24',date_format:'language',first_weekday:'monday'},user:{id:'demo-user',name:'Alex (fictional)',is_admin:true},connected:!flags.disconnected,connection,states:flags.loading?undefined:store,entities:registry,devices:Object.fromEntries(Object.values(registry).map(e=>[e.device_id,{id:e.device_id,name:e.name,manufacturer:'Marao demo'}])),areas:{living_room:{name:'Living room'},kitchen:{name:'Kitchen'}},services:simulatedServices,themes:{darkMode:theme==='dark'},config:{time_zone:'Europe/Lisbon',unit_system:{temperature:'°C',length:'km',mass:'kg',volume:'L'},currency:'EUR',components:['automation','timer','input_select','weather']},localize:()=>undefined,hassUrl:path=>String(path).startsWith('/api/plex_image_proxy/')?plexPoster(path):String(path).startsWith('data:image/')?path:cameraImage,formatEntityState:(state,value=state?.state)=>dishwasherPrograms[value]?.[language==='pt'?1:0]||value||'',formatEntityAttributeValue:(state,key)=>String(state?.attributes?.[key]??''),callService,callWS,callApi};

  function targets(data){return [...new Set([data.entity_id].flat().filter(id=>typeof id==='string'))];}
  function scheduleClimateExpiry(id, end) {
    // Browser timeouts have a signed 32-bit millisecond limit.
    const delay = Math.min(2147483647, Math.max(0, end - Date.now()));
    climateTimeouts.set(id, setTimeout(() => {
      if (disposed || store[id]?.state !== 'active' || Date.parse(store[id].attributes.finishes_at) !== end) return;
      if (Date.now() < end) scheduleClimateExpiry(id, end);
      else callService('timer','finish',{entity_id:id}).catch(error=>{ if (!disposed) console.error(error); });
    }, delay));
  }

  async function callService(domain,service,data={}) {
    onService?.({domain,service,data:clone(data)});
    await dataGuard(`${domain}.${service}`);
    if(!serviceNames[domain]?.includes(service))throw unsupported(`${domain}.${service}`);
    if(domain==='homeassistant' && service==='reload_config_entry'){
      if(!Object.values(registry).some(entity=>entity.config_entry_id===data.entry_id))throw unsupported('unknown integration target');
      return;
    }
    if(domain==='home_connect'){
      if(data.device_id!==dishwasherDevice||!store[selectedProgram])throw unsupported('choose the fictional dishwasher');
      const selected=store[selectedProgram];
      const named=service==='set_program_and_options';
      const fields=named?['device_id','affects_to','program']:['device_id'];
      if((named&&data.affects_to!=='active_program')||Object.keys(data).some(key=>!fields.includes(key)))
        throw unsupported('unsupported dishwasher program or options request');
      const program=named?data.program:selected.state;
      const runnable=store[activeProgram]?.attributes.options;
      if(!selected.attributes.options.includes(program)||(named&&Array.isArray(runnable)&&!runnable.includes(program)))
        throw new Error('Choose an available dishwasher program.');
      const ready=store['sensor.dishwasher']?.state==='ready'&&['closed','locked'].includes(store['sensor.demo_dishwasher_door']?.state);
      const required=[dishwasherPower,'binary_sensor.demo_dishwasher_connected','binary_sensor.demo_dishwasher_remote_control','binary_sensor.demo_dishwasher_remote_start'];
      if(!ready||!required.every(id=>store[id]?.state==='on'))throw new Error('The demonstration dishwasher is not ready.');
      // A named start has no settings from a previously selected program.
      const delay=named?0:Number(store['number.demo_dishwasher_delay']?.state||0);
      write(activeProgram,program);
      write('sensor.dishwasher',delay>0?'delayedstart':'running');
      write('sensor.dishwasher_progress',0);
      write(cycleFinish,finishIn(60+delay/60));
      emit();return {};
    }
    const ids=targets(data);if(!ids.length)throw unsupported('choose a demo entity');
    const lightContext = ids.every(id => id.startsWith('light.')) && ['light','homeassistant'].includes(domain)
      ? {id:`demo-light-${++lightRequest}`, parent_id:null, user_id:'demo-user'} : null;
    for(const id of ids){
      const state=store[id];if(!state)throw new Error(`No fictional state for ${id}. Choose a demo entity.`);if(['unknown','unavailable'].includes(state.state))throw new Error('Entity is unavailable');
      const attrs=state.attributes||{};let value=state.state,next={};
      if(['turn_on','turn_off','toggle'].includes(service))value=service==='toggle'?(state.state==='off'?'on':'off'):service==='turn_on'?'on':'off';
      if(id==='button.demo_dishwasher_stop'&&domain==='button'&&service==='press'){
        if(!['running','delayedstart','paused'].includes(store['sensor.dishwasher']?.state))throw new Error('There is no demonstration cycle to stop.');
        write('sensor.dishwasher','ready');
        write(activeProgram,'unknown');
        write('sensor.dishwasher_progress','unavailable');
        write(cycleFinish,'unavailable');
      }
      if(id===selectedProgram&&domain==='select'&&store[dishwasherPower]?.state!=='on')
        throw new Error('The dishwasher must be powered on to change its selected program.');
      if(id===dishwasherPower&&domain==='switch'&&value!==state.state){
        if(!['ready','idle','inactive','finished','finish'].includes(store['sensor.dishwasher']?.state)||
          !['binary_sensor.demo_dishwasher_connected','binary_sensor.demo_dishwasher_remote_control'].every(id=>store[id]?.state==='on'))
          throw new Error('Dishwasher power control is unavailable.');
        write('sensor.dishwasher',value==='on'?'ready':'inactive');
        write(activeProgram,'unknown');
      }
      if (domain === 'switch' && attrs.marao_manual_heat?.version === 1 && ['turn_on','turn_off'].includes(service)) {
        const report = attrs.marao_manual_heat;
        const requested = service === 'turn_on';
        next.marao_manual_heat = {...report, requested, owner:requested ? 'manual' : 'automatic', phase:requested ? 'manual' : 'idle',
          outputs:report.outputs.map(output => ['on','off'].includes(output.state) ? {...output, state:value} : output)};
      }
      if(domain==='light'&&service==='turn_on'){
        next={...data,...('brightness_pct'in data?{brightness:Math.round(data.brightness_pct*2.55)}:{})};
        if(Array.isArray(data.hs_color)){
          const [h,s]=data.hs_color, saturation=s/100;
          next.rgb_color=[5,3,1].map(offset=>{const k=(offset+h/60)%6;return Math.round(255*(1-saturation*Math.max(0,Math.min(k,4-k,1))));});
          next.color_mode=attrs.supported_color_modes?.includes('hs')?'hs':'rgb';
        }
        if(Number.isFinite(data.color_temp_kelvin)){
          // Fictional white-temperature tint; real devices supply their own converted RGB.
          const fraction=Math.max(0,Math.min(1,(data.color_temp_kelvin-(attrs.min_color_temp_kelvin||2000))/((attrs.max_color_temp_kelvin||6500)-(attrs.min_color_temp_kelvin||2000))));
          next.rgb_color=[255-35*fraction,160+75*fraction,80+175*fraction].map(Math.round);next.hs_color=hueSaturation(next.rgb_color);next.color_mode='color_temp';
        }
      }
      if(service==='set_percentage'){next.percentage=data.percentage;value=data.percentage?'on':'off';}
      if(service==='set_preset_mode')next.preset_mode=data.preset_mode;
      if(service==='set_direction')next.direction=data.direction;
      if(service==='oscillate')next.oscillating=data.oscillating;
      if(['cover','valve'].includes(domain)){const pos=service.startsWith('open_')?100:service.startsWith('close_')?0:service.startsWith('set_')?Number(data.position):Number(attrs.current_position||0);next.current_position=pos;value=pos?'open':'closed';}
      if(domain==='lock')value=service==='lock'?'locked':service==='unlock'?'unlocked':'open';
      if(domain==='climate'){if(service==='set_hvac_mode')value=data.hvac_mode;else if(service==='turn_on')value=attrs.hvac_modes?.find(mode=>mode!=='off')||'heat';if(service==='set_temperature')next={temperature:data.temperature??attrs.temperature,target_temp_low:data.target_temp_low??attrs.target_temp_low,target_temp_high:data.target_temp_high??attrs.target_temp_high};if(service==='set_fan_mode')next.fan_mode=data.fan_mode;if(service==='set_swing_mode')next.swing_mode=data.swing_mode;next.hvac_action=value==='off'?'off':value==='cool'?'cooling':'heating';}
      if(['number','input_number'].includes(domain))value=data.value;
      if(['input_select','select'].includes(domain)){if(attrs.options&&!attrs.options.includes(data.option))throw new Error('Choose a valid option');value=data.option;}
      if(domain==='alarm_control_panel')value=service==='alarm_disarm'?'disarmed':service==='alarm_trigger'?'triggered':service.replace('alarm_arm_','armed_');
      if(domain==='media_player'){
        if(service==='media_play')value='playing';if(service==='media_pause'||service==='media_stop')value='paused';if(service==='media_play_pause')value=state.state==='playing'?'paused':'playing';
        if(service==='volume_set')next.volume_level=data.volume_level;if(service==='volume_up'||service==='volume_down')next.volume_level=Math.max(0,Math.min(1,(attrs.volume_level||0)+(service==='volume_up'?.1:-.1)));
        if(service==='volume_mute')next.is_volume_muted=data.is_volume_muted;if(service==='select_source')next.source=data.source;if(service==='media_seek')next.media_position=data.seek_position;
        if(service==='media_next_track'||service==='media_previous_track')next.media_title=service==='media_next_track'?'Another morning':'A morning at home';if(service==='play_media'){value='playing';next.source=data.media_content_id;}
      }
      if(domain==='vacuum'){value=({start:'cleaning',pause:'paused',stop:'idle',return_to_base:'docked',send_command:'cleaning'})[service]||value;if(service==='set_fan_speed')next.fan_speed=data.fan_speed;}
      if(domain==='timer') {
        value=service==='start'?'active':'idle';
        const countdown = climateCountdowns.get(id);
        if (countdown) {
          clearTimeout(climateTimeouts.get(id));
          climateTimeouts.delete(id);
          next.finishes_at = null;
          if (service === 'start') {
            const delay = Number(data.duration) * 1000;
            if (!Number.isFinite(delay) || delay <= 0) throw unsupported('invalid countdown');
            const end = Date.now() + delay;
            next.finishes_at = new Date(end).toISOString();
            scheduleClimateExpiry(id, end);
          } else if (service === 'finish' && state.state === 'active') {
            await callService('climate','turn_' + countdown.action,{entity_id:countdown.climate});
          }
        }
      }
      if(domain==='scene'||domain==='button')value=now();
      delete next.entity_id;write(id,value,next,lightContext?.id);
    }
    emit();return lightContext ? {context:lightContext} : {};
  }

  function mediaBrowse(id){
    if(flags.partialFailure&&id?.includes('netatmo'))throw new Error('Simulated recording source failed');
    if(id==='media-source://netatmo')return {children:Object.values(registry).filter(e=>e.platform==='netatmo').map(e=>({media_content_id:'media-source://netatmo/events/'+e.entity_id.split('.')[1],can_expand:true,title:e.name}))};
    if(id?.startsWith('media-source://netatmo/events/')){const parts=id.split('/');if(parts.length>5)return {thumbnail:cameraImage};return {children:flags.empty?[]:[0,1,2].map(i=>({media_content_id:id+'/'+Math.floor((Date.now()-i*3600000)/1000),can_play:true,title:'Recording',media_class:'video'}))};}
    if(id==='media-source://unifiprotect')return {children:Object.values(registry).filter(e=>e.platform==='unifiprotect'||e.platform==='unifi_protect').map(e=>({title:e.name,media_content_id:'media-source://unifiprotect/demo:camera:'+e.entity_id.split('.')[1],thumbnail:'/api/camera_proxy/'+e.entity_id,can_expand:true}))};
    if(id?.startsWith('media-source://unifiprotect/')){if(id.includes(':recent:'))return {children:flags.empty?[]:[0,1,2].map(i=>({media_content_id:id.replace(/:recent:.*$/,'')+':event:'+i,title:`Today 5s Object Detection - ${i?'Vehicle':'Person'}`,timestamp:Date.now()/1000-i*3600,can_play:true}))};return {children:[{media_content_id:id+':all',can_expand:true}]};}
    throw unsupported('media source');
  }
  async function callWS(message) {
    await dataGuard(message.type);
    const {type}=message;
    if(type==='media_player/browse_media'){
      if(message.entity_id!=='media_player.plex')throw unsupported('choose the fictional Plex client');
      return browsePlexFixture(message.media_content_id,flags);
    }
    if(type==='auth/sign_path'&&/^\/api\/plex_image_proxy\/demo-plex\/\d+$/.test(message.path))return {path:message.path+'?docs=1'};
    if(type==='get_states')return clone(Object.values(store));
    if(type==='get_config')return clone(hass.config);
    if(type==='get_services')return clone(simulatedServices);
    if(type==='config/entity_registry/list')return clone(Object.values(registry));
    if(type==='config/device_registry/list')return clone(Object.values(hass.devices));
    if(type==='config/area_registry/list')return Object.entries(hass.areas).map(([area_id,area])=>({area_id,...area}));
    if(type==='weather/get_forecasts')return {[message.entity_id||'weather.home']:{forecast:forecast()}};
    if(type==='lovelace/config')return clone(dashboard);
    if(type==='frigate/events/get'){if(flags.partialFailure&&String(message.cameras?.[0]).includes('garden'))throw new Error('Simulated camera source failed');return flags.empty?[]:[0,1,2,3].map(i=>({id:'demo-'+i,camera:message.cameras?.[0],label:['person','car','dog','person'][i],start_time:Date.now()/1000-i*3600,end_time:Date.now()/1000-i*3600+12,has_clip:false,has_snapshot:true}));}
    if(type==='media_source/browse_media')return mediaBrowse(message.media_content_id);
    if(type==='media_source/resolve_media'){if(!String(message.media_content_id).includes('eventthumb'))throw unsupported('recording playback');return {url:cameraImage,mime_type:'image/svg+xml'};}
    if(type==='auth/sign_path'){if(!/^\/api\/frigate\//.test(message.path))throw unsupported('signed path');if(message.path.endsWith('.mp4'))throw unsupported('clip playback');return {path:cameraImage};}
    if(type==='energy/get_prefs')return {energy_sources:[],device_consumption:[]};
    if(type==='recorder/get_statistics_metadata')return (message.statistic_ids||[]).map(id=>({statistic_id:id,has_sum:true,has_mean:true,statistics_unit_of_measurement:store[id]?.attributes.unit_of_measurement||'kWh',unit_of_measurement:store[id]?.attributes.unit_of_measurement||'kWh'}));
    if(type==='recorder/statistics_during_period'){
      const end=Date.parse(message.end_time)||Date.now(),start=Date.parse(message.start_time)||end-86400000;
      return Object.fromEntries((message.statistic_ids||[]).map(id=>{
        const rows=[];let sum=20;
        for(let time=start;!flags.empty&&time<end;){
          const next=Math.min(end,message.period==='day'?+periodRange(time,0,'day',hass.config.time_zone).end:time+3600000);
          const hourly = flags.hourlyEnergy;
          const change=message.period==='day'?6.8:hourly?.[rows.length % 24] ?? .4;
          sum+=change;
          rows.push({start:time,end:next,change,mean:100+rows.length*5,min:80,max:300,sum,state:sum});
          time=next;
        }
        return [id,rows];
      }));
    }
    const helper=/^(input_select|timer)\/(list|create|update|delete)$/.exec(type);
    if(helper){const [,domain,operation]=helper,list=helpers[domain];if(operation==='list')return clone(list);if(operation==='create'){const id='docs_'+(++helperCount),{type:_,...data}=message,record={id,...data};list.push(record);const entity_id=domain+'.'+id;registry[entity_id]={entity_id,unique_id:id,platform:domain};write(entity_id,domain==='timer'?'idle':record.options[0],{friendly_name:record.name,...(record.options?{options:record.options}:{})});emit();return clone(record);}const id=message[domain+'_id'],index=list.findIndex(item=>item.id===id);if(index<0)throw new Error('Helper missing');if(operation==='delete'){list.splice(index,1);delete store[domain+'.'+id];delete registry[domain+'.'+id];}else{const {type:_,[domain+'_id']:ignored,...data}=message;list[index]={...list[index],...data};write(domain+'.'+id,store[domain+'.'+id]?.state||'paused',{options:list[index].options});}emit();return {};}
    if(type==='fire_event'&&message.event_type==='marao_schedule_request'){const request=message.event_data,record=records.get(controllerId(request.collection_id)),manifest=record?.variables?.marao_schedule;if(!manifest)throw new Error('Demo schedule collection missing');if(request.kind==='select')write(manifest.selection.entity_id,request.group);else if(request.kind==='stop'){const target=manifest.targets.find(t=>t.entity_id===request.target);if(!target)throw unsupported('schedule target');write(target.entity_id,target.entity_id.startsWith('valve.')?'closed':'off');write(target.mode.entity_id,'idle');write(target.timer.entity_id,'idle');}else throw unsupported('schedule request '+request.kind);emit();return {};}
    throw unsupported(type);
  }
  async function callApi(method,path,body) {
    await dataGuard(path);
    if(method==='GET'&&path.startsWith('history/period/')){const url=new URL(path,'https://marao.example'),end=Date.parse(url.searchParams.get('end_time'))||Date.now(),start=Date.parse(url.pathname.slice('/history/period/'.length))||end-86400000;return (url.searchParams.get('filter_entity_id')||'').split(',').map(id=>flags.empty?[]:Array.from({length:49},(_,i)=>{const seed=store[id]||{state:'0',attributes:{}};const numeric=Number(seed.state),time=new Date(start+(end-start)*i/48).toISOString();return {...clone(seed),entity_id:id,state:Number.isFinite(numeric)?String(Math.max(0,numeric*(.75+.2*Math.sin(i/4)))):i%6<3?'on':'off',last_changed:time,last_updated:time};}));}
    if(method==='GET'&&path.startsWith('logbook/')){const url=new URL(path,'https://marao.example'),start=Date.parse(url.pathname.slice('/logbook/'.length)),end=Date.parse(url.searchParams.get('end_time'));return flags.empty?[]:(url.searchParams.get('entity')||'').split(',').map((entity_id,index)=>({entity_id,when:new Date(start+(end-start)*.5+index*60000).toISOString(),state:store[entity_id]?.state||'on',context_user_id:'demo-user'}));}
    const automation=/^config\/automation\/config\/(.+)$/.exec(path);
    if(automation){const id=decodeURIComponent(automation[1]);if(method==='GET'){if(!records.has(id))throw Object.assign(new Error('Not found'),{status_code:404});return clone(records.get(id));}if(method==='POST'){records.set(id,clone(body));const entity='automation.'+id;write(entity,store[entity]?.state||(body.initial_state===false?'off':'on'),{id,friendly_name:body.alias});emit();return {}; }if(method==='DELETE'){records.delete(id);delete store['automation.'+id];emit();return {};}}
    throw unsupported(`${method} ${path}`);
  }
  function seedSchedules(){
    if(!config.group_id||!config.targets?.length||flags.empty||scenario.id==='setup')return;
    const id=config.group_id,selection={domain:'input_select',storage_id:'docs_selection',entity_id:'input_select.docs_selection',baseline:{id:'docs_selection',name:'Demo selection',options:['paused']}};
    helpers.input_select.push({...selection.baseline,options:['paused','morning','evening']});write(selection.entity_id,'morning',{options:['paused','morning','evening']});
    const bound=(config.targets||[]).map((entity_id,i)=>{const mode={domain:'input_select',storage_id:'docs_mode_'+i,entity_id:'input_select.docs_mode_'+i,baseline:{id:'docs_mode_'+i,name:'Demo mode',options:['idle','timed','on_only','stopping']}},timer={domain:'timer',storage_id:'docs_timer_'+i,entity_id:'timer.docs_timer_'+i,baseline:{id:'docs_timer_'+i,name:'Demo timer',duration:0,restore:true}};helpers.input_select.push(mode.baseline);helpers.timer.push(timer.baseline);write(mode.entity_id,'idle',{options:mode.baseline.options});write(timer.entity_id,'idle');return {entity_id,mode,timer};});
    const manifest={id,name:config.name||'Garden schedules',status:'ready',selection,targets:bound,groups:[{id:'morning',name:'Morning'},{id:'evening',name:'Evening'}],schedules:[]};
    if(bound.length){const timer={id:'demo_timer',name:'Morning watering',timer_group_id:'morning',targets:bound.map(t=>t.entity_id),days:DAYS.slice(0,5),time:'07:30',stop_mode:'none',action:'on'},record=startConfig(timer,manifest),entity='automation.'+record.id;records.set(record.id,record);write(entity,'on',{id:record.id,friendly_name:record.alias});manifest.schedules.push({...record.variables.marao_schedule,automation_entity:entity,weekday_numbers:[0,1,2,3,4]});}
    const record=controllerConfig(manifest);records.set(record.id,record);write('automation.'+record.id,'on',{id:record.id,friendly_name:record.alias});
  }
  seedSchedules();
  return {get hass(){return hass;},get states(){return store;},dispose(){disposed=true;subscriptions.clear();for(const timeout of climateTimeouts.values())clearTimeout(timeout);climateTimeouts.clear();},callService,callWS,callApi};
}
