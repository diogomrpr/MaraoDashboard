const loadCore = globalThis[Symbol.for('marao.frontendCore')]?.loadCoreModule
  ?? (file => import(new URL(`./${file}${new URL(import.meta.url).search}`, import.meta.url)));
const [{languageCode},locationModule,{haptic}] = await Promise.all([
  'MaraoLocale.js','MaraoLocation.js','MaraoNavigation.js'
].map(loadCore));
const {areaSensorProblem,locationLabel,deviceRoomPreferenceKey,writeDeviceRoomPreference,readDeviceRoomPreference,resolveLocation} = locationModule;

export function mountLocationPreferences(host,owner,isCurrent,draft) {
  const scope = () => deviceRoomPreferenceKey(window.location.origin,owner._config.dashboard_root,owner._hass?.user?.id);
  const key = scope();
  const valid = () => key && scope() === key && isCurrent() && owner.isConnected && !owner._editing &&
    !owner._root()?.lovelace?.editMode && owner._hass?.user?.is_admin && owner._hass.connected !== false &&
    owner._hass.connection?.connected !== false && draft.navbar.current_room?.enabled;
  const pt = languageCode(owner._hass) === 'pt', t = (en,local) => pt ? local : en;
  const form = document.createElement('ha-form');
  form.schema = [];
  form.data = {area_sensor:''};
  form.computeLabel = () => t('Area sensor for this device','Sensor de divisão deste dispositivo');
  const status = document.createElement('p');
  status.className = 'hint';
  status.setAttribute('role','status');
  host.append(form,status);

  const storage = () => { try { return window.localStorage; } catch {} };
  let candidates, previousStates, previousEntities, selected;
  const refresh = () => {
    if (!valid()) { form.disabled = true; return; }
    const hass = owner._hass;
    form.hass = hass;
    // Keep an open picker intact when an unrelated reading changes.
    if (!candidates || previousStates !== hass.states || previousEntities !== hass.entities) {
      previousStates = hass.states;
      previousEntities = hass.entities;
      const ids = Object.keys(hass.states || {}).filter(id => id.startsWith('sensor.') && !areaSensorProblem(hass,id));
      if (!candidates || ids.length !== candidates.length || ids.some((id,i)=>id !== candidates[i])) {
        candidates = ids;
        form.schema = [{name:'area_sensor',selector:{entity:{filter:{domain:'sensor'},include_entities:ids}}}];
      }
    }
    const route = owner._routes().find(item=>item.location);
    // Setup can start as soon as the switch is on, before the dashboard is saved.
    const choice = route ? owner._locationPreference : readDeviceRoomPreference(storage(),key);
    selected = choice.area_sensor || '';
    if (form.data?.area_sensor !== selected) form.data = {area_sensor:selected};
    form.disabled = choice.error === 'newer' || (!candidates.length && !selected);
    const lovelace = owner._root()?.lovelace;
    const preview = resolveLocation(draft.navbar.current_room,hass,choice,lovelace?.rawConfig || lovelace?.config,
      owner._config.dashboard_root,window.location.origin);
    const saved = t('Saved on this device.','Guardado neste dispositivo.');
    const hint = t('Saved immediately in this app or browser.','A seleção fica guardada de imediato nesta aplicação ou navegador.');
    const empty = t('No sensors currently report a room.','Nenhum sensor indica a divisão atual.');
    const result = preview.status === 'room' && preview.path !== route?.path
      ? t('After saving','Depois de guardar') + ' → ' + preview.label : preview.label;
    const message = choice.error ? locationLabel(choice.error,hass)
      : !selected ? (candidates.length ? hint : empty) : [result,saved].join(' · ');
    if (status.textContent !== message) status.textContent = message;
  };
  form.addEventListener('value-changed',event=>{
    event.stopPropagation();
    if (!valid() || form.disabled) return;
    const id = event.detail.value.area_sensor;
    if (id && (!candidates.includes(id) || areaSensorProblem(owner._hass,id))) {
      refresh();
      form.data = {...form.data};
      status.textContent = locationLabel('invalid',owner._hass);
      return;
    }
    if ((id || '') === selected) return;
    haptic('heavy');
    writeDeviceRoomPreference(storage(),key,id ? {mode:'sensor',area_sensor:id} : {mode:'none'});
    owner._locationPreference = null;
    owner._updateCurrent();
    refresh();
  });
  refresh();
  return refresh;
}
