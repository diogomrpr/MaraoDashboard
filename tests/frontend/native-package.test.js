import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {applyTheme,releaseTheme,setDashboardTheme,watchNocturne} from '../../custom_components/marao_dashboard/frontend/MaraoTheme.js';
const {buildFrontend} = createRequire(import.meta.url)('../../frontend_src/build-native.cjs');

test('native theme stays scoped, switches modes and restores prior styles without erasing another writer', () => {
  globalThis.window = {MaraoFrontendPackage:{}};
  const values = new Map([['--primary-color',['pink','important']]]);
  const root = {style:{getPropertyValue:key=>values.get(key)?.[0] || '',getPropertyPriority:key=>values.get(key)?.[1] || '',setProperty:(key,value,priority='')=>values.set(key,[value,priority]),removeProperty:key=>values.delete(key)}};
  applyTheme(root,{themes:{darkMode:false}});assert.equal(values.get('--primary-color')[0],'#506F79');
  applyTheme(root,{themes:{darkMode:true}});assert.equal(values.get('--primary-color')[0],'#A6C2CB');
  values.set('--ha-card-background',['another owner','']);releaseTheme(root);
  assert.deepEqual(values.get('--primary-color'),['pink','important']);assert.equal(values.get('--ha-card-background')[0],'another owner');
  assert.equal(values.has('--marao-chart-1'),false);
  delete globalThis.window;
});
test('HACS staging has one complete dist graph, reproducible identity and no stale releases', async () => {
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'marao-native-package-'));
  try {
    const first=await buildFrontend(directory);
    const asset=path.join(directory,'dist',first.identity+'--MaraoNativeDashboard.js');
    assert.ok(fs.existsSync(asset));assert.ok(fs.existsSync(path.join(directory,'dist','MaraoFrontend.js')));
    const manifest=JSON.parse(fs.readFileSync(path.join(directory,'dist','MaraoFrontend.release.json')));
    assert.equal(manifest.authoring,'MaraoAuthoring.json');
    const authoring=JSON.parse(fs.readFileSync(path.join(directory,'dist',manifest.authoring)));
    assert.equal(authoring.package_version,manifest.package_version);assert.equal(authoring.identity,manifest.identity);assert.equal(authoring.authoring_contract,1);
    for(const filename of Object.values(authoring.assets))assert.ok(manifest.files[filename],'Authoring payload must be hashed: '+filename);
    const descriptions=JSON.parse(fs.readFileSync(path.join(directory,'dist',authoring.assets.metadata)));
    assert.equal(descriptions.package_version,manifest.package_version);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory,'dist',authoring.assets.schema))),descriptions.schema);
    const module=await import(pathToFileURL(path.join(directory,'dist',authoring.assets.module)));
    assert.equal(module.describeAuthoring().package_version,manifest.package_version);
    const cli=spawnSync(process.execPath,[path.join(directory,'dist',authoring.assets.cli),'describe'],{input:'',encoding:'utf8'});
    assert.equal(cli.status,0,cli.stderr);assert.equal(JSON.parse(cli.stdout).package_version,manifest.package_version);
    assert.doesNotMatch(fs.readFileSync(path.join(directory,'dist','MaraoFrontend.js'),'utf8'),/import\([^)]*Authoring/);
    const stableImage='MaraoAsset--brand--mark.svg';
    assert.ok(fs.readFileSync(path.join(directory,'dist',stableImage)).equals(fs.readFileSync('custom_components/marao_dashboard/frontend/brand/mark.svg')));
    for(const name of ['MaraoNativeCardMetadata.js','MaraoNativeCards.js','MaraoNativeCardEditor.js','MaraoNativeBootstrap.js','MaraoDashboardSettings.js','MaraoOrdinaryMigration.js']) assert.ok(fs.existsSync(path.join(directory,'dist',first.identity+'--'+name)),name+' must ship in the complete native graph');
    for(const name of ['YAML.LICENSE.txt','ChartJS.LICENSE.txt','KurkleColor.LICENSE.txt','MaraoHistoryChart.js']) assert.ok(fs.existsSync(path.join(directory,'dist',first.identity+'--'+name)),name+' must remain available');
    assert.ok(Object.keys(manifest.files).every(file=>!/MaraoDashboardPanel|MaraoDashboardJson|MaraoDashboardEditorWorker|MonacoEditor|codicon-/.test(file)),'Retired builder/Monaco assets must not ship');
    const legacyModel=await import(pathToFileURL(path.join(directory,'dist',first.identity+'--MaraoNativeModel.js')));
    assert.deepEqual(Object.keys(legacyModel).sort(),['convertDocument','metadataSnapshot'],'Historical source support must not expose an active builder session');
    const published=path.resolve('dist/MaraoFrontend.release.json');
    if (fs.existsSync(published)) {
      assert.deepEqual(fs.readdirSync('dist').sort(),fs.readdirSync(path.join(directory,'dist')).sort(),'Published graph contains missing or obsolete assets');
      assert.deepEqual(JSON.parse(fs.readFileSync(published)),manifest,'Rebuild build:hacs before committing a release');
      assert.equal(JSON.parse(fs.readFileSync('hacs.json')).filename,'MaraoFrontend.js');
      for (const file of [...Object.keys(manifest.files),'MaraoFrontend.release.json']) assert.ok(fs.readFileSync(path.resolve('dist',file)).equals(fs.readFileSync(path.join(directory,'dist',file))),'Published asset differs: '+file);
    }

    for (const [file,hash] of Object.entries(manifest.files)) assert.equal(createHash('sha256').update(fs.readFileSync(path.join(directory,'dist',file))).digest('hex'),hash);
    assert.equal(fs.existsSync(path.join(directory,'MaraoFrontend.js')),false);
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory,'hacs.json'))).content_in_root,undefined);
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory,'hacs.json'))).homeassistant,'2025.12.0');
    assert.equal(JSON.parse(fs.readFileSync('hacs.json')).homeassistant,'2025.12.0');
    assert.ok(fs.readdirSync(path.join(directory,'dist'),{withFileTypes:true}).every(entry=>entry.isFile()));
    const {AssetURL}=await import(pathToFileURL(path.join(directory,'dist',first.identity+'--MaraoAssetURL.js')));
    const {mediaApps,mediaAppLogoChoices}=await import(pathToFileURL(path.join(directory,'dist',first.identity+'--MaraoMediaApps.js')));
    assert.deepEqual(mediaAppLogoChoices().slice(1).map(choice=>choice.value),['netflix','spotify','youtube','disney-plus','prime-video','apple-tv','plex','meo','hbo-max','f1-tv']);
    const mediaBase=pathToFileURL(fs.realpathSync(path.join(directory,'dist',first.identity+'--MaraoCards.js'))).href;
    for(const app of mediaApps){const image=new AssetURL('./media-apps/'+(app.file||app.id+'.png'),mediaBase);assert.ok(fs.existsSync(image),app.id+' chooser image ships in the flat package');assert.equal(image.protocol,'file:');}
    const base=pathToFileURL(fs.realpathSync(asset)).href;
    const sourceDirectory = path.resolve('custom_components/marao_dashboard/frontend');
    const owned = JSON.parse(fs.readFileSync(path.join(sourceDirectory,'marao-owned-assets.json')));
    const mediaURLs = new Map();
    for (const file of owned.filter(name => /\.(?:svg|png|jpe?g|webp|gif|ttf|woff2?|ico)$/i.test(name))) {
      const digest = createHash('sha256').update(fs.readFileSync(path.join(sourceDirectory,file))).digest('hex');
      const flat = file.replaceAll('/','--');
      const name = digest+'--'+flat;
      const url = new AssetURL('./'+file+'?v=old#detail',base);
      assert.equal(path.basename(url.pathname),name,file+' URL must change with its bytes');
      assert.equal(url.search,'?v=old');assert.equal(url.hash,'#detail');
      assert.equal(manifest.files[name],digest);
      assert.equal(manifest.files['MaraoAsset--'+flat],digest,'Saved picture/font aliases still address the same bytes');
      mediaURLs.set(file,name);
    }
    const css = fs.readFileSync(path.join(directory,'dist',first.identity+'--MaraoFonts.css'),'utf8');
    const font = mediaURLs.get('fonts/Montserrat.woff2');
    assert.ok(css.includes(`url('${font}') format('woff2')`));
    assert.equal(fs.readFileSync(path.join(directory,'dist',font)).toString('ascii',0,4),'wOF2');
    assert.ok(fs.readFileSync(path.join(directory,'dist','MaraoAsset--fonts--Montserrat.ttf')).equals(fs.readFileSync('custom_components/marao_dashboard/frontend/fonts/Montserrat.ttf')));
    for (const file of ['MaraoNativeCardEditor.js','MaraoOrdinaryMigration.js','MaraoNativeBootstrap.js','MaraoTheme.js']) {
      const url=new AssetURL('./'+file+'?v=old#detail',base);
      assert.equal(path.basename(url.pathname),first.identity+'--'+file.replaceAll('/','--'));
      assert.equal(url.search,'?v=old');assert.equal(url.hash,'#detail');
      assert.ok(fs.existsSync(url));assert.ok(url instanceof AssetURL);assert.ok(url instanceof URL);
    }
    assert.equal(new AssetURL('https://external.invalid/image.png',base).href,'https://external.invalid/image.png');
    for (const unmanaged of ['./unregistered.js','./MaraoAsset--fonts--Montserrat.ttf','../MaraoCards.js']) {
      assert.equal(new AssetURL(unmanaged, base).href, new URL(unmanaged, base).href);
    }
    assert.equal(new AssetURL(base).href,base);
    fs.writeFileSync(path.join(directory,'dist','obsolete.js'),'old');
    const second=await buildFrontend(directory);assert.equal(first.identity,second.identity);
    assert.equal(fs.existsSync(path.join(directory,'dist','obsolete.js')),false);
    assert.ok(fs.existsSync(path.join(directory,'dist',first.identity+'--fonts--OFL.txt')));
    const next=await buildFrontend(directory,'0.22.0-beta.2');assert.notEqual(next.identity,first.identity);
    const nextBase = pathToFileURL(fs.realpathSync(path.join(directory,'dist',next.identity+'--MaraoNativeDashboard.js'))).href;
    const {AssetURL: NextURL} = await import(pathToFileURL(path.join(directory,'dist',next.identity+'--MaraoAssetURL.js')));
    for (const [file,name] of mediaURLs) {
      const url = new NextURL('./'+file,nextBase);
      assert.equal(path.basename(url.pathname),name,'Unchanged media must retain its URL through an upgrade: '+file);
      assert.ok(fs.existsSync(url));
    }
    assert.ok(fs.readFileSync(path.join(directory,'dist',next.identity+'--MaraoFonts.css'),'utf8').includes(`url('${font}')`));
    assert.ok(fs.existsSync(path.join(directory,'dist',stableImage)),'Persisted ordinary image addresses survive a package identity change');
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory,'dist','MaraoFrontend.release.json'))).package_version,'0.22.0-beta.2');
    const nextIndex=JSON.parse(fs.readFileSync(path.join(directory,'dist','MaraoAuthoring.json')));
    const nextCli=spawnSync(process.execPath,[path.join(directory,'dist',nextIndex.assets.cli),'describe'],{input:'',encoding:'utf8'});
    assert.equal(nextCli.status,0,nextCli.stderr);assert.equal(JSON.parse(nextCli.stdout).package_version,'0.22.0-beta.2');
  } finally {fs.rmSync(directory,{recursive:true,force:true});}
});
test('a cached HACS core starts with its own identity and checks the installed inventory independently', async t => {
  const {startFrontend} = await import('../../frontend_src/frontend-entry.js');
  const previous = {window:globalThis.window, fetch:globalThis.fetch};
  t.after(() => Object.assign(globalThis, previous));
  const delivered = {identity:'a'.repeat(64), package_version:'test'};
  const installed = 'b'.repeat(64);
  const files = Object.fromEntries(['MaraoNativeDashboard.js','MaraoDashboard.js'].map(file => [installed+'--'+file,'checksum']));
  const requested = [];
  let response = Response.json({identity:installed, compiler_contract:1, files});
  globalThis.fetch = async (input, options) => {
    const url = new URL(input);
    assert.equal(url.pathname, '/hacsfiles/Marao/MaraoFrontend.release.json');
    assert.ok(url.searchParams.get('marao_release'));
    assert.equal(options.cache, 'no-store');
    requested.push(url);
    return response.clone();
  };
  for (const origin of ['https://outside.example', 'http://192.168.0.28']) {
    globalThis.window = {};
    const modules = [];
    const loadCore = file => modules.push(file);
    const entry = origin+'/hacsfiles/Marao/MaraoFrontend.js';
    await Promise.all(['?first','?duplicate'].map(query => startFrontend(entry+query, delivered, loadCore)));
    assert.deepEqual(modules, ['MaraoDashboard.js','MaraoNativeDashboard.js']);
    assert.equal(requested.length, 0, 'Startup and duplicate registration must work with no release lookup');
    assert.equal(window.MaraoFrontendPackage.identity, delivered.identity);
    const current = await window.MaraoInstalledFrontendPackage.readRelease();
    assert.equal(current.identity, installed, 'The background check detects an upgrade or rollback');
    assert.equal(window.MaraoFrontendPackage.identity, delivered.identity, 'Only a reload may replace the active graph');
    assert.equal(requested.pop().origin, origin);
  }
  const {readRelease} = window.MaraoInstalledFrontendPackage;
  response = Response.json({identity:'invalid', compiler_contract:1, files});
  await assert.rejects(readRelease(), /Invalid Marao frontend identity/);
  response = Response.json({identity:installed, compiler_contract:1, files:{}});
  await assert.rejects(readRelease(), /Incomplete Marao frontend inventory/);
  response = new Response('<!doctype html><title>Proxy sign-in</title>');
  await assert.rejects(readRelease(), SyntaxError);
  response = new Response(null, {status:503});
  await assert.rejects(readRelease(), /503/);
  assert.equal(window.MaraoFrontendPackage.identity, delivered.identity);
});

test('duplicate frontend entries share one core and fetch only each requested feature', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'marao-runtime-owner-'));
  const previous = {window:globalThis.window, customElements:globalThis.customElements};
  t.after(() => {Object.assign(globalThis, previous);fs.rmSync(directory, {recursive:true,force:true});});
  globalThis.window = {modules:[]};
  const registryWait = Promise.withResolvers(), registryReady = Promise.withResolvers();
  const registry = new Map();
  globalThis.customElements = {
    get: tag => registry.get(tag),
    define: (tag, element) => registry.set(tag, element),
    whenDefined(tag) {assert.equal(tag, 'home-assistant'); registryWait.resolve(); return registryReady.promise;},
  };
  const source = file => new URL('../../custom_components/marao_dashboard/frontend/' + file, import.meta.url);
  for (const file of ['MaraoFeatureRuntime.js','MaraoLocale.js','MaraoTheme.js']) fs.copyFileSync(source(file),path.join(directory,file));
  fs.writeFileSync(path.join(directory,'MaraoNativeCardMetadata.js'), 'export function cameraEventsStub() {} export function refreshCardMetadata() {}');
  const nativeName = 'a'.repeat(64) + '--MaraoDashboard.js';
  for (const name of [nativeName,'MaraoDashboard.js']) fs.copyFileSync(source('MaraoDashboard.js'), path.join(directory,name));
  const write = (file, exports = '') => fs.writeFileSync(path.join(directory,file), `window.modules.push('${file}');${exports}`);
  write('MaraoCards.js','export function registerMaraoCards() {}');
  write('MaraoNavigation.js','export function registerCameraPreloader(fn) {if (window.syncPreload) window.preloadReady(); window.syncPreload = fn;}');
  write('MaraoCameraPreloadConfig.js','export const preloadCameras = config => new Set(config.wanted ? [1] : []);');
  write('MaraoCameraPreload.js','export function syncCameraPreload(){}');
  for (const file of ['MaraoNativeBootstrap.js','MaraoNativeCards.js','MaraoRuntimeCore.js','MaraoRuntime.js','MaraoSchedules.js','MaraoFrigateEventsCard.js']) write(file);
  write('MaraoFloorPlanCard.js', "if (!new URL(import.meta.url).searchParams.has('marao_retry')) throw Error('failed evaluation');");
  const first = import(pathToFileURL(path.join(directory,nativeName)));
  await registryWait.promise;
  assert.deepEqual(window.modules, [], 'Wait for Home Assistant before loading the dashboard runtime');
  assert.equal(registry.size, 6, 'Raw hosts are already available to Home Assistant');
  registryReady.resolve();
  const native = await first;
  const legacy = await import(pathToFileURL(path.join(directory,'MaraoDashboard.js')));
  assert.equal(native.runtimeReady, legacy.runtimeReady);
  await native.runtimeReady;
  assert.equal(window.MaraoFrontendPackage.identity, 'a'.repeat(64));
  assert.deepEqual(new Set(window.modules), new Set(['MaraoNavigation.js','MaraoCards.js','MaraoRuntimeCore.js','MaraoNativeCards.js','MaraoNativeBootstrap.js','MaraoCameraPreloadConfig.js']));
  const {requestFeature} = window.MaraoDashboardRuntime;
  assert.equal(window.modules.includes('MaraoFrigateEventsCard.js'), false);
  await requestFeature('MaraoFrigateEventsCard.js');
  assert.equal(window.modules.at(-1), 'MaraoFrigateEventsCard.js');
  await requestFeature('MaraoRuntime.js');
  assert.equal(window.modules.at(-1), 'MaraoRuntime.js');
  assert.equal(window.modules.includes('MaraoFloorPlanCard.js'), false);
  assert.equal(window.modules.includes('MaraoSchedules.js'), false);
  await assert.rejects(requestFeature('MaraoFloorPlanCard.js'), /failed evaluation/);
  await requestFeature('MaraoFloorPlanCard.js');
  assert.equal(window.modules.filter(file => file === 'MaraoFloorPlanCard.js').length, 2);
  const register = window.syncPreload;
  register({root:{lovelace:{config:{wanted:false}}}});
  assert.equal(window.modules.includes('MaraoCameraPreload.js'), false);
  const registered = Promise.withResolvers();
  window.preloadReady = registered.resolve;
  register({root:{lovelace:{config:{wanted:true}}}});
  await registered.promise;
  assert.equal(window.modules.includes('MaraoCameraPreload.js'), true);
});

test('historical HACS startup awaiting both immutable entries completes and installs recovery', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'marao-historical-loader-'));
  t.after(() => fs.rmSync(directory, {recursive:true, force:true}));
  const {identity} = await buildFrontend(directory), dist = path.join(directory, 'dist');
  const key = Symbol.for('marao.frontendCore');
  const globals = ['window','location','document','HTMLElement','customElements','MutationObserver', key];
  const previous = new Map(globals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  t.after(() => {
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });
  const entryURL = pathToFileURL(path.join(dist, 'MaraoFrontend.js')).href;
  const installed = {identity, entryURL, manifestURL:new URL('MaraoFrontend.release.json', entryURL).href};
  const registry = new Map();
  globalThis.HTMLElement = class {};
  globalThis.customElements = {get:name => registry.get(name), define:(name, type) => registry.set(name, type),
    whenDefined:() => new Promise(() => {})};
  globalThis.MutationObserver = class {observe() {} disconnect() {}};
  globalThis.document = {documentElement:{}, querySelector:() => null, querySelectorAll:() => []};
  globalThis.location = new URL('https://outside.example/marao-dashboard/home');
  globalThis.window = Object.assign(new EventTarget(), {
    location, MaraoInstalledFrontendPackage:installed, MaraoFrontendPackage:installed,
    MaraoNativeBootstrap:{}, MaraoDashboardRuntime:{navigation:Promise.resolve(), ready:Promise.resolve()},
  });
  delete globalThis[key];
  // A cached resource owns this promise before either import finishes. The
  // immutable core can mount recovery, but cannot await the loader that imported it.
  const entries = ['MaraoNativeDashboard.js','MaraoDashboard.js'];
  window.MaraoHacsStartup = Promise.all(entries.map(file => import(pathToFileURL(path.join(dist, identity+'--'+file)))));
  let timeout;
  try {
    await Promise.race([window.MaraoHacsStartup, new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error('Immutable Marao core awaited its historical loader')), 2000);
    })]);
  } finally { clearTimeout(timeout); }
  assert.equal(window.MaraoEntryRecovery, true);
  assert.ok(customElements.get('ll-strategy-dashboard-marao-dashboard'));
});

test('Nocturne follows host mode, updates mounted cards and restores the original palette on exit', t=>{
  const previous=globalThis.window;
  globalThis.window={MaraoFrontendPackage:{}};
  t.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  function surface() {
    const values=new Map();
    const style={getPropertyValue:key=>values.get(key)?.[0]??'',getPropertyPriority:key=>values.get(key)?.[1]??'',
      setProperty:(key,value,priority='')=>values.set(key,[value,priority]), removeProperty:key=>values.delete(key)};
    return Object.assign(new EventTarget(),{style});
  }
  const host=Object.assign(surface(),{localName:'hui-root'});
  const card=Object.assign(surface(),{nativeOwner:host}), other=surface();
  const previousObserver=globalThis.MutationObserver;
  globalThis.MutationObserver=class { observe(){} disconnect(){} };
  t.after(()=>{if(previousObserver===undefined)delete globalThis.MutationObserver;else globalThis.MutationObserver=previousObserver;});
  const ownerDocument={defaultView:{CSSStyleSheet:class {replaceSync(text){this.text=text;}}}};
  const existing={};
  for (const element of [card, other, host]) element.shadowRoot={
    ownerDocument,host:element,adoptedStyleSheets:[existing],children:[],querySelectorAll:()=>[]
  };
  const dark={themes:{darkMode:true}}, light={themes:{darkMode:false}};
  const direct=Object.assign(surface(),{nativeOwner:host});
  direct.shadowRoot={...card.shadowRoot,host:direct};
  const stop=watchNocturne(direct);
  host.style.setProperty('--lovelace-background','owner','important');
  host.addEventListener('marao-dashboard-theme-changed',()=>applyTheme(card,dark));
  setDashboardTheme(host,dark,'nocturne');
  applyTheme(other,dark);
  assert.deepEqual(host.shadowRoot.adoptedStyleSheets,[existing]);
  assert.deepEqual(other.shadowRoot.adoptedStyleSheets,[existing]);
  assert.equal(card.shadowRoot.adoptedStyleSheets.length,2);
  assert.equal(direct.shadowRoot.adoptedStyleSheets[1],card.shadowRoot.adoptedStyleSheets[1]);
  stop();
  assert.deepEqual(direct.shadowRoot.adoptedStyleSheets,[existing]);
  assert.match(card.shadowRoot.adoptedStyleSheets[1].text,/\.climate-card/);
  assert.equal(card.style.getPropertyValue('--color-green'),'#a4e47d');
  assert.equal(card.style.getPropertyValue('--marao-navigation-selected-background'),'#ececea');
  assert.equal(other.style.getPropertyValue('--color-green'),'#39755B');
  host.style.setProperty('--icon-color','custom','important');
  setDashboardTheme(host,light,'nocturne');
  assert.deepEqual(card.shadowRoot.adoptedStyleSheets,[existing]);
  assert.equal(card.style.getPropertyValue('--color-green'),'#266A35');
  assert.equal(host.style.getPropertyValue('--icon-color'),'custom');
  setDashboardTheme(host,light,'original');
  assert.equal(card.style.getPropertyValue('--color-green'),'#39755B');
  assert.equal(card.style.getPropertyValue('--marao-glass-filter'),'');
  assert.equal(host.style.getPropertyValue('--lovelace-background'),'owner');
  assert.equal(host.style.getPropertyPriority('--lovelace-background'),'important');
  setDashboardTheme(host,dark,'nocturne');
  setDashboardTheme(host,dark,'original');
  assert.deepEqual(card.shadowRoot.adoptedStyleSheets,[existing]);
  assert.equal(card.style.getPropertyValue('--color-green'),other.style.getPropertyValue('--color-green'));
  setDashboardTheme(host,dark,'nocturne');
  setDashboardTheme(host,dark,null);
  assert.deepEqual(card.shadowRoot.adoptedStyleSheets,[existing]);
  assert.equal(card.style.getPropertyValue('--marao-navigation-selected-color'),'');
  assert.equal(host.style.getPropertyValue('--primary-color'),'');
  assert.equal(host.style.getPropertyValue('--icon-color'),'custom');
});
