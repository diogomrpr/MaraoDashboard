import { languageCode } from './MaraoLocale.js';

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const sensorId = id => typeof id === 'string' && /^sensor\.[a-z0-9_]+$/.test(id);
export function locationError(value) {
  if (value === undefined) return;
  if (!object(value) || value.enabled !== undefined && typeof value.enabled !== 'boolean') return 'Invalid current room settings.';
  if (value.rooms !== undefined && (!object(value.rooms) || Object.entries(value.rooms).some(([area, entry]) =>
    !area || !object(entry) || typeof entry.path !== 'string' || !entry.path.startsWith('/')))) return 'Invalid current room mappings.';
}

const labels = {
  en: {
    room:'Current room', loading:'Loading location', unavailable:'Location unavailable',
    unknown:'Room unknown', unmapped:'No room page configured', unconfigured:'Choose an Area sensor on this device',
    storage_read:'Cannot read the saved sensor. Choose one to use until reload.',
    invalid:'Choose a valid Area sensor.', newer:'Update Marao to edit this saved sensor.',
    storage:'Could not save this choice. It applies until reload.'
  },
  pt: {
    room:'Divisão atual', loading:'A carregar a localização', unavailable:'Localização indisponível',
    unknown:'Divisão desconhecida', unmapped:'Nenhuma página de divisão configurada', unconfigured:'Escolha um sensor de divisão neste dispositivo',
    storage_read:'Não foi possível ler o sensor guardado. Escolha um para usar até recarregar.',
    invalid:'Escolha um sensor de divisão válido.', newer:'Atualize o Marao para alterar o sensor guardado.',
    storage:'Não foi possível guardar a seleção. Aplica-se até recarregar.'
  }
};
export const locationLabel = (key,hass) => labels[languageCode(hass)==='pt'?'pt':'en'][key] || key;

const memoryPreferences=new Map();
export const deviceRoomPreferenceKey=(origin,root,user)=>[origin,root,user].every(v=>typeof v==='string'&&v)?JSON.stringify(['marao-device-room',origin,root,user]):null;
export const deviceRoomRecoveryKey=key=>JSON.stringify(['marao-device-room-recovery',...JSON.parse(key).slice(1)]);
function decodeRoomPreference(raw){
  if(raw===null)return {mode:'absent',raw};
  let record;try{record=JSON.parse(raw);}catch{return {mode:'invalid',error:'invalid',raw};}
  if(object(record)&&Number.isInteger(record.version)&&record.version>1)return {mode:'invalid',error:'newer',raw};
  if(record?.version===1 && record.mode==='legacy')return {mode:'none',record,raw};
  if(!object(record)||record.version!==1||!['sensor','none'].includes(record.mode)||record.mode==='sensor'&&!sensorId(record.area_sensor))return {mode:'invalid',error:'invalid',record,raw,area_sensor:typeof record?.area_sensor==='string'?record.area_sensor:''};
  return {...record,record,raw,persisted:true};
}
export function forgetDeviceRoomPreference(key){memoryPreferences.delete(key);}
export function readDeviceRoomPreference(storage,key){
  if(!key)return {mode:'loading'};
  if(memoryPreferences.has(key))return memoryPreferences.get(key);
  try{return decodeRoomPreference(storage.getItem(key));}catch{return {mode:'invalid',error:'storage_read'};}
}
export function writeDeviceRoomPreference(storage,key,choice){
  if(!key)return {mode:'loading'};
  if(!['sensor','none'].includes(choice?.mode) || choice.mode==='sensor'&&!sensorId(choice.area_sensor))return {mode:'invalid',error:'invalid'};
  let raw,record={...choice,version:1};
  const temporary=()=>{const value={...record,record,persisted:false,error:'storage'};memoryPreferences.set(key,value);return value;};
  try{raw=storage.getItem(key);}catch{return temporary();}
  const prior=decodeRoomPreference(raw);
  if(prior.error==='newer')return prior;
  if(object(prior.record))record={...prior.record,...record};
  if(record.mode!=='sensor')delete record.area_sensor;
  const replacement=JSON.stringify(record);
  try{
    storage.setItem(deviceRoomRecoveryKey(key),JSON.stringify({version:1,previous:raw,replacement}));
    // Another tab's deliberate choice must not be replaced by stale recovery.
    if(storage.getItem(key)!==raw){memoryPreferences.delete(key);return readDeviceRoomPreference(storage,key);}
    storage.setItem(key,replacement);
  }catch{return temporary();}
  memoryPreferences.delete(key);return decodeRoomPreference(replacement);
}
export function restoreDeviceRoomPreference(storage,key){
  try{
    const backup=JSON.parse(storage.getItem(deviceRoomRecoveryKey(key)));
    if(backup?.version!==1||!(backup.previous===null||typeof backup.previous==='string')||typeof backup.replacement!=='string'||storage.getItem(key)!==backup.replacement)return false;
    if(backup.previous===null)storage.removeItem(key);else storage.setItem(key,backup.previous);
    memoryPreferences.delete(key);return true;
  }catch{return false;}
}

const usable = value => typeof value === 'string' && value.trim() && !['unknown','unavailable'].includes(value.trim());

// The picker and the shortcut must agree. A scanner's fixed area and a
// device's floor or distance can also carry area_id, but are not its room.
export function areaSensorProblem(hass, id) {
  if (!sensorId(id)) return 'invalid';
  const sensor = hass?.states?.[id];
  if (!usable(sensor?.state)) return 'unavailable';
  const attrs = sensor.attributes;
  if (!usable(attrs?.area_id) || attrs.area_id.trim() !== attrs.area_id) return 'unknown';
  const entry = hass.entities?.[id];
  if (attrs.unit_of_measurement || attrs.device_class === 'distance' ||
      'area_scanner_mac' in attrs || 'area_scanner_name' in attrs ||
      entry?.platform === 'bermuda' && entry.original_name && entry.original_name !== 'Area' ||
      attrs.area_name && attrs.area_name !== sensor.state) return 'invalid';
}

export function resolveLocation(config, hass, preference, dashboard, root, origin) {
  const neutral = status => ({
    location:true, status, label:locationLabel(status,hass),
    icon:'mdi:map-marker-question-outline', disabled:true, path:''
  });
  if (!hass?.states || !hass.user?.id || preference?.mode === 'loading') return neutral('loading');
  if (hass.connected === false || hass.connection?.connected === false) return neutral('unavailable');
  if (preference?.mode === 'invalid') return neutral(preference.error || 'invalid');
  if (preference?.mode !== 'sensor') return neutral('unconfigured');
  const id = preference.area_sensor;
  const problem = areaSensorProblem(hass,id);
  if (problem) return neutral(problem);
  const area = hass.states[id].attributes.area_id;
  const path = config?.rooms?.[area]?.path;
  if (!path) return neutral('unmapped');
  let view;
  try {
    const url = new URL(path,origin);
    const parts = url.pathname.replace(/\/$/,'').split('/');
    if (url.origin !== origin || parts[1] !== root || parts.length > 3 || url.search || url.hash) return neutral('unmapped');
    const page = parts[2] ? decodeURIComponent(parts[2]) : null;
    view = page === null ? dashboard?.views?.[0] : dashboard?.views?.find((v,i)=>String(v.path ?? i) === page);
  } catch { return neutral('unmapped'); }
  if (!view) return neutral('unmapped');
  return {location:true, status:'room', label:view.title || locationLabel('room',hass), icon:view.icon || 'mdi:map-marker', path, disabled:false};
}
