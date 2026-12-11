import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {readDashboardSettings} from '../../frontend_src/dashboard-settings.js';
import {dashboardShortcutKeys} from '../../frontend_src/dashboard-settings-validation.js';
import {registerCardMetadata} from '../../frontend_src/native-card-metadata.js';
import {refreshCardMetadata} from '../../frontend_src/native-card-language.js';
import {languageCode} from '../../custom_components/marao_dashboard/frontend/MaraoLocale.js';

function harness(window, environment = {}) {
  const calls=[],picker=[];
  registerCardMetadata(picker, {type:'marao-light-card'}, 'Light');
  const source=fs.readFileSync(new URL('../../frontend_src/native-bootstrap.js',import.meta.url),'utf8')
    .replace(/^import .*;\n/gm,'')
    .replace(/const query = [\s\S]*?(?=const controllers)/,'')
    .replaceAll('export function ','function ');
  const context={window,readSettings:readDashboardSettings,dashboardShortcutKeys,languageCode,refreshCardMetadata:hass=>refreshCardMetadata(hass,picker),createPopupCoordinator:()=>({sync(){},dispose(){}}),navigation:{setDashboardNavigation:(root,config)=>calls.push({root,config})},location:{pathname:'/marao-dashboard/empty'},queueMicrotask(){}};
  Object.assign(context,environment);
  context.globalThis=context;
  vm.runInNewContext(source+';globalThis.attach=attachDashboardHost;globalThis.compatible=nativeHostCompatible;globalThis.findHost=findDashboardHost;',context);
  return {...context,calls,picker};
}

test('cached native loaders establish package context before navigation without replacing a running graph',()=>{
  const installed={identity:'new',manifestURL:'/hacsfiles/example/MaraoFrontend.release.json'};
  const window={MaraoInstalledFrontendPackage:installed,MaraoNativeBootstrap:{}};
  harness(window);assert.equal(window.MaraoFrontendPackage,installed);
  const active={identity:'running'};window.MaraoFrontendPackage=active;
  harness(window);assert.equal(window.MaraoFrontendPackage,active);
});

test('one native host adapter follows root settings across direct empty/panel/new views and opt-out',()=>{
  const h=harness(),controllers=new Set(),root={isConnected:true,panel:{url_path:'marao-dashboard'},hass:{user:{is_admin:true}},lovelace:{setEditMode(){},rawConfig:{views:[{path:'empty',sections:[]},{path:'panel',type:'panel',cards:[]}],marao:{version:1,navbar:{routes:[]}}}},addController(c){controllers.add(c);},removeController(c){controllers.delete(c);}};
  assert.equal(h.compatible(root),true);
  const controller=h.attach(root);assert.equal(h.attach(root),controller);assert.equal(controllers.size,1);
  assert.equal(h.findHost('marao-dashboard'),root);assert.equal(h.findHost('another-dashboard'),null);
  assert.equal(h.calls.at(-1).config.routes.length,0);assert.equal(h.calls.at(-1).config.native_editor,true);
  for(const flags of [{},{show_cache_reset:true,show_editor_button:true},{show_cache_reset:false,show_editor_button:true},{show_cache_reset:false,show_editor_button:false}]){
    root.lovelace.rawConfig={...root.lovelace.rawConfig,marao:{version:1,navbar:{routes:[]},...flags}};
    controller.hostUpdated();
    for (const key of dashboardShortcutKeys) {
      assert.equal(Object.hasOwn(h.calls.at(-1).config,key),Object.hasOwn(flags,key));
      assert.equal(h.calls.at(-1).config[key],flags[key]);
    }
  }
  for(const path of ['panel','new']){h.location.pathname='/marao-dashboard/'+path;root.lovelace.rawConfig.views.push({path,sections:[]});controller.hostUpdated();assert.equal(h.calls.at(-1).config.dashboard_root,'marao-dashboard');}
  root.lovelace.rawConfig.marao.navbar.routes=[{path:'/marao-dashboard/panel',label:'Panel'}];controller.hostUpdated();assert.equal(h.calls.at(-1).config.routes[0].label,'Panel');
  delete root.lovelace.rawConfig.marao;root.hass.language='pt';controller.hostUpdated();assert.equal(h.calls.at(-1).config,null);assert.equal(h.picker[0].name,'Marao Luz');
  root.hass.language='en';controller.hostUpdated();assert.equal(h.picker[0].name,'Marao Light');
  root.isConnected=false;controller.hostDisconnected();assert.equal(controllers.size,0);assert.equal(h.calls.at(-1).config,null);assert.equal(h.findHost('marao-dashboard'),null);
});

test('native host refuses incomplete host APIs and releases its navbar after leaving the dashboard',()=>{
  const h=harness();assert.equal(h.compatible({addController:true,removeController:true,lovelace:{setEditMode:true}}),false);
  const root={isConnected:true,panel:{url_path:'marao-dashboard'},lovelace:{setEditMode(){},config:{views:[],marao:{version:1,navbar:{routes:[]}}}},addController(){},removeController(){}};
  const controller=h.attach(root);h.location.pathname='/other-dashboard/0';controller.hostUpdated();assert.equal(h.calls.at(-1).config,null);
});

test('native dashboard discovery leaves requests for raw cards to mounted elements', () => {
  const requests = [], window = {MaraoDashboardRuntime:{requestFeature:file => requests.push(file),loadViewContent:view => requests.push(view.path)}};
  const h = harness(window), views = [{path:'empty'}, {path:'events', cards:[{type:'custom:marao-camera-events-card'}]}];
  const root = {isConnected:true, panel:{url_path:'marao-dashboard'}, lovelace:{config:{views}, setEditMode(){}},
    addController(){}, removeController(){}};
  const controller = h.attach(root);
  assert.deepEqual(requests, []);
  h.location.pathname = '/marao-dashboard/events';
  controller.hostUpdated(); controller.hostUpdated();
  assert.deepEqual(requests, []);
  h.location.pathname = '/other-dashboard/empty'; controller.hostUpdated();
  assert.deepEqual(requests, []);
});
