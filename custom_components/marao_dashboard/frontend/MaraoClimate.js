import { languageCode, formatLocale } from './MaraoLocale.js';
export function climateConfigError(variables = {}, hass) {
  variables ||= {};
  const pt=languageCode(hass) === 'pt';
  if(Object.hasOwn(variables,'enable_popup') && typeof variables.enable_popup!=='boolean')return pt?'Ativar popup de climatização tem de ser um valor booleano.':'Enable climate popup must be a boolean.';
  if(variables.humidity_entity!=null && variables.humidity_entity!=='' && (typeof variables.humidity_entity!=='string' || !/^sensor\.[a-z0-9_]+$/.test(variables.humidity_entity)))return pt?'Escolha um sensor de humidade.':'Choose a humidity sensor.';
  for(const [key,domain,label,ptLabel] of [['temperature_entity','sensor','Choose a temperature sensor.','Escolha um sensor de temperatura.'],['manual_heat_entity','switch','Choose a manual heating switch.','Escolha um interruptor de aquecimento manual.']]) {
    if(variables[key]!=null&&variables[key]!==''&&(typeof variables[key]!=='string'||!new RegExp('^'+domain+'\\.[a-z0-9_]+$').test(variables[key])))return pt?ptLabel:label;
  }
  return '';
}
export function climateHumidity(variables,hass) {
  if(!variables?.humidity_entity)return null;
  const raw=hass?.states?.[variables.humidity_entity]?.state;
  const value=typeof raw==='string'&&raw.trim()!==''?Number(raw):NaN;
  return Number.isFinite(value)&&value>=0&&value<=100?new Intl.NumberFormat(formatLocale(hass),{style:'percent',maximumFractionDigits:1}).format(value/100):'—';
}

// Only the selected raw sensor and the controller's explicit validity signal
// can establish a reading; climate.current_temperature may be retained data.
export function climateManualState(config = {}, hass = {}) {
  hass ||= {};
  const variables=config.variables||{},sensor=variables.temperature_entity,target=variables.manual_heat_entity;
  if(!sensor)return {configured:false,missing:false};
  const source=hass.states?.[sensor],raw=source?.state,number=typeof raw==='string'&&raw.trim()!==''?Number(raw):NaN;
  const logical=hass.states?.[target],report=logical?.attributes?.marao_manual_heat;
  const identity=report?.climate_entity===(config.entity||config.entity_id)&&report?.temperature_entity===sensor;
  const outputs=Array.isArray(report?.outputs)?report.outputs:[];
  const valid=report?.version===1&&identity&&typeof report.temperature_valid==='boolean'&&typeof report.heat_permitted==='boolean'&&typeof report.requested==='boolean'
    && ['automatic','manual','transition'].includes(report.owner)&&['idle','entering','manual','stopping','restoring','interrupted','error'].includes(report.phase)
    && outputs.length>0&&new Set(outputs.map(output=>output?.entity_id)).size===outputs.length
    && outputs.every(output=>typeof output?.entity_id==='string'&&/^(switch|input_boolean)\.[a-z0-9_]+$/.test(output.entity_id)&&['on','off','unknown','unavailable'].includes(output.state));
  const readingValid=Number.isFinite(number)&&!(valid&&report.temperature_valid===false);
  let temperature=readingValid?number:null;
  const unit=source?.attributes?.unit_of_measurement,targetUnit=hass.states?.[config.entity||config.entity_id]?.attributes?.temperature_unit||hass.config?.unit_system?.temperature;
  if(temperature!==null&&unit&&targetUnit&&unit!==targetUnit){
    const c=unit==='°F'?(temperature-32)*5/9:unit==='K'?temperature-273.15:unit==='°C'?temperature:null;
    temperature=c===null?null:targetUnit==='°F'?c*9/5+32:targetUnit==='K'?c+273.15:targetUnit==='°C'?c:null;
  }
  const connected=hass.connected!==false&&hass.connection?.connected!==false&&typeof hass.callService==='function';
  const ready=connected&&/^switch\.[a-z0-9_]+$/.test(target||'')&&['on','off'].includes(logical?.state);
  const on=outputs.filter(output=>output?.state==='on').length,off=outputs.filter(output=>output?.state==='off').length;
  const status=!valid?'unconfirmed':on===outputs.length?'on':off===outputs.length?'off':'partial';
  const missing=temperature===null;
  const fallback=missing||Boolean(valid&&(report.requested||report.owner!=='automatic'||!['idle','interrupted'].includes(report.phase)));
  const canStart=missing&&ready&&logical.state==='off'&&valid&&report.heat_permitted&&report.temperature_valid===false&&!report.requested
    && report.owner==='automatic'&&['idle','interrupted'].includes(report.phase)&&['heat','off'].includes(hass.states?.[config.entity||config.entity_id]?.state)&&on+off===outputs.length;
  return {configured:true,missing,fallback,temperature:temperature===null?null:Math.round(temperature*100)/100,target,valid,status,on,off,total:outputs.length,
    canStart:Boolean(canStart),canStop:Boolean(ready&&(!report||identity)),error:valid&&typeof report.error==='string'?report.error:!valid&&target?'Manual heating controller is unavailable or incompatible.':''};
}
