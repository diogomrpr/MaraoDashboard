import {navbarHasUsableDestination} from '../../custom_components/marao_dashboard/frontend/MaraoNavbarReady.js';
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const cardsSource = (await fs.readFile(new URL("../../custom_components/marao_dashboard/frontend/MaraoCards.js", import.meta.url), "utf8")).replaceAll('import.meta.url', JSON.stringify(new URL('../../custom_components/marao_dashboard/frontend/MaraoCards.js', import.meta.url).href));
const source = (await fs.readFile(new URL("../../custom_components/marao_dashboard/frontend/MaraoNavigation.js", import.meta.url), "utf8")).replaceAll('import.meta.url', JSON.stringify(new URL('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js', import.meta.url).href));

test('native activity preserves custom dashboard roots and explicitly empty navigation', async () => {
  const {fullscreenUsers,maraoDashboardActive}=await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const owner={isConnected:true,preview:false,_config:{dashboard_root:'casa-main',routes:[]}};
  fullscreenUsers.add(owner);
  try {
    assert.equal(maraoDashboardActive('/casa-main/home'),true);
    assert.equal(maraoDashboardActive('/another-dashboard/home'),false);
    owner.preview=true;assert.equal(maraoDashboardActive('/casa-main/home'),false);
    owner.preview=false;owner.isConnected=false;assert.equal(maraoDashboardActive('/casa-main/home'),false);
  } finally {fullscreenUsers.delete(owner);}
});

test("ported sheets copy theme colors while viewport insets keep inheriting live values", async () => {
  const { MaraoPopupCard } = await import('../../custom_components/marao_dashboard/frontend/MaraoCards.js');
  const previous = globalThis.getComputedStyle;
  const entries = { '--ha-card-background': '#fff', '--font-size-primary': '1.25rem',
    '--safe-area-inset-top': '47px', '--app-safe-area-inset-bottom': '34px', '--marao-safe-area-inset-left': '47px' };
  const computed = Object.assign(Object.keys(entries), { getPropertyValue: key => entries[key] });
  const copied = new Map();
  globalThis.getComputedStyle = () => computed;
  try {
    const popup = {isConnected: true, _overlay: { style: {
      getPropertyValue: key => copied.get(key) ?? '', getPropertyPriority: () => '',
      setProperty: (key, value) => copied.set(key, value), removeProperty: key => copied.delete(key),
    } } };
    MaraoPopupCard.prototype._syncTheme.call(popup);
    assert.deepEqual(Object.fromEntries(copied), { '--ha-card-background': '#fff', '--font-size-primary': '1.25rem' });
    copied.set('--ha-card-background', '#123');
    popup.isConnected = false;
    MaraoPopupCard.prototype._syncTheme.call(popup);
    assert.deepEqual(Object.fromEntries(copied), { '--ha-card-background': '#123' });
  } finally {
    if (previous === undefined) delete globalThis.getComputedStyle;
    else globalThis.getComputedStyle = previous;
  }
});

test("navbar and sheets share live host-aware bottom spacing on Android and iPhone", async () => {
  const { navbarBottomGap } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const userAgent = Object.getOwnPropertyDescriptor(navigator, 'userAgent');
  const bottom = 'var(--marao-safe-area-inset-bottom, var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))';
  try {
    for (const [agent, expected] of [
      ['Mozilla/5.0 (Linux; Android 16)', `calc(24px + ${bottom})`],
      ['Mozilla/5.0 (X11; Linux x86_64)', `calc(24px + ${bottom})`],
      ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', `max(24px, calc((${bottom} - 20px) * 2))`],
      ['Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)', `max(24px, calc((${bottom} - 20px) * 2))`],
    ]) {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: agent });
      assert.equal(navbarBottomGap(), expected, agent);
    }
  } finally {
    if (userAgent) Object.defineProperty(navigator, 'userAgent', userAgent);
    else delete navigator.userAgent;
  }
  assert.match(source, /var\(--marao-safe-area-inset-\$\{side\}, var\(--safe-area-inset-\$\{side\}, env\(safe-area-inset-\$\{side\}, 0px\)\)\)/);
  assert.match(source, /max\(24px, calc\(\(\$\{safeArea\("bottom"\)\} - 20px\) \* 2\)\)/);
  assert.match(cardsSource, /padding:max\(50px, \$\{safeArea\("top"\)\}\) max\(8px, \$\{safeArea\("right"\)\}\) 8px max\(8px, \$\{safeArea\("left"\)\}\)/);
  assert.match(cardsSource, /\.marao-popup-scroll\{[^}]*overflow:auto;padding:0 8px max\(var\(--marao-popup-bottom-gap,\$\{navbarBottomGap\(\)\}\), \$\{safeArea\("bottom"\)\}\)/);
  assert.doesNotMatch(cardsSource, /host\.style\.paddingBottom|padding-bottom:max\(8px/);
  assert.match(cardsSource, /max-height:min\(\$\{esc\(this\._config\.max_height\)\}, 100%\)/);
});

test("navbar partition preserves every route at exact fit, overflow and one-slot widths", async () => {
  const { navbarPartition } = await import('../../custom_components/marao_dashboard/frontend/MaraoCards.js');
  for (const [count, width, visible, overflow] of [[0,276,0,0],[1,68,1,0],[5,276,5,0],[6,276,4,2],[5,275,3,2],[18,68,0,18],[18,1008,18,0],[20,1008,18,2]]) {
    const routes = Array.from({length:count}, (_,index)=>({label:String(index),url:'/route/'+index,future:[]}));
    const result = navbarPartition(routes,width);
    assert.equal(result.visible.length,visible); assert.equal(result.overflow.length,overflow);
    assert.deepEqual([...result.visible,...result.overflow],routes);
    assert.equal(new Set([...result.visible,...result.overflow]).size,count);
  }
});

test("navbar retains full-size controls in one row and a separately bounded vertical surface", () => {
  assert.match(source, /flex-wrap:nowrap/);
  assert.match(source, /min-width:48px;width:48px;height:48px/);
  assert.match(source, /height:60px/);
  assert.match(source, /overscroll-behavior:contain;touch-action:pan-y/);
  assert.doesNotMatch(source.slice(source.indexOf('export class MaraoNavbarCard'),source.indexOf('  _syncPageRefresh()')), /flex-wrap:wrap/);
  assert.doesNotMatch(source, /padding-bottom:calc\(192px/);
});

test("navbar barrier dismisses overflow while navigation controls retain their interaction", async () => {
  const { MaraoNavbarCard } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const navbar = new MaraoNavbarCard(), barrier = {};
  navbar.shadowRoot = { querySelector: () => barrier };
  const closed = [];
  navbar._closeOverflow = restore => closed.push(restore);
  navbar._outside({ composedPath: () => [{}, navbar] });
  assert.deepEqual(closed, []);
  navbar._outside({ composedPath: () => [barrier, navbar] });
  assert.deepEqual(closed, [true]);
});

test("fullscreen behavior starts only after the navbar is connected", () => {
  assert.match(source, /connectedCallback\(\) \{[^]*?registerFullscreen\(this\);/);
  assert.doesNotMatch(source, /this\._render\(\); registerFullscreen\(this\);/);
});

test('only an active fullscreen view with a positive top inset flushes', async () => {
  const { shouldFlushTop } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  for (const [inset, active, expected] of [[0, true, false], [47, true, true], [59, true, true], [47, false, false]]) {
    assert.equal(shouldFlushTop(inset, active), expected);
  }
});

test('leading spacing rules select occupied Masonry columns', () => {
  const stylesSource = source.slice(source.indexOf('const masonryVisibleCard'), source.indexOf('export function shouldFlushTop'));
  const rules = new Function(stylesSource + ';return leadingLayoutStyles;')()['hui-masonry-view'].replace(/\s+/g, ' ');
  assert.ok(rules.includes('#columns:not(.edit-mode) > '
    + ':nth-child(1 of .column:not([hidden]):has(> :not([hidden], hui-card-options))) '
    + '> :nth-child(1 of :not([hidden], hui-card-options))'));
  assert.doesNotMatch(rules, /#view\b/);
});

test('Sections flush the first occupied section and preserve later spacing', async t => {
  let browser;
  try {
    const {chromium} = await import('playwright');
    browser = await chromium.launch({channel: 'chrome', headless: true, timeout: 5000});
  } catch (error) {
    t.skip(`Chrome unavailable: ${error.message.split('\n')[0]}`);
    return;
  }
  t.after(() => browser.close());
  const layoutSource = source.slice(source.indexOf('const masonryVisibleCard'), source.indexOf('function shortcutLayoutGap'))
    .replace('export function shouldFlushTop', 'function shouldFlushTop');
  for (const [markup, wrapped] of [['direct hui-section', false], ['wrapped hui-section', true]]) {
    await t.test(markup, async t => {
      const page = await browser.newPage({offline: true});
      t.after(() => page.close());
      await page.setContent('<hui-sections-view></hui-sections-view>');
      const result = await page.evaluate(async ({layoutSource, wrapped}) => {
        const syncLeadingLayout = new Function(layoutSource + ';return syncLeadingLayout;')();
        const view = document.querySelector('hui-sections-view');
        const root = view.attachShadow({mode: 'open'});
        const section = (id, {sectionClass = '', containerClass = '', contentAttrs = ''} = {}) => {
          const content = `<hui-section ${contentAttrs}><hui-grid-section></hui-grid-section></hui-section>`;
          return `<div class="section ${sectionClass}" id="${id}">${wrapped
            ? `<div class="section-container ${containerClass}">${content}</div>`
            : content}</div>`;
        };
        root.innerHTML = `
          <style>
            .content { display: grid; row-gap: 12px; }
            .section:has(.hidden, hui-section[hidden]), .hidden, [hidden] { display: none; }
            .section-container { padding-top: 8px; margin-top: 6px; }
            hui-section, hui-grid-section { display: block; }
          </style>
          <div class="wrapper"><div class="container"><ha-sortable><div class="content">
            ${section('hidden-section', {sectionClass: 'hidden'})}
            ${wrapped ? section('hidden-container', {containerClass: 'hidden'}) : ''}
            ${section('hidden-content', {contentAttrs: 'hidden'})}
            ${section('empty')}
            ${section('first')}
            ${section('later')}
          </div></ha-sortable></div></div>`;
        const find = id => root.getElementById(id);
        const grids = Object.fromEntries([...root.querySelectorAll('.section')].map(element => [
          element.id, element.querySelector('hui-grid-section').attachShadow({mode: 'open'}),
        ]));
        for (const [id, grid] of Object.entries(grids)) {
          if (id !== 'empty') grid.innerHTML = '<div class="card"><hui-card style="display:block;height:20px"></hui-card></div>';
        }
        const spacing = id => {
          const {paddingTop, marginTop} = getComputedStyle(find(id).firstElementChild);
          return [paddingTop, marginTop];
        };
        const emptyVisible = () => getComputedStyle(find('empty')).display !== 'none';
        const markers = () => [...root.querySelectorAll('[data-marao-section-content]')].map(
          element => [element.id, element.getAttribute('data-marao-section-content')],
        );
        const snapshot = () => ({
          markers: markers(), emptyVisible: emptyVisible(), empty: spacing('empty'),
          first: spacing('first'), later: spacing('later'),
        });
        const state = {style: document.createElement('style')};
        syncLeadingLayout(view, state);
        const watcher = state.stopLeadingSection;
        syncLeadingLayout(view, state);
        const reusedWatcher = watcher === state.stopLeadingSection;
        const initial = {
          ...snapshot(),
          leadingGap: find('first').getBoundingClientRect().top - root.querySelector('.content').getBoundingClientRect().top,
          laterGap: find('later').getBoundingClientRect().top - find('first').getBoundingClientRect().bottom,
        };

        let backgrounds;
        if (wrapped) {
          const container = find('empty').firstElementChild;
          const background = document.createElement('hui-section-background');
          container.prepend(background);
          await Promise.resolve();
          const sibling = snapshot();
          container.classList.add('has-background', 'align-background');
          background.hidden = true;
          await Promise.resolve();
          const hidden = snapshot();
          background.remove();
          await Promise.resolve();
          const containerClass = snapshot();
          container.classList.remove('has-background', 'align-background');
          await Promise.resolve();
          backgrounds = {sibling, hidden, containerClass};
        }

        grids.empty.innerHTML = '<hui-badge></hui-badge>';
        await Promise.resolve();
        const afterBadge = snapshot();
        grids.empty.replaceChildren();
        await Promise.resolve();

        syncLeadingLayout(null, state);
        const restored = snapshot();
        syncLeadingLayout(view, state);
        const beforeDetach = snapshot();
        state.style.remove();
        syncLeadingLayout(null, state);
        const restoredAfterDetach = snapshot();
        grids.empty.innerHTML = '<hui-badge></hui-badge>';
        await Promise.resolve();
        return {initial, reusedWatcher, backgrounds, afterBadge, restored, beforeDetach, restoredAfterDetach,
          markersAfterMutation: markers()};
      }, {layoutSource, wrapped});

      const reset = ['0px', '0px'];
      const ordinary = wrapped ? ['8px', '6px'] : reset;
      const flush = {
        markers: [['empty', 'empty'], ['first', 'occupied']], emptyVisible: false,
        empty: ordinary, first: reset, later: ordinary,
      };
      const emptyOccupied = {
        markers: [['empty', 'occupied']], emptyVisible: true,
        empty: reset, first: ordinary, later: ordinary,
      };
      const restored = {markers: [], emptyVisible: true, empty: ordinary, first: ordinary, later: ordinary};
      assert.deepEqual(result.initial, {...flush, leadingGap: 0, laterGap: 12});
      assert.equal(result.reusedWatcher, true);
      if (wrapped) {
        assert.deepEqual(result.backgrounds, {sibling: emptyOccupied, hidden: flush, containerClass: emptyOccupied});
      }
      assert.deepEqual(result.afterBadge, emptyOccupied);
      assert.deepEqual(result.restored, restored);
      assert.deepEqual(result.beforeDetach, flush);
      assert.deepEqual(result.restoredAfterDetach, restored);
      assert.deepEqual(result.markersAfterMutation, []);
    });
  }
});

test('Fullscreen shortcuts meet the safe area and preserve the ordinary layout gap', async t => {
  let browser;
  try {
    const {chromium} = await import('playwright');
    browser = await chromium.launch({channel: 'chrome', headless: true, timeout: 5000});
  } catch (error) {
    t.skip(`Chrome unavailable: ${error.message.split('\n')[0]}`);
    return;
  }
  t.after(() => browser.close());
  const {pressStyles} = await import('../../custom_components/marao_dashboard/frontend/MaraoPressFeedback.js');
  const fullscreenSource = source.slice(source.indexOf('const fullscreenUsers'), source.indexOf('export function registerNavigation'))
    .replaceAll('export ', '');
  const rowMethod = source.slice(source.indexOf('  _syncPageRefresh()'), source.indexOf('  _updateCurrent()'));
  for (const markup of ['direct hui-section', 'wrapped hui-section', 'Masonry']) {
    await t.test(markup, async t => {
      const page = await browser.newPage({offline: true});
      t.after(() => page.close());
      await page.setContent('<style>body{margin:0}</style><hui-root></hui-root>');
      const result = await page.evaluate(async ({fullscreenSource, rowMethod, pressStyles, markup}) => {
        const {fullscreenUsers, applyFullscreen} = new Function(
          'window', 'safeArea', 'navbarMainPage', 'navbarBottomGap', 'navbarHasUsableDestination',
          fullscreenSource + ';return {fullscreenUsers, applyFullscreen};',
        )({location: new URL('http://offline.test/marao-dashboard/home')}, () => '0px', () => true, () => '24px', () => true);
        const syncPageRefresh = new Function('pressStyles', 'navbarMainPage', 'bindPressFeedback', 'localize',
          `return ({${rowMethod}})._syncPageRefresh;`,
        )(pressStyles, () => true, () => ({destroy() {}}), key => key);
        const root = document.querySelector('hui-root');
        root.lovelace = {};
        root.attachShadow({mode: 'open'}).innerHTML = `
          <style>#view{display:flex;flex-direction:column;--view-container-padding-top:9px}</style>
          <div id="view"><hui-view></hui-view></div>
          <marao-navbar-card></marao-navbar-card>`;
        const view = root.shadowRoot.querySelector('#view');
        const navbar = root.shadowRoot.querySelector('marao-navbar-card');
        navbar._config = {dashboard_root: 'marao-dashboard', show_cache_reset: false};
        navbar._view = () => view;
        navbar._root = () => root;
        const masonry = markup === 'Masonry';
        const layout = view.firstElementChild.appendChild(document.createElement(masonry ? 'hui-masonry-view' : 'hui-sections-view'));
        const shadow = layout.attachShadow({mode: 'open'});
        const card = '<hui-card></hui-card>';
        const sectionContent = `<hui-section>${card}</hui-section>`;
        const section = `<div class="section">${markup === 'wrapped hui-section'
          ? `<div class="section-container">${sectionContent}</div>` : sectionContent}</div>`;
        shadow.innerHTML = masonry ? `
          <style>
            :host{display:block;padding-top:4px}
            #columns{display:flex}
            .column{display:flex;flex-direction:column}
            .column.native{display:block}
            hui-card{display:block;height:32px;margin:4px 4px 8px}
          </style>
          <div id="columns"><div class="column">${card.repeat(2)}</div></div>` : `
          <style>
            :host{display:block;--row-gap:16px}
            .wrapper{padding-top:7px}
            .container{padding-top:11px}
            .content{display:grid;row-gap:var(--row-gap)}
            .section-container{padding-top:8px;margin-top:6px}
            hui-section,hui-card{display:block}
            hui-card{height:32px}
          </style>
          <div class="wrapper"><div class="container"><div class="content">${section.repeat(2)}</div></div></div>`;
        const [first, second] = shadow.querySelectorAll('hui-card');
        const [firstItem, secondItem] = masonry ? [first, second] : shadow.querySelectorAll('.section');
        const setInset = value => view.style.setProperty('--marao-safe-area-inset-top', `${value}px`);
        const toggleRow = async enabled => {
          navbar._config.show_cache_reset = enabled;
          syncPageRefresh.call(navbar);
          await Promise.resolve();
        };
        const snapshot = () => {
          const row = view.querySelector('[data-marao-page-refresh]');
          const bounds = row?.getBoundingClientRect();
          return {
            flush: view.hasAttribute('data-marao-top-flush'),
            viewPadding: getComputedStyle(view).paddingTop,
            firstTop: first.getBoundingClientRect().top,
            ordinaryGap: secondItem.getBoundingClientRect().top - firstItem.getBoundingClientRect().bottom,
            leadingSpacing: masonry
              ? [getComputedStyle(layout).paddingTop, getComputedStyle(first).marginTop]
              : ['.wrapper', '.container', '.section-container'].map(selector => {
                const element = shadow.querySelector(selector);
                return element ? getComputedStyle(element).paddingTop : null;
              }),
            sheets: shadow.querySelectorAll('style').length,
            row: row && {
              top: bounds.top, height: bounds.height,
              buttonTop: row.shadowRoot.querySelector('.frontend-refresh').getBoundingClientRect().top,
              padding: getComputedStyle(row).paddingTop,
              gap: first.getBoundingClientRect().top - bounds.bottom,
            },
          };
        };
        await toggleRow(true);
        const original = snapshot();
        fullscreenUsers.add(navbar);
        applyFullscreen();
        const zero = snapshot();
        setInset(47);
        applyFullscreen();
        const on = snapshot();
        setInset(0);
        applyFullscreen();
        const rotated = snapshot();
        setInset(47);
        applyFullscreen();
        await toggleRow(false);
        const off = snapshot();
        const detachedStyle = navbar._pageRefresh.style.cssText;
        await toggleRow(true);
        const reenabled = snapshot();
        let nativeMasonry;
        if (masonry) {
          first.parentElement.classList.add('native');
          await Promise.resolve();
          const pair = snapshot();
          second.remove();
          await Promise.resolve();
          nativeMasonry = {pair, single: snapshot()};
          first.parentElement.append(second);
          first.parentElement.classList.remove('native');
        }
        root.lovelace.editMode = true;
        applyFullscreen();
        const editing = snapshot();
        return {original, zero, on, rotated, off, detachedStyle, reenabled, nativeMasonry, editing};
      }, {fullscreenSource, rowMethod, pressStyles, markup});

      const {original, zero, on, rotated, off, detachedStyle, reenabled, nativeMasonry, editing} = result;
      assert.equal(zero.flush, false);
      assert.equal(zero.viewPadding, '9px');
      assert.deepEqual(zero.leadingSpacing, original.leadingSpacing);
      assert.deepEqual(zero.row, {top: 9, height: 60, buttonTop: 21, padding: '12px', gap: original.row.gap});
      assert.equal(zero.sheets, 1);
      assert.deepEqual(rotated, zero);
      assert.deepEqual(editing, original);
      assert.equal(on.flush, true);
      assert.equal(on.viewPadding, '47px');
      assert.equal(on.ordinaryGap, markup === 'Masonry' ? 12 : 16);
      assert.deepEqual(on.row, {top: 47, height: 48, buttonTop: 47, padding: '0px', gap: on.ordinaryGap});
      assert.deepEqual(on.leadingSpacing, off.leadingSpacing);
      assert.deepEqual(off, {...on, firstTop: 47, row: null});
      assert.equal(on.sheets, 2);
      assert.equal(detachedStyle, '');
      assert.deepEqual(reenabled, on);
      if (nativeMasonry) {
        assert.equal(nativeMasonry.pair.ordinaryGap, 8);
        assert.equal(nativeMasonry.pair.row.gap, nativeMasonry.pair.ordinaryGap);
        assert.equal(nativeMasonry.single.row.gap, nativeMasonry.pair.ordinaryGap);
      }
    });
  }
});

test("fullscreen owns only active Marao roots and restores styles on replacement, exit and disconnect", async t => {
  const { navbarMainPage } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const style = (initial = {}) => {
    const values = new Map(Object.entries(initial));
    return {
      values, getPropertyValue: key => values.get(key)?.[0] || "",
      getPropertyPriority: key => values.get(key)?.[1] || "",
      setProperty: (key, value, priority = "") => values.set(key, [value, priority]),
      removeProperty: key => values.delete(key),
    };
  };
  const node = (localName, initial) => {
    const attributes = new Map();
    return Object.assign(new EventTarget(), {
      localName, style: style(initial), children: [], parentNode: null, attributes,
      append(child) {
        child.remove();
        this.children.push(child);
        child.parentNode = this;
      },
      remove() {
        if (!this.parentNode) return;
        this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
        this.parentNode = null;
      },
      querySelector(selector) {
        if (selector === ':scope > hui-view') return this.children.find(child => child.localName === 'hui-view');
        assert.equal(selector, ':scope > :is(hui-sections-view, hui-masonry-view)');
        return this.children.find(child => ['hui-sections-view', 'hui-masonry-view'].includes(child.localName));
      },
      hasAttribute: key => attributes.has(key),
      setAttribute: (key, value) => attributes.set(key, value),
      toggleAttribute(key, value) {
        if (value) attributes.set(key, '');
        else attributes.delete(key);
        return value;
      },
    });
  };
  const layoutShadow = () => Object.assign(node(), { querySelectorAll: () => [] });
  const createLayout = (localName = 'hui-sections-view') => Object.assign(node(localName), { shadowRoot: layoutShadow() });
  const createView = initial => {
    const view = Object.assign(node('hui-view-container', initial), {
      ownerDocument: { createElement: name => node(name) },
      shadowRoot: node(),
    });
    const huiView = node('hui-view');
    huiView.append(createLayout());
    view.append(huiView);
    return view;
  };
  const layoutRoot = view => view.children.find(child => child.localName === 'hui-view').children[0].shadowRoot;
  const sheets = shadow => shadow.children.filter(child => child.localName === 'style');
  const view = createView({ "padding-top": ["8px", "important"], "padding-bottom": ["13px", ""], "flex-direction": ["row", "important"] });
  const viewParent = node();
  viewParent.append(view);
  const header = { style: style({ display: ["flex", "important"] }) };
  let currentHeader = header;
  const unrelated = { style: style({ display: ["grid", ""] }) };
  let currentView = view;
  const root = { localName: "hui-root", lovelace: { config: { views: [{ path: "overview" }, { path: "energy" }] } }, shadowRoot: {
    querySelectorAll: () => [currentHeader], querySelector: () => currentView,
  } };
  let navRect, navBottom = 24, usable = true;
  const navbar = () => ({ isConnected: true, hasAttribute: () => false, getClientRects: () => [{}], parentElement: root,
    shadowRoot: { querySelectorAll: () => usable ? [{getClientRects: () => [1]}] : [], querySelector: () => navRect ? {getBoundingClientRect: () => navRect} : null },
    _config: { routes: [{ url: "/marao-dashboard/overview" }] },
  });
  const first = navbar(), second = navbar();
  const events = new Map();
  const window = { location: { href: "http://192.168.0.28/marao-dashboard/overview", pathname: "/marao-dashboard/overview" },
    addEventListener: (key, callback) => events.set(key, callback), removeEventListener: key => events.delete(key),
    dispatchEvent() {},
  };
  let timers = 0, inset = 0;
  const mutations = new Set();
  let resizeProbe;
  const ResizeObserver = class {
    constructor(callback) { this.callback = callback; }
    observe() { resizeProbe = this.callback; }
    disconnect() { resizeProbe = undefined; }
  };
  const MutationObserver = class {
    targets = new Set();
    constructor(callback) { this.callback = callback; }
    observe(target) { this.targets.add(target); mutations.add(this); }
    disconnect() { this.targets.clear(); mutations.delete(this); }
  };
  const mutate = target => {
    const listeners = [...mutations].filter(observer => observer.targets.has(target));
    assert.ok(listeners.length, 'Fullscreen observes the replaced DOM');
    for (const listener of listeners) listener.callback();
  };
  const functions = new Function("window", "getComputedStyle", "setInterval", "clearInterval", "safeArea", "navbarMainPage", "navbarBottomGap", "navbarHasUsableDestination", "ResizeObserver", "MutationObserver",
    source.slice(source.indexOf("const fullscreenUsers"), source.indexOf("export function registerNavigation")).replaceAll("export ", "")
    + ";return {registerFullscreen,unregisterFullscreen,applyFullscreen};")(window,
      () => ({ bottom: `${navBottom}px`, height: `${inset}px` }),
      () => { timers++; return 1; }, () => { timers--; }, side => `var(--safe-${side})`, navbarMainPage, () => "24px", navbarHasUsableDestination, ResizeObserver, MutationObserver);
  const row = node('marao-page-refresh');
  const huiView = view.children[0];
  huiView.remove();
  view.append(row);
  view.append(huiView);
  functions.registerFullscreen(first);
  await t.test('the inset probe is inert and outside the light-DOM child order', () => {
    const [probe] = view.shadowRoot.children;
    assert.equal(probe.localName, 'span');
    assert.equal(probe.attributes.get('aria-hidden'), 'true');
    assert.equal(probe.attributes.get('inert'), '');
    assert.equal(probe.hasAttribute('tabindex'), false);
    const css = Object.fromEntries(probe.style.cssText.split(';').map(declaration => declaration.split(':')));
    for (const [property, value] of Object.entries({
      position: 'absolute', width: '0', margin: '0', padding: '0', border: '0',
      contain: 'strict', visibility: 'hidden', 'pointer-events': 'none',
    })) assert.equal(css[property], value, property);
    assert.deepEqual(view.children, [row, huiView]);
  });
  assert.equal(view.style.getPropertyValue("flex-direction"), "column", "The main-page refresh row sits above the full-width view");
  assert.equal(header.style.getPropertyValue("display"), "none");
  assert.equal(view.style.getPropertyValue("padding-top"), "max(8px, var(--safe-top))");
  assert.equal(view.style.getPropertyValue("padding-bottom"), "max(13px, calc(calc(60px + 24px) + 8px))");
  inset = 47;
  functions.applyFullscreen();
  assert.equal(view.hasAttribute('data-marao-top-flush'), true);
  assert.match(view.style.getPropertyValue('padding-top'), /^var\(--marao-safe-area-inset-top,/);
  assert.equal(sheets(layoutRoot(view)).length, 1);
  inset = 0;
  resizeProbe();
  assert.equal(view.hasAttribute('data-marao-top-flush'), false);
  assert.deepEqual(sheets(layoutRoot(view)), [], 'Rotation removes the leading spacing stylesheet');
  assert.equal(view.style.getPropertyValue('padding-top'), 'max(8px, var(--safe-top))');
  await t.test('the stylesheet follows layout swaps, shadow rerenders and lazy upgrades once', () => {
    inset = 47;
    functions.applyFullscreen();
    functions.applyFullscreen();
    const sections = layoutRoot(view);
    assert.equal(sheets(sections).length, 1, 'Portrait restores one sheet');
    const [sheet] = sheets(sections);
    huiView.children[0].remove();
    const masonry = createLayout('hui-masonry-view');
    huiView.append(masonry);
    mutate(huiView);
    assert.deepEqual(sheets(sections), []);
    assert.deepEqual(sheets(masonry.shadowRoot), [sheet]);
    assert.match(sheet.textContent, /#columns/);
    sheet.remove();
    mutate(masonry.shadowRoot);
    assert.deepEqual(sheets(masonry.shadowRoot), [sheet]);
    const oldShadow = masonry.shadowRoot;
    masonry.shadowRoot = node();
    functions.applyFullscreen();
    assert.deepEqual(sheets(oldShadow), []);
    assert.deepEqual(sheets(masonry.shadowRoot), [sheet]);

    const newHuiView = node('hui-view');
    const lazySections = node('hui-sections-view');
    newHuiView.append(lazySections);
    huiView.remove();
    view.append(newHuiView);
    mutate(view);
    assert.deepEqual(sheets(masonry.shadowRoot), []);
    lazySections.shadowRoot = layoutShadow();
    lazySections.dispatchEvent(new Event('ll-upgrade'));
    assert.deepEqual(sheets(lazySections.shadowRoot), [sheet]);
    assert.match(sheet.textContent, /\.section-container/);

    inset = 0;
    functions.applyFullscreen();
  });
  assert.equal(unrelated.style.getPropertyValue("display"), "grid");
  window.location.pathname = "/marao-dashboard/energy";
  events.get("location-changed")();
  assert.deepEqual(view.style.values.get("flex-direction"), ["row", "important"], "Secondary pages retain their original layout");
  assert.equal(view.style.getPropertyValue("padding-top"), "max(8px, var(--safe-top))", "Secondary pages retain the safe area without refresh-button clearance");
  assert.equal(header.style.getPropertyValue("display"), "none");
  usable = false;
  functions.applyFullscreen();
  assert.deepEqual(header.style.values.get("display"), ["flex", "important"], "A secondary view without a usable destination restores HA navigation");
  usable = true;
  window.location.pathname = "/marao-dashboard/overview";
  events.get("location-changed")();
  assert.equal(view.style.getPropertyValue("padding-top"), "max(8px, var(--safe-top))", "The main page uses the in-flow refresh row rather than extra top clearance");
  functions.registerFullscreen(second);
  assert.equal(timers, 0, "Fullscreen layout does not poll while idle");
  window.innerHeight = 844; navRect = {top: 740, height: 80};
  functions.applyFullscreen();
  assert.equal(view.style.getPropertyValue("padding-bottom"), "max(13px, calc(104px + 8px))");
  const stableBottom = view.style.getPropertyValue("padding-bottom");
  window.visualViewport = {offsetTop: 12, height: 800};
  let writes = 0;
  const setProperty = view.style.setProperty;
  view.style.setProperty = (...args) => { writes++; return setProperty(...args); };
  functions.applyFullscreen();
  assert.equal(writes, 0, "Unchanged layout does not rewrite view styles");
  assert.equal(view.style.getPropertyValue("padding-bottom"), stableBottom, "Viewport movement must not change scrollable page height");
  for (const offset of [-60, -12, 0, 24, 60, 0]) {
    window.visualViewport.offsetTop = offset; navRect.top = 740 + offset;
    functions.applyFullscreen();
    assert.equal(view.style.getPropertyValue("padding-bottom"), stableBottom, "Elastic scrolling must not feed back into bottom padding");
  }
  navBottom = 14; navRect.height = 60; functions.applyFullscreen();
  assert.equal(view.style.getPropertyValue("padding-bottom"), "max(13px, calc(74px + 8px))", "Actual navbar size and safe-area offset still update clearance");
  delete window.visualViewport; navRect = undefined;
  delete window.innerHeight;
  inset = 59;
  functions.applyFullscreen();
  const detachedLayout = layoutRoot(view);
  const [detachedProbe] = view.shadowRoot.children;
  view.remove();
  currentView = createView();
  viewParent.append(currentView);
  mutate(viewParent);
  assert.deepEqual(view.style.values.get("padding-top"), ["8px", "important"]);
  assert.deepEqual(view.style.values.get("padding-bottom"), ["13px", ""]);
  assert.deepEqual(view.style.values.get("flex-direction"), ["row", "important"]);
  assert.ok(!view.style.values.has("padding-right"));
  assert.equal(view.hasAttribute('data-marao-top-flush'), false);
  assert.deepEqual(sheets(detachedLayout), []);
  assert.equal(detachedProbe.parentNode, null, 'View replacement removes the old probe');
  assert.equal(currentView.hasAttribute('data-marao-top-flush'), true);
  const shadow = layoutRoot(currentView);
  assert.equal(sheets(shadow).length, 1);
  for (const path of ["/config/dashboard", "/marao-dashboard-editor", "/marao-dashboard/overview"]) {
    window.location.pathname = path;
    events.get("location-changed")();
    assert.equal(header.style.getPropertyValue("display"), path.endsWith("overview") ? "none" : "flex");
    assert.equal(currentView.hasAttribute('data-marao-top-flush'), path.endsWith("overview"));
    assert.equal(sheets(shadow).length, path.endsWith("overview") ? 1 : 0, 'Exit removes the sheet and return adds one');
    if (!path.endsWith("overview")) assert.equal(currentView.style.values.size, 0);
  }
  first.isConnected = false;
  functions.unregisterFullscreen(first);
  assert.equal(header.style.getPropertyValue("display"), "none");
  functions.unregisterFullscreen(second);
  assert.deepEqual(header.style.values.get("display"), ["flex", "important"]);
  assert.deepEqual(sheets(shadow), []);
  assert.deepEqual(currentView.shadowRoot.children, [], 'Disconnect removes the probe');
  const editor = { ...navbar(), localName: 'marao-dashboard-editor-card', _config: { dashboard_root: 'marao-dashboard' } };
  functions.registerFullscreen(editor);
  assert.equal(header.style.getPropertyValue('display'), 'none');
  assert.equal(currentView.style.getPropertyValue('padding-bottom'), '0px', 'The native full-height editor must not inherit runtime navbar clearance');
  functions.unregisterFullscreen(editor);
  assert.equal(currentView.style.values.size, 0, 'Leaving the editor restores the native view spacing');
  const preview = navbar(); root.lovelace = {config:{},editMode:true};
  functions.registerFullscreen(preview);
  assert.equal(header.style.getPropertyValue('display'),'flex','HA editing keeps the toolbar');
  root.lovelace.editMode=false; preview.preview=true; functions.applyFullscreen();
  assert.equal(header.style.getPropertyValue('display'),'flex','A preview cannot hide the HA shell');
  functions.unregisterFullscreen(preview);
  assert.equal(currentView.style.values.size, 0);

  const themedHeader = { style: style({ display: ['none', 'important'] }) };
  currentHeader = themedHeader;
  root.lovelace.editMode = true;
  const native = { ...navbar(), _config: { dashboard_root: 'marao-dashboard', routes: [] }, getClientRects: () => [] };
  functions.registerFullscreen(native);
  assert.deepEqual(themedHeader.style.values.get('display'), ['block', 'important'], 'Native page tabs and Done must be visible even when the viewing theme already hid the header');
  assert.equal(currentView.style.values.size, 0, 'HA retains its own editing safe-area spacing');
  currentHeader = { style: style() };
  currentView = createView({ 'padding-top': ['112px', ''] });
  window.location.pathname = '/marao-dashboard/unlisted-page';
  functions.applyFullscreen();
  assert.deepEqual(themedHeader.style.values.get('display'), ['none', 'important'], 'The replaced header regains its exact original style');
  assert.deepEqual(currentHeader.style.values.get('display'), ['block', 'important'], 'Editing keeps navigation and Done on a replacement page absent from navbar routes');
  assert.equal(currentView.style.getPropertyValue('padding-top'), '112px', 'Editing leaves native header clearance intact');
  root.lovelace.editMode = false;
  functions.applyFullscreen();
  assert.equal(currentHeader.style.getPropertyValue('display'), 'none', 'Done restores the normal viewing shell');
  const editedLayout = layoutRoot(currentView);
  assert.equal(sheets(editedLayout).length, 1);
  root.lovelace.editMode = true;
  mutate(currentView);
  assert.deepEqual(sheets(editedLayout), [], 'Entering edit mode removes the stylesheet from the same view');
  assert.deepEqual(currentView.shadowRoot.children, []);
  root.lovelace.editMode = false;
  functions.applyFullscreen();
  assert.equal(sheets(editedLayout).length, 1, 'Leaving edit mode restores one stylesheet');
  window.location.pathname = '/other-dashboard/0';
  functions.applyFullscreen();
  assert.equal(currentHeader.style.values.size, 0, 'Dashboard exit releases the editing override');
  assert.deepEqual(currentView.style.values.get('padding-top'), ['112px', '']);
  functions.unregisterFullscreen(native);
  assert.equal(mutations.size, 0);
  assert.equal(timers, 0);
  assert.equal(events.size, 0);
});

test("popup cleanup distinguishes retained masonry cards from removed cards and views", () => {
  const removed = [];
  const Popup = new Function("BaseElement", "window", cardsSource.match(/export class MaraoPopupCard[\s\S]*?(?=\nexport )/)[0].replace("export class", "class") + ";return MaraoPopupCard;")(
    class {}, { removeEventListener: event => removed.push(event) });
  const popup = new Popup(), card = {};
  const view = { isConnected: true, cards: [card] };
  let closes = 0;
  popup._close = () => closes++;
  popup._viewOwner = { view, card };
  popup.isConnected = false;
  popup.disconnectedCallback();
  assert.equal(closes, 0);
  assert.equal(removed.length, 0);
  view.cards = [];
  popup.disconnectedCallback();
  assert.equal(closes, 1);
  popup._viewOwner = { view, card };
  view.cards = [card]; view.isConnected = false;
  popup.disconnectedCallback();
  assert.equal(closes, 2);
  assert.deepEqual(removed, ['hashchange','location-changed','popstate','hashchange','location-changed','popstate']);
});

test('navbar accepts long explicit routes and rejects malformed entries without replacing source', async () => {
  const { MaraoNavbarCard } = await import('../../custom_components/marao_dashboard/frontend/MaraoCards.js');
  const routes = JSON.parse(await fs.readFile(new URL('./navbar-overflow.fixture.json', import.meta.url))).routes;
  const card = { _closeOverflow() {}, _closeMaintenance() {}, _render() {} };
  for (const count of [0, 1, 5, 6, 8]) {
    MaraoNavbarCard.prototype.setConfig.call(card, { routes: routes.slice(0, count), future: [] });
    assert.deepEqual(card._config.routes, routes.slice(0, count));
  }
  const before = card._config;
  for (const invalid of [null, {}, [null], [{label:'Missing'}], [{url:'/x',label:''}]]) {
    assert.throws(() => MaraoNavbarCard.prototype.setConfig.call(card, { routes: invalid }));
    assert.equal(card._config, before);
  }
});

test('active routes resolve path aliases, same-view hashes and origin without promoting routes', async () => {
  const { navbarRouteCurrent } = await import('../../custom_components/marao_dashboard/frontend/MaraoCards.js');
  const location={href:'http://disposable.test/marao-dashboard/overview#details',origin:'http://disposable.test',pathname:'/marao-dashboard/overview',hash:'#details',search:''};
  for(const [route,expected] of [[{url:'#details'},true],[{path:'/marao-dashboard/overview#details'},true],[{url:'/marao-dashboard/overview'},true],[{url:'#other'},false],[{url:'/marao-dashboard/rooms'},false],[{url:'http://external.test/marao-dashboard/overview'},false]])assert.equal(navbarRouteCurrent(route,location),expected);
});

test('refresh button follows the configured main view including dashboard-root and numeric paths', async () => {
  const { navbarMainPage } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const config = { views: [{ path: 'home' }, { path: 'energy' }] };
  for (const [path, expected] of [['/marao-dashboard', true], ['/marao-dashboard/', true], ['/marao-dashboard/home', true], ['/marao-dashboard/energy', false], ['/marao-dashboard/overview', false]]) {
    assert.equal(navbarMainPage(config, { pathname: path }), expected, path);
  }
  assert.equal(navbarMainPage({views: [{}]}, {pathname: '/marao-dashboard/0'}), true);
  assert.equal(navbarMainPage(undefined, {pathname: '/marao-dashboard/home'}), false);
});

test('page motion waits for the matching HA view and discards superseded destinations', async t => {
  const { MaraoNavbarCard } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const previousWindow = globalThis.window, previousDocument = globalThis.document;
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument;
  });
  const location = new URL('https://example.test/house/home');
  globalThis.window = {location};
  globalThis.document = {hidden:false};
  const paths = ['home', 'lights', 'rooms', 'detail'];
  const motions = [], cancelled = [];
  const preference = Object.assign(new EventTarget(), {matches:false});
  const views = paths.map((path, index) => ({
    index, ownerDocument:{defaultView:{matchMedia:() => preference}},
    animate(frames, options) {
      assert.equal(options.duration, 340);
      assert.equal(options.easing, 'cubic-bezier(.25,.46,.45,.94)');
      motions.push([path, frames[0].translate]);
      return {cancel() { cancelled.push(path); }};
    },
  }));
  const bar = new MaraoNavbarCard();
  bar._navigationRecord = {dashboard:'house', root:{lovelace:{config:{views:paths.map(path => ({path}))}}}};
  const routes = paths.slice(0, 3).map(path => ({url:'/house/' + path, label:path}));
  const targets = routes.map((_, i) => ({offsetLeft:10 + 52 * i}));
  let nav;
  bar._isSurface = true;
  bar._render = () => {
    bar._press = {cancel() {}};
    const style = new Map();
    nav = {
      querySelectorAll:() => targets.filter((_, i) => routes[i].url === location.pathname),
      toggleAttribute() {},
      style:{
        getPropertyValue:key => style.get(key) || '',
        getPropertyPriority:() => '',
        setProperty:(key, value) => style.set(key, value),
      },
    };
  };
  bar._updateCurrent = () => bar._syncIndicator(nav);
  bar._scheduleLayout = () => {};
  bar.setConfig({routes});
  bar._updateCurrent();
  const originalNav = nav;
  let mounted = views[0];
  bar._view = () => ({querySelector:() => mounted});
  bar._syncPageMotion();
  location.pathname = '/house/lights';
  bar._updateCurrent();
  bar._syncPageMotion();
  assert.equal(nav.style.getPropertyValue('--marao-selection-x'), '62px');
  bar.setConfig({routes:routes.map(route => ({...route, label:route.label.toUpperCase()}))});
  assert.equal(nav, originalNav, 'Refreshing labels preserves the CSS transition and its drawn position');
  location.pathname = '/house/rooms';
  bar._updateCurrent();
  assert.equal(nav.style.getPropertyValue('--marao-selection-x'), '114px', 'The same indicator retargets');
  mounted = views[1];
  bar._syncPageMotion();
  assert.deepEqual(motions, [], 'The old view and a late superseded view stay still');
  mounted = views[2];
  bar._syncPageMotion();
  location.hash = '#detail';
  bar._syncPageMotion();
  assert.deepEqual(motions, [['rooms', '24px 0']], 'One entrance, including after a hash-only update');
  location.pathname = '/house/home';
  bar._syncPageMotion();
  assert.deepEqual(cancelled, ['rooms']);
  mounted = views[0];
  bar._syncPageMotion();
  location.pathname = '/house/detail';
  mounted = views[3];
  bar._syncPageMotion();
  assert.deepEqual(motions.slice(1), [['home', '-24px 0'], ['detail', undefined]]);
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  assert.deepEqual(cancelled, ['rooms', 'home', 'detail'], 'Enabling Reduced Motion settles a running entrance');
  location.pathname = '/house/lights';
  mounted = views[1];
  bar._syncPageMotion();
  assert.equal(motions.length, 3, 'Reduced motion keeps the selected destination immediate');
});


test('ordinary dashboard editing dispatches the native edit action with current privileges', async () => {
  const {MaraoNavbarCard}=await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  let edits=0;
  const owner=Object.assign(Object.create(MaraoNavbarCard.prototype),{_config:{native_editor:true},_hass:{user:{is_admin:true}},_root:()=>({lovelace:{setEditMode(value){assert.equal(value,true);edits++;}}}),_syncContext(){}});
  assert.equal(owner._editorURL(),'native');owner._openEditor();assert.equal(edits,1);
  owner._hass.user.is_admin=false;owner._openEditor();assert.equal(edits,1);
});

test('landing-page shortcuts have independent visibility and guarded admin editor navigation', async () => {
  const { MaraoNavbarCard } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const originalDocument=globalThis.document,originalWindow=globalThis.window;
  const view=()=>({children:[],prepend(row){row.remove();this.children.unshift(row);row.parentNode=this;}});
  let currentView=view(), calls=0, eligible=true, inert=false;const navigations=[];
  globalThis.window={location:{href:'http://disposable.test/marao-dashboard/home',pathname:'/marao-dashboard/home'},history:{pushState(_state,_title,path){navigations.push(path);}},dispatchEvent(){}};
  globalThis.document={createElement(){
    const control=()=>{const node=new EventTarget();let text='';node.textWrites=0;Object.defineProperty(node,'textContent',{get:()=>text,set:value=>{text=value;node.textWrites++;}});node.setAttribute=(name,value)=>{node[name]=value;};node.getAttribute=name=>node[name];node.removeAttribute=name=>{delete node[name];};return node;};
    const button=control(),editor=control();
    return {setAttribute(){},closest(){return inert?{}:null;},
      attachShadow(){return this.shadowRoot={innerHTML:'',querySelector:selector=>selector==='a'||selector==='.frontend-editor'?editor:button};},
      remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(item=>item!==this);this.parentNode=null;}};
  }};
  const lovelace={config:{views:[{path:'home'},{path:'energy'}]}};
  const owner={isConnected:true,_root:()=>({lovelace}),_view:()=>currentView,_editorURL(){return MaraoNavbarCard.prototype._editorURL.call(this);},_openEditor:MaraoNavbarCard.prototype._openEditor,_syncContext(){},_refreshEligible:()=>eligible,_refreshFrontend:()=>{calls++;}};
  const sync=()=>MaraoNavbarCard.prototype._syncPageRefresh.call(owner);
  try{
    sync();assert.equal(currentView.children.length,0,'Omitted settings leave no row');
    owner._config={show_cache_reset:true};
    sync();const row=owner._pageRefresh,button=row.shadowRoot.querySelector('button');
    assert.equal(currentView.children[0],row);
    assert.doesNotMatch(row.shadowRoot.innerHTML.match(/:host\{[^}]*\}/)[0],/position:(?:fixed|sticky|absolute)/);
    sync();assert.equal(currentView.children.length,1);
    owner._config={show_cache_reset:false};sync();assert.equal(currentView.children.length,0,'Disabling the button removes its entire spacing row');
    owner._config.show_cache_reset=true;sync();assert.equal(currentView.children[0],row);
    button.dispatchEvent(new Event('click'));assert.equal(calls,1);
    eligible=false;button.dispatchEvent(new Event('click'));assert.equal(calls,1);
    eligible=true;inert=true;button.dispatchEvent(new Event('click'));assert.equal(calls,1);inert=false;
    globalThis.window.location.pathname='/marao-dashboard/energy';sync();assert.equal(currentView.children.length,0);
    globalThis.window.location.pathname='/marao-dashboard/home';sync();assert.equal(currentView.children[0],row);
    currentView=view();sync();assert.equal(currentView.children[0],row);
    lovelace.editMode=true;sync();assert.equal(currentView.children.length,0);lovelace.editMode=false;
    owner._surface={};sync();assert.equal(currentView.children.length,0,'A retained navbar placeholder cannot add a duplicate page button');delete owner._surface;
    sync();owner.isConnected=false;sync();assert.equal(currentView.children.length,0);
    owner.isConnected=true;owner._config={show_cache_reset:false,routes:[],dashboard_root:'renamed-dashboard',editor_path:'marao-editor-editor'};
    owner._hass={user:{is_admin:true},language:'pt'};globalThis.window.location.pathname='/renamed-dashboard/home';sync();
    assert.equal(currentView.children.length,0,'An available editor still requires an opt-in');
    owner._config.show_editor_button=true;sync();
    const editor=row.shadowRoot.querySelector('.frontend-editor');
    assert.equal(currentView.children[0],row,'An admin pencil remains usable with empty routes and hidden cache reset');
    assert.equal(editor.hidden,false);assert.equal(button.hidden,true);assert.equal(editor['aria-label'],'Editar painel');
    assert.match(row.shadowRoot.innerHTML,/<button[^>]*class="frontend-editor"><svg/);
    editor.dispatchEvent(new Event('click'));assert.deepEqual(navigations,['/renamed-dashboard/marao-editor-editor']);
    owner._hass.user.is_admin=false;editor.dispatchEvent(new Event('click'));assert.equal(navigations.length,1,'Stale regular-user controls cannot navigate');sync();assert.equal(currentView.children.length,0);
    owner._hass.user.is_admin=true;owner._config.show_editor_button=false;sync();assert.equal(currentView.children.length,0,'Both hidden shortcuts leave no spacing row');
    editor.dispatchEvent(new Event('click'));assert.equal(navigations.length,1);
    owner._config.show_cache_reset=true;sync();assert.equal(currentView.children[0],row);assert.equal(editor.hidden,true);assert.equal(button.hidden,false);
    owner._config.show_editor_button=true;sync();assert.equal(editor.hidden,false);assert.equal(button.hidden,false);
    owner._config.show_editor_button=false;editor.dispatchEvent(new Event('click'));assert.equal(navigations.length,1,'Visibility changes apply before repaint');
    owner._hass.user.is_admin=false;sync();assert.equal(editor.hidden,true);
    owner._hass.user.is_admin=true;
    owner._config={show_editor_button:true};sync();assert.equal(currentView.children.length,0,'An editor shortcut without a target leaves no row');

  }finally{globalThis.document=originalDocument;globalThis.window=originalWindow;}
});

test('maintenance actions recheck role and ownership, close once and retain refresh guards', async () => {
  const { MaraoNavbarCard, navigationLocalize } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const previous = { document:globalThis.document, window:globalThis.window };
  const controls = () => { const node=new EventTarget();node.isConnected=true;node.focus=()=>focus++;return node; };
  let focus=0, refresh=0, dialogs=0, navigations=[], otherModal=false, currentDialog, nativeModal=false;
  // HA keeps an open non-modal dialog off-screen while normal dashboard input remains active.
  const backgroundDialog={localName:'dialog',open:true,matches:selector=>selector===':modal' && nativeModal};
  let currentView=null;
  const root={lovelace:{}}, target=controls();
  const shadow={append(dialog){currentDialog=dialog;dialog.isConnected=true;},querySelector(){return null;},querySelectorAll(){return [];}};
  const owner=Object.assign(Object.create(MaraoNavbarCard.prototype),{
    isConnected:true,_config:{dashboard_root:'casa',editor_path:'marao-editor-editor'},
    _hass:{user:{id:'admin',is_admin:true},language:'pt'},shadowRoot:shadow,
    getClientRects:()=>[{}],getRootNode:()=>({}),_root:()=>root,_view:()=>currentView,
    _closeOverflow(){},_refreshFeedback(){},_refreshFrontend(){refresh++;},
  });
  globalThis.window={location:{href:'http://disposable.test/casa/home',pathname:'/casa/home',search:''},
    history:{pushState(_state,_title,path){navigations.push(path);}},dispatchEvent(){}};
  const doc=new EventTarget();
  let overflow='scroll';
  doc.body={style:{getPropertyValue:()=>overflow,getPropertyPriority:()=>'',setProperty:(_key,value)=>{overflow=value;},removeProperty:()=>{overflow='';}}};
  doc.querySelectorAll=selector=>selector==='*'?[]:[backgroundDialog,...(currentDialog?.isConnected?[currentDialog]:[]),...(otherModal?[{open:true}]:[])];
  doc.createElement=()=>{
    dialogs++;const dialog=new EventTarget(),close=controls(),edit=controls(),reload=controls();
    Object.assign(dialog,{setAttribute(){},style:{setProperty(){}},
      querySelector:selector=>selector==='[data-edit]'?(owner._editorURL()?edit:null):selector==='[data-refresh]'?reload:close,
      showModal(){this.open=true;},close(){this.open=false;this.dispatchEvent(new Event('close'));},remove(){this.isConnected=false;},
      getBoundingClientRect:()=>({left:0,right:320,top:500,bottom:800})});
    return dialog;
  };
  globalThis.document=doc;
  const hold=()=>owner._completeRefreshHold(target);
  const click=selector=>currentDialog.querySelector(selector).dispatchEvent(new Event('click'));
  try {
    assert.equal(owner._refreshEligible(),true,'HA off-screen non-modal dialogs must not disable navbar holds');
    nativeModal=true;assert.equal(owner._refreshEligible(),false,'Actual native modal dialogs retain input ownership');nativeModal=false;
    hold();assert.equal(overflow,'hidden');assert.equal(dialogs,1);assert.equal(refresh,0);assert.deepEqual(navigations,[]);
    assert.match(currentDialog.innerHTML,/Manutenção/);assert.match(currentDialog.innerHTML,/Editar painel/);
    hold();assert.equal(dialogs,1,'Repeated holds do not stack menus');
    const staleRefresh=currentDialog.querySelector('[data-refresh]');
    click('[data-refresh]');staleRefresh.dispatchEvent(new Event('click'));
    assert.equal(refresh,1,'Owned sheet closes before one guarded refresh');assert.equal(owner._maintenance,null);
    await Promise.resolve();assert.equal(focus,1);assert.equal(overflow,'scroll','Previous scroll style is restored');
    hold();click('[data-edit]');assert.deepEqual(navigations,['/casa/marao-editor-editor']);
    hold();const staleEdit=currentDialog.querySelector('[data-edit]');owner._hass={user:{id:'regular',is_admin:false}};
    staleEdit.dispatchEvent(new Event('click'));assert.equal(navigations.length,1);assert.equal(owner._maintenance,null);
    hold();assert.equal(refresh,2);assert.equal(owner._maintenance,null,'Regular users refresh without a menu');
    owner._hass={user:{id:'admin',is_admin:true}};
    for (const invalidate of [()=>{owner._hass.user={id:'different-admin',is_admin:true};},
      ()=>{window.location.href+='?changed';},()=>{owner._config.editor_path='another-editor';},
      ()=>{owner._preview=true;},()=>{root.lovelace.editMode=true;},()=>{owner.isConnected=false;},
      ()=>{otherModal=true;},()=>{owner._navigationRecord={released:true};},()=>{currentView={};},
      ()=>{owner._navigationRecord={host:{}};},()=>{owner._surface={};}]) {
      owner._hass.user={id:'admin',is_admin:true};owner._preview=false;root.lovelace.editMode=false;owner.isConnected=true;otherModal=false;delete owner._navigationRecord;delete owner._surface;currentView=null;
      hold();assert.ok(owner._maintenance);invalidate();doc.dispatchEvent(new Event('focusin'));
      assert.equal(owner._maintenance,null,'Context loss dismisses owned resources');
      currentDialog.querySelector('[data-refresh]').dispatchEvent(new Event('click'));assert.equal(refresh,2);
    }
    delete owner._navigationRecord;delete owner._surface;currentView=null;otherModal=false;delete owner._config.editor_path;
    hold();assert.equal(currentDialog.querySelector('[data-edit]'),null,'No guessed editor URL');
    const cancel=new Event('cancel',{cancelable:true});currentDialog.dispatchEvent(cancel);
    assert.equal(cancel.defaultPrevented,true);assert.equal(owner._maintenance,null);assert.equal(refresh,2);
    hold();const staleClose=currentDialog.querySelector('.close');click('.close');assert.equal(owner._maintenance,null);assert.equal(refresh,2);
    hold();staleClose.dispatchEvent(new Event('click'));assert.ok(owner._maintenance,'Old dismissal cannot close a newer menu');
    owner._closeMaintenance(false);
    otherModal=true;hold();assert.equal(owner._maintenance,null,'Other modal ownership blocks opening');
    assert.equal(navigationLocalize('navigation.maintenance.hold','en'),'Hold to open maintenance');
    assert.match(navigationLocalize('navigation.maintenance.hold','pt'),/manutenção/);
  } finally {globalThis.document=previous.document;globalThis.window=previous.window;}
});

test('main-page actions remain eligible without visible navbar routes but retain modal and preview guards',async()=>{
  const {MaraoNavbarCard}=await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const previous=globalThis.document;let modal=false;
  globalThis.document={querySelectorAll:selector=>selector==='*'?[]:modal?[{localName:'dialog',matches:()=>true}]:[]};
  const owner={isConnected:true,_root:()=>null,getClientRects:()=>[],getRootNode:()=>({})};
  const row={getClientRects:()=>[{}],getRootNode:()=>({})};
  const eligible=target=>MaraoNavbarCard.prototype._refreshEligible.call(owner,undefined,target);
  try{
    assert.equal(eligible(),false);assert.equal(eligible(row),true);
    row.inert=true;assert.equal(eligible(row),false);row.inert=false;
    owner.preview=true;assert.equal(eligible(row),false);owner.preview=false;
    modal=true;assert.equal(eligible(row),false);
    const card={_closeOverflow(){},_closeMaintenance(){},_render(){}};
    assert.throws(()=>MaraoNavbarCard.prototype.setConfig.call(card,{routes:[],show_editor_button:'false'}),/boolean/);
  }finally{globalThis.document=previous;}
});

 test('location resolves owners, explicit overrides, unknown rooms and confirmed away without writes',async()=>{
 const {resolveLocation,readLocationPreference,writeLocationPreference}=await import('../../custom_components/marao_dashboard/frontend/MaraoLocation.js');
 const config={people:{'person.a':{area_sensor:'sensor.area'},'person.b':{area_sensor:'sensor.other'}},rooms:{kitchen:{path:'/house/kitchen'}},away_path:'/house/away'};
 const hass={user:{id:'a'},states:{'person.a':{state:'home',attributes:{user_id:'a'}},'person.b':{state:'not_home',attributes:{user_id:'b'}},'sensor.area':{state:'Kitchen',attributes:{area_id:'kitchen'}}}};
 const doc={views:[{path:'kitchen',title:'Kitchen'},{path:'away'}]},r=override=>resolveLocation(config,hass,override,doc,'house','https://example.test');
 assert.equal(r().path,'/house/kitchen');assert.equal(r('person.b').path,'/house/away');
 hass.states['sensor.area'].state='unknown';assert.equal(r().disabled,true);
 hass.states['person.a'].state='unavailable';assert.equal(r().disabled,true);
 hass.states['person.a'].state='Work';assert.equal(r().path,'/house/away');
 hass.connected=false;assert.equal(r().disabled,true);
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 writeLocationPreference(storage,'a','person.b');assert.equal(readLocationPreference(storage,'b').person,null);assert.equal(readLocationPreference(storage,'a').person,'person.b');
 writeLocationPreference(storage,'a',null);assert.equal(readLocationPreference(storage,'a').person,null);
 assert.deepEqual(writeLocationPreference(null,'a','person.a'),{person:'person.a',error:'storage'});
 });

test('automatic location uses the HA person record when its live state omits the account link',async()=>{
 const {resolveLocation}=await import('../../custom_components/marao_dashboard/frontend/MaraoLocation.js');
 const config={people:{'person.renamed':{area_sensor:'sensor.area'}},rooms:{kitchen:{path:'/house/kitchen'}}};
 const hass={user:{id:'a'},states:{'person.renamed':{state:'home',attributes:{id:'stable-person'}},'sensor.area':{state:'Kitchen',attributes:{area_id:'kitchen'}}}};
 const records={storage:[{id:'stable-person',user_id:'a'}],config:[]};
 const resolve=(override,people=records)=>resolveLocation(config,hass,override,{views:[{path:'kitchen'}]},'house','https://example.test',people);
 assert.equal(resolve().path,'/house/kitchen');
 hass.user={id:'b'};assert.equal(resolve().disabled,true);
 assert.equal(resolve('person.renamed').path,'/house/kitchen','An explicit browser choice still takes precedence');
 hass.user={id:'a'};
 assert.equal(resolve(undefined,{storage:[...records.storage,{id:'other-person',user_id:'a'}],config:[]}).disabled,true,'Ambiguous account links cannot select a person');
 hass.states['person.renamed'].attributes.user_id='b';assert.equal(resolve().disabled,true,'A stale record cannot override a different visible account link');
 delete hass.states['person.renamed'].attributes.user_id;
 delete hass.states['person.renamed'];assert.equal(resolve().disabled,true,'A record cannot grant access to an absent person entity');
});

test('automatic location loads missing links once and rejects a previous account response',async()=>{
 const {MaraoNavbarCard}=await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
 const previous=globalThis.window,requests=[],storage=new Map();
 globalThis.window={location:{origin:'https://example.test'},localStorage:{getItem:key=>storage.get(key)??null}};
 const owner={isConnected:true,_config:{dashboard_root:'house',current_room:{enabled:true,people:{'person.renamed':{area_sensor:'sensor.area'}},rooms:{kitchen:{path:'/house/kitchen'}}}},
  _hass:{user:{id:'a'},connection:{},states:{'person.renamed':{state:'home',attributes:{id:'stable-person'}},'sensor.area':{state:'Kitchen',attributes:{area_id:'kitchen'}}},callWS:message=>new Promise((resolve,reject)=>requests.push({message,resolve,reject}))},
  _root:()=>({lovelace:{rawConfig:{views:[{path:'kitchen'}]}}}),_updateCurrent(){this._routes();}};
 owner._routes=MaraoNavbarCard.prototype._routes.bind(owner);
 try{
  assert.equal(owner._routes()[0].status,'loading');owner._routes();
  await Promise.resolve();assert.equal(requests.length,1);assert.deepEqual(requests[0].message,{type:'person/list'});
  const first=owner._locationIdentity.request;
  owner._hass={...owner._hass,user:{id:'b'}};
  assert.equal(owner._routes()[0].status,'loading');await Promise.resolve();
  requests[0].resolve({storage:[{id:'stable-person',user_id:'a'}],config:[]});await first;
  assert.equal(owner._locationIdentity.records,undefined,'The preceding account response is ignored');
  const second=owner._locationIdentity.request;
  requests[1].resolve({storage:[],config:[{id:'stable-person',user_id:'b'}]});await second;
  assert.equal(owner._routes()[0].path,'/house/kitchen');assert.equal(requests.length,2);
  owner._hass.states['person.renamed'].attributes.user_id='b';owner._locationIdentity=null;
  assert.equal(owner._routes()[0].path,'/house/kitchen');assert.equal(requests.length,2,'An exposed account link needs no lookup');
  delete owner._hass.states['person.renamed'].attributes.user_id;
  owner._hass={...owner._hass,connection:{}};
  assert.equal(owner._routes()[0].status,'loading');await Promise.resolve();
  const failed=owner._locationIdentity.request;requests[2].reject(new Error('Person lookup failed'));await failed;
  assert.equal(owner._routes()[0].status,'lookup');assert.equal(owner._routes()[0].disabled,true);assert.equal(requests.length,3);
  owner._locationPreference={person:'person.renamed'};
  assert.equal(owner._routes()[0].path,'/house/kitchen','Manual selection remains usable after a lookup failure');
  owner._locationPreference={mode:'legacy',person:null};owner._locationIdentity=null;owner._routes();await Promise.resolve();const obsolete=owner._locationIdentity.request;
  owner._locationPreference={mode:'sensor',area_sensor:'sensor.area'};assert.equal(owner._routes()[0].path,'/house/kitchen');requests[3].resolve({storage:[],config:[]});await obsolete;assert.equal(owner._routes()[0].path,'/house/kitchen');assert.equal(owner._locationIdentity.records,undefined,'Late legacy records cannot override direct sensor mode');

 }finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;}
});

test('browser sensor preferences apply without people and reject regular users and stale owners',async t=>{
 const previous={document:globalThis.document,window:globalThis.window};t.after(()=>Object.assign(globalThis,previous));
 class Node extends EventTarget {constructor(){super();this.children=[];this.attributes={};}append(...nodes){this.children.push(...nodes);}setAttribute(key,value){this.attributes[key]=value;}}
 globalThis.document={createElement:()=>new Node()};const values=new Map();globalThis.window={location:{origin:'https://settings.test'},localStorage:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}};
 const {MaraoNavbarCard}=await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
 const owner={isConnected:true,_config:{dashboard_root:'house',current_room:{enabled:true,rooms:{kitchen:{path:'/house/kitchen'}}}},_hass:{states:{'sensor.iphonix_area':{state:'Kitchen',attributes:{area_id:'kitchen'}}},user:{id:'admin',is_admin:true}},_root:()=>({lovelace:{rawConfig:{views:[{path:'kitchen',title:'Kitchen'},{path:'draft',title:'Draft'}]}}}),_updateCurrent(){this.updates=(this.updates||0)+1;this._routes();}};
 owner._routes=MaraoNavbarCard.prototype._routes.bind(owner);
 const {mountLocationPreferences}=await import('../../custom_components/marao_dashboard/frontend/MaraoLocationPreferences.js');const host=new Node();let valid=true;
 const draft={navbar:{current_room:{rooms:{kitchen:{path:'/house/draft'}}}}};const refresh=mountLocationPreferences(host,owner,()=>valid,draft);
 const [hint,form,clear,legacy]=host.children,choose=area_sensor=>form.dispatchEvent(Object.assign(new Event('value-changed'),{detail:{value:{area_sensor}}}));
 assert.equal(form.schema[0].selector.entity.domain[0],'sensor');assert.equal(form.data.area_sensor,'');
 choose('sensor.iphonix_area');assert.equal(JSON.parse(values.get(owner._locationKey)).area_sensor,'sensor.iphonix_area');assert.equal(owner.updates,1);assert.equal(owner._routes()[0].path,'/house/kitchen');assert.match(host.children.at(-1).textContent,/Draft/);
 const inputData=form.data;refresh();assert.equal(form.data,inputData,'Routine updates retain the active form');
 owner._hass.user.is_admin=false;choose('sensor.other');assert.equal(JSON.parse(values.get(owner._locationKey)).area_sensor,'sensor.iphonix_area');owner._hass.user.is_admin=true;
 valid=false;clear.onclick();assert.equal(JSON.parse(values.get(owner._locationKey)).mode,'sensor');valid=true;
 owner._config.dashboard_root='other';choose('sensor.other');assert.equal(JSON.parse(values.get(owner._locationKey)).mode,'sensor');owner._config.dashboard_root='house';
 clear.onclick();assert.equal(JSON.parse(values.get(owner._locationKey)).mode,'none');assert.equal(owner._routes()[0].disabled,true);legacy.onclick();assert.equal(JSON.parse(values.get(owner._locationKey)).mode,'legacy');
 const key=owner._locationKey;values.set(key,'{"version":9,"mode":"sensor","area_sensor":"sensor.future"}');owner._locationPreference=null;refresh();assert.equal(form.disabled,true);choose('sensor.other');assert.equal(JSON.parse(values.get(key)).version,9);
 owner.isConnected=false;clear.onclick();assert.equal(JSON.parse(values.get(key)).version,9);assert.match(hint.textContent,/browser\/WebView/);
});

const roomStorage=()=>{const values=new Map();return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};};
test('device room preferences isolate scopes, preserve legacy data and restore independent clients without read writes',async()=>{
 const {deviceRoomPreferenceKey:key,readRoomPreference:read,writeDeviceRoomPreference:write,locationPreferenceKey}=await import('../../custom_components/marao_dashboard/frontend/MaraoLocation.js');
 const a=roomStorage(),b=roomStorage(),scope=key('https://clients.test','house','same'),old=locationPreferenceKey('https://clients.test','house','same');
 a.setItem(old,'person.old');assert.equal(read(a,scope,old).mode,'absent');assert.equal(a.values.size,1);
 write(a,scope,{mode:'sensor',area_sensor:'sensor.phone'});write(b,scope,{mode:'sensor',area_sensor:'sensor.tablet'});
 for(const storage of [a,b])assert.equal(read(storage,scope,old).area_sensor,JSON.parse(storage.getItem(scope)).area_sensor);
 assert.equal(a.getItem(old),'person.old');assert.equal(read(a,scope,old).person,undefined);
 for(const other of [key('https://elsewhere.test','house','same'),key('https://clients.test','other','same'),key('https://clients.test','house','other')])assert.equal(read(a,other,old).mode,'absent');
 assert.equal(key('https://clients.test','house',undefined),null);assert.equal(read(a,null,old).mode,'loading');
 for(const [raw,mode,error] of [['{"version":1,"mode":"none"}','none',undefined],['{"version":1,"mode":"legacy"}','legacy',undefined],['{"version":1,"mode":"sensor","area_sensor":"light.bad"}','invalid','invalid'],['broken','invalid','invalid'],['{"version":7,"mode":"sensor"}','invalid','newer']]){
  a.setItem(scope,raw);const count=a.values.size,result=read(a,scope,old);assert.equal(result.mode,mode);assert.equal(result.error,error);assert.equal(a.getItem(scope),raw);assert.equal(a.values.size,count);
 }
});

test('device preference replacements retain exact recovery, preserve unknown fields and never restore over newer choices',async()=>{
 const {deviceRoomPreferenceKey:key,deviceRoomRecoveryKey:backup,writeDeviceRoomPreference:write,restoreDeviceRoomPreference:restore,readDeviceRoomPreference:read,forgetDeviceRoomPreference:forget}=await import('../../custom_components/marao_dashboard/frontend/MaraoLocation.js');
 const scope=key('https://recovery.test','house','admin'),storage=roomStorage(),raw=' {"version":1,"mode":"sensor","area_sensor":"sensor.old","opaque":{"keep":true}} ';
 storage.setItem(scope,raw);write(storage,scope,{mode:'sensor',area_sensor:'sensor.new'});assert.equal(JSON.parse(storage.getItem(backup(scope))).previous,raw);assert.deepEqual(JSON.parse(storage.getItem(scope)).opaque,{keep:true});
 assert.equal(restore(storage,scope),true);assert.equal(storage.getItem(scope),raw);
 write(storage,scope,{mode:'none'});const cleared=storage.getItem(scope);assert.equal(read(storage,scope).mode,'none');storage.setItem(scope,'{"version":5,"mode":"none"}');assert.equal(restore(storage,scope),false);assert.equal(write(storage,scope,{mode:'sensor',area_sensor:'sensor.new'}).error,'newer');assert.equal(JSON.parse(storage.getItem(scope)).version,5);
 storage.setItem(scope,'malformed');write(storage,scope,{mode:'none'});assert.equal(JSON.parse(storage.getItem(backup(scope))).previous,'malformed');
 const events=[],prior=storage.getItem(scope),set=storage.setItem;storage.setItem=(name,value)=>{events.push(name);if(name===scope)throw Error('quota');set(name,value);};
 assert.equal(write(storage,scope,{mode:'sensor',area_sensor:'sensor.memory'}).persisted,false);assert.equal(storage.getItem(scope),prior);assert.equal(events[0],backup(scope));assert.equal(read(storage,scope).area_sensor,'sensor.memory','Recreated owners share the document-lifetime choice');forget(scope);assert.equal(read(storage,scope).mode,'none','Reload uses the unchanged durable choice');
 storage.setItem=()=>{throw Error('backup denied');};write(storage,scope,{mode:'sensor',area_sensor:'sensor.temporary'});assert.equal(storage.getItem(scope),prior);forget(scope);
 const unreadable={getItem(){throw Error('denied');}};assert.equal(read(unreadable,scope).mode,'invalid');write(unreadable,scope,{mode:'sensor',area_sensor:'sensor.session'});assert.equal(read(unreadable,scope).area_sensor,'sensor.session');forget(scope);
 storage.setItem=(name,value)=>{set(name,value);if(name===backup(scope))set(scope,cleared+' ');};write(storage,scope,{mode:'legacy'});assert.equal(storage.getItem(scope),cleared+' ','A changed current value is not overwritten after backup');
});

test('direct room resolution bypasses person presence and requires the selected sensor and current same-dashboard page',async()=>{
 const {resolveLocation}=await import('../../custom_components/marao_dashboard/frontend/MaraoLocation.js');
 const config={people:{'person.a':{area_sensor:'sensor.other'}},rooms:{kitchen:{path:'/house/kitchen'}},away_path:'/house/away'},doc={views:[{path:'kitchen',title:'Kitchen'},{path:'away'}]},preference={mode:'sensor',area_sensor:'sensor.iphonix_area'};
 const hass={user:{id:'shared'},states:{'sensor.iphonix_area':{state:'Kitchen',attributes:{area_id:'kitchen'}}}},resolve=()=>resolveLocation(config,hass,preference,doc,'house','https://direct.test');
 for(const presence of ['not_home','unknown','unavailable']){hass.states['person.a']={state:presence,attributes:{user_id:'shared'}};assert.equal(resolve().path,'/house/kitchen');}
 delete hass.states['person.a'];delete config.people;assert.equal(resolve().path,'/house/kitchen');
 const sensor=hass.states['sensor.iphonix_area'];for(const state of ['unknown','unavailable','']){sensor.state=state;assert.equal(resolve().disabled,true);assert.notEqual(resolve().path,'/house/away');}sensor.state='Kitchen';
 for(const area of [null,'',[], 'missing']){sensor.attributes.area_id=area;assert.equal(resolve().disabled,true);}sensor.attributes.area_id='kitchen';
 for(const path of ['/other/kitchen','https://elsewhere.test/house/kitchen','/house/deleted','/house/kitchen?token=no']){config.rooms.kitchen.path=path;assert.equal(resolve().disabled,true);}config.rooms.kitchen.path='/house/kitchen';
 delete hass.states['sensor.iphonix_area'];assert.equal(resolve().disabled,true);hass.states['sensor.iphonix_area']=sensor;hass.connected=false;assert.equal(resolve().disabled,true);
});

test('direct navbar source starts no identity lookup and reconciles only matching client storage events',async t=>{
 const previous=globalThis.window;t.after(()=>{globalThis.window=previous;});const storage=roomStorage();globalThis.window={location:{origin:'https://navbar-direct.test'},localStorage:storage};
 const {MaraoNavbarCard}=await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');const {deviceRoomPreferenceKey:key}=await import('../../custom_components/marao_dashboard/frontend/MaraoLocation.js');
 const scope=key(window.location.origin,'house','shared');storage.setItem(scope,'{"version":1,"mode":"sensor","area_sensor":"sensor.phone"}');
 const owner=Object.assign(new MaraoNavbarCard(),{isConnected:true,_config:{dashboard_root:'house',current_room:{enabled:true,rooms:{kitchen:{path:'/house/kitchen'}}}},_hass:{user:{id:'shared'},states:{'sensor.phone':{state:'Kitchen',attributes:{area_id:'kitchen'}}},callWS(){assert.fail('Direct mode must not query people');}},_root:()=>({lovelace:{config:{views:[{path:'kitchen'}]}}}),_updateCurrent(){this.route=this._routes()[0];}});
 owner._routes=MaraoNavbarCard.prototype._routes.bind(owner);assert.equal(owner._routes()[0].path,'/house/kitchen');
 storage.setItem(scope,'{"version":1,"mode":"none"}');owner._roomStorageChanged({key:'another-scope'});assert.equal(owner._routes()[0].path,'/house/kitchen');owner._roomStorageChanged({key:scope,storageArea:storage});assert.equal(owner.route.disabled,true);
 owner._hass.user={};assert.equal(owner._routes()[0].status,'loading');owner._hass.user={id:'other'};assert.equal(owner._routes()[0].status,'unconfigured');
});

test('swipes follow unique configured pages including overflow and stop at both ends', async () => {
  const { adjacentNavbarPage } = await import('../../custom_components/marao_dashboard/frontend/MaraoNavigation.js');
  const root = 'https://demo.invalid/casa';
  const routes = [
    {path:'/casa/home'}, {path:'#details'}, {path:'/casa/home/'}, {path:'/casa/away', disabled:true},
    {path:'/another/view'}, {url:'https://outside.invalid/casa/page'}, {url:'/casa/kitchen'},
    {path:'/casa/media'},
  ];
  const next = (path, direction) => adjacentNavbarPage(routes, direction, new URL(root + path), 'home');
  assert.equal(next('/', 1), '/casa/kitchen');
  assert.equal(next('/home', -1), undefined);
  assert.equal(next('/kitchen', 1), '/casa/media');
  assert.equal(next('/media', -1), '/casa/kitchen');
  assert.equal(next('/media', 1), undefined);
  assert.equal(next('/kitchen#details', 1), undefined);
  assert.equal(next('/unlisted', 1), undefined);
});
