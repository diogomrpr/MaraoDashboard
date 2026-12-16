import {DASHBOARD_APPEARANCES, DEFAULT_DASHBOARD_APPEARANCE, updateDashboardShortcuts} from './dashboard-settings-validation.js';
import { languageCode } from '../custom_components/marao_dashboard/frontend/MaraoLocale.js';
const {mountLocationPreferences}=await import(new URL(`./MaraoLocationPreferences.js${new URL(import.meta.url).search}`,import.meta.url));
import {mountLocationSettings} from './location-settings.js';
import {mountMigrationSettings} from './dashboard-migration-settings.js';
import {createSettingsRow,SETTINGS_ROW_CSS} from './settings-row.js';
import {saveDashboardSettings, readDashboardSettings, validateDashboardSettings, dashboardViewForAddress, patchNavbarRoute, moveNavbarRoute} from './dashboard-settings.js';
const navigation=await import(new URL(`./MaraoNavigation.js${new URL(import.meta.url).search}`,import.meta.url));
const words={
  en:{appearance:'Appearance',original:'Original',nocturne:'Marão Nocturne',title:'Marao settings',loading:'Loading settings…',loadError:'Could not load settings. Try again.',retry:'Retry',close:'Close',save:'Save',saving:'Saving…',add:'Add a page or destination',remove:'Remove',up:'Move up',down:'Move down',menu:'Page options',drag:'Drag to reorder',label:'Display name',destination:'Page or destination',icon:'Icon',navbar:'Navigation bar',hint:'Choose dashboard pages and arrange them in the order you want.',shortcuts:'Dashboard shortcuts',cache:'Show cache reset button',editor:'Show editor button',empty:'No pages in the navigation bar.',missing:'Destination does not match a current view.',conflict:'This dashboard changed. Close and reopen settings to reconcile your changes.',error:'Could not save settings.',invalid:'Check the navigation and current room settings.'},
  pt:{appearance:'Aspeto',original:'Original',nocturne:'Marão Nocturne',title:'Definições Marao',loading:'A carregar as definições…',loadError:'Não foi possível carregar as definições. Tente novamente.',retry:'Tentar novamente',close:'Fechar',save:'Guardar',saving:'A guardar…',add:'Adicionar página ou destino',remove:'Remover',up:'Mover para cima',down:'Mover para baixo',menu:'Opções da página',drag:'Arrastar para reordenar',label:'Nome apresentado',destination:'Página ou destino',icon:'Ícone',navbar:'Barra de navegação',hint:'Escolha as páginas do painel e organize a ordem em que aparecem.',shortcuts:'Atalhos do painel',cache:'Mostrar botão de limpeza da cache',editor:'Mostrar botão do editor',empty:'A barra de navegação não tem páginas.',missing:'O destino não corresponde a uma página atual.',conflict:'O painel foi alterado. Feche e reabra as definições para conciliar as alterações.',error:'Não foi possível guardar as definições.',invalid:'Verifique as definições de navegação e da divisão atual.'}
};
const CSS=`
.marao-settings{position:fixed;inset:auto 0 0;margin:auto;width:min(100%,640px);max-width:100%;max-height:calc(100dvh - 24px);box-sizing:border-box;border:0;border-radius:28px 28px 0 0;padding:0;background:var(--ha-card-background);color:var(--primary-text-color);font:1rem/1.5 var(--primary-font-family,Montserrat,sans-serif);overflow:hidden;box-shadow:0 -8px 40px #0002;animation:marao-settings-up .2s ease-out;--ha-font-family-body:var(--primary-font-family);--ha-font-family-heading:var(--primary-font-family);--ha-font-family-code:monospace;--ha-font-size-m:1rem;--ha-font-size-s:.875rem;--ha-font-weight-normal:400;--ha-font-weight-medium:600;--ha-font-weight-bold:700;--ha-color-fill-primary-normal-resting:var(--primary-color);--ha-color-on-primary-normal:var(--text-primary-color)}
.marao-settings[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
.marao-settings::backdrop{background:#0008}
.marao-settings *{box-sizing:border-box}
.marao-settings [hidden]{display:none!important}
.marao-settings header{display:flex;align-items:center;gap:12px;padding:20px 20px 12px}
.marao-settings h2{font-size:1.25rem;line-height:1.4;margin:0;flex:1;overflow-wrap:anywhere}
.marao-settings h3{font-size:1rem;margin:0 0 4px;font-weight:700}
.marao-settings p{margin:0;overflow-wrap:anywhere}
.marao-settings .body{overflow:auto;overscroll-behavior:contain;padding:4px 20px 20px;min-height:0}
.marao-settings .hint{color:var(--secondary-text-color);font-size:.875rem}
.marao-settings .hint{margin-bottom:16px}
.marao-settings ha-sortable{display:block}
.marao-settings [data-routes],.marao-settings [data-mappings]{display:grid;gap:8px;margin-bottom:16px}
.marao-settings button{min-height:48px;min-width:48px;border:0;border-radius:16px;font:inherit;color:inherit;cursor:pointer;padding:12px 16px;background:var(--secondary-background-color)}
.marao-settings button:focus{outline:none}
.marao-settings button:disabled{opacity:.55;cursor:default}
.marao-settings [data-close]{display:grid;place-items:center;flex:0 0 48px;width:48px;height:48px;padding:0;font-size:2rem;line-height:1}
.marao-settings ha-form{display:block;min-width:0;max-width:100%;--ha-space-4:12px}
.marao-settings .warning{font-size:.875rem;color:var(--error-color)}
.marao-settings .shortcuts{margin-top:24px;padding-top:20px;border-top:1px solid var(--divider-color)}
.marao-settings [data-flags]{margin-top:12px}
.marao-settings .migration-recovery{display:grid;gap:12px}
.marao-settings .migration-recovery label{display:flex;align-items:center;gap:12px;min-height:48px;flex-wrap:wrap}
.marao-settings .migration-recovery input{min-height:48px;max-width:100%;font:inherit}
.marao-settings .migration-recovery input[type=checkbox]{width:48px;margin:0}
.marao-settings footer{padding:12px 20px max(16px,env(safe-area-inset-bottom));border-top:1px solid var(--divider-color);background:var(--ha-card-background)}
.marao-settings .status:empty{display:none}
.marao-settings .status{color:var(--error-color);margin-bottom:12px}
.marao-settings .save{width:100%;background:var(--primary-color);color:var(--text-primary-color);font-weight:600}
${SETTINGS_ROW_CSS}
@keyframes marao-settings-up{from{transform:translateY(100%)}to{transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){.marao-settings{animation:none}}
@media(max-width:380px){.marao-settings header{padding:16px 12px 8px}.marao-settings .body{padding:4px 12px 16px}.marao-settings footer{padding-inline:12px}.marao-settings .fields{padding-inline:12px}}
`;

async function loadControls() {
  if(customElements.get('ha-form')&&customElements.get('ha-dropdown')&&customElements.get('ha-sortable'))return;
  const helpers=await globalThis.loadCardHelpers();
  const card=helpers.createCardElement({type:'entities',entities:[]});
  await card.constructor.getConfigElement();
}

export async function openDashboardSettings(root,opener,owner) {
  if(!root?.hass?.user?.is_admin || root.lovelace?.editMode || root._maraoSettingsDialog)return;
  const hass=root.hass,path=location.pathname.split('/')[1],user=hass.user.id;
  const valid=()=>{
    const hostPath=root.panel?.url_path || root.panel?.config?.url_path || path;
    return root.isConnected&&hostPath===path&&location.pathname.split('/')[1]===path
      &&root.hass?.connection===hass.connection&&root.hass?.user?.id===user&&root.hass?.user?.is_admin
      &&!root.lovelace?.editMode&&root._maraoSettingsDialog===dialog;
  };
  const t=words[languageCode(hass) === 'pt'?'pt':'en'];
  const dialog=document.createElement('dialog');dialog.className='marao-settings settings-rows';root._maraoSettingsDialog=dialog;
  dialog.innerHTML=`<style>${CSS}</style><header><h2 id="marao-settings-title"></h2><button type="button" data-close>×</button></header><div class="body"><p data-loading role="status"></p><button type="button" data-retry hidden></button><div data-settings hidden><div data-appearance></div><h3 data-navbar></h3><p class="hint"></p><ha-sortable data-sortable handle-selector=".drag-handle" draggable-selector=".route" no-style disabled><div data-routes></div></ha-sortable><div data-add></div><section class="shortcuts"><h3 data-shortcuts></h3><div data-flags></div></section></div></div><footer><p class="status" role="alert"></p><button type="button" class="save" data-save disabled></button></footer>`;
  dialog.setAttribute('aria-labelledby','marao-settings-title');
  const restore=navigation.focusRestorer(opener),listeners=new AbortController();let busy=false,expandedRoute;
  const close=()=>{if(busy||root._maraoSettingsDialog!==dialog)return;dialog.close();dialog.remove();delete root._maraoSettingsDialog;listeners.abort();delete root._maraoRefreshSettings;restore();};
  for(const [selector,text]of [['h2',t.title],['[data-loading]',t.loading],['[data-retry]',t.retry],['[data-navbar]',t.navbar],['.hint',t.hint],['[data-shortcuts]',t.shortcuts],['[data-save]',t.save]])dialog.querySelector(selector).textContent=text;
  dialog.querySelector('[data-close]').setAttribute('aria-label',t.close);dialog.querySelector('[data-close]').onclick=close;
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('close',()=>{if(root._maraoSettingsDialog===dialog)close();});
  const closeIfInactive=()=>{if(!valid()){busy=false;close();}};
  for(const event of ['location-changed','popstate']) window.addEventListener(event,closeIfInactive,{signal:listeners.signal});
  root.shadowRoot.append(dialog);dialog.showModal();
  // Show the sheet before waiting for HA; fetch settings and native controls together.
  let baseline,draft;
  try{
    [baseline]=await Promise.all([hass.callWS({type:'lovelace/config',url_path:path,force:true}),loadControls()]);
    if(!valid()){close();return;}
    draft=structuredClone(readDashboardSettings(baseline));
    if(!draft){close();return;}
  }catch{
    if(!valid()){close();return;}
    dialog.querySelector('[data-loading]').textContent=t.loadError;
    dialog.querySelector('[data-loading]').setAttribute('role','alert');
    const retry=dialog.querySelector('[data-retry]');retry.hidden=false;
    retry.onclick=()=>{close();openDashboardSettings(root,opener,owner);};
    return;
  }
  dialog.querySelector('[data-loading]').hidden=true;
  dialog.querySelector('[data-settings]').hidden=false;
  dialog.querySelector('[data-save]').disabled=false;
  const schema=(name,label,selector)=>({name,label,selector});
  const mountForm=(host,data,fields,changed)=>{
    const form=document.createElement('ha-form');form.hass=hass;form.data=data;form.schema=fields;form.computeLabel=item=>item.label;
    form.addEventListener('value-changed',event=>{event.stopPropagation();if(!busy){form.data=event.detail.value;changed(event.detail.value);root._maraoRefreshSettings?.();}});host.append(form);return form;
  };
  const sortable=dialog.querySelector('[data-sortable]');sortable.disabled=false;
  const reorder=(oldIndex,newIndex)=>{
    if(busy||!valid())return;
    const routes=moveNavbarRoute(draft.navbar.routes,oldIndex,newIndex);
    if(routes===draft.navbar.routes)return;
    draft.navbar.routes=routes;
    // HA restores its drag placeholder at drag-end; render after that cleanup.
    queueMicrotask(()=>{if(!valid())return;render();dialog.querySelector('[data-routes]').children[newIndex]?.querySelector('.drag-handle')?.focus({preventScroll:true});});
  };
  sortable.addEventListener('item-moved',event=>{event.stopPropagation();reorder(event.detail.oldIndex,event.detail.newIndex);});
  for(const type of ['drag-start','drag-end'])sortable.addEventListener(type,event=>{event.stopPropagation();navigation.haptic('heavy');});
  const viewFor=address=>dashboardViewForAddress(baseline,path,address,location.origin);
  const render=()=>{
    const host=dialog.querySelector('[data-routes]');host.replaceChildren();
    if(!draft.navbar.routes.length){const empty=document.createElement('p');empty.className='hint';empty.textContent=t.empty;host.append(empty);}
    draft.navbar.routes.forEach((route,index)=>{
      const item=createSettingsRow(t.menu,[{value:'up',label:t.up,disabled:index===0,icon:'arrow-up'},{value:'down',label:t.down,disabled:index===draft.navbar.routes.length-1,icon:'arrow-down'},{value:'remove',label:t.remove,icon:'delete-outline'}],action=>{
        const target=index+(action==='up'?-1:1);
        if(busy||!['up','down','remove'].includes(action)||action!=='remove'&&(target<0||target>=draft.navbar.routes.length))return;
        navigation.haptic('heavy');
        if(action!=='remove'){reorder(index,target);return;}
        draft.navbar.routes.splice(index,1);render();host.children[Math.min(index,host.children.length-1)]?.querySelector('.route-toggle')?.focus({preventScroll:true});
      });
      const {row,toggle,fields}=item;
      const handle=document.createElement('button');handle.type='button';handle.className='drag-handle';handle.innerHTML='<ha-icon icon="mdi:drag-horizontal-variant" aria-hidden="true"></ha-icon>';item.heading.prepend(handle);handle.setAttribute('aria-label',`${t.drag}: ${route.label}`);handle.disabled=draft.navbar.routes.length<2;
      handle.onkeydown=event=>{if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();navigation.haptic('heavy');reorder(index,index+(event.key==='ArrowUp'?-1:1));}};
      const previous={destination:route.url||route.path,label:route.label,icon:route.icon||''};
      const warning=document.createElement('p');warning.className='warning';warning.textContent=t.missing;
      const updateHeading=()=>{
        const address=route.url||route.path,view=viewFor(address);
        item.update(route.label,view?.title||address,route.icon||view?.icon||'mdi:view-dashboard');
        let destination;
        try{destination=new URL(address,location.origin);}catch{}
        warning.hidden=!!destination&&(destination.origin!==location.origin||!destination.pathname.startsWith(`/${path}/`)||!!view);
        toggle.setAttribute('aria-label',route.label);handle.setAttribute('aria-label',`${t.drag}: ${route.label}`);
      };
      let mounted=false;
      const expand=()=>{
        const open=expandedRoute===route;item.setExpanded(open);
        if(open&&!mounted){mounted=true;mountForm(fields,previous,[schema('destination',t.destination,{navigation:{}}),schema('label',t.label,{text:{}}),schema('icon',t.icon,{icon:{}})],value=>{Object.assign(route,patchNavbarRoute(route,previous,value));Object.assign(previous,value);updateHeading();});fields.append(warning);}
      };
      toggle.onclick=()=>{navigation.haptic('heavy');expandedRoute=expandedRoute===route?undefined:route;host.querySelectorAll('.route').forEach(item=>item.expandSettings());};
      row.expandSettings=expand;
      host.append(row);updateHeading();expand();
    });
  };
  render();
  const validateLocation=mountLocationSettings(dialog.querySelector('[data-settings]'),draft,hass,mountForm,schema,viewFor,navigation.haptic);
  const browser=document.createElement('section');browser.className='shortcuts';
  const heading=document.createElement('h4');heading.textContent=languageCode(hass) === 'pt'?'Este navegador':'This browser';browser.append(heading);(validateLocation.section||dialog.querySelector('[data-settings]')).append(browser);
  root._maraoRefreshSettings=()=>{if(!valid()){busy=false;close();return;}refresh();};
  const refresh=owner?._config.current_room?.enabled?mountLocationPreferences(browser,owner,valid,draft):()=>{};
  if(!owner?._config.current_room?.enabled){const hint=document.createElement('p');hint.textContent=languageCode(hass) === 'pt'?'Ative a divisão atual e guarde para escolher o sensor de divisão deste navegador.':'Enable Current room and Save before choosing the Area sensor for this browser.';browser.append(hint);}

  mountForm(dialog.querySelector('[data-appearance]'), {appearance:draft.appearance ?? DEFAULT_DASHBOARD_APPEARANCE},
    [schema('appearance',t.appearance,{select:{mode:'dropdown',options:DASHBOARD_APPEARANCES.map(value=>({value,label:t[value]}))}})],
    ({appearance})=>{
      if (!DASHBOARD_APPEARANCES.includes(appearance)) return;
      if (appearance === DEFAULT_DASHBOARD_APPEARANCE && !Object.hasOwn(baseline.marao, 'appearance')) delete draft.appearance;
      else draft.appearance=appearance;
    });
  const add=mountForm(dialog.querySelector('[data-add]'),{},[schema('destination',t.add,{navigation:{}})],value=>{
    if(!value.destination)return;navigation.haptic('heavy');const view=viewFor(value.destination);
    const route={path:value.destination,label:view?.title||value.destination,icon:view?.icon||'mdi:view-dashboard'};
    draft.navbar.routes.push(route);expandedRoute=route;add.data={};render();
    dialog.querySelector('[data-routes]').lastElementChild?.scrollIntoView({block:'nearest'});
  });
  mountForm(dialog.querySelector('[data-flags]'), {
    show_cache_reset: draft.show_cache_reset === true,
    show_editor_button: draft.show_editor_button === true,
  }, [schema('show_cache_reset',t.cache,{boolean:{}}),schema('show_editor_button',t.editor,{boolean:{}})],
  values => updateDashboardShortcuts(draft, values));
  const archiveOnSave=mountMigrationSettings(dialog.querySelector('[data-settings]'),{baseline,hass,path,language:languageCode(hass),valid});
  dialog.querySelector('[data-save]').onclick=async()=>{
    if(busy||!valid())return;try{validateLocation();validateDashboardSettings(draft);}catch{dialog.querySelector('.status').textContent=t.invalid;return;}
    navigation.haptic('heavy');busy=true;sortable.disabled=true;dialog.querySelector('[data-save]').disabled=true;dialog.querySelector('[data-save]').textContent=t.saving;
    try{const migration=await archiveOnSave?.();
    await saveDashboardSettings(root.hass,path,baseline,migration?{...draft,migration}:draft,valid,JSON.stringify(baseline.marao?.navbar?.current_room)!==JSON.stringify(draft.navbar.current_room)?recovery=>{
      const blob=new Blob([JSON.stringify(recovery,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=`marao-location-recovery-${Date.now()}.json`;link.textContent=languageCode(hass) === 'pt'?'Descarregar recuperação':'Download recovery';dialog.querySelector('footer').prepend(link);link.click();
      const revoke=()=>{URL.revokeObjectURL(url);dialog.removeEventListener('close',revoke);};dialog.addEventListener('close',revoke);
    }:undefined);busy=false;close();}
    catch(error){dialog.querySelector('.status').textContent=error.message==='settings_stale'?t.conflict:(error.message||t.error);busy=false;sortable.disabled=false;dialog.querySelector('[data-save]').disabled=false;dialog.querySelector('[data-save]').textContent=t.save;}
  };
}
