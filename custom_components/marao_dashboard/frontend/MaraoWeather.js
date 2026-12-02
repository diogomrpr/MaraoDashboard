import { languageCode, formatLocale } from './MaraoLocale.js';
import {escapeText as e} from './MaraoCollections.js';
import { dashboardConnectionStatus, isDashboardOfflineError, observeDashboardConnection } from './MaraoConnection.js';
import { periodRange } from './MaraoHistoryData.js';
const {enterContent, stopContentMotion} = await (globalThis[Symbol.for('marao.frontendCore')]?.loadCoreModule('MaraoPressFeedback.js')
  ?? import(new URL(`./MaraoPressFeedback.js${new URL(import.meta.url).search}`, import.meta.url)));
const labels={'Forecast unavailable offline':'Previsão indisponível sem ligação',Hourly:'Por hora',Updated:'Atualizado em',Wind:'Vento',Humidity:'Humidade',Pressure:'Pressão',Forecast:'Previsão','Next 7 days':'Próximos 7 dias','Forecast unavailable':'Previsão indisponível','No forecast supplied':'Sem previsão disponível',Loading:'A carregar',Retry:'Tentar novamente',Precipitation:'Chuva',Rainfall:'Chuva','Weather station':'Estação meteorológica',Gusts:'Rajadas','Dew point':'Ponto de orvalho',Illuminance:'Luz','Light level':'Luz','UV index':'UV'};
const l=(h,text)=>languageCode(h) === 'pt'?labels[text]||text:text;
const conditions={sunny:['Sunny','Sol'],partlycloudy:['Partly cloudy','Parcialmente nublado'],cloudy:['Cloudy','Nublado'],'clear-night':['Clear night','Céu limpo'],rainy:['Rain','Chuva'],pouring:['Heavy rain','Chuva forte'],snowy:['Snow','Neve'],'snowy-rainy':['Rain and snow','Chuva e neve'],fog:['Fog','Nevoeiro'],hail:['Hail','Granizo'],lightning:['Thunderstorms','Trovoada'],'lightning-rainy':['Thunderstorms and rain','Trovoada e chuva'],windy:['Windy','Vento'],'windy-variant':['Windy and cloudy','Vento e nuvens'],exceptional:['Exceptional conditions','Condições excecionais'],unknown:['Unknown','Desconhecido'],unavailable:['Unavailable','Indisponível']};
const conditionText=(h,value)=>conditions[value]?.[languageCode(h) === 'pt'?1:0]||value;
const number=value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value));
const reading=(h,value)=>{if(!number(value))return '—';const rounded=Math.round(Number(value));return new Intl.NumberFormat(formatLocale(h),{maximumFractionDigits:0,useGrouping:false}).format(rounded===0?0:rounded);};
function savedObservation(hass,state){
  const stamp=Date.parse(state?.last_updated);
  if(!Number.isFinite(stamp)||dashboardConnectionStatus(hass)==='online')return '';
  const formatted=new Intl.DateTimeFormat(formatLocale(hass),{
    dateStyle:'medium',timeStyle:'short',timeZone:hass?.config?.time_zone
  }).format(stamp);
  return `<p>${e(l(hass,'Updated'))} <time datetime="${e(new Date(stamp).toISOString())}">${e(formatted)}</time></p>`;
}
export function weatherScene(condition,night=false){
  if(['unknown','unavailable','exceptional',''].includes(condition||''))return 'neutral';
  if(['lightning','lightning-rainy'].includes(condition))return 'storm';
  if(['snowy','snowy-rainy','hail'].includes(condition))return 'snow';
  if(['rainy','pouring'].includes(condition))return 'rain';
  if(condition==='fog')return 'fog';
  if(condition==='clear-night'||night)return condition==='cloudy'||condition==='partlycloudy'?'night cloudy':'night';
  if(['cloudy','windy','windy-variant'].includes(condition))return 'overcast';
  return condition==='partlycloudy'?'clear cloudy':'clear';
}
export const weatherStyles=`
:host{display:block;container-type:inline-size}.weather-surface{display:block;width:100%;position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;border-radius:var(--ha-card-border-radius,24px);padding:24px;background:linear-gradient(155deg,#246794,#163c64);color:#fff;font-family:var(--primary-font-family,Montserrat,system-ui,sans-serif)}
.weather-surface.clear{background:linear-gradient(160deg,#206b9c,#235d88 60%,#385d7a)}.weather-surface.night{background:linear-gradient(150deg,#101c3d,#263757)}.weather-surface.overcast{background:linear-gradient(150deg,#4a5e70,#293d51)}.weather-surface.rain{background:linear-gradient(155deg,#405a71,#1c334d)}.weather-surface.storm{background:linear-gradient(145deg,#444457,#19293e)}.weather-surface.snow{background:linear-gradient(150deg,#536d81,#2b435b)}.weather-surface.fog{background:linear-gradient(150deg,#637580,#364c5c)}.weather-surface.neutral{background:var(--ha-card-background,var(--card-background-color));color:var(--primary-text-color)}
.sky{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}.sky:before{content:'';position:absolute;width:260px;height:260px;right:-80px;top:-100px;border-radius:50%;background:radial-gradient(circle,#fff7ca 0 15%,#ffe6a56b 16%,transparent 65%)}.night .sky:before{width:110px;height:110px;right:22px;top:24px;background:radial-gradient(circle at 48% 48%,#e5edff 0 23%,#e5edff22 24%,transparent 68%)}
.cloudy .sky:after,.overcast .sky:after,.rain .sky:after,.storm .sky:after,.snow .sky:after,.fog .sky:after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 90% 28%,#dbe6ef80,transparent 48%),radial-gradient(ellipse at 67% 9%,#c5d5e780,transparent 38%),radial-gradient(ellipse at 0% 100%,#b8ceda55,transparent 65%)}.overcast .sky:before,.rain .sky:before,.storm .sky:before,.snow .sky:before,.fog .sky:before,.neutral .sky{display:none}.rain .sky,.storm .sky{background:repeating-linear-gradient(115deg,transparent 0 31px,#dceaff18 32px 33px,transparent 34px 62px)}.snow .sky{background:radial-gradient(circle,#ffffff80 0 1.5px,transparent 2px) 0 0/37px 41px}.fog .sky{background:repeating-linear-gradient(0deg,transparent,#c9d5dd22 18%,transparent 27%)}
.weather-head{display:flex;justify-content:space-between;align-items:start;gap:12px}.weather-head h2{font:inherit;font-weight:700;margin:0;overflow-wrap:anywhere}.weather-temperature{font-size:clamp(3.5rem,23cqi,6rem);font-weight:500;letter-spacing:-.06em;line-height:1.05;margin:18px 0 4px;overflow-wrap:anywhere}.weather-temperature small{font-size:.28em;letter-spacing:0;vertical-align:top;display:inline-block;margin-top:.45em}.weather-condition{margin:4px 0 20px;font-size:var(--font-size-primary,1.125rem);overflow-wrap:anywhere}.weather-metrics{display:flex;flex-wrap:wrap;gap:20px 24px;margin:4px 0 0}.weather-metrics>div{display:flex;flex:1 1 max-content;flex-direction:column-reverse;gap:4px;min-width:0}.weather-metrics dt{font-size:var(--font-size-secondary,1rem);line-height:1.3;overflow-wrap:anywhere;opacity:.9}.weather-metrics dd{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 6px;margin:0;font-size:calc(var(--font-size-primary,1.125rem) * 2);font-weight:500;letter-spacing:-.04em;line-height:1.1;overflow-wrap:anywhere}.weather-metrics dd small{font-size:.45em;letter-spacing:0;font-weight:500}.weather-surface button{font:inherit;color:inherit;min-height:48px;min-width:48px;border:1px solid #ffffff30;background:#0d233958;border-radius:16px;padding:12px;cursor:pointer}.weather-surface button:disabled{opacity:.5;cursor:default}.weather-surface button:focus{outline:none}.weather-surface .weather-tap-action{position:absolute;inset:0;width:100%;height:100%;background:transparent;border:0;border-radius:inherit;z-index:1}button ha-icon{--mdc-icon-size:24px}
`;
const stationNumber=(hass,state,precision=0)=>number(state?.state)?new Intl.NumberFormat(formatLocale(hass),{maximumFractionDigits:precision,useGrouping:false}).format(Number(state.state)):null;
const compassPoint=(degrees,hass)=>{const points=languageCode(hass) === 'pt'?['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO']:['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];return points[Math.round((Number(degrees)%360)/22.5)%16];};
const stationUnit=state=>state?.attributes?.unit_of_measurement||'';
export function weatherMarkup({hass,state,name,condition,unavailable,station,showForecast=true,showName=true,showState=true,showWindAngle=false,customAction=false,actionDisabled=false}){
  if(station){
    const s=station,ready=field=>s[field]&&!['unknown','unavailable',''].includes(String(s[field].state)),reading=(key,digits=0)=>ready(key)?stationNumber(hass,s[key],digits):null,unit=key=>stationUnit(s[key]);
    const value=(key,digits=0)=>reading(key,digits), metrics=[];
    const rainAmount=ready('precipitation')&&number(s.precipitation.state)?Number(s.precipitation.state):null,raining=rainAmount===null?null:rainAmount>=0.1,rainScene=raining===null?'neutral':raining?'rain':'clear';
    const wind=value('wind_speed'),gust=value('wind_gust'),bearing=value('wind_direction',0);
    if(wind!==null||gust!==null||bearing!==null){const point=bearing===null?null:compassPoint(Number(s.wind_direction.state),hass),west=languageCode(hass) === 'pt'?'O':'W';metrics.push(`<div class="station-metric station-wind"><dt class="station-label">${e(l(hass,'Wind'))}</dt><div class="station-compass" aria-hidden="true"><span>N</span><span>E</span><span>S</span><span>${west}</span><ha-icon icon="mdi:arrow-up" style="visibility:${bearing===null?'hidden':'visible'};--wind-angle:${bearing===null?0:Number(s.wind_direction.state)}deg"></ha-icon></div><div class="station-copy"><dd><span class="station-reading">${wind===null?'—':e(wind)}</span> <small class="station-unit">${e(unit('wind_speed'))}</small></dd>${gust!==null?`<small aria-label="${e(l(hass,'Gusts'))} ${e(gust)} ${e(unit('wind_gust'))}"><ha-icon icon="mdi:weather-windy" aria-hidden="true"></ha-icon> <span class="station-reading">${e(gust)}</span> <span class="station-unit">${e(unit('wind_gust'))}</span></small>`:''}${point&&showWindAngle?`<small><span class="station-reading">${e(point)} ${e(bearing)}</span><span class="station-unit">°</span></small>`:''}</div></div>`);}
    const humidity=value('humidity',0),dew=value('dew_point');if(humidity!==null||dew!==null)metrics.push(`<div class="station-metric"><ha-icon icon="mdi:water-percent" aria-hidden="true"></ha-icon><div class="station-copy"><dt class="station-label">${e(l(hass,'Humidity'))} / ${e(l(hass,'Dew point'))}</dt><dd><span class="station-reading">${humidity===null?'—':e(humidity)}</span>${humidity===null?'':`<small class="station-unit">${e(unit('humidity')||'%')}</small>`}</dd>${dew!==null?`<small aria-label="${e(l(hass,'Dew point'))} ${e(dew)} ${e(unit('dew_point'))}"><ha-icon icon="mdi:thermometer" aria-hidden="true"></ha-icon> <span class="station-reading">${e(dew)}</span> <span class="station-unit">${e(unit('dew_point'))}</span></small>`:''}</div></div>`);
    for(const [key,label,icon] of [['pressure','Pressure','gauge'],['precipitation','Rainfall','weather-rainy'],['uv_index','UV index','weather-sunny'],['illuminance','Light level','weather-sunny']]){const n=value(key);if(n!==null)metrics.push(`<div class="station-metric"><ha-icon icon="mdi:${icon}" aria-hidden="true"></ha-icon><div class="station-copy"><dt class="station-label">${e(l(hass,label))}</dt><dd><span class="station-reading">${e(n)}</span> <small class="station-unit">${e(unit(key))}</small></dd></div></div>`);}
    const temperature=value('temperature'),tempUnit=unit('temperature')||hass?.config?.unit_system?.temperature||'';
    return `<style>${weatherStyles}.weather-station{background:linear-gradient(145deg,#245b80,#172f4d)}.weather-station .weather-condition{margin-bottom:20px}.weather-station .station-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:0}.weather-station .station-metric{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;min-width:0;min-height:64px;padding:4px;border:0;border-radius:0;background:transparent;text-align:center}.weather-station .station-wind{grid-column:3;grid-row:1;position:relative}.weather-station .station-wind:before{content:"";height:20px;flex:0 0 20px}.weather-station .station-wind .station-compass{position:absolute;top:-24px;flex:none;width:48px;height:48px}.weather-station .station-label{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.weather-station .station-metric>ha-icon{flex:0 0 auto;--mdc-icon-size:20px;color:#d5efff}.weather-station .station-copy{display:flex;flex-direction:column;align-items:center;min-width:0}.weather-station .station-copy dd{display:flex;align-items:baseline;gap:2px;margin:0;font-size:1rem;font-weight:600;line-height:1.1;overflow-wrap:anywhere}.weather-station .station-reading{font-size:1.25rem;font-weight:700;line-height:1.1}.weather-station .station-copy>small .station-reading{font-size:.9rem}.weather-station .station-copy dd small,.weather-station .station-copy>small,.weather-station .station-unit{font-size:.68rem;font-weight:500;letter-spacing:0;opacity:.9;overflow-wrap:anywhere}.weather-station .station-copy>small{display:flex;align-items:center;justify-content:center;gap:2px;margin-top:2px}.weather-station .station-copy>small ha-icon{--mdc-icon-size:13px}.weather-station .station-compass{position:relative;flex:0 0 38px;width:38px;height:38px;border:1px solid #ffffff55;border-radius:50%;background:radial-gradient(circle,#ffffff20 0 2px,transparent 3px),linear-gradient(90deg,transparent 49%,#ffffff30 50%,transparent 51%),linear-gradient(transparent 49%,#ffffff30 50%,transparent 51%)}.weather-station .station-compass span{position:absolute;font-size:7px;line-height:1}.weather-station .station-compass span:nth-child(1){top:2px;left:50%;transform:translateX(-50%)}.weather-station .station-compass span:nth-child(2){right:2px;top:50%;transform:translateY(-50%)}.weather-station .station-compass span:nth-child(3){bottom:2px;left:50%;transform:translateX(-50%)}.weather-station .station-compass span:nth-child(4){left:2px;top:50%;transform:translateY(-50%)}.weather-station .station-compass ha-icon{position:absolute;left:50%;top:50%;--mdc-icon-size:17px;color:#ffd27a;transform:translate(-50%,-50%) rotate(var(--wind-angle));transform-origin:center}.weather-station{padding:16px}.weather-station .weather-head h2{font-size:1rem}.weather-station .station-summary{margin:4px 0 4px}.weather-station .weather-temperature{font-size:clamp(3.5rem,23cqi,6rem);line-height:1;margin:0}.weather-station .weather-temperature small{font-size:.3em;margin-top:.38em}</style><ha-card class="weather-surface weather-station ${rainScene}"><div class="sky" aria-hidden="true"></div><div class="weather-head">${showName?`<h2>${e(name||l(hass,'Weather station'))}</h2>`:''}</div><div class="station-summary">${temperature!==null?`<div class="weather-temperature">${e(temperature)}<small>${e(tempUnit)}</small></div>`:''}</div>${metrics.length?`<dl class="station-grid">${metrics.join('')}</dl>`:''}</ha-card>`;
  }
  const a=state.attributes||{},scene=unavailable?'neutral':weatherScene(state.state,hass?.states?.['sun.sun']?.state==='below_horizon'),unit=a.temperature_unit||hass?.config?.unit_system?.temperature||'';
  const metrics=[['Wind','weather-windy',a.wind_speed,a.wind_speed_unit||''],['Humidity','water-percent',a.humidity,'%'],['Pressure','gauge',a.pressure,a.pressure_unit||'']].filter(([, ,value])=>number(value)&&!unavailable);
  return `<style>${weatherStyles}</style><ha-card class="weather-surface ${scene}"><div class="sky" aria-hidden="true"></div>${customAction||showForecast?`<button type="button" class="weather-tap-action" ${customAction?'data-weather-action':'data-weather-forecast'} aria-label="${e(customAction?name:l(hass,'Forecast')+': '+name)}"${unavailable||actionDisabled?' disabled':''}></button>`:''}<div class="weather-head">${showName?`<h2>${e(name)}</h2>`:''}</div><div class="weather-temperature">${e(!unavailable?reading(hass,a.temperature):'—')}<small>${e(!unavailable?unit:'')}</small></div>${showState?`<p class="weather-condition">${e(condition===state.state?conditionText(hass,condition):condition)}</p>`:''}${unavailable?'':savedObservation(hass,state)}${metrics.length?`<dl class="weather-metrics" data-count="${metrics.length}">${metrics.map(([label,icon,value,suffix])=>`<div><dt>${e(l(hass,label))}</dt><dd><span class="weather-reading">${e(reading(hass,value))}</span>${suffix?`<small>${e(suffix)}</small>`:''}</dd></div>`).join('')}</dl>`:''}</ha-card>`;
}
export function styleWeatherPopup(popup){
  const config=popup._config?.cards?.[0];
  if(config?.type!=='custom:marao-weather-forecast'||!popup._overlay)return;
  const sheet=popup._overlay.querySelector('.marao-popup-sheet');if(!sheet)return;
  const h=popup._hass,state=h?.states?.[config.entity],unavailable=['unknown','unavailable'].includes(state?.state)||h?.connected===false||h?.connection?.connected===false;
  sheet.className='marao-popup-sheet marao-weather-popup weather-surface '+weatherScene(unavailable?'unavailable':state?.state,h?.states?.['sun.sun']?.state==='below_horizon');
  if(!popup._overlay.querySelector('[data-weather-popup-style]')){
    const style=document.createElement('style');style.setAttribute('data-weather-popup-style','');
    const sceneStyles=weatherStyles.replaceAll('.weather-surface',':scope').replace(/\.(night|cloudy|overcast|rain|storm|snow|fog|neutral) \.sky/g,':scope.$1 .sky');
    style.textContent=`@scope (.marao-weather-popup){${sceneStyles}:scope.marao-popup-sheet{display:flex;padding:0;border-radius:36px}.marao-popup-head{background:transparent}:scope .marao-popup-close{background:#0c233b70;border:1px solid #ffffff30;color:inherit;padding:0;font-size:1.5rem}.marao-popup-scroll{position:relative}.marao-popup-content{gap:0}}`;
    popup._overlay.append(style);
    const sky=document.createElement('div');sky.className='sky';sky.setAttribute('aria-hidden','true');sheet.prepend(sky);
  }
}
export function forecastRows(forecast,type,hass,unit=''){
  const formatter=new Intl.DateTimeFormat(formatLocale(hass),{
    month:'short',day:'numeric',...(type==='hourly'?{hour:'numeric',minute:'2-digit'}:{weekday:'short'}),timeZone:hass?.config?.time_zone
  });
  return (forecast||[]).filter(row=>Number.isFinite(Date.parse(row.datetime))).slice(0,type==='hourly'?24:7).map(row=>{
    const date=formatter.format(new Date(row.datetime));
    const condition=hass?.formatEntityState?.({entity_id:'weather.forecast',state:row.condition,attributes:{}})||row.condition||'—';
    return `<li><span class="forecast-date"><strong>${e(date)}</strong><ha-icon icon="mdi:${e(({sunny:"weather-sunny",partlycloudy:"weather-partly-cloudy",cloudy:"weather-cloudy",'clear-night':"weather-night",rainy:"weather-rainy",pouring:"weather-pouring",snowy:"weather-snowy",'snowy-rainy':"weather-snowy-rainy",fog:"weather-fog",hail:"weather-hail",lightning:"weather-lightning",'lightning-rainy':"weather-lightning-rainy",windy:"weather-windy",'windy-variant':"weather-windy-variant"})[row.condition]||"weather-cloudy")}" aria-hidden="true"></ha-icon><span class="forecast-condition">${e(condition===row.condition?conditionText(hass,condition):condition)}</span>${number(row.precipitation_probability)?`<span class="forecast-precipitation">${e(l(hass,'Precipitation'))} ${e(reading(hass,row.precipitation_probability))}%</span>`:''}</span><strong class="forecast-temperature">${e([row.templow,row.temperature].filter(number).map(t=>`${reading(hass,t)} ${unit}`).join('–')||'—')}</strong></li>`;
  }).join('');
}
const Base=globalThis.HTMLElement||class{};
export class MaraoWeatherForecast extends Base{
  constructor(){super();this.attachShadow?.({mode:'open'});this._generation=0;this._type='hourly';}
  setConfig(config){
    this._stop();
    this._config=config;
    this._type=(config.features&2)?'hourly':'daily';
    if(this.isConnected&&this._hass)this._load();
  }
  set hass(value){
    const previousHass=this._hass;
    if(previousHass&&(previousHass.connection!==value?.connection||previousHass.user?.id!==value?.user?.id)){
      this._stop();
      this._forecast=null;
      this._error='';
      this._offlineMiss=false;
    }
    this._hass=value;
    if(!this.isConnected||!this._config)return;
    const previous=this._backendStatus;
    this._backendStatus=dashboardConnectionStatus(value);
    const unavailable=['unknown','unavailable'].includes(value?.states?.[this._config.entity]?.state);
    if(unavailable){
      this._stop();
      this._error='Forecast unavailable';
      this._render();
    }else if(!this._attempted||(previous&&previous!=='online'&&this._backendStatus==='online'))this._load();
    else this._render();
  }
  connectedCallback(){
    this._backendStatus=dashboardConnectionStatus(this._hass);
    this._unobserve?.();
    this._unobserve=observeDashboardConnection(()=>this._hass,status=>{
      const previous=this._backendStatus;
      this._backendStatus=status;
      if(status==='online'&&previous!==status&&this._attempted)this._load();
      else this._render();
    });
    if(this._hass&&this._config&&!this._attempted)this._load();
  }
  _stop(){
    this._generation++;
    this._unsubscribe?.();
    this._unsubscribe=null;
    this._attempted=false;
    clearTimeout(this._expiry);
  }
  disconnectedCallback(){this._unobserve?.();this._stop();stopContentMotion(this.shadowRoot?.querySelector?.('.forecast-results'));}
  async _load(){
    this._stop();
    const generation=this._generation;
    this._attempted=true;
    this._forecast=null;
    this._offlineMiss=false;
    this._error='';
    this._render();
    try{
      const features=this._config.features||0;
      if(!(features&(this._type==='hourly'?2:1))){this._forecast=this._type==='daily'?this._config.legacy||[]:[];return;}
      if(this._hass?.connected===false||this._hass?.connection?.connected===false){this._offlineMiss=true;return;}
      const stop=await this._hass.connection.subscribeMessage(data=>{
        if(generation!==this._generation||!this.isConnected)return;
        this._forecast=Array.isArray(data?.forecast)?data.forecast:[];
        this._render();
      },{type:'weather/subscribe_forecast',entity_id:this._config.entity,forecast_type:this._type});
      if(generation!==this._generation||!this.isConnected)stop();else this._unsubscribe=stop;
    }catch(error){
      const offline=await isDashboardOfflineError(error);
      if(generation===this._generation){
        this._offlineMiss=offline;
        if(!offline)this._error=String(error?.message || 'Forecast unavailable');
      }
    }finally{if(generation===this._generation)this._render();}
  }
  _render(){if(!this.shadowRoot||!this._config)return;const h=this._hass,features=this._config.features||0;
    const state=h?.states?.[this._config.entity],attrs=state?.attributes||{},available=state&&!['unknown','unavailable'].includes(state.state)&&h?.connected!==false&&h?.connection?.connected!==false;
    const now=Date.now(),hourly=this._type==='hourly';
    const day=hourly?null:periodRange(now,0,'day',h?.config?.time_zone||'UTC');
    const rows=(this._forecast||[]).filter(row=>{
      const stamp=Date.parse(row?.datetime);
      return hourly?stamp+3600000>now:stamp>=day.start;
    });
    clearTimeout(this._expiry);
    if(rows.length&&this.isConnected){
      const next=hourly?Math.min(...rows.map(row=>Date.parse(row.datetime)))+3600000:+day.end;
      this._expiry=setTimeout(()=>this._render(),Math.min(next-now,2147483647));
    }
    const offline=this._offlineMiss||(!rows.length&&dashboardConnectionStatus(h)!=='online');
    const focusedType = this.shadowRoot.activeElement?.dataset.type;
    const markup = `<style>
:host{display:block;min-width:0;font-family:var(--primary-font-family,Montserrat,system-ui,sans-serif);color:inherit;container-type:inline-size}.forecast-content{padding:0 12px 16px}.forecast-current{padding:8px 4px 24px}.forecast-current strong{display:block;font-size:clamp(3.5rem,22cqi,6rem);font-weight:500;line-height:1.05;letter-spacing:-.06em;overflow-wrap:anywhere}.forecast-current small{font-size:.3em;letter-spacing:0;vertical-align:top}.forecast-current p{margin:8px 0 0;font-size:var(--font-size-primary,1.125rem)}
.tabs{display:flex;flex-wrap:wrap;gap:4px;padding:4px;border:1px solid #ffffff30;border-radius:20px;background:#0b23394d}button{min-height:48px;min-width:48px;border:0;border-radius:16px;padding:12px;font:inherit;color:inherit;background:#ffffff18;cursor:pointer}.tabs button{flex:1;background:transparent}button[aria-pressed=true]{background:#fff;color:#153c5b;font-weight:700}button:focus{outline:none}button:disabled{opacity:.5;cursor:default}
ul{list-style:none;padding:0;margin:16px 0 0;display:grid;gap:10px}ul.hourly{grid-template-columns:repeat(auto-fit,minmax(min(100%,112px),1fr))}li{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:16px;border:1px solid #ffffff28;border-radius:22px;background:#0c233b40;overflow-wrap:anywhere;min-width:0}.forecast-date{display:grid;gap:8px;min-width:0}.forecast-date>strong{font-weight:500}.forecast-date ha-icon{--mdc-icon-size:30px}.forecast-condition,.forecast-precipitation{font-size:var(--font-size-secondary,1rem);line-height:1.35}.forecast-precipitation{opacity:.85}.forecast-temperature{font-size:calc(var(--font-size-primary,1.125rem) * 1.35);font-weight:500;text-align:right}.hourly li{flex-direction:column;align-items:start}.hourly .forecast-temperature{text-align:left;font-size:calc(var(--font-size-primary,1.125rem) * 1.6)}p{overflow-wrap:anywhere}.forecast-status{padding:20px 4px;line-height:1.5}
</style><div class="forecast-content">${available?`<div class="forecast-current"><strong>${e(reading(h,attrs.temperature))}<small>${e(attrs.temperature_unit||this._config.unit||'')}</small></strong><p>${e((h?.formatEntityState?.(state)!==state.state&&h?.formatEntityState?.(state))||conditionText(h,state.state))}</p>${savedObservation(h,state)}</div>`:''}<div class="tabs">${['hourly','daily'].map(type=>`<button type="button" data-type="${type}" aria-pressed="${this._type===type}"${!available||type==='hourly'&&!(features&2)?' disabled':''}>${e(l(h,type==='hourly'?'Hourly':'Next 7 days'))}</button>`).join('')}</div><div class="forecast-results">${this._error?`<p class="forecast-status" role="alert">${e(l(h,'Forecast unavailable'))}${this._error!=='Forecast unavailable'?` <small>${e(this._error)}</small>`:''}</p><button data-retry>${e(l(h,'Retry'))}</button>`:offline?`<p class="forecast-status" role="status">${e(l(h,'Forecast unavailable offline'))}</p>`:this._forecast==null?`<p class="forecast-status" role="status">${e(l(h,this._unsubscribe?'Forecast unavailable':'Loading'))}</p>`:rows.length?`<ul class="${this._type}">${forecastRows(rows,this._type,h,this._config.unit)}</ul>`:`<p class="forecast-status">${e(l(h,'No forecast supplied'))}</p>`}</div></div>`;
    if (markup === this._markup) return;
    this._markup = markup;
    const results = this.shadowRoot.querySelector('.forecast-results');
    if (!results) {
      this.shadowRoot.innerHTML = markup;
    } else {
      const template = this.ownerDocument.createElement('template');
      template.innerHTML = markup;
      const next = template.content.querySelector('.forecast-content');
      const current = this.shadowRoot.querySelector('.forecast-content');
      const currentReading = current.querySelector('.forecast-current');
      const nextReading = next.querySelector('.forecast-current');
      if (nextReading) {
        if (currentReading) currentReading.replaceWith(nextReading);
        else current.prepend(nextReading);
      } else currentReading?.remove();
      const buttons = current.querySelectorAll('[data-type]');
      for (const [index, tab] of next.querySelectorAll('[data-type]').entries()) {
        buttons[index].disabled = tab.disabled;
        buttons[index].textContent = tab.textContent;
        buttons[index].setAttribute('aria-pressed', tab.getAttribute('aria-pressed'));
      }
      const nextResults = next.querySelector('.forecast-results');
      if (results.innerHTML !== nextResults.innerHTML) results.replaceChildren(...nextResults.childNodes);
    }
    if (focusedType) this.shadowRoot.querySelector(`[data-type="${focusedType}"]`)?.focus({preventScroll:true});
    this.shadowRoot.querySelectorAll('[data-type]').forEach(button=>button.onclick=()=>{if(this._type===button.dataset.type)return;this.dispatchEvent(new CustomEvent('haptic',{detail:'heavy',bubbles:true,composed:true}));this._type=button.dataset.type;this._load();
      this.shadowRoot.querySelector(`[data-type="${this._type}"]`)?.focus({preventScroll:true});
      enterContent(this.shadowRoot.querySelector('.forecast-results'), this._type==='daily'?1:-1);});const retry=this.shadowRoot.querySelector('[data-retry]');if(retry)retry.onclick=()=>{this.dispatchEvent(new CustomEvent('haptic',{detail:'heavy',bubbles:true,composed:true}));this._load();};
  }
}
if(globalThis.customElements&&!customElements.get('marao-weather-forecast'))customElements.define('marao-weather-forecast',MaraoWeatherForecast);
