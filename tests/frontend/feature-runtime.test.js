import test from 'node:test';
import assert from 'node:assert/strict';
import {preloadCameras} from '../../custom_components/marao_dashboard/frontend/MaraoCameraPreloadConfig.js';

test('mounted specialty cards share a download and an explicit retry carries the latest card state', async t => {
  const values = new Map(), loads = [];
  class Node {
    constructor(tag) { this.localName = tag; this.isConnected = false; this.style = {}; }
    setAttribute() {}
    attachShadow() { return this.shadowRoot = new Node('shadow'); }
    replaceChildren(...children) { this.children = children; }
    hasAttribute() { return false; }
  }
  class Renderer extends Node {
    setConfig(config) { this.config = config; }
  }
  const previous = {window:globalThis.window, customElements:globalThis.customElements, HTMLElement:globalThis.HTMLElement, document:globalThis.document};
  t.after(() => Object.assign(globalThis, previous));
  Object.assign(globalThis, {window:{}, HTMLElement:Node, customElements:{get:name => values.get(name), define:(tag, type) => values.set(tag, type)},
    document:{createElement:tag => Object.assign(new (values.get(tag) || Node)(tag), {localName:tag})}});
  const {installFeatureRuntime, registerSpecialtyRenderer} = await import('../../custom_components/marao_dashboard/frontend/MaraoFeatureRuntime.js?mount-test');
  let reject;
  installFeatureRuntime(file => {
    loads.push(file);
    if (loads.length === 1) return new Promise((_, fail) => { reject = fail; });
    registerSpecialtyRenderer('marao-schedules-runtime', Renderer);
  });
  assert.equal(new (values.get('marao-floor-plan-card'))().getCardSize(), 6);
  assert.equal(new (values.get('marao-camera-events-card'))().getCardSize(), 8);
  assert.equal(new (values.get('marao-frigate-events-card'))().getCardSize(), 8);
  const make = () => document.createElement('marao-schedules-runtime');
  const first = make(), second = make();
  first.setConfig({entity:'before'}); second.setConfig({entity:'second'});
  assert.deepEqual(loads, []);
  first.isConnected = second.isConnected = true;
  first.connectedCallback(); second.connectedCallback();
  await Promise.resolve();
  assert.deepEqual(loads, ['MaraoSchedules.js']);
  second.isConnected = false;
  first.setConfig({entity:'latest'}); first.preview = true;
  first.hass = {language:'pt'};
  reject(new Error('module unavailable'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(second._card, undefined);
  const retry = first.shadowRoot.children.at(-1);
  assert.equal(retry.textContent, 'Tentar novamente');
  retry.onclick();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(loads, ['MaraoSchedules.js', 'MaraoSchedules.js']);
  assert.deepEqual(first._card.config, {entity:'latest'});
  assert.equal(first._card.preview, true);
  assert.equal(first._card.hass.language, 'pt');
  registerSpecialtyRenderer('marao-state-timeline-card', class Timeline extends Renderer {});
  const timeline = document.createElement('marao-state-timeline-card');
  const attributes = new Map([['entity','light.desk'], ['data-name','Desk%20history']]);
  timeline.hasAttribute = key => attributes.has(key);
  timeline.getAttribute = key => attributes.get(key);
  timeline.getRootNode = () => ({host:{_hass:{language:'en'}}});
  timeline.isConnected = true;
  timeline.connectedCallback();
  assert.deepEqual(timeline._card.config, {entity:'light.desk',name:'Desk history'});
  assert.equal(timeline._card.hass.language, 'en');
  assert.equal(loads.length, 2, 'A historical direct resource already supplied its renderer');
});

test('ordinary cameras participate in preload only on explicit dashboard opt-in, never inside popups', () => {
  const camera = (id, optIn) => ({type:'custom:marao-camera-card', entity_id:'camera.' + id, variables:{preload_stream:optIn}});
  const cameras = preloadCameras({views:[{sections:[{cards:[camera('shown',true),camera('unused',false),
    {type:'custom:marao-popup-card',cards:[camera('sheet',true)]}]}]},
    {marao_popup:{family:'md_camera_card'}, cards:[camera('detail',true)]}]});
  assert.deepEqual([...cameras.values()].map(card => card.entity), ['camera.shown']);
});

test('disposable Nocturne preview renders dark cards on a light client only on the chosen dashboard', async t => {
  const {buildFrontend} = await import('../../frontend_src/build-native.cjs');
  const fs = await import('node:fs/promises');
  const {tmpdir} = await import('node:os');
  const {join} = await import('node:path');
  const {pathToFileURL} = await import('node:url');
  const directory = await fs.mkdtemp(join(tmpdir(), 'marao-nocturne-'));
  const previous = {window:globalThis.window, MutationObserver:globalThis.MutationObserver};
  t.after(async () => {
    Object.assign(globalThis, previous);
    await fs.rm(directory, {recursive:true, force:true});
  });
  const {identity} = await buildFrontend(directory, undefined, {nocturnePreviewPath:'marao-dashboard'});
  const {core} = await import(pathToFileURL(join(directory,'dist',identity+'--MaraoCore.js')));
  const theme = await core.loadCoreModule('MaraoTheme.js');
  globalThis.window = {MaraoFrontendPackage:{identity}};
  globalThis.MutationObserver = class {observe(){} disconnect(){}};
  const light = {themes:{darkMode:false}};
  const values = new Map(), attributes = new Map();
  const host = Object.assign(new EventTarget(), {
    localName:'hui-root', panel:{url_path:'marao-dashboard'},
    style:{getPropertyValue:key=>values.get(key) || '',getPropertyPriority:()=>'',
      setProperty:(key,value)=>values.set(key,value),removeProperty:key=>values.delete(key)}
  });
  const card = {localName:'marao-card', nativeOwner:host, _config:{template:'md_climate_card'},
    getAttribute:key=>attributes.get(key),setAttribute:(key,value)=>attributes.set(key,value),
    removeAttribute:key=>attributes.delete(key)};
  card.shadowRoot = {host:card,children:[],adoptedStyleSheets:[],querySelector:()=>null,querySelectorAll:()=>[],
    ownerDocument:{defaultView:{CSSStyleSheet:class {replaceSync(css){this.css=css;}}}}};
  const stop = theme.watchNocturne(card);
  theme.setDashboardTheme(host,light,'nocturne');
  assert.equal(values.get('--lovelace-background'),'#090909');
  assert.equal(attributes.get('data-nd-template'),'md_climate_card');
  assert.match(card.shadowRoot.adoptedStyleSheets[0].css,/\.body\.climate-card/);
  assert.equal(light.themes.darkMode,false);
  theme.setDashboardTheme(host,light,'original');
  assert.equal(card.shadowRoot.adoptedStyleSheets.length,0);
  assert.equal(values.get('--primary-color'),'#506F79');
  host.panel.url_path='other-dashboard';
  theme.setDashboardTheme(host,light,'nocturne');
  assert.equal(card.shadowRoot.adoptedStyleSheets.length,0);
  assert.equal(values.get('--ha-card-background'),'#FAFCFB');
  stop();
});
