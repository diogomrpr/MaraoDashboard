import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {SETTINGS_ROW_CSS} from '../../frontend_src/settings-row.js';
import {languageCode} from '../../custom_components/marao_dashboard/frontend/MaraoLocale.js';
import {validateDashboardSettings,readDashboardSettings,patchDashboardSettings,saveDashboardSettings,dashboardViewForAddress,patchNavbarRoute,moveNavbarRoute} from '../../frontend_src/dashboard-settings.js';
import {mountLocationSettings} from '../../frontend_src/location-settings.js';
import {mountMigrationSettings} from '../../frontend_src/dashboard-migration-settings.js';
import {DASHBOARD_APPEARANCES, DEFAULT_DASHBOARD_APPEARANCE, updateDashboardShortcuts} from '../../frontend_src/dashboard-settings-validation.js';

function mappingDOM(t){
 const previous=globalThis.document;t.after(()=>{globalThis.document=previous;});
 class Node extends EventTarget {
  constructor(tag){super();this.tag=tag;this.children=[];this.attributes={};}
  append(...items){this.children.push(...items);for(const item of items)if(typeof item==='object')item.parentElement=this;}
  prepend(...items){this.children.unshift(...items);for(const item of items)if(typeof item==='object')item.parentElement=this;}
  setAttribute(name,value){this.attributes[name]=value;}
  remove(){this.parentElement.children=this.parentElement.children.filter(child=>child!==this);}
 }
 const make=tag=>new Node(tag);globalThis.document={createElement:make};return make('host');
}
const descendants=node=>[node,...(node.children||[]).filter(child=>typeof child==='object').flatMap(descendants)];
function removeMapping(form){const menu=descendants(form.host.parentElement).find(node=>node.tag==='ha-dropdown');menu.dispatchEvent(Object.assign(new Event('wa-select'),{detail:{item:{value:'remove'}}}));}

test('location forms reject incomplete or duplicate mappings without silently saving old values',t=>{
 const host=mappingDOM(t);
 const draft={version:1,navbar:{routes:[],current_room:{people:{'person.a':{area_sensor:'sensor.a',future:[]},'person.b':{area_sensor:'sensor.b'}},rooms:{}}}},forms=[];
 const validate=mountLocationSettings(host,draft,{language:'en'},(host,data,schema,change)=>{const form={host,data,schema,change};forms.push(form);return form;},(name,label,selector)=>({name,label,selector}));
 const a=forms.find(form=>form.data.person==='person.a'),b=forms.find(form=>form.data.person==='person.b');
 a.change({...a.data,area_sensor:''});assert.throws(validate,/current room mappings/);
 assert.equal(draft.navbar.current_room.people['person.a'].area_sensor,'sensor.a');
 a.change({...a.data,person:'person.b'});assert.throws(validate,/current room mappings/);
 assert.equal(draft.navbar.current_room.people['person.b'].area_sensor,'sensor.b');
 a.change({...a.data,person:'person.c',area_sensor:'sensor.c'});assert.doesNotThrow(validate);
 assert.deepEqual(draft.navbar.current_room.people['person.c'],{area_sensor:'sensor.c',future:[]});
 assert.equal(Object.hasOwn(draft.navbar.current_room.people,'person.a'),false);
 b.change({...b.data,person:''});assert.throws(validate,/current room mappings/);
 removeMapping(b);assert.doesNotThrow(validate);
 assert.equal(Object.hasOwn(draft.navbar.current_room.people,'person.b'),false);
 assert.doesNotThrow(()=>validateDashboardSettings(draft));
});

function loadingDialogFixture() {
  class Node {
    constructor(){this.nodes=new Map();this.handlers=new Map();this.hidden=true;this.disabled=true;}
    querySelector(selector){if(!this.nodes.has(selector))this.nodes.set(selector,new Node());return this.nodes.get(selector);}
    addEventListener(type,handler){this.handlers.set(type,handler);}
    append(...children){(this.children ||= []).push(...children);} replaceChildren(){} setAttribute(){}
    showModal(){this.open=true;} close(){this.open=false;} remove(){this.removed=true;}
  }
  let resolveSettings,rejectSettings,resolveControls,settingsStarted=false,controlsStarted=false;
  const settings=new Promise((resolve,reject)=>{resolveSettings=resolve;rejectSettings=reject;});
  const controls=new Promise(resolve=>{resolveControls=resolve;});
  const root={isConnected:true,hass:{language:'en',user:{id:'admin',is_admin:true},callWS(){settingsStarted=true;return settings;}},shadowRoot:new Node()};
  const source=readFileSync(new URL('../../frontend_src/dashboard-settings-dialog.js',import.meta.url),'utf8')
    .replace(/^const \{mountLocationPreferences\}=await import.*\n/m,'').replace(/^import .*\n/gm,'').replace(/^const navigation=await import.*\n/m,'const navigation=globalThis.navigation;\n').replace('export async function','async function');
  const context={DASHBOARD_APPEARANCES,DEFAULT_DASHBOARD_APPEARANCE,SETTINGS_ROW_CSS,languageCode,mountMigrationSettings,document:{createElement:()=>new Node()},location:{pathname:'/house/home'},window:{addEventListener(){}},customElements:{get:()=>false},
    loadCardHelpers(){controlsStarted=true;return controls;},navigation:{focusRestorer:()=>()=>{},haptic(){}},mountLocationSettings(){return()=>{};},AbortController,structuredClone,readDashboardSettings,validateDashboardSettings,saveDashboardSettings,updateDashboardShortcuts,moveNavbarRoute,queueMicrotask};
  vm.runInNewContext(source+';globalThis.openSettings=openDashboardSettings;',context);
  return {root,open:()=>context.openSettings(root,{}),started:()=>settingsStarted&&controlsStarted,resolveSettings,rejectSettings,
    resolveControls:()=>resolveControls({createCardElement:()=>({constructor:{getConfigElement:async()=>{}}})})};
}

test('settings sheet opens immediately while data and native controls load together; closing ignores late results',async()=>{
  const fixture=loadingDialogFixture(),pending=fixture.open(),dialog=fixture.root._maraoSettingsDialog;
  assert.equal(dialog.open,true);assert.equal(fixture.started(),true);
  assert.equal(dialog.querySelector('[data-loading]').textContent,'Loading settings…');
  assert.equal(dialog.querySelector('[data-save]').disabled,true);
  dialog.querySelector('[data-close]').onclick();
  fixture.resolveSettings({views:[],marao:{version:1,navbar:{routes:[]}}});fixture.resolveControls();await pending;
  assert.equal(dialog.removed,true);assert.equal(fixture.root._maraoSettingsDialog,undefined);
  assert.equal(dialog.querySelector('[data-save]').disabled,true);
});

test('loading settings enables editing only after readiness and offers retry on a failed read',async()=>{
  for(const failed of [false,true]){
    const fixture=loadingDialogFixture(),pending=fixture.open(),dialog=fixture.root._maraoSettingsDialog;
    fixture.resolveControls();
    if(failed)fixture.rejectSettings(new Error('Offline'));
    else fixture.resolveSettings({views:[],marao:{version:1,navbar:{routes:[]}}});
    await pending;
    assert.equal(dialog.open,true);assert.equal(dialog.querySelector('[data-save]').disabled,failed);
    if(failed){assert.match(dialog.querySelector('[data-loading]').textContent,/Could not load settings/);assert.equal(dialog.querySelector('[data-retry]').hidden,false);}
    else{assert.equal(dialog.querySelector('[data-settings]').hidden,false);assert.equal(dialog.querySelector('[data-loading]').hidden,true);}
  }
});

test('settings save preserves untouched shortcut values and omissions', async () => {
  for (const [flags, edits, expected] of [
    [{}, {}, {}],
    [{}, {show_cache_reset:true}, {show_cache_reset:true}],
    [{show_editor_button:false}, {show_cache_reset:true}, {show_cache_reset:true,show_editor_button:false}],
    [{show_editor_button:true}, {show_cache_reset:true}, {show_cache_reset:true,show_editor_button:true}],
    [{show_cache_reset:true}, {show_cache_reset:false}, {show_cache_reset:false}],
  ]) {
    const fixture = loadingDialogFixture();
    const pending = fixture.open(), dialog = fixture.root._maraoSettingsDialog;
    const baseline = {views:[], marao:{version:1,navbar:{routes:[]},...flags}};
    fixture.resolveSettings(baseline);
    fixture.resolveControls();
    await pending;
    const [form] = dialog.querySelector('[data-flags]').children;
    assert.equal(form.data.show_cache_reset, flags.show_cache_reset === true);
    assert.equal(form.data.show_editor_button, flags.show_editor_button === true);
    form.handlers.get('value-changed')({stopPropagation(){}, detail:{value:{...form.data,...edits}}});
    let written;
    fixture.root.hass.callWS = async request => {
      if (request.type === 'lovelace/config') return baseline;
      assert.equal(request.type, 'lovelace/config/save');
      written = request.config;
    };
    await dialog.querySelector('[data-save]').onclick();
    assert.deepEqual(written, {views:[], marao:{version:1,navbar:{routes:[]},...expected}});
  }
});

test('native destinations resolve actual views including root, indexed views and subviews',()=>{
  const first={path:'home',title:'Home'},indexed={title:'No path'},subview={path:'room plan',subview:true};
  const document={views:[first,indexed,subview]},resolve=address=>dashboardViewForAddress(document,'house','https://example.test'+address,'https://example.test');
  assert.equal(resolve('/house'),first);assert.equal(resolve('/house/'),first);
  assert.equal(resolve('/house/home?x=1#light'),first);assert.equal(resolve('/house/1'),indexed);
  assert.equal(resolve('/house/room%20plan'),subview);
  for(const address of ['/house/deleted','/other/home','/house/home/extra','/house/%zz'])assert.equal(resolve(address),undefined);
  assert.equal(dashboardViewForAddress(document,'house','https://other.test/house/home','https://example.test'),undefined);
});

test('native selector edits retain custom URLs, names, icons and unknown route fields',()=>{
  const route={url:'https://example.test/custom',path:'/legacy',label:'My label',icon:'mdi:star',opaque:{nested:[1,2]}};
  const previous={destination:route.url,label:route.label,icon:route.icon};
  assert.deepEqual(patchNavbarRoute(route,previous,{...previous}),route);
  assert.deepEqual(patchNavbarRoute(route,previous,{...previous,destination:'/house/new'}),{...route,url:'/house/new'});
  assert.deepEqual(patchNavbarRoute(route,previous,{...previous,label:'Custom',icon:''}),{...route,label:'Custom',icon:''});
  const pathRoute={path:'/house/home',label:'Home',extra:true},data={destination:pathRoute.path,label:'Home',icon:''};
  assert.deepEqual(patchNavbarRoute(pathRoute,data,{...data,destination:'/house/1'}),{...pathRoute,path:'/house/1'});
  assert.equal(route.url,'https://example.test/custom');
});

test('drag and menu reordering move complete routes without changing the saved source or other settings',()=>{
  const first={path:'/house/home',label:'Home',icon:'mdi:home',opaque:{keep:true}},second={url:'https://example.test',label:'External'},third={path:'/house/room',label:'Room'};
  const source={views:[{path:'home',cards:[{type:'markdown',content:'Keep'}]}],marao:{version:1,navbar:{routes:[first,second,third],opaque:'keep'},show_editor_button:false}};
  const routes=source.marao.navbar.routes;
  assert.deepEqual(moveNavbarRoute(routes,0,2),[second,third,first]);
  assert.deepEqual(moveNavbarRoute(routes,2,0),[third,first,second]);
  assert.deepEqual(moveNavbarRoute(routes,0,1),[second,first,third]);
  for(const [oldIndex,newIndex]of [[-1,0],[0,3],[0,1.5],[undefined,1],[1,1]])assert.equal(moveNavbarRoute(routes,oldIndex,newIndex),routes);
  const draft=structuredClone(source.marao);draft.navbar.routes=moveNavbarRoute(draft.navbar.routes,2,0);
  const result=patchDashboardSettings(source,draft);
  assert.deepEqual(source.marao.navbar.routes,[first,second,third]);
  assert.deepEqual(result.marao,{...source.marao,navbar:{routes:[third,first,second],opaque:'keep'}});
  assert.deepEqual(result.views,source.views);
});
test('native shared settings preserve explicit emptiness and opaque native fields',()=>{
  const source={title:'House',opaque:{x:1},views:[{path:'home',sections:[]}],marao:{version:1,navbar:{routes:[],unknown:'kept'},extra:true}};
  assert.deepEqual(readDashboardSettings(source).navbar.routes,[]);
  const next=patchDashboardSettings(source,{...source.marao,show_editor_button:false});
  assert.deepEqual(next.views,source.views);assert.deepEqual(next.opaque,source.opaque);assert.equal(next.marao.extra,true);assert.equal(next.marao.navbar.unknown,'kept');assert.equal(source.marao.show_editor_button,undefined);
  assert.equal(readDashboardSettings({views:[]}),undefined);
});
test('shared native settings save preserves all views and refuses stale or non-admin writes',async()=>{
  const baseline={views:[{path:'home',sections:[]}],opaque:42,marao:{version:1,navbar:{routes:[]}}};
  const calls=[],hass={user:{is_admin:true},async callWS(request){calls.push(request);return structuredClone(baseline);}};
  const updated=await saveDashboardSettings(hass,'house-dashboard',baseline,{...baseline.marao,show_editor_button:false},()=>true);
  assert.equal(updated.opaque,42);assert.deepEqual(updated.views,baseline.views);assert.equal(calls.filter(c=>c.type.endsWith('/save')).length,1);
  for(const scenario of ['not-admin','role-lost','stale','left-dashboard']){
    const writes=[];let active=true;
    const h={user:{is_admin:scenario!=='not-admin'},async callWS(request){if(request.type.endsWith('/save'))writes.push(request);if(scenario==='role-lost')h.user.is_admin=false;if(scenario==='left-dashboard')active=false;return scenario==='stale'?{...baseline,title:'Concurrent edit'}:structuredClone(baseline);}};
    await assert.rejects(saveDashboardSettings(h,'house-dashboard',baseline,baseline.marao,()=>active),/settings_stale/);assert.equal(writes.length,0,scenario);
  }
});
test('native settings refuse unsupported metadata and unsafe route destinations',()=>{
  for(const value of [{version:2,navbar:{routes:[]}},{version:true,navbar:{routes:[]}},{version:1,navbar:{routes:[{path:'javascript:bad',label:'Unsafe'}]}},{version:1,navbar:{routes:[]},show_cache_reset:'yes'}])assert.throws(()=>readDashboardSettings({marao:value}));
  assert.throws(()=>patchDashboardSettings({views:[],marao:{foreign:true}},{version:1,navbar:{routes:[]}}));
});

test('documented native opt-in uses supported settings and a real initial destination',async()=>{
  const {readFileSync}=await import('node:fs');const {parse}=await import('yaml');
  const example=parse(readFileSync(new URL('../../docs/examples/dashboard.yaml',import.meta.url),'utf8'));
  const settings=readDashboardSettings(example);assert.equal(settings.version,1);
  assert.equal(settings.navbar.routes[0].path,'/marao-dashboard/'+example.views[0].path);
  assert.deepEqual(patchDashboardSettings(example,settings),example);
});

test('current room mappings validate additively without changing routes or native fields',()=>{
 const source={views:[{path:'home'}],marao:{version:1,navbar:{routes:[],opaque:true}}};
 const settings={...source.marao,navbar:{...source.marao.navbar,current_room:{enabled:true,people:{'person.alex':{area_sensor:'sensor.area',opaque:1}},rooms:{kitchen:{path:'/house/kitchen'}},away_path:'/house/away'}}};
 assert.deepEqual(patchDashboardSettings(source,settings),{...source,marao:settings});assert.equal(source.marao.navbar.current_room,undefined);
 for(const current_room of [null,{enabled:'yes'},{people:[]},{people:{'person.a':{area_sensor:'light.a'}}},{away_path:'https://outside.test'}])assert.throws(()=>validateDashboardSettings({...settings,navbar:{routes:[],current_room}}));
});

test('location recovery is retained before a shared write and backup failure prevents saving',async()=>{
 const baseline={views:[],marao:{version:1,navbar:{routes:[]}}},calls=[];
 const hass={user:{is_admin:true},async callWS(request){calls.push(request.type);return structuredClone(baseline);}};
 await saveDashboardSettings(hass,'house',baseline,baseline.marao,()=>true,recovery=>{assert.deepEqual(recovery.before,baseline);assert.deepEqual(recovery.after,baseline);assert.deepEqual(calls,['lovelace/config']);});
 calls.length=0;await assert.rejects(()=>saveDashboardSettings(hass,'house',baseline,baseline.marao,()=>true,()=>{throw new Error('backup failed');}));assert.deepEqual(calls,['lovelace/config']);
});

test('one add selector creates an expanded mapping with required configuration and rejects duplicate drafts',t=>{
 const host=mappingDOM(t);
 const draft={navbar:{routes:[],current_room:{people:{},rooms:{},opaque:[]}}},forms=[];
 const validate=mountLocationSettings(host,draft,{language:'en'},(host,data,schema,change)=>{const form={host,data,schema,change};forms.push(form);return form;},(name,label,selector)=>({name,label,selector}));
 assert.doesNotThrow(validate);const add=forms.find(form=>form.schema[0].name==='area');assert.equal(add.schema.length,1);add.change({area:'kitchen'});assert.deepEqual(add.data,{});assert.throws(validate,/current room mappings/);assert.deepEqual(draft.navbar.current_room.rooms,{});
 const kitchen=forms.find(form=>form.data.area==='kitchen');assert.equal(kitchen.host.hidden,false);assert.equal(kitchen.schema[1].name,'path');assert.ok(kitchen.schema.every(field=>field.required));
 kitchen.change({area:'kitchen',path:'/house/kitchen'});assert.doesNotThrow(validate);assert.deepEqual(draft.navbar.current_room.rooms,{kitchen:{path:'/house/kitchen'}});
 add.change({area:'kitchen'});assert.throws(validate,/current room mappings/);assert.equal(forms.filter(form=>form.data.area==='kitchen').length,1);add.change({});assert.doesNotThrow(validate);
 add.change({area:'office'});assert.throws(validate,/current room mappings/);const office=forms.find(form=>form.data.area==='office');removeMapping(office);assert.doesNotThrow(validate);assert.equal(Object.hasOwn(draft.navbar.current_room.rooms,'office'),false);
 const personAdd=forms.find(form=>form.schema.length===1&&form.schema[0].name==='person');personAdd.change({person:'person.alex'});const person=forms.find(form=>form.data.person==='person.alex');assert.equal(person.host.hidden,false);assert.throws(validate,/current room mappings/);person.change({person:'person.alex',area_sensor:'sensor.area'});assert.doesNotThrow(validate);assert.deepEqual(draft.navbar.current_room.people,{'person.alex':{area_sensor:'sensor.area'}});
 assert.deepEqual(draft.navbar.current_room.opaque,[]);
});

test('appearance is optional, scoped to the dashboard and protected against concurrent saves', async () => {
  const document = {views:[{path:'home',theme:'Custom'}],marao:{version:1,navbar:{routes:[]},future:{keep:false}}};
  const source = structuredClone(document);
  const draft = {...document.marao, appearance:'nocturne'};
  let stored = structuredClone(document), writes = 0;
  const hass = {user:{is_admin:true},callWS:async message => {
    assert.equal(message.url_path,'marao-dashboard');
    if (message.type==='lovelace/config') return structuredClone(stored);
    assert.equal(message.type,'lovelace/config/save');
    writes++;
    stored = structuredClone(message.config);
  }};
  await saveDashboardSettings(hass,'marao-dashboard',document,draft,()=>true);
  assert.deepEqual(readDashboardSettings(stored),draft);
  assert.deepEqual(document,source);
  await assert.rejects(saveDashboardSettings(hass,'marao-dashboard',document,document.marao,()=>true),/settings_stale/);
  assert.equal(writes,1);
  const next = await saveDashboardSettings(hass,'marao-dashboard',stored,{...draft,appearance:'original'},()=>true);
  assert.deepEqual(next,{...source,marao:{...source.marao,appearance:'original'}});
  for (const appearance of [null,'night',{},true]) {
    assert.throws(()=>patchDashboardSettings(document,{...draft,appearance}),/appearance/);
  }
  assert.equal(writes,2);
});
