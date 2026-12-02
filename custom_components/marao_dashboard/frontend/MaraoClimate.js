import { languageCode, formatLocale } from './MaraoLocale.js';
export const climatePickerStyles = `
.marao-popup-sheet:has(>.marao-climate-picker){position:relative}
.marao-climate-picker{position:absolute;inset:var(--marao-popup-header-height) 0 0;z-index:2;display:flex;flex-direction:column;box-sizing:border-box;min-height:0;padding:0 12px 12px;overflow:hidden;background:var(--ha-card-background,var(--card-background-color));color:var(--primary-text-color);font:inherit}
.marao-popup-sheet[data-climate-surface]{--climate-selector-width:max(60px,3.25rem);--climate-detail-inset:16px;--marao-popup-bottom-gap:var(--climate-detail-inset)}
.marao-popup-sheet[data-climate-surface]>.marao-popup-head{gap:12px;padding:12px var(--climate-detail-inset) 4px}
.marao-popup-sheet[data-climate-surface]:not([data-inline-climate-mode]) .marao-popup-close{margin-inline:calc((var(--climate-selector-width) - 48px) / 2)}
.marao-popup-sheet[data-climate-surface]:has(>.climate-duration-sheet){min-block-size:min(100%,calc(var(--marao-popup-header-height) + max(260px,16.5rem)))}
.marao-popup-sheet[data-climate-surface]>.marao-popup-scroll{padding-inline:var(--climate-detail-inset)}
.marao-popup-sheet[data-climate-surface]>.marao-climate-picker{padding-inline:var(--climate-detail-inset);background:inherit;color:inherit}
.marao-popup-sheet[data-climate-surface] .marao-popup-head :is(.climate-picker-back,.marao-popup-close){background:color-mix(in srgb,currentColor 12%,transparent);color:inherit}
.marao-popup-sheet[data-inline-climate-mode]{animation:none}
.marao-popup-sheet[data-inline-climate-mode]>.marao-popup-scroll{display:none}
.marao-popup-sheet[data-inline-climate-mode]>.marao-climate-mode-view{position:relative;inset:auto;padding-block:8px max(16px,env(safe-area-inset-bottom,0px))}
.marao-popup-head:has(>.climate-picker-heading)>h2{display:none}
.climate-picker-heading{display:flex;align-items:center;gap:12px;min-width:0;flex:1}
.climate-picker-back{display:grid;place-items:center;box-sizing:border-box;flex:0 0 48px;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:var(--secondary-background-color);color:inherit;cursor:pointer;--mdc-icon-size:24px}
.climate-picker-back:focus,.climate-duration-sheet button:focus{outline:none}
.marao-climate-mode-view button{box-sizing:border-box;display:flex;align-items:center;gap:12px;min-width:48px;min-height:48px;border:0;border-radius:var(--marao-control-radius,16px);background:var(--secondary-background-color);color:var(--primary-text-color);font:inherit;text-align:start;overflow-wrap:anywhere;cursor:pointer}
.marao-climate-mode-view button:focus{outline:none}
.marao-climate-mode-view ha-icon{flex:none;--mdc-icon-size:24px}
.climate-mode-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:8px;min-height:0;overflow:auto;overscroll-behavior:contain}
.climate-mode-choices button{width:100%;gap:8px;padding:10px 12px}
.climate-mode-choices button span{min-width:0}
.climate-mode-choices button[aria-pressed=true]{background:var(--primary-color);color:var(--text-primary-color,var(--primary-text-color));font-weight:var(--font-weight-primary,700)}

.climate-duration-sheet{container:climate-duration / size;overflow:auto;overscroll-behavior:contain}
.climate-duration-form{--wheel-row:max(48px,2.7rem);--wheel-padding:var(--wheel-row);display:flex;flex:1 0 auto;flex-direction:column;justify-content:center;gap:10px;padding-block:4px}
@container climate-duration (min-height:350px){.climate-duration-form{--wheel-padding:calc(var(--wheel-row) * 2)}}
  .climate-duration-sheet .duration-labels,.climate-duration-sheet .duration-wheels {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));text-align:center;}
  .climate-duration-sheet .duration-labels {font-size:var(--font-size-secondary,1rem);font-weight:600;}
  .climate-duration-sheet .duration-wheels {isolation:isolate;position:relative;background:var(--secondary-background-color);border-radius:var(--ha-card-border-radius,20px);overflow:hidden;}
  .climate-duration-sheet .duration-wheels::before {content:'';position:absolute;inset:50% 6px auto;height:var(--wheel-row);transform:translateY(-50%);background:var(--ha-card-background,var(--card-background-color));border-radius:14px;box-shadow:inset 0 0 0 1px var(--divider-color);pointer-events:none;}
  .climate-duration-sheet .duration-wheel {position:relative;height:calc(var(--wheel-padding) * 2 + var(--wheel-row));overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scroll-snap-type:y mandatory;scrollbar-width:none;outline:none;mask-image:linear-gradient(to bottom,transparent,#000 22%,#000 78%,transparent);}
  .climate-duration-sheet .duration-wheel::-webkit-scrollbar {display:none;}
  .climate-duration-sheet .duration-wheel::before,.climate-duration-sheet .duration-wheel::after {content:'';display:block;height:var(--wheel-padding);}
  .climate-duration-sheet .duration-wheel span {display:grid;place-items:center;height:var(--wheel-row);scroll-snap-align:center;font-size:1.35rem;font-variant-numeric:tabular-nums;color:var(--secondary-text-color);cursor:pointer;user-select:none;}
  .climate-duration-sheet .duration-wheel [data-selected] {color:var(--primary-text-color);font-size:1.7rem;font-weight:700;}
  .climate-duration-sheet .duration-confirm {box-sizing:border-box;width:100%;min-height:48px;border:0;cursor:pointer;font:inherit;padding:8px 16px;border-radius:24px;background:var(--primary-color);color:var(--text-primary-color);font-weight:700;}
  .climate-duration-sheet .duration-confirm:disabled {opacity:.5;cursor:default;}
`;

// Both pickers use the thermostat's existing modal, header, focus trap and close button.
function openPickerView(sheet, trigger, view, {backLabel, haptic, onClose}, update) {
  const header = sheet.querySelector('.marao-popup-head');
  const scroll = sheet.querySelector('.marao-popup-scroll');
  const start = trigger.getBoundingClientRect();
  const source = trigger.dataset.pickerSource;
  const wasInert = scroll.inert;
  const standalone = sheet.hasAttribute('data-inline-climate-mode');
  let heading;
  if (standalone) {
    // The sheet already has its own Mode heading and Close control.
    view.removeAttribute('role');
    view.removeAttribute('aria-label');
  } else {
    heading = document.createElement('div');
    heading.className = 'climate-picker-heading';
    heading.innerHTML = '<button type="button" class="climate-picker-back"><ha-icon icon="mdi:arrow-left" aria-hidden="true"></ha-icon></button><h2></h2>';
    const back = heading.querySelector('button');
    back.setAttribute('aria-label', backLabel);
    back.onclick = () => { haptic('heavy'); close(); };
    heading.querySelector('h2').textContent = view.getAttribute('aria-label');
    header.prepend(heading);
  }
  view.classList.add('marao-climate-picker');
  sheet.append(view);
  scroll.inert = true;

  function close(returnFocus = true) {
    if (!view.parentNode) return;
    sheet.removeEventListener('keydown', onKey);
    view.remove();
    heading?.remove();
    scroll.inert = wasInert;
    onClose(returnFocus);
  }
  function onKey(event) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }
  function sync(liveTrigger) {
    if (!liveTrigger || liveTrigger.disabled || liveTrigger.dataset.pickerSource !== source || !liveTrigger.hasAttribute('aria-haspopup')) {
      close();
      return;
    }
    if (standalone) {
      const palette = liveTrigger.closest('ha-card').style;
      sheet.style.background = palette.getPropertyValue('--marao-card-background');
      sheet.style.color = palette.getPropertyValue('--marao-card-text-color');
    }
    liveTrigger.setAttribute('aria-expanded', 'true');
    update?.(liveTrigger);
  }
  sheet.addEventListener('keydown', onKey);
  sync(trigger);
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const motion = {duration:220, easing:'cubic-bezier(.2,.8,.2,1)'};
    if (standalone) {
      const bounds = sheet.getBoundingClientRect();
      sheet.animate([
        {transformOrigin:'top left', transform:`translate(${start.left-bounds.left}px,${start.top-bounds.top}px) scale(${start.width/bounds.width},${start.height/bounds.height})`},
        {transformOrigin:'top left', transform:'none'},
      ], motion);
    } else {
      const bounds = view.getBoundingClientRect();
      const inset = [start.top - bounds.top, bounds.right - start.right, bounds.bottom - start.bottom, start.left - bounds.left];
      const radius = getComputedStyle(trigger).borderTopLeftRadius;
      view.animate([
        {clipPath:`inset(${inset.map(value => Math.max(0, value) + 'px').join(' ')} round ${radius})`},
        {clipPath:'inset(0 round 0px)'},
      ], motion);
    }
  }
  return {close, sync};
}

export function openClimateModeView(sheet, trigger, options) {
  const view = trigger.parentElement.querySelector('template').content.firstElementChild.cloneNode(true);
  const buttons = [...view.querySelectorAll('[data-climate-mode]')];
  let selected;
  const picker = openPickerView(sheet, trigger, view, options, liveTrigger => {
    selected = liveTrigger.dataset.currentMode;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.climateMode === selected));
  });
  for (const button of buttons) button.onclick = () => {
    const mode = button.dataset.climateMode;
    picker.close();
    if (mode === selected) options.haptic('heavy');
    else options.onSelect(mode);
  };
  const active = buttons.find(button => button.dataset.climateMode === selected) || buttons[0];
  active?.focus({preventScroll:true});
  if (active) {
    const list = active.parentElement;
    list.scrollTop += Math.max(0, active.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom);
  }
  return picker;
}

function countdownText(seconds) {
  if (!Number.isFinite(seconds)) return '--:--';
  const minutes = Math.floor(seconds / 60);
  const twoDigits = value => String(value).padStart(2, '0');
  const prefix = minutes >= 60 ? Math.floor(minutes / 60) + ':' + twoDigits(minutes % 60) : String(minutes);
  return prefix + ':' + twoDigits(seconds % 60);
}

export function pausedClimateCountdown(remaining) {
  const parts = /^(?:(\d+) days?,\s*)?(\d+):([0-5]\d):([0-5]\d)(?:\.\d+)?$/.exec(remaining || '');
  return countdownText(parts ? Number(parts[1] || 0) * 86400 + Number(parts[2]) * 3600 + Number(parts[3]) * 60 + Number(parts[4]) : NaN);
}

// Only the readout ticks. An open picker and its surrounding card retain focus.
if (globalThis.customElements && !customElements.get('marao-climate-countdown')) {
  customElements.define('marao-climate-countdown', class extends HTMLElement {
    connectedCallback() {
      const end = Number(this.dataset.until);
      const update = () => {
        const remaining = Math.max(0, end - Date.now());
        const seconds = Math.ceil(remaining / 1000);
        const label = countdownText(seconds);
        if (this.textContent !== label) this.textContent = label;
        if (remaining > 0) {
          this._tick = setTimeout(update, remaining % 1000 || 1000);
        }
      };
      update();
    }

    disconnectedCallback() { clearTimeout(this._tick); }
  });
}

function bindDurationWheel(wheel, initial, changed, haptic) {
  const rows = wheel.children;
  const max = rows.length - 1;
  const rowHeight = () => rows[0].getBoundingClientRect().height;
  const value = () => Math.min(max, Math.max(0, Math.round(wheel.scrollTop / rowHeight())));
  let selected;
  const sync = () => {
    const next = value();
    if (selected === next) return;
    rows[selected]?.removeAttribute('data-selected');
    selected = next;
    rows[selected].setAttribute('data-selected', '');
    wheel.setAttribute('aria-valuenow', String(selected));
    changed();
  };
  const move = next => {
    wheel.scrollTop = Math.min(max, Math.max(0, next)) * rowHeight();
    sync();
  };
  wheel.onscroll = sync;
  wheel.onclick = event => {
    const row = event.target.closest('[data-value]');
    if (row) { haptic('heavy'); move(Number(row.dataset.value)); }
  };
  wheel.onkeydown = event => {
    const current = value();
    const next = {ArrowUp:current + 1, ArrowDown:current - 1, PageUp:current + 10, PageDown:current - 10, Home:0, End:max}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  };
  move(initial);
  return value;
}

export function openClimateDurationPicker(sheet, trigger, options) {
  const {minutes, action, translate, haptic, onStart} = options;
  const view = document.createElement('section');
  view.className = 'climate-duration-sheet';
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-label', action === 'on' ? translate('On timer','Temporizador para ligar') : translate('Off timer','Temporizador para desligar'));
  const hoursLabel = translate('Hours','Horas'), minutesLabel = translate('Minutes','Minutos');
  const wheel = (unit, label, max) => {
    const rows = Array.from({length:max + 1}, (_, n) =>
      `<span aria-hidden="true" data-value="${n}">${unit === 'minutes' ? String(n).padStart(2,'0') : n}</span>`).join('');
    return `<div class="duration-wheel" data-wheel="${unit}" tabindex="0" role="spinbutton" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}">${rows}</div>`;
  };
  view.innerHTML = `<div class="climate-duration-form">
    <div class="duration-labels" aria-hidden="true"><span>${hoursLabel}</span><span>${minutesLabel}</span></div>
    <div class="duration-wheels">${wheel('hours',hoursLabel,120)}${wheel('minutes',minutesLabel,59)}</div>
    <button class="duration-confirm" type="button">${translate('Start timer','Iniciar temporizador')}</button></div>`;
  const picker = openPickerView(sheet, trigger, view, options);
  const confirm = view.querySelector('.duration-confirm');
  let hours, mins;
  const total = () => hours() * 60 + mins();
  const sync = () => { if (hours && mins) confirm.disabled = total() === 0; };
  hours = bindDurationWheel(view.querySelector('[data-wheel="hours"]'), Math.floor(minutes / 60), sync, haptic);
  mins = bindDurationWheel(view.querySelector('[data-wheel="minutes"]'), minutes % 60, sync, haptic);
  sync();
  confirm.onclick = () => {
    const duration = total();
    if (!duration) return;
    picker.close();
    onStart(duration);
  };
  view.querySelector('[data-wheel="hours"]').focus({preventScroll:true});
  return picker;
}

export function climateConfigError(variables = {}, hass) {
  variables ||= {};
  const pt=languageCode(hass) === 'pt';
  if(Object.hasOwn(variables,'enable_popup') && typeof variables.enable_popup!=='boolean')return pt?'Ativar popup de climatização tem de ser um valor booleano.':'Enable climate popup must be a boolean.';
  if (Object.hasOwn(variables,'enable_timers') && typeof variables.enable_timers !== 'boolean') return pt ? 'Ativar temporizadores tem de ser um valor booleano.' : 'Enable countdown timers must be a boolean.';
  for (const helper of [variables.on_timer_entity, variables.off_timer_entity]) {
    if (helper != null && helper !== '' && (typeof helper !== 'string' || !/^timer\.[a-z0-9_]+$/.test(helper))) return pt ? 'Escolha uma entidade de temporizador.' : 'Choose a timer helper.';
  }
  if (variables.on_timer_entity && variables.on_timer_entity === variables.off_timer_entity) return pt ? 'Escolha temporizadores diferentes para ligar e desligar.' : 'Choose separate on and off timer helpers.';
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
  if (!sensor) {
    const entity = config.entity || config.entity_id;
    const thermostat = hass.states?.[entity];
    const raw = thermostat?.attributes?.current_temperature;
    const reading = typeof raw === 'number' || typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
    const available = Boolean(thermostat?.state && !['unknown', 'unavailable'].includes(thermostat.state));
    const missing = available && !Number.isFinite(reading);
    if (!missing) return {configured:false, missing:false};
    const enabled = thermostat.state !== 'off';
    const features = Number(thermostat.attributes?.supported_features) || 0;
    const modes = Array.isArray(thermostat.attributes?.hvac_modes) ? thermostat.attributes.hvac_modes : [];
    const runningModes = modes.filter(mode => mode !== 'off');
    const command = enabled ? 'off' : 'on';
    const nativePower = Boolean(features & (enabled ? 128 : 256));
    const mode = enabled ? (modes.includes('off') ? 'off' : null) : (runningModes.length === 1 ? runningModes[0] : null);
    const ready = !target && (nativePower || mode !== null) && hass.connected !== false && hass.connection?.connected !== false && typeof hass.callService === 'function';
    return {configured:false, missing, fallback:true, command, status:enabled ? 'on' : 'off',
      canStart:!enabled && ready, canStop:enabled && ready, target:entity,
      powerService:nativePower ? 'turn_' + command : 'set_hvac_mode', powerMode:nativePower ? null : mode};
  }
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
  // During partial feedback or handoff the single control must still offer Stop.
  const stop = logical?.state === 'on' || status !== 'off' || valid && (report.requested || report.owner !== 'automatic' || !['idle','interrupted'].includes(report.phase));
  return {configured:true,missing,fallback,command:stop ? 'off' : 'on',temperature:temperature===null?null:Math.round(temperature*100)/100,target,valid,status,on,off,total:outputs.length,
    canStart:Boolean(canStart),canStop:Boolean(ready&&(!report||identity)),error:valid&&typeof report.error==='string'?report.error:!valid&&target?'Manual heating controller is unavailable or incompatible.':''};
}
