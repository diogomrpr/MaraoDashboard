import assert from 'node:assert/strict';
import test from 'node:test';
import {installEntryRecovery, needsEntryRecovery} from '../../frontend_src/entry-recovery.js';

const pathname = '/my-dashboard/home';
const route = {path: pathname, label:'Home'};
function dashboard(config) {
  return {isConnected:true, panel:{url_path:'my-dashboard'}, hass:{language:'pt'},
    lovelace:{rawConfig:config}, shadowRoot:{querySelector:() => null}};
}

test('entry recovery recognizes settings, generated navbars and broken strategies only on their active panel', () => {
  const config = {views:[{path:'home', sections:[{cards:[{type:'custom:marao-card'}]}]}]};
  const root = dashboard(config);
  assert.equal(needsEntryRecovery(root, pathname), false);
  config.marao = {navbar:{routes:[]}};
  assert.equal(needsEntryRecovery(root, pathname), false);
  config.marao.navbar.current_room = {enabled:true};
  assert.equal(needsEntryRecovery(root, pathname), true);
  config.marao = {version:99};
  assert.equal(needsEntryRecovery(root, pathname), true);
  delete config.marao;
  config.views[0].sections[0].cards.push({card:{type:'custom:marao-navbar-card', routes:[route]}});
  assert.equal(needsEntryRecovery(root, pathname), true);
  assert.equal(needsEntryRecovery(root, '/my-dashboard/another'), false);
  assert.equal(needsEntryRecovery(root, '/another/home'), false);
  root.lovelace.rawConfig = {strategy:{type:'custom:marao-dashboard'}};
  root.lovelace.config = {views:[{path:'home', cards:[{type:'error'}]}]};
  assert.equal(needsEntryRecovery(root, pathname), true);
  root.lovelace.editMode = true;
  assert.equal(needsEntryRecovery(root, pathname), false);
});

test('a cold entry mounts a localized control before any imports and hands off only to a usable navbar', async t => {
  class Element extends EventTarget {
    constructor(name) {super(); this.localName = name; this.dataset = {}; this.style = {}; this.children = [];}
    querySelector(tag) {return this.children.find(node => node.localName === tag);}
    querySelectorAll() {return this.children;}
    append(...nodes) {for (const node of nodes) {node.parentElement = this; this.children.push(node);}}
    remove() {this.parentElement.children = this.parentElement.children.filter(n => n !== this);}
    setAttribute() {}
  }
  const document = new Element('document'), window = new EventTarget();
  document.createElement = name => new Element(name);
  window.location = new URL(pathname, 'https://external.example');
  Object.assign(window, {document});
  const observers = [];
  for (const [key, value] of Object.entries({window, document,
    customElements:{whenDefined:() => new Promise(() => {})},
    MutationObserver:class {constructor(fn) {this.fn = fn; observers.push(this);} observe() {} disconnect() {}},
  })) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {configurable:true, writable:true, value});
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  let tree = document;
  for (const tag of ['home-assistant','home-assistant-main','ha-panel-lovelace']) {
    const el = new Element(tag);
    tree.append(el);
    tree = el.shadowRoot = new Element('shadow-root');
  }
  const root = Object.assign(new Element('hui-root'), dashboard({marao:{navbar:{routes:[route]}}}));
  tree.append(root);
  let real;
  root.shadowRoot = new Element('shadow-root');
  root.shadowRoot.querySelector = () => real;
  const options = {entryURL:'https://external.example/hacsfiles/marao/MaraoFrontend.js',
    manifestURL:'https://external.example/hacsfiles/marao/MaraoFrontend.release.json'};
  installEntryRecovery(options);
  installEntryRecovery(options);
  await Promise.resolve();
  const recovery = () => root.shadowRoot.children.find(el => el.localName === 'nav');
  assert.equal(root.shadowRoot.children.length, 1);
  assert.equal(recovery().children[1].textContent, 'Limpar cache e atualizar');
  const sync = () => observers[0].fn();
  let buttonReady = false;
  real = {isConnected:true, hasAttribute:() => false, shadowRoot:{querySelectorAll:selector => {
    assert.match(selector, /data-usable-overflow/);
    assert.match(selector, /aria-disabled/);
    return buttonReady ? [{getClientRects:() => []}, {getClientRects:() => [1]}] : [];
  }}};
  sync();
  assert.ok(recovery(), 'a partially initialized real navbar must leave the fallback usable');
  buttonReady = true; sync();
  assert.equal(recovery(), undefined);
  real = null; sync();
  assert.ok(recovery());
  window.location.pathname = '/other-dashboard/home';
  window.dispatchEvent(new Event('location-changed'));
  await Promise.resolve();
  assert.equal(recovery(), undefined);
});
