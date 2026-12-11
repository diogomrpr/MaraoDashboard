// Exercise the installed HACS entry with ordinary HA card and dashboard lifecycles.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {chromium} = require('playwright');
const {buildFrontend} = require('../frontend_src/build-native.cjs');

const origin = 'https://marao.test';
const folder = '/hacsfiles/MaraoDashboard/';
const entry = folder + 'MaraoFrontend.js?hacstag=123';
const address = origin + '/marao-dashboard/home';

function mountDashboard() {
  const cards = [
    {type:'custom:marao-light-card', entity_id:'light.desk', name:'Desk lamp'},
    {type:'custom:marao-sensor-card', entity_id:'sensor.room', name:'Room reading'},
  ];
  const routes = [{path:'/marao-dashboard/home',label:'Home'}, {path:'/marao-dashboard/studio',label:'Studio'}];
  const timeline = {type:'custom:marao-state-timeline-card',entity:'light.desk',name:'Desk history'};
  const config = {marao:{version:1,navbar:{routes},show_cache_reset:true}, views:[
    {path:'home', sections:[{type:'grid', cards:[...cards, timeline]}]}, {path:'studio', cards:[...cards, timeline]},
  ]};
  const hass = {
    language:'en', user:{id:'fixture',is_admin:false}, connected:true,
    connection:{connected:true,async subscribeEvents(){return () => {};}},
    config:{unit_system:{temperature:'°C'}}, panels:{'marao-dashboard':{component_name:'lovelace'}},
    states:{
      'light.desk':{entity_id:'light.desk',state:'on',attributes:{friendly_name:'Desk lamp',supported_color_modes:['onoff']}},
      'sensor.room':{entity_id:'sensor.room',state:'23',attributes:{friendly_name:'Room reading',unit_of_measurement:'°C'}},
    },
    callService(){ throw new Error('Unexpected entity action'); },
    async callApi(method, endpoint){
      if (method === 'GET' && endpoint.startsWith('history/period/')) return [];
      throw new Error('Unexpected HA API request');
    },
  };
  for (const tag of ['home-assistant','home-assistant-main','ha-panel-lovelace','hui-root']) {
    customElements.define(tag, class extends HTMLElement { constructor(){super(); this.attachShadow({mode:'open'});} });
  }
  const app = document.createElement('home-assistant');
  app.hass = hass;
  document.body.append(app);
  const main = document.createElement('home-assistant-main');
  app.shadowRoot.append(main);
  const resolver = document.createElement('partial-panel-resolver'), panel = document.createElement('ha-panel-lovelace');
  main.shadowRoot.append(resolver); resolver.append(panel);
  const root = document.createElement('hui-root');
  root.panel = {url_path:'marao-dashboard'};
  root.hass = hass;
  root.lovelace = {config,rawConfig:config,current_view:0,editMode:false,setEditMode(value){this.editMode=value;}};
  const controllers = new Set();
  root.addController = controller => controllers.add(controller);
  root.removeController = controller => controllers.delete(controller);
  panel.shadowRoot.append(root);
  const header = document.createElement('header');
  header.className = 'header';
  for (const route of routes) {
    const tab = document.createElement('a'); tab.href = route.path; tab.textContent = route.label;
    tab.addEventListener('click', event => {
      event.preventDefault(); history.pushState(null, '', route.path); window.dispatchEvent(new Event('location-changed'));
    });
    header.append(tab);
  }
  root.shadowRoot.append(header);
  const view = document.createElement('div'), content = document.createElement('hui-view');
  view.id='view'; content.index=0; view.append(content); root.shadowRoot.append(view);
  function mountCard(cardConfig) {
    const tag = cardConfig.type.slice(7);
    customElements.whenDefined(tag).then(() => {
      const card = document.createElement(tag);
      card.setConfig(cardConfig);
      card.hass = hass;
      content.append(card);
    });
  }
  cards.forEach(mountCard);
  window.addEventListener('location-changed', () => {
    if (location.pathname !== '/marao-dashboard/studio') return;
    root.lovelace.current_view = content.index = 1;
    for (const controller of controllers) controller.hostUpdated();
    mountCard(timeline);
  });
}

async function check(browser, dist, broken, blockEntry = false) {
  const context = await browser.newContext({viewport:{width:393,height:852}, isMobile:true, hasTouch:true});
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const scripts = [], errors = [];
  let probes = 0, reloads = 0;
  page.on('pageerror', error => errors.push(error.message));
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body>' +
    '<script>(' + mountDashboard.toString() + ')()</script><script type="module" src="' + entry + '"></script></body>';
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/marao-dashboard/home') {
      if (url.searchParams.has('marao_cache_bust')) reloads++;
      return route.fulfill({contentType:'text/html',body:html});
    }
    if (url.pathname === '/manifest.json') {
      probes++;
      return route.fulfill({contentType:'application/manifest+json',body:'{}'});
    }
    if (!url.pathname.startsWith(folder)) return route.fulfill({status:404});
    const file = url.pathname.slice(folder.length);
    if (!file || file !== path.basename(file)) return route.abort();
    const probe = url.searchParams.has('marao_release') || file === 'MaraoFrontend.release.json';
    const module = file.endsWith('.js') && file !== 'MaraoFrontend.js';
    if (module) scripts.push(file.replace(/^[a-f0-9]{64}--/, ''));
    if (blockEntry && file === 'MaraoFrontend.js') return route.fulfill({status:503,body:'Fixture entry unavailable'});
    if (broken && (module || probe)) return route.fulfill({status:503,body:'Fixture dependency unavailable'});
    return route.fulfill({path:path.join(dist,file)});
  });
  try {
    await page.goto(address, {waitUntil:'domcontentloaded'});
    const tabs = page.locator('hui-root .header');
    if (blockEntry) {
      await tabs.getByRole('link',{name:'Studio'}).click();
      assert.equal(new URL(page.url()).pathname,'/marao-dashboard/studio');
      await tabs.getByRole('link',{name:'Home'}).waitFor();
      return;
    }
    const nav = page.locator('[data-marao-navigation-surface]');
    const home = nav.getByRole('button',{name:'Home',exact:true});
    const sensor = page.locator('marao-sensor-card');
    await home.waitFor();
    await tabs.waitFor({state:'hidden'});
    await nav.getByRole('button',{name:'Studio',exact:true}).waitFor();
    await page.locator('marao-light-card').getByText('Desk lamp',{exact:true}).waitFor();
    await sensor.getByText('Room reading',{exact:true}).waitFor();
    const reading = await sensor.locator('ha-card .state').first().textContent();
    assert.match(reading, /23\s*°C/, 'The visible sensor state comes from hass');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() =>
      requestAnimationFrame(() => requestIdleCallback(resolve,{timeout:500})))));
    assert.deepEqual(scripts, [], 'Ordinary views requested optional JavaScript');
    const requestEditor = () => page.evaluate(async () => {
      const cardClass = customElements.get('marao-light-card');
      try { return (await cardClass.getConfigElement()).localName; }
      catch { return 'editor-load-failed'; }
    });
    if (broken) {
      assert.equal(await requestEditor(), 'editor-load-failed');
      await home.waitFor();
      await sensor.getByText('Room reading',{exact:true}).waitFor();
      const reset = page.locator('[data-marao-page-refresh] .frontend-refresh');
      await page.evaluate(() => { window.isDirtyState=true; });
      await reset.click();
      await nav.getByText('Save or discard changes before refreshing.',{exact:true}).waitFor();
      assert.equal(probes,0);
      const previousDocument = await page.evaluate(() => { window.isDirtyState=false; return performance.timeOrigin; });
      await reset.click();
      await page.waitForFunction(time => performance.timeOrigin !== time, previousDocument);
      await home.waitFor();
      await sensor.getByText('Room reading',{exact:true}).waitFor();
      assert.equal(probes,1);
      assert.equal(reloads,1);
    } else {
      assert.equal(await requestEditor(), 'marao-native-card-editor');
    }
    assert.ok(scripts.includes('MaraoNativeCardEditor.js'), 'The editor request must exercise its installed module');
    assert.ok(scripts.every(script => ['MaraoNativeCardEditor.js','MaraoAssetURL.js'].includes(script)),
      'Opening the editor fetched unrelated JavaScript: ' + scripts.join(', '));
    scripts.length = 0;
    const requested = page.waitForResponse(response => new URL(response.url()).pathname.endsWith('--MaraoRuntime.js'));
    await nav.getByRole('button',{name:'Studio',exact:true}).click();
    assert.equal((await requested).status(), broken ? 503 : 200);
    if (broken) await page.locator('marao-state-timeline-card').getByRole('button',{name:'Retry'}).waitFor();
    else await page.locator('marao-state-timeline-card ha-card').getByText('Desk history',{exact:true}).waitFor();
    await tabs.waitFor({state:'hidden'});
    await home.waitFor();
    await sensor.getByText('Room reading',{exact:true}).waitFor();
    assert.ok(!scripts.some(name => /Editor|FloorPlan|Schedule|Frigate|MediaApps/.test(name)),
      'Opening the timeline fetched unrelated JavaScript: ' + scripts.join(', '));
    assert.deepEqual(errors,[]);
  } catch (error) {
    throw new Error(`Packaged HACS core (${broken ? 'failed dependencies' : 'on demand'}). ` +
      `Secondary scripts: ${JSON.stringify(scripts)}. Page errors: ${JSON.stringify(errors)}. ${error.message}`, {cause:error});
  } finally { await context.close(); }
}

async function run(candidate) {
  let temporary, browser;
  try {
    if (!candidate) {
      temporary = await fs.mkdtemp(path.join(os.tmpdir(),'marao-core-browser-'));
      await buildFrontend(temporary);
      candidate = path.join(temporary,'dist');
    }
    browser = await chromium.launch();
    await check(browser, candidate, false, true);
    await check(browser, candidate, true);
    await check(browser, candidate, false);
    console.log('Native tabs remained usable with the entry blocked. Packaged Marao navigation survived a failed optional renderer, and the timeline loaded only when mounted.');
  } finally {
    await browser?.close();
    if (temporary) await fs.rm(temporary, {recursive:true,force:true});
  }
}
if (require.main === module) run(process.argv[2]).catch(error => {console.error(error);process.exitCode=1;});
