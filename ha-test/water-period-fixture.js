// Seed only the synthetic water counters on the disposable Marao dashboard.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const client = require('./client');
const {manifest} = require('./cases');

const meter = 'sensor.marao_dashboard_test_water_meter';
const counter = 'input_number.marao_dashboard_test_water_counter';
const fixtureMeters = [[meter, 'm³', 1], ['sensor.marao_dashboard_test_water_kitchen', 'L', 250],
  ['sensor.marao_dashboard_test_water_garden', 'm³', .75]];
const hour = 3600000;
const fiveMinutes = hour / 12;
const statisticIds = fixtureMeters.map(([id]) => id);
const examples = manifest.editablePageCases.filter(card => card.entity_id === meter);
const round = value => Number(value.toFixed(6));
const same = (left, right) => assert.deepEqual(left, right, 'Disposable source changed during fixture preparation');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function compiledBaseline(connection, states, start) {
  const deadline = Date.now() + 8 * 60000;
  const request = {type:'recorder/statistics_during_period',statistic_ids:statisticIds,
    start_time:new Date(start).toISOString(),period:'5minute',types:['state','sum']};
  do {
    const records = await connection.call(request);
    const latest = statisticIds.map(id => records[id]?.at(-1));
    if (latest.every((row,index) => Number.isFinite(row?.sum) && row.state === Number(states[statisticIds[index]].state))) {
      return latest;
    }
    await delay(5000);
  } while (Date.now() < deadline);
  throw new Error('Recorder did not compile the live water fixture states within eight minutes.');
}

async function installExamples(connection, server, states, user, backup) {
  const request = {type:'lovelace/config',url_path:'marao-dashboard',force:true};
  const before = await connection.call(request);
  if (!before.strategy && !before.marao) return; // The generated dashboard takes its examples from ha:sync.
  backup('dashboard',before);
  if (before.strategy) {
    const {NativeSession} = await import('../frontend_src/native-session.js');
    const session = new NativeSession({config:server,states,user,callWS:message => connection.call(message)},'marao-dashboard');
    const baseline = await session.read('initial');
    const source = JSON.parse(baseline.config);
    for (const route of ['energy','card-test']) {
      const page = source.pages.find(item => item.path === route);
      assert.ok(Array.isArray(page?.sections), 'Expected the existing Energy and Cases sections');
      const existing = page.sections.flatMap(section => section.entities || []);
      const added = examples.filter(card => !existing.some(item => item.id === card.id));
      if (added.length) page.sections.push({columns:2,entities:added});
    }
    await session.save(JSON.stringify(source));
    return;
  }
  const next = structuredClone(before);
  for (const route of ['energy','card-test']) {
    const view = next.views.find(item => item.path === route);
    assert.ok(view, 'Expected the existing Energy and Cases views');
    const containers = view.type === 'sections' ? view.sections : view.cards;
    assert.ok(Array.isArray(containers), 'Expected the existing view card containers');
    if (!containers.some(item => item.marao_example_id === 'water-period')) {
      containers.push({type:view.type === 'sections' ? 'grid' : 'vertical-stack', marao_example_id:'water-period',
        cards:examples.map(({template, ...card}) => ({type:'custom:marao-energy-card', ...card}))});
    }
  }
  same(await connection.call(request), before);
  if (JSON.stringify(next) !== JSON.stringify(before)) {
    await connection.call({type:'lovelace/config/save',url_path:'marao-dashboard',config:next});
    same(await connection.call(request),next);
  }
}

async function prepareWaterFixture() {
  const config = client.readConfig();
  client.assertDisposableHaTarget(config,{requireSsh:true});
  assert.ok(new URL(config.url).hostname === '192.168.0.28' && config.disposable === true,'Water fixture requires disposable 192.168.0.28');
  const connection = await client.connect(config);
  const api = (method, endpoint, data) => client.api(config, method, '/api/' + endpoint, data);
  try {
    const user = await connection.call({type:'auth/current_user'});
    assert.ok(user.is_admin,'Water fixture requires a disposable administrator');
    const server = await api('GET','config');
    const {periodRange,statisticsBuckets,energyTotal} = await import('../frontend_src/history-data.js');
    const zone = server.time_zone;
    const allStates = await connection.call({type:'get_states'});
    const states = Object.fromEntries(allStates.map(state => [state.entity_id,state]));
    const helperValue = Number(states[counter]?.state);
    const initial = Math.max(120, Number(states[meter]?.state) || 0, Number.isFinite(helperValue) ? helperValue : 0);
    for (const [id,unit] of fixtureMeters) {
      const attrs = states[id]?.attributes;
      assert.ok(!attrs || attrs.marao_fixture === 'water_period' && attrs.unit_of_measurement === unit,
        'Refusing to overwrite an existing sensor without the water fixture marker');
    }
    const final = round(initial + .10);
    const updatePeriod = Math.floor(Date.now() / fiveMinutes) * fiveMinutes;
    for (const value of [round(initial + .05), final]) {
      if (states[counter]) {
        await api('POST','services/input_number/set_value',{entity_id:counter,value});
      } else {
        for (const [id,unit,factor] of fixtureMeters) {
          await api('POST','states/' + id,{state:String(round(value * factor)),attributes:{
            friendly_name:examples[0].name, device_class:'water', state_class:'total_increasing', unit_of_measurement:unit,
            marao_fixture:'water_period',
          }});
        }
      }
    }
    for (const [id,unit,factor] of fixtureMeters) {
      const current = await api('GET','states/' + id);
      assert.equal(current.attributes.device_class,'water');
      assert.equal(current.attributes.state_class,'total_increasing');
      assert.equal(current.attributes.unit_of_measurement,unit);
      assert.equal(current.attributes.marao_fixture,'water_period');
      assert.equal(Number(current.state),round(final * factor));
      states[id] = current;
    }
    await connection.call({type:'recorder/clear_statistics',statistic_ids:statisticIds}).catch(error => {
      if (!/\((unknown_command|not_found)\)/.test(error.message)) throw error;
    });

    // The WS import writes hourly rows only. Let Recorder establish its own short-term sum and
    // end the hourly backfill at that sum, retaining the synthetic consumption as differences.
    const baseline = await compiledBaseline(connection,states,updatePeriod);
    const now = Date.now();
    const monthStart = +periodRange(now, 0, 'month', zone).start;
    const first = Math.floor(monthStart / hour) * hour - hour, last = Math.floor(now / hour) * hour - hour;
    let importAvailable = true;
    for (const [index,[statistic_id,unit,factor]] of fixtureMeters.entries()) {
      const {state,sum} = baseline[index];
      const stats = [];
      for (let start = first; start <= last; start += hour) {
        const remaining = (last - start) / hour * .05 * factor;
        stats.push({start:new Date(start).toISOString(),state:round(state - remaining),sum:sum - remaining});
      }
      try {
        await connection.call({type:'recorder/import_statistics',metadata:{statistic_id,source:'recorder',name:null,has_sum:true,
          mean_type:0,unit_class:'volume',unit_of_measurement:unit},stats});
      } catch (error) {
        if (!error.message.includes('(unknown_command)')) throw new Error('Recorder statistics import: ' + error.message);
        importAvailable = false;
        break;
      }
    }

    const cache = path.join(__dirname,'.cache');
    fs.mkdirSync(cache,{recursive:true,mode:0o700});
    const directory = fs.mkdtempSync(path.join(cache,'water-period-'));
    const backup = (name,data) => fs.writeFileSync(path.join(directory,name + '.json'),JSON.stringify(data),{mode:0o600});
    const prefsRequest = {type:'energy/get_prefs'};
    const before = await connection.call(prefsRequest).catch(error => {
      if (error.message.includes('(not_found)')) return {};
      throw error;
    });
    const sources = before.energy_sources || [];
    backup('energy-prefs', before);
    const matches = sources.filter(item => item.type === 'water' && item.stat_energy_from === meter);
    assert.ok(matches.length <= 1,'Multiple water sources already reference the synthetic meter');
    if (!matches.length) {
      const rate = server.unit_system?.length === 'mi' ? 2 * .003785411784 : 2;
      const source = {type:'water',stat_energy_from:meter,stat_cost:null,entity_energy_price:null,number_energy_price:rate};
      const current = await connection.call(prefsRequest).catch(error => {
        if (error.message.includes('(not_found)')) return {};
        throw error;
      });
      same(current,before);
      const saved = await connection.call({type:'energy/save_prefs',energy_sources:[...sources, source]});
      same(saved.energy_sources.filter(item => item.stat_energy_from !== meter || item.type !== 'water'),sources);
      assert.equal(saved.energy_sources.filter(item => item.stat_energy_from === meter && item.type === 'water').length,1);
    }
    await installExamples(connection,server,states,user,backup);

    if (!importAvailable) {
      console.log('Water fixture and Energy source installed. Recorder import is unavailable, so current totals need accumulated history.');
      return;
    }
    for (const period of ['day','month']) {
      const range = periodRange(now,0,period,zone);
      const seeded = Math.max(0,last + hour - Math.max(+range.start,first + hour)) / hour * .05;
      const expected = fixtureMeters.map(([,unit,factor]) => round(seeded * factor / (unit === 'L' ? 1000 : 1)));
      const request = {type:'recorder/statistics_during_period',statistic_ids:statisticIds,start_time:range.start.toISOString(),
        end_time:range.end.toISOString(),period:period === 'day' ? 'hour' : 'day',units:{volume:'m³'},types:['change']};
      let verified = false;
      for (let attempt = 0; attempt < 8; attempt++) {
        const stats = await connection.call(request);
        verified = statisticIds.every((id,index) => {
          const observed = energyTotal(statisticsBuckets(stats[id],{range,period,timeZone:zone,now}).samples);
          // There is no positive hourly consumption to verify before the first full hour.
          return expected[index] === 0 ? observed === null || observed === 0
            : observed > 0 && Math.abs(observed - expected[index]) < 1e-6;
        });
        if (verified) break;
        await delay(1000); // Import acknowledgement precedes Recorder commit.
      }
      assert.ok(verified,`Recorder ${period} totals differ from the seeded consumption`);
      console.log(`Verified disposable ${period} Recorder totals (meter, kitchen, garden): ${expected.join(', ')} m³.`);
    }
  } finally { connection.close(); }
}

if (require.main === module) prepareWaterFixture().catch(error => {
  // Avoid printing assertion operands, server configuration, and preferences.
  console.error(error instanceof assert.AssertionError ? error.message.split('\n')[0] : error.message);
  process.exitCode = 1;
});
