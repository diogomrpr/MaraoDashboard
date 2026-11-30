import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import YAML from 'yaml';
const file=new URL('../../docs/examples/manual-heating/package.yaml',import.meta.url),config=YAML.parse(fs.readFileSync(file,'utf8'));
test('reference uses restored native memory, one serialized coordinator and one shared reconciliation automation',()=>{
 assert.equal(config.automation.length,1);assert.equal(config.script.marao_manual_heat.mode,'queued');
 assert.equal(Object.hasOwn(config.input_text.sample_zone_heat_memory,'initial'),false);assert.equal(Object.hasOwn(config.input_boolean.sample_zone_manual_request,'initial'),false);
 const logical=config.template[0].switch[0];assert.equal(logical.turn_off[0].action,'input_boolean.turn_off');
 assert.equal(logical.turn_off[1].data.command,'off');assert.equal(logical.turn_on[0].data.command,'on');
 const branches=config.script.marao_manual_heat.sequence.at(-1).choose;
 const start=branches.find(branch=>branch.conditions.includes("'start'"));
 assert.equal(start.sequence[0].action,'input_text.set_value');assert.equal(start.sequence[2].data.operation,'suspend');assert.equal(start.sequence[3].condition,'template');assert.equal(start.sequence[4].data.operation,'manual_on');
 const others=branches.filter(branch=>branch!==start);assert.ok(!JSON.stringify(others).includes('manual_on'));
 const recovery=branches.find(branch=>branch.conditions.includes("'recover'"));assert.equal(recovery.sequence[1].data.operation,'manual_off');assert.ok(recovery.sequence.filter(action=>action.condition==='template').length>=2);
});
test('the actual HA decision template covers persistence/recovery/partial/startup without a browser',()=>{
 const template=config.script.marao_manual_heat.sequence[1].variables.plan;
 const python=`import json,sys\nfrom jinja2 import StrictUndefined\nfrom jinja2.nativetypes import NativeEnvironment\np=json.load(sys.stdin)\ne=NativeEnvironment(undefined=StrictUndefined).from_string(p['template'])\nprint(json.dumps([str(e.render(**x)).strip() for x in p['cases']]))`;
 const baseline={command:'reconcile',memory_ok:true,memory:{phase:'manual',previous:'heat'},requested:true,temperature_valid:false,temperature_missing:true,permitted:true,mode:'off',all_off:false,available:true};
 const cases=[
  [{command:'on',requested:false,memory:{phase:'idle',previous:'off'}},'start'],
  [{command:'on'},'noop'],[{command:'on',available:false},'noop'],
  [{command:'on',requested:false,available:false,memory:{phase:'idle',previous:'off'}},'reject'],
  [{command:'on',requested:false,temperature_missing:false,memory:{phase:'idle',previous:'off'}},'reject'],
  [{command:'off',memory_ok:false},'stop'],[{requested:false,temperature_valid:true},'stop'],
  [{temperature_valid:true,temperature_missing:false},'recover'],
  [{command:'startup',temperature_valid:true,temperature_missing:false,all_off:false},'recover'],
  [{command:'startup',all_off:false},'noop'],[{command:'startup',all_off:true},'interrupt'],
  [{mode:'cool'},'cool_stop'],[{permitted:false},'stop'],[{memory_ok:false},'reject'],
  [{memory:{phase:'restoring',previous:'heat'},temperature_valid:true,all_off:false,available:false},'recover'],
  [{mode:'heat'},'resuspend'],[{requested:false,memory:{phase:'idle',previous:'off'},temperature_valid:true},'noop']
 ];
 const executable=process.env.MARAO_TEST_PYTHON||'python3';
 const result=JSON.parse(execFileSync(executable,['-c',python],{input:JSON.stringify({template,cases:cases.map(([patch])=>({...baseline,...patch}))}),encoding:'utf8'}));assert.deepEqual(result,cases.map(([,expected])=>expected));
});

 test('disposable example preserves controller feedback and HA YAML command strings',async()=>{
 const {default:demo}=await import('../../ha-test/manual-heating-example.cjs');
 const fixture=YAML.parse(demo.packageYAML(),{version:'1.1'}),script=fixture.script.marao_dashboard_test_manual_controller;
 assert.equal(fixture.climate[0].initial_state,'off');
 assert.deepEqual(script.fields.command.selector.select.options.slice(0,2),['on','off']);
 assert.equal(script.fields.zone.selector.text.multiline,false);
 assert.ok(fixture.template[0].switch[0].attributes.marao_manual_heat);
 assert.equal(fixture.template[0].switch[0].turn_on[0].action,'script.marao_dashboard_test_manual_controller');
 assert.deepEqual(script.variables.zones.marao_dashboard_test_manual.outputs,[demo.ids.a,demo.ids.b]);
 assert.equal(demo.cards()[2].variables.manual_heat_entity,fixture.template[0].switch[0].default_entity_id);
 });
