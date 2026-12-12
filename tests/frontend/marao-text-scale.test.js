import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

globalThis.HTMLElement = class {
  constructor() {
    this._attributes = new Map();
  }

  attachShadow() {
    this.shadowRoot = { innerHTML: "", querySelector: () => null };
    return this.shadowRoot;
  }

  getAttribute(name) {
    return this._attributes.get(name) ?? null;
  }

  setAttribute(name, value) {
    this._attributes.set(name, String(value));
  }

  getRootNode() {
    return this;
  }
};
globalThis.customElements = { get: () => true, define() {} };
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { language: "en", maxTouchPoints: 0 },
});
const runtimeEvents = [];
globalThis.window = {
  location: { pathname: "/", hash: "" },
  addEventListener() {},
  dispatchEvent(event) {
    runtimeEvents.push({type:event.type,localized:typeof this.MaraoDashboard?.localize === 'function'});
    return true;
  },
  MaraoDashboard: {},
};

function fakeDocument(foreignMeta) {
  const children = foreignMeta ? [foreignMeta] : [];
  const head = {
    append(element) {
      children.push(element);
    },
    querySelector(selector) {
      if (selector === 'meta[name="text-scale"]') {
        return children.find((item) => item.getAttribute("name") === "text-scale") || null;
      }
      return children.find((item) => item.hasAttribute("data-marao-dashboard-text-scale")) || null;
    },
  };
  return {
    head,
    querySelector: () => null,
    createElement() {
      const attributes = new Map();
      const element = {
        getAttribute: (name) => attributes.get(name) ?? null,
        hasAttribute: (name) => attributes.has(name),
        setAttribute: (name, value) => attributes.set(name, value),
        remove: () => children.splice(children.indexOf(element), 1),
      };
      return element;
    },
  };
}

globalThis.document = fakeDocument();
globalThis.navigationTranslations = (await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js')).navigationTranslations;
globalThis.maraoDashboardActive = (await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js')).maraoDashboardActive;
const source = await fs.readFile(
  new URL("../../custom_components/marao_dashboard/frontend/MaraoRuntimeCore.js", import.meta.url),
  "utf8",
);
// This harness loads only the shared shell/gesture implementation; native module
// registration is checked by marao-native.test.js with a real module URL.
const sourceWithoutFrontendImports = source.slice(source.indexOf("const MARAO_FONT_URL"), source.lastIndexOf("export {escapeHtml, localize}")).replaceAll('import.meta.url',JSON.stringify(new URL('../../custom_components/marao_dashboard/frontend/MaraoRuntimeCore.js',import.meta.url).href));
const cardsSource = (await fs.readFile(new URL('../../custom_components/marao_dashboard/frontend/MaraoCards.js', import.meta.url), 'utf8')).replaceAll('import.meta.url', JSON.stringify(new URL('../../custom_components/marao_dashboard/frontend/MaraoCards.js', import.meta.url).href));
const instrumentedSource = `
import {languageCode} from '${new URL('../../custom_components/marao_dashboard/frontend/MaraoLocale.js', import.meta.url).href}';
const MARAO_RESOURCE_QUERY = '';
const maraoDashboardActive = globalThis.maraoDashboardActive;
import { nativeEditing, bindNativeEditing, observeDashboardConnection, cardProblem, problemStyle, problemLabel, showCardDetails, serviceOutcome, serviceConnectionReady, serviceTargetReady, accessOpenerService, valveService, valveCardPresentation } from "data:text/javascript;base64,${Buffer.from(cardsSource).toString('base64')}";
const haptic = (value) => globalThis.__maraoTestHaptics.push(value);
const callServiceWithNotification = (hass, domain, service, data, onOutcome) => {
  try {
    onOutcome?.("sent");
    return Promise.resolve(hass.callService(domain, service, data)).then(result => {
      onOutcome?.("success");
      return result;
    }).catch((error) => {
      globalThis.__maraoTestActionErrors.push(error.message);
      onOutcome?.("error", error);
    });
  } catch (error) {
    globalThis.__maraoTestActionErrors.push(error.message);
    onOutcome?.("error", error);
  }
};
${sourceWithoutFrontendImports}
export { MaraoSlideToOpen, installMaraoTapGuard, installPopupScrollGuard, isMaraoDashboardPath, syncMaraoTextScale };
`;
globalThis.__maraoTestHaptics = [];
globalThis.__maraoTestActionErrors = [];
const {
  MaraoSlideToOpen,
  installMaraoTapGuard,
  installPopupScrollGuard,
  isMaraoDashboardPath,
  syncMaraoTextScale,
} = await import(
  `data:text/javascript;base64,${Buffer.from(instrumentedSource).toString("base64")}`
);

test('runtime readiness is announced after translated labels become available', () => {
  assert.deepEqual(runtimeEvents.filter(event => event.type === 'marao-runtime-ready'), [{type:'marao-runtime-ready',localized:true}]);
});

test("the English and European Portuguese runtime catalogs have matching keys and placeholders", () => {
  const { translations, localize } = window.MaraoDashboard;
  const placeholders = value => [...new Set(value.match(/\{\w+\}/g) || [])].sort();
  assert.deepEqual(Object.keys(translations.pt).sort(), Object.keys(translations.en).sort());
  for (const [key, value] of Object.entries(translations.en)) {
    assert.ok(translations.pt[key].trim(), key);
    assert.deepEqual(placeholders(translations.pt[key]), placeholders(value), key);
  }
  assert.equal(localize("actions.for_target", { locale: { language: "pt-PT" } }, {
    action: "Destrancar", name: "Porta da entrada",
  }), "Destrancar Porta da entrada");
  assert.equal(localize("controls.action.volume_up", "pt_PT"), "Aumentar o volume");
  assert.equal(localize("common.active_count", "pt-PT", { count: 1 }), "1 ativo");
  assert.equal(localize("common.active_count", "pt-PT", { count: 2 }), "2 ativos");
  assert.equal(localize("controls.action.volume_up", "fr-FR"), "Increase volume");
});

test("loads the bundled Montserrat stylesheet without a runtime font CDN", async () => {
  assert.match(source,/\.\/MaraoFonts\.css/);
  assert.doesNotMatch(source,/fonts\.googleapis\.com|fonts\.gstatic\.com/);
  const font=await fs.readFile(new URL('../../custom_components/marao_dashboard/frontend/MaraoFonts.css',import.meta.url),'utf8');
  assert.match(font,/font-weight:\s*100 900/);
  assert.match(font,/\.\/fonts\/Montserrat\.woff2/);
  assert.match(source, /data-marao-font/);
});

test("recognizes generated Marao routes but not the editor", () => {
  assert.equal(isMaraoDashboardPath("/marao-dashboard/overview"), true);
  assert.equal(isMaraoDashboardPath("/marao-home"), true);
  assert.equal(isMaraoDashboardPath("/marao-dashboard-editor"), false);
  assert.equal(isMaraoDashboardPath("/lovelace/home"), false);
});

test('native text scaling follows the active owner at a custom root and stops after leaving', async () => {
  const {fullscreenUsers}=await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const owner={isConnected:true,preview:false,_config:{dashboard_root:'casa-main',routes:[]}};
  fullscreenUsers.add(owner);window.MaraoFrontendPackage={};
  try {
    assert.equal(isMaraoDashboardPath('/casa-main/home'),true);
    assert.equal(isMaraoDashboardPath('/marao-another/home'),false);
    owner.isConnected=false;assert.equal(isMaraoDashboardPath('/casa-main/home'),false);
  } finally {fullscreenUsers.delete(owner);delete window.MaraoFrontendPackage;}
});

test("adds one owned text-scale meta and removes it outside Marao", () => {
  const documentRoot = fakeDocument();
  assert.equal(syncMaraoTextScale(documentRoot, "/marao-dashboard/overview"), true);
  assert.equal(syncMaraoTextScale(documentRoot, "/marao-dashboard/rooms"), true);
  assert.equal(documentRoot.head.querySelector('meta[name="text-scale"]').getAttribute("content"), "scale");
  assert.equal(syncMaraoTextScale(documentRoot, "/config/dashboard"), false);
  assert.equal(documentRoot.head.querySelector('meta[name="text-scale"]'), null);
});

test("preserves text-scale metadata owned by another frontend component", () => {
  const foreign = {
    getAttribute: (name) => name === "name" ? "text-scale" : name === "content" ? "legacy" : null,
    hasAttribute: () => false,
  };
  const documentRoot = fakeDocument(foreign);
  assert.equal(syncMaraoTextScale(documentRoot, "/marao-dashboard/overview"), false);
  assert.equal(documentRoot.head.querySelector('meta[name="text-scale"]'), foreign);
});

function fakeEventRoot(pathname = "/marao-dashboard/overview") {
  const listeners = new Map();
  return {
    location: { pathname },
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    emit(type, event = {}) {
      event.type = type;
      listeners.get(type)?.(event);
    },
  };
}

function actionEvent(action = "tap") {
  const result = {
    detail: { action },
    prevented: false,
    stopped: false,
    preventDefault() { this.prevented = true; },
    stopImmediatePropagation() { this.stopped = true; },
  };
  return result;
}

test("blocks a tap action after a scrolling gesture", () => {
  const eventRoot = fakeEventRoot();
  installMaraoTapGuard(eventRoot);
  eventRoot.emit("touchstart", { touches: [{ identifier: 1, clientX: 10, clientY: 10 }] });
  eventRoot.emit("touchmove", { touches: [{ identifier: 1, clientX: 10, clientY: 30 }] });
  eventRoot.emit("touchend", { changedTouches: [{ identifier: 1, clientX: 10, clientY: 30 }] });
  const action = actionEvent();
  eventRoot.emit("action", action);
  assert.equal(action.prevented, true);
  assert.equal(action.stopped, true);

  const click = actionEvent();
  eventRoot.emit("click", click);
  assert.equal(click.prevented, true);
  assert.equal(click.stopped, true);
});

test("allows a stationary tap and non-tap actions", () => {
  const eventRoot = fakeEventRoot();
  installMaraoTapGuard(eventRoot);
  eventRoot.emit("touchstart", { touches: [{ identifier: 1, clientX: 10, clientY: 10 }] });
  eventRoot.emit("touchend", { changedTouches: [{ identifier: 1, clientX: 10, clientY: 10 }] });
  const tap = actionEvent();
  eventRoot.emit("action", tap);
  assert.equal(tap.prevented, false);

  const hold = actionEvent("hold");
  eventRoot.emit("action", hold);
  assert.equal(hold.prevented, false);
});

test("does not affect gestures outside generated Marao dashboards", () => {
  const eventRoot = fakeEventRoot("/lovelace/home");
  installMaraoTapGuard(eventRoot);
  eventRoot.emit("touchstart", { touches: [{ identifier: 1, clientX: 10, clientY: 10 }] });
  eventRoot.emit("touchmove", { touches: [{ identifier: 1, clientX: 10, clientY: 30 }] });
  eventRoot.emit("touchend", { changedTouches: [{ identifier: 1, clientX: 10, clientY: 30 }] });
  const action = actionEvent();
  eventRoot.emit("action", action);
  assert.equal(action.prevented, false);
});

function fakeClassList() {
  const values = new Set();
  return {
    add: (...names) => names.forEach((name) => values.add(name)),
    remove: (...names) => names.forEach((name) => values.delete(name)),
    contains: (name) => values.has(name),
  };
}

test("native popup touch scrolling stays browser-owned while legacy edges and the background remain guarded", () => {
  const previousWindow = globalThis.window;
  globalThis.Element = globalThis.HTMLElement;
  globalThis.ShadowRoot = class {};
  try {
    const root = globalThis.window = fakeEventRoot();
    root.location.hash = "#overview-blinds";
    root.MaraoDashboard = {};
    root.getComputedStyle = (element) => ({ overflowY: element.overflowY || "visible" });
    const sheet = new HTMLElement();
    sheet.classList = fakeClassList();
    sheet.classList.add("marao-popup-sheet");
    Object.assign(sheet, { scrollTop: 50, scrollHeight: 500, clientHeight: 200, overflowY: "auto", matches: () => false });
    const range = new HTMLElement();
    range.classList = fakeClassList();
    range.matches = (selector) => selector === 'input[type="range"][data-slider-key]';
    installPopupScrollGuard();
    const move = (path, type = "touchmove", y = 100, cancelable = true) => {
      root.emit("touchstart", { touches: [{ clientY: 100 }] });
      const event = { cancelable, touches: [{ clientY: y }], deltaY: 20, composedPath: () => path, prevented: false, stopped: false,
        preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
      root.emit(type, event);
      return event;
    };
    assert.equal(move([range, sheet]).prevented, false, "native horizontal slider movement reaches its default handler");
    assert.equal(move([sheet], "touchmove", 80).prevented, false, "Marao popup scrolls internally");
    const initialMove = move([sheet]);
    assert.equal(initialMove.prevented, false, "zero vertical movement must not cancel a WebView gesture before it scrolls");
    assert.equal(initialMove.stopped, false, "popup controls still receive their touch events");
    assert.equal(move([range, sheet], "wheel").prevented, false, "wheel over a slider still scrolls the popup");
    sheet.scrollTop = 0;
    assert.equal(move([sheet], "touchmove", 120).prevented, false, "CSS contains the native top edge without cancelling the gesture");
    sheet.scrollTop = 300;
    assert.equal(move([sheet], "touchmove", 80).prevented, false, "CSS contains the native bottom edge without cancelling the gesture");
    sheet.classList = fakeClassList();
    sheet.classList.add("bubble-pop-up");
    assert.equal(move([sheet], "touchmove", 80).prevented, true, "legacy bottom-edge guarding remains intact");
    sheet.scrollTop = 0;
    assert.equal(move([sheet], "touchmove", 120).prevented, true, "legacy top-edge guarding remains intact");
    assert.equal(move([range, sheet]).prevented, false, "legacy native sliders retain their default touch handling");
    assert.equal(move([]).prevented, true, "background remains blocked");
    const nativeScroll = move([], "touchmove", 80, false);
    assert.equal(nativeScroll.prevented, false, "a committed native scroll cannot be cancelled");
    assert.equal(nativeScroll.stopped, true, "non-cancelable events stay contained");
    root.location.pathname = "/config/dashboard";
    assert.equal(move([]).prevented, false, "other Home Assistant pages retain native scrolling");
  } finally { globalThis.window = previousWindow; }
});

function slideFixture() {
  const listeners = new Map();
  const captured = [];
  const released = [];
  const activeCaptures = new Set();
  const attributes = new Map();
  const track = {
    clientWidth: 262,
    offsetWidth: 262,
    classList: fakeClassList(),
    getBoundingClientRect: () => ({ left: 0, right: 262, top: 0, bottom: 64 }),
    setAttribute: (name, value) => attributes.set(name, String(value)),
    addEventListener: (type, listener) => listeners.set(type, listener),
    setPointerCapture(pointerId) {
      captured.push(pointerId);
      activeCaptures.add(pointerId);
    },
    hasPointerCapture: (pointerId) => activeCaptures.has(pointerId),
    releasePointerCapture(pointerId) {
      released.push(pointerId);
      activeCaptures.delete(pointerId);
    },
  };
  const thumb = { style: {}, getBoundingClientRect: () => ({ left: 4, right: 58, top: 5, bottom: 59 }) };
  const label = { style: {} };
  const nodes = { ".track": track, ".thumb": thumb, ".label": label };
  const slide = new MaraoSlideToOpen();
  slide.shadowRoot = {
    innerHTML: "",
    querySelector: (selector) => nodes[selector] || null,
  };
  slide.setAttribute("entity", "lock.front_door");
  slide.setAttribute("state", "locked");
  const serviceCalls = [];
  slide._hass = {
    states: { "lock.front_door": { state: "locked", attributes: { friendly_name: "Front Door" } } },
    callService: (...args) => serviceCalls.push(args),
  };
  return { attributes, captured, label, listeners, released, serviceCalls, slide, thumb, track };
}

for (const [family, template, entity, state, label, icon] of [
  ['Access', 'md_access_card', 'lock.front_door', 'locked', 'Unlock', 'mdi:chevron-right'],
  ['alarm disarm', 'md_alarm_controls_card', 'alarm_control_panel.safe', 'armed_home', 'Disarm', 'mdi:shield-off'],
]) {
  test(`${family} resting slide keeps its label beside a centered round thumb`, () => {
    const { slide } = slideFixture();
    slide.setAttribute('entity', entity);
    slide.setAttribute('state', state);
    slide._hass.states[entity] = { state };
    slide.getRootNode = () => ({ host: { _config: { template, entity, variables: { alarm_layout: 'grid' } } } });
    slide._render();
    const html = slide.shadowRoot.innerHTML;
    const track = html.match(/\.track \{([^}]+)\}/)[1];
    const labelStyle = html.match(/\.label \{([^}]+)\}/)[1];
    const thumb = html.match(/\.thumb \{\s*position: absolute;([^}]+)\}/)[1];
    assert.match(track, /min-height: 64px;/);
    assert.match(track, /overflow: hidden;/);
    assert.match(labelStyle, /place-items: center;/);
    const leadingPadding = Number(labelStyle.match(/padding: 8px 16px 8px (\d+)px;/)[1]);
    const left = Number(thumb.match(/left: (\d+)px;/)[1]);
    const width = Number(thumb.match(/width: (\d+)px;/)[1]);
    assert.equal(leadingPadding - (left + width), 8);
    assert.match(labelStyle, /overflow-wrap: anywhere;/);
    assert.match(thumb, /top: calc\(50% - 27px\);/);
    assert.match(thumb, /left: 4px;/);
    assert.match(thumb, /width: 54px;\s*height: 54px;/);
    assert.ok(html.includes(`<span class="label" role="status">${label}</span>`));
    assert.ok(html.includes(`<span class="thumb"><ha-icon icon="${icon}"`));
  });
}

function pointerEvent(track, clientX, clientY, pointerId = 1) {
  return {
    button: 0,
    clientX,
    clientY,
    currentTarget: track,
    pointerId,
    prevented: false,
    stopped: false,
    preventDefault() { this.prevented = true; },
    stopPropagation() { this.stopped = true; },
  };
}

test('slide starts across the whole round handle for pointer and touch input without painting a fill', () => {
  for (const input of ['pointer', 'touch']) for (const [x, y] of [[5,32],[57,32],[31,6],[31,58],[31,32]]) {
    const { slide, track, thumb, label, serviceCalls } = slideFixture();
    const start = pointerEvent(track, x, y);
    if (input === 'touch') { delete start.pointerId; start.identifier = 7; }
    slide._start(start, start);
    assert.equal(slide._pointerId, input === 'touch' ? 7 : 1);
    assert.equal(start.prevented, false);
    const move = { ...start, clientX: x + 200 };
    slide._move(move, move);
    assert.equal(thumb.style.transform, 'translateX(200px)');
    assert.equal(label.style.opacity, '0');
    slide._end(move, move);slide._end(move, move);
    assert.equal(serviceCalls.length, 1);
    assert.equal(label.style.opacity, '1');
    slide.disconnectedCallback();
  }
});

test('slide start follows the measured handle after layout changes and rejects the surrounding track', () => {
  const { slide, track, thumb, serviceCalls } = slideFixture();
  thumb.getBoundingClientRect = () => ({ left: 4, right: 58, top: 37, bottom: 91 });
  track.getBoundingClientRect = () => ({ left: 0, right: 262, top: 0, bottom: 128 });
  for (const [x,y] of [[3,64],[59,64],[31,36],[31,92],[150,64]]) {
    const start = pointerEvent(track,x,y);slide._start(start,start);
    assert.equal(slide._pointerId,null);
    const move = pointerEvent(track,250,64);slide._move(move,move);slide._end(move,move);
  }
  assert.equal(serviceCalls.length,0);
  for (const [x,y] of [[5,64],[57,64],[31,38],[31,90]]) {
    const start=pointerEvent(track,x,y);slide._start(start,start);assert.equal(slide._pointerId,1);
    slide._cancel({currentTarget:track},start);
  }
  assert.equal(serviceCalls.length,0);
});

test('access tracks survive unrelated HA updates and refresh when the connection changes', () => {
  const { slide, listeners } = slideFixture();
  let writes = 0, html = '';
  Object.defineProperty(slide.shadowRoot, 'innerHTML', { get: () => html, set: value => { writes++; html = value; } });
  slide._render();
  const boundListeners = listeners.size;
  slide.hass = { ...slide._hass, states: { ...slide._hass.states, 'sensor.other': { state: '10' } } };
  assert.equal(writes, 1);
  assert.equal(listeners.size, boundListeners);
  slide.hass = { ...slide._hass, connected: false };
  assert.equal(writes, 2);
  assert.match(html, /aria-disabled="true"/);
  slide.hass = { ...slide._hass, connected: true };
  assert.equal(writes, 3);
  assert.match(html, /aria-disabled="false"/);
});

test("slide control keeps vertical gestures available for page scrolling", () => {
  const { captured, slide, track } = slideFixture();
  const start = pointerEvent(track, 10, 10);
  slide._start(start, start);
  assert.equal(start.prevented, false);
  assert.deepEqual(captured, []);

  const verticalMove = pointerEvent(track, 14, 26);
  slide._move(verticalMove, verticalMove);
  assert.equal(verticalMove.prevented, false);
  assert.equal(slide._pointerId, null);
  assert.equal(slide._progress, 0);
  assert.deepEqual(captured, []);
});

test("slide control cancels when the browser owns a non-cancelable touch gesture", () => {
  for (const alreadyDragging of [false, true]) {
    const { captured, released, serviceCalls, slide, track } = slideFixture();
    const start = pointerEvent(track, 10, 10);
    slide._start(start, start);
    if (alreadyDragging) {
      const horizontal = pointerEvent(track, 110, 12);
      slide._move(horizontal, horizontal);
    }
    const nativeScroll = pointerEvent(track, 240, 12);
    nativeScroll.cancelable = false;
    slide._move(nativeScroll, nativeScroll);
    slide._end(nativeScroll, nativeScroll);
    assert.equal(nativeScroll.prevented, false);
    assert.equal(slide._pointerId, null);
    assert.equal(slide._progress, 0);
    assert.equal(track.classList.contains("dragging"), false);
    assert.deepEqual(released, alreadyDragging ? [1] : []);
    assert.deepEqual(captured, alreadyDragging ? [1] : []);
    assert.deepEqual(serviceCalls, []);
  }
});

test("slide control captures only horizontal intent and resets partial or cancelled gestures", () => {
  const { captured, released, serviceCalls, slide, track } = slideFixture();
  const start = pointerEvent(track, 10, 10);
  slide._start(start, start);
  const horizontalMove = pointerEvent(track, 110, 12);
  slide._move(horizontalMove, horizontalMove);
  assert.equal(horizontalMove.prevented, true);
  assert.equal(track.classList.contains("dragging"), true);
  assert.deepEqual(captured, [1]);
  assert.equal(slide._progress, 0.5);

  const end = pointerEvent(track, 110, 12);
  slide._end(end, end);
  assert.equal(slide._progress, 0);
  assert.deepEqual(released, [1]);
  assert.deepEqual(serviceCalls, []);

  const secondStart = pointerEvent(track, 10, 10, 2);
  slide._start(secondStart, secondStart);
  const secondMove = pointerEvent(track, 50, 11, 2);
  slide._move(secondMove, secondMove);
  slide._cancel({ currentTarget: track }, undefined);
  assert.equal(slide._pointerId, null);
  assert.equal(slide._progress, 0);
  assert.equal(track.classList.contains("dragging"), false);
  assert.deepEqual(released, [1, 2]);
});

test("slide completion uses the final release position for touch and pointer input", () => {
  for (const input of ['pointer', 'touch']) for (const [moveX, releaseX, expected] of [
    [150, 210, 1], [240, 100, 0], [150, 180, 0], [240, 280, 1], [150, 280, 1], [240, -10, 0], [null, 210, 0],
  ]) {
    const { slide, track, serviceCalls } = slideFixture();
    const point = x => {
      const event = pointerEvent(track, x, 20);
      if (input === 'touch') { delete event.pointerId; event.identifier = 7; }
      return event;
    };
    const start = point(10); slide._start(start, start);
    if (moveX !== null) { const move = point(moveX); slide._move(move, move); }
    const end = point(releaseX); slide._end(end, end); slide._end(end, end);
    assert.equal(serviceCalls.length, expected, `${input}: move ${moveX}, release ${releaseX}`);
    if (expected) assert.equal(slide._feedback, 'sending');
    slide.disconnectedCallback();
  }
});

test("access slide uses thumb travel when released above or below the track", () => {
  for (const [releaseX, expected] of [[194, 1], [193, 0], [280, 1]]) {
    for (const input of ['pointer', 'touch']) for (const y of [-1, 65]) {
      const { serviceCalls, slide, track } = slideFixture();
      const point = (x, y) => {
        const event = pointerEvent(track, x, y);
        if (input === 'touch') { delete event.pointerId; event.identifier = 7; }
        return event;
      };
      const start = point(10, 20); slide._start(start, start);
      const move = point(210, 20); slide._move(move, move);
      const end = point(releaseX, y); slide._end(end, end); slide._end(end, end);
      assert.equal(serviceCalls.length, expected, `${input}: release at (${releaseX}, ${y})`);
      assert.equal(slide._progress, 0);
      slide.disconnectedCallback();
    }
  }
});

test("alarm disarm slide requires release within the track's vertical lane", () => {
  for (const [y, expected] of [[-1, []], [20, [['alarm_disarm', 'slide']]], [65, []]]) {
    const { serviceCalls, slide, track } = slideFixture();
    const entity = 'alarm_control_panel.safe';
    slide.setAttribute('entity', entity);
    slide.setAttribute('state', 'armed_home');
    slide._hass.states[entity] = { state: 'armed_home' };
    const host = {
      _config: { template: 'md_alarm_controls_card', entity, variables: { alarm_layout: 'grid' } },
      _sendAlarm: (...args) => serviceCalls.push(args),
    };
    slide.getRootNode = () => ({ host });
    const start = pointerEvent(track, 10, 20); slide._start(start, start);
    const move = pointerEvent(track, 240, 20); slide._move(move, move);
    const end = pointerEvent(track, 280, y); slide._end(end, end);
    assert.deepEqual(serviceCalls, expected);
    assert.equal(slide._progress, 0);
    slide.disconnectedCallback();
  }
});

test("slide control gives one strong haptic per milestone and distinct completion feedback", () => {
  globalThis.__maraoTestHaptics.length = 0;
  const { serviceCalls, slide, track } = slideFixture();
  const start = pointerEvent(track, 10, 10);
  slide._start(start, start);

  const tenPercent = pointerEvent(track, 30, 11);
  slide._move(tenPercent, tenPercent);
  const sameBucket = pointerEvent(track, 38, 11);
  slide._move(sameBucket, sameBucket);
  assert.deepEqual(globalThis.__maraoTestHaptics, ["heavy", "heavy"]);

  const complete = pointerEvent(track, 194, 11);
  slide._move(complete, complete);
  const end = pointerEvent(track, 194, 11);
  const beforeCompletion = globalThis.__maraoTestHaptics.length;
  slide._end(end, end);
  assert.deepEqual(serviceCalls, [["lock", "unlock", { entity_id: "lock.front_door" }]]);
  assert.equal(globalThis.__maraoTestHaptics.at(-1), "heavy");
  assert.equal(globalThis.__maraoTestHaptics.length, beforeCompletion + 1);
  assert.equal(slide._feedback, "sending");
  assert.match(slide.shadowRoot.innerHTML, /class="track feedback sending"/);
  slide.disconnectedCallback();
});

test("slide control catches a rejected access service", async () => {
  globalThis.__maraoTestActionErrors.length = 0;
  const { slide } = slideFixture();
  slide._hass.callService = () => Promise.reject(new Error("Access denied"));
  slide._trigger();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(globalThis.__maraoTestActionErrors, ["Access denied"]);
});

test("slide control cannot execute through the keyboard", () => {
  const { serviceCalls, slide } = slideFixture();
  slide._setProgress(1);
  for (const key of ["Enter", " ", "End", "ArrowRight"]) {
    slide._key({ key, preventDefault() {} });
  }
  assert.deepEqual(serviceCalls, []);
  assert.equal(slide._progress, 1);

  let prevented = false;
  slide._key({ key: "Escape", preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(slide._progress, 0);
});

test("slide control remains available in every known access state", () => {
  const { slide } = slideFixture();
  slide.setAttribute("state", "unknown");
  slide._hass.states["lock.front_door"].state = "unknown";
  assert.equal(slide._disabled(), true);

  slide.setAttribute("state", "unavailable");
  slide._hass.states["lock.front_door"].state = "unavailable";
  assert.equal(slide._disabled(), true);

  slide.setAttribute("state", "unlocked");
  slide._hass.states["lock.front_door"].state = "unlocked";
  assert.equal(slide._disabled(), false);

  slide.setAttribute("state", "locking");
  slide._hass.states["lock.front_door"].state = "locking";
  assert.equal(slide._disabled(), false);

  slide.setAttribute("state", "unlocking");
  slide._hass.states["lock.front_door"].state = "unlocking";
  assert.equal(slide._disabled(), false);

  slide.setAttribute("entity", "cover.front_gate");
  slide.setAttribute("state", "open");
  slide._hass.states = { "cover.front_gate": { state: "open" } };
  assert.equal(slide._disabled(), false);

  slide.setAttribute("state", "opening");
  slide._hass.states["cover.front_gate"].state = "opening";
  assert.equal(slide._disabled(), false);

  slide.setAttribute("state", "locked");
  slide._hass.connected = false;
  assert.equal(slide._disabled(), true);

  slide._hass.connected = true;
  slide._hass.connection = { connected: false };
  assert.equal(slide._disabled(), true);
});

test("slide control keeps an action-only label, meaningful semantics, and a large target", () => {
  const { slide } = slideFixture();
  slide._render();
  assert.match(slide.shadowRoot.innerHTML, /touch-action: pan-y/);
  assert.match(slide.shadowRoot.innerHTML, /role="slider"/);
  assert.match(slide.shadowRoot.innerHTML, /aria-orientation="horizontal"/);
  assert.match(slide.shadowRoot.innerHTML, /aria-valuetext="0%"/);
  assert.match(slide.shadowRoot.innerHTML, /aria-label="Unlock Front Door"/);
  assert.match(slide.shadowRoot.innerHTML, /<span class="label" role="status">Unlock<\/span>/);
  assert.doesNotMatch(slide.shadowRoot.innerHTML, /slide to unlock/i);
  assert.match(slide.shadowRoot.innerHTML, /width: 54px;\s+height: 54px;/);
  assert.match(slide.shadowRoot.innerHTML, /padding: 8px 16px 8px 66px;/);
  assert.match(slide.shadowRoot.innerHTML, /top: calc\(50% - 27px\)/);
  assert.doesNotMatch(slide.shadowRoot.innerHTML, /padding: 8px 8px 72px|top: auto; bottom: 4px/);
  assert.match(slide.shadowRoot.innerHTML, /--marao-slide-foreground: var\(--primary-text-color\)/);
  assert.doesNotMatch(slide.shadowRoot.innerHTML, /class="fill"|marao-slide-progress/);
  assert.match(slide.shadowRoot.innerHTML, /font-size: max\(1\.125rem, var\(--font-size-primary\)\)/);
  assert.match(slide.shadowRoot.innerHTML, /<ha-icon icon="mdi:chevron-right" aria-hidden="true"><\/ha-icon>/);
  assert.doesNotMatch(slide.shadowRoot.innerHTML, /var\(--color-green\)/);
  assert.match(slide.shadowRoot.innerHTML, /marao-slide-complete 280ms/);

  slide._hass.language = "pt";
  slide._render();
  assert.match(slide.shadowRoot.innerHTML, /aria-label="Destrancar Front Door"/);
  assert.match(slide.shadowRoot.innerHTML, /<span class="label" role="status">Destrancar<\/span>/);
});

test("slide control uses the access action wording for covers", () => {
  const { slide } = slideFixture();
  slide.setAttribute("entity", "cover.front_door");
  slide.setAttribute("state", "closed");
  slide._hass.states = {
    "cover.front_door": { state: "closed", attributes: { friendly_name: "Front Door" } },
  };
  slide._render();
  assert.match(slide.shadowRoot.innerHTML, /aria-label="Open Front Door"/);
  assert.match(slide.shadowRoot.innerHTML, /<span class="label" role="status">Open<\/span>/);

  slide._hass.language = "pt";
  slide._render();
  assert.match(slide.shadowRoot.innerHTML, /aria-label="Abrir Front Door"/);
  assert.match(slide.shadowRoot.innerHTML, /<span class="label" role="status">Abrir<\/span>/);
});

test('access popup sliders keep an action label while the header owns entity state', () => {
  const {slide} = slideFixture();
  slide.getRootNode = () => ({host:{_inAccessPopup:()=>true}});
  for (const state of ['locked','unlocked','unlocking']) {
    slide._hass.states['lock.front_door'].state = state; slide.setAttribute('state',state);
    assert.equal(slide._label(), 'Unlock');
  }
});

function valveSlide(direction, entity, state, features = 3) {
  const fixture = slideFixture();
  const { slide, serviceCalls } = fixture;
  const hass = {
    language: 'pt-PT',
    states: { [entity]: { state, attributes: { supported_features: features } } },
    callService: (...args) => serviceCalls.push(args),
  };
  slide.valveOwner = { _hass: hass, _valveActionsReady: target => target === entity };
  slide.valveDirection = direction;
  slide.setAttribute('entity', entity);
  slide.setConfig({ entity, name: 'Jardim' });
  slide.hass = hass;
  const point = (x, y = 20) => pointerEvent(fixture.track, x, y);
  const move = () => {
    const start = point(10); slide._start(start, start);
    const end = point(220); slide._move(end, end);
  };
  const release = (x = 260, y = 65) => {
    const end = point(x, y); slide._end(end, end);
  };
  return { ...fixture, hass, point, move, release };
}

test('Valve Open and Close use the shared slide geometry, haptics and one fixed call per target', async () => {
  for (const [direction, entity, state, domain, service, label] of [
    ['open', 'valve.west', 'closed', 'valve', 'open_valve', 'Abrir'],
    ['close', 'valve.east', 'open', 'valve', 'close_valve', 'Fechar'],
    ['open', 'switch.west', 'off', 'switch', 'turn_on', 'Abrir'],
    ['close', 'switch.east', 'on', 'switch', 'turn_off', 'Fechar'],
  ]) {
    const f = valveSlide(direction, entity, state);
    globalThis.__maraoTestHaptics.length = 0;
    assert.ok(f.slide.shadowRoot.innerHTML.includes(`aria-label="${label} Jardim"`));
    assert.match(f.slide.shadowRoot.innerHTML, /padding: 8px 16px 8px 66px;/);
    f.move();
    f.release();
    f.release();
    assert.deepEqual(f.serviceCalls, [[domain, service, { entity_id: entity }]]);
    assert.equal(globalThis.__maraoTestHaptics.length, 11);
    assert.ok(globalThis.__maraoTestHaptics.every(value => value === 'heavy'));
    assert.equal(f.label.style.opacity, '1');
    assert.equal(f.thumb.style.transform, 'translateX(0px)');
    assert.equal(f.hass.states[entity].state, state);
    await Promise.resolve();
    f.slide.disconnectedCallback();
  }
});

test('Valve cancels short, vertical, off-thumb and stale gestures and retains layout when disabled', () => {
  const entity = 'valve.safe';
  for (const failure of ['short', 'vertical', 'off-thumb', 'cancel', 'popup', 'capability', 'disconnect', 'target']) {
    const f = valveSlide('close', entity, 'open');
    if (failure === 'vertical' || failure === 'off-thumb') {
      const start = f.point(failure === 'vertical' ? 10 : 80);
      f.slide._start(start, start);
      const vertical = f.point(12, 55);
      f.slide._move(vertical, vertical);
    } else if (failure === 'short') {
      const start = f.point(10); f.slide._start(start, start);
      const short = f.point(40); f.slide._move(short, short);
    } else f.move();
    if (failure === 'cancel') f.slide._cancel({ currentTarget: f.track });
    if (failure === 'popup') f.slide.valveOwner._valveActionsReady = () => false;
    if (failure === 'capability') f.hass.states[entity].attributes.supported_features = 1;
    if (failure === 'disconnect') f.hass.connected = false;
    if (failure === 'target') delete f.hass.states[entity];
    f.release(failure === 'short' ? 40 : 260);
    assert.deepEqual(f.serviceCalls, [], failure);
    assert.equal(f.slide._progress, 0, failure);
    f.hass.connected = false;
    f.slide.hass = f.hass;
    assert.match(f.slide.shadowRoot.innerHTML, /aria-disabled="true"/);
    assert.match(f.slide.shadowRoot.innerHTML, /padding: 8px 16px 8px 66px;/);
    assert.match(f.slide.shadowRoot.innerHTML, />Fechar<\/span>/);
    f.slide.disconnectedCallback();
  }
});

test('Valve feedback guards pending repeats, reports a rejected Close and allows deliberate retry', async () => {
  const entity = 'valve.safe';
  const f = valveSlide('close', entity, 'open');
  f.hass.language = 'en';
  let settle;
  f.hass.callService = (...args) => {
    f.serviceCalls.push(args);
    return new Promise((resolve, reject) => { settle = { resolve, reject }; });
  };
  f.move(); f.release();
  assert.match(f.slide.shadowRoot.innerHTML, /Sending/);
  f.move(); f.release();
  assert.equal(f.serviceCalls.length, 1);
  settle.reject(new Error('Actuator rejected command'));
  await new Promise(resolve => setImmediate(resolve));
  f.slide.hass = f.hass;
  assert.match(f.slide.shadowRoot.innerHTML, /Action failed: Actuator rejected command/);
  assert.doesNotMatch(f.slide.shadowRoot.innerHTML, /Request sent/);
  assert.equal(f.slide._progress, 0);
  assert.equal(f.hass.states[entity].state, 'open');
  assert.equal(f.serviceCalls.length, 1);

  f.move(); f.release();
  settle.resolve();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.serviceCalls.length, 2);
  assert.match(f.slide.shadowRoot.innerHTML, /Request sent/);
  assert.doesNotMatch(f.slide.shadowRoot.innerHTML, /Actuator rejected command/);
  assert.equal(f.hass.states[entity].state, 'open');
  f.slide.disconnectedCallback();
});

test('Valve availability takes precedence over a late acknowledgement', async () => {
  const entity = 'valve.safe';
  const f = valveSlide('open', entity, 'closed');
  let finish;
  f.hass.callService = (...args) => {
    f.serviceCalls.push(args);
    return new Promise(resolve => { finish = resolve; });
  };
  f.move(); f.release();
  f.hass.states[entity].state = 'unknown';
  f.slide.hass = f.hass;
  finish();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(f.slide.shadowRoot.innerHTML, /aria-disabled="true"/);
  assert.match(f.slide.shadowRoot.innerHTML, />Abrir<\/span>/);
  assert.equal(f.hass.states[entity].state, 'unknown');
  assert.equal(f.serviceCalls.length, 1);
  f.slide.disconnectedCallback();
});

test('Valve popup live updates one localized header and keeps both initiating slides', async () => {
  const { MaraoPopupCard } = await import(`data:text/javascript;base64,${Buffer.from(cardsSource).toString('base64')}`);
  const entity = 'valve.safe';
  const owner = new MaraoPopupCard();
  owner._config = { owner_template: 'md_valve_card', entity, name: 'Jardim' };
  owner._open = true;
  const title = {}, headerLabel = {}, icon = { parentElement: { style: {} }, setAttribute(key, value) { this[key] = value; } };
  const status = { querySelector: () => headerLabel, parentElement: { querySelector: () => title } };
  const sheet = { dataset: { accessEntity: entity } };
  const markup = { '.marao-popup-sheet': sheet, '[data-access-state]': status, '[data-access-icon]': icon };
  owner._overlay = { querySelector: key => markup[key] };
  const button = { setAttribute(key, value) { this[key] = value; } };
  const stopIcon = {};
  const open = valveSlide('open', entity, 'closed').slide;
  const close = valveSlide('close', entity, 'closed').slide;
  open.valveOwner = close.valveOwner = owner;
  const controls = owner._valveControls = { _actionLive: true, button, row: { querySelector: () => stopIcon }, error: {},
    directions: { open: { slide: open, row: {} }, close: { slide: close, row: {} } } };
  const update = (state, features, connected = true) => {
    owner._hass = { language: 'pt-PT', connected, callService: () => assert.fail('updates cannot send commands'),
      states: state == null ? {} : { [entity]: { state, attributes: { supported_features: features, current_position: 50 } } } };
    owner._updateAccessHeader();
    owner._updateChildrenHass();
  };
  update('closed', 11);
  assert.equal(title.textContent, 'Jardim');
  assert.equal(headerLabel.textContent, 'Fechado');
  assert.equal(icon.icon, 'mdi:valve-closed');
  assert.equal(open._disabled(), false);
  assert.equal(close._disabled(), true);
  assert.equal(button.hidden, true);
  update('opening', 11);
  assert.equal(headerLabel.textContent, 'A abrir');
  assert.equal(icon.parentElement.style.background, 'var(--color-orange)');
  assert.equal(open._disabled(), true);
  assert.equal(close._disabled(), true);
  assert.equal(button.hidden, false);
  assert.equal(button.textContent, 'Parar');
  assert.equal(button['aria-label'], 'Parar Jardim');
  update('closing', 3);
  assert.equal(headerLabel.textContent, 'A fechar');
  assert.equal(button.hidden, true);
  update('open', undefined);
  assert.equal(headerLabel.textContent, 'Aberto');
  assert.equal(icon.parentElement.style.background, 'var(--color-blue)');
  assert.equal(controls.directions.open.row.hidden, true);
  assert.equal(controls.directions.close.row.hidden, true);
  update('closing', 11, false);
  assert.equal(button.hidden, true);
  assert.equal(icon.icon, 'mdi:valve');
  assert.equal(icon.parentElement.style.background, '');
  update('unknown', 11);
  assert.equal(headerLabel.textContent, 'Desconhecido');
  update(null, 0);
  assert.equal(headerLabel.textContent, 'Indisponível');
  assert.equal(controls.directions.open.slide, open);
  assert.equal(controls.directions.close.slide, close);
  assert.doesNotMatch(close.shadowRoot.innerHTML, />50%<|aria-valuenow="50"/);
});
