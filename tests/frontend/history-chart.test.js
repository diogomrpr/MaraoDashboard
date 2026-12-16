import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { findNativeHost, DASHBOARD_THEME_CHANGED } from '../../custom_components/marao_dashboard/frontend/MaraoNativeContext.js';
import { color as chartColor } from 'chart.js/helpers';
import * as data from '../../frontend_src/history-data.js';
import { powerStateAt } from '../../frontend_src/power-history.js';
import { formatLocale, languageCode } from '../../custom_components/marao_dashboard/frontend/MaraoLocale.js';
const layoutSource=fs.readFileSync(new URL('../../custom_components/marao_dashboard/frontend/MaraoHistoryLayout.js',import.meta.url),'utf8');
const source=fs.readFileSync(new URL('../../frontend_src/history-chart.js',import.meta.url),'utf8');
function fixture(options={}){
  const registry=new Map(),instances=[],observers=[],visibilityObservers=[],frames=new Map(),animations=[];let frameId=0;
  let width=320,fail=false,attempts=0;
  class Element extends EventTarget{
    constructor(tag){super();this.tagName=tag;this.children=[];this.attributes={};this.style={};this.dataset={};this.ownerDocument=doc;this.hidden=false;}
    get firstChild(){return this.children[0];}
    append(...elements){for(const element of elements){this.children.push(element);element.parent=this;}}
    replaceChildren(...elements){for(const child of this.children)child.parent=null;this.children=[];this.append(...elements);}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(element=>element!==this);}
    setAttribute(name,value){this.attributes[name]=value;}
    getAttribute(name){return this.attributes[name]??null;}
    removeAttribute(name){delete this.attributes[name];}
    getBoundingClientRect(){return{left:0,width,height:250};}
    animate(keyframes, timing){const animation={keyframes,timing,cancel(){this.cancelled=true;}};animations.push(animation);return animation;}
    setPointerCapture(id){this.captured=id;}
    hasPointerCapture(id){return this.captured===id;}
    releasePointerCapture(){this.captured=undefined;}
  }
  const motion=new EventTarget(), view=new EventTarget();view.matchMedia=()=>motion;
  const doc={createElement:tag=>new Element(tag),defaultView:view};
  class FakeChart{
    static register(...modules){this.modules=modules;}
    static getChart(canvas){return registry.get(canvas);}
    constructor(canvas,config){attempts++;this.canvas=canvas;this.data=config.data;this.options=config.options;this.plugins=config.plugins;this.scales={x:{getValueForPixel:pixel=>pixel,getPixelForValue:value=>value}};this.chartArea={top:10,bottom:200};this.updates=0;this.destroys=0;registry.set(canvas,this);if(fail)throw Error('Canvas rejected');instances.push(this);this.paint();}
    getDatasetMeta(index){return {data:this.data.datasets[index].data.map(point=>({x:point.x,y:200-point.y,base:200,width:18}))};}
    paint(){this.plugins?.forEach(plugin=>plugin.afterDraw?.(this));}
    update(){this.updates++;this.paint();}
    destroy(){this.destroys++;registry.delete(this.canvas);}
  }
  class Observer{constructor(callback){this.callback=callback;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}}
  class VisibilityObserver{constructor(callback){this.callback=callback;visibilityObservers.push(this);}observe(){}disconnect(){this.disconnected=true;}}
  const context=vm.createContext({...data,findNativeHost,DASHBOARD_THEME_CHANGED,queueMicrotask,formatLocale,languageCode,Chart:FakeChart,LineController:'line',LineElement:'lineElement',PointElement:'point',BarController:'bar',BarElement:'barElement',LinearScale:'linear',Filler:'fill',
    chartColor,document:doc,ResizeObserver:Observer,IntersectionObserver:VisibilityObserver,AbortController,CustomEvent,
    requestAnimationFrame:callback=>{frames.set(++frameId,callback);return frameId;},cancelAnimationFrame:id=>frames.delete(id),
    getComputedStyle:element=>({color:chartColor(options.theme?.[/^var\((--[^)]+)\)$/.exec(element.style.color)?.[1]]||element.style.color||options.theme?.['--primary-text-color']||'#233044').rgbString(),fontSize:'16px',getPropertyValue:key=>options.theme?.[key]||''})});
  context.powerStateAt=powerStateAt;
  vm.runInContext(layoutSource.replace(/^import .*;\n/gm,'').replaceAll('export ', '') + '\n' + source.replace(/^import .*;\n/gm,'').replaceAll('export function','function')+'\nglobalThis.create=createHistoryChart;',context);
  const container=new Element('div'),end=Date.parse('2026-10-18T12:00:00Z');
  const samples=[{time:end-5*3600000,value:12.123456},{time:end-3600000,value:40.123456},{time:end-600000,value:null},{time:end,value:20.123456}];
  const renderer=context.create(container,{samples,end,hass:{locale:{language:'en'},config:{time_zone:'Europe/Lisbon'}},format:value=>value.toFixed(6),stateClass:'measurement',...options});
  const elements=(tag,root=container)=>root.children.flatMap(element=>[...(element.tagName===tag?[element]:[]),...elements(tag,element)]);
  const findClass=name=>{const walk=root=>root.className===name?root:root.children.map(walk).find(Boolean);return walk(container);};
  const click=element=>element.dispatchEvent(new Event('click'));
  return{renderer,container,instances,observers,visibilityObservers,registry,elements,findClass,click,samples,end,motion,animations,Chart:FakeChart,flushFrames(){const pending=[...frames.values()];frames.clear();pending.forEach(callback=>callback());},get attempts(){return attempts;},setWidth(value){width=value;},setFail(value){fail=value;}};
}

test('background chart updates avoid ancestor geometry measurements while navigation retains scroll',()=>{
  const f=fixture();let measurements=0;
  Object.defineProperty(f.container,'scrollHeight',{get(){measurements++;return 1500;}});
  f.container.clientHeight=800;f.container.scrollTop=180;
  f.renderer.update({samples:f.samples});assert.equal(measurements,0);
  f.click(f.elements('button').find(button=>button.textContent==='Previous reading'));
  assert.ok(measurements>0);const afterNavigation=measurements;
  f.renderer.update({samples:f.samples});
  assert.equal(measurements,afterNavigation);assert.equal(f.container.scrollTop,180);
  f.renderer.destroy();
});

test('off-screen chart drawing waits until visible and uses the latest readings',()=>{
  const f=fixture(),chart=f.instances[0],observer=f.visibilityObservers[0];
  observer.callback([{isIntersecting:false}]);
  const updates=chart.updates;
  f.renderer.update({samples:f.samples.map(sample=>({...sample,value:99}))});
  f.observers[0].callback();assert.equal(chart.updates,updates);
  observer.callback([{isIntersecting:true}]);
  assert.equal(chart.updates,updates+1);assert.ok(chart.data.datasets[0].data.every(point=>point.y===99));
  f.renderer.destroy();assert.equal(observer.disconnected,true);
  observer.callback([{isIntersecting:true}]);assert.equal(chart.updates,updates+1);
});

test('detail registers only required modules, uses click-only numeric axes, retains canvas and selects full precision original readings',()=>{
  const f=fixture(),chart=f.instances[0],canvas=f.elements('canvas')[0],readout=f.findClass('history-reading');
  assert.deepEqual(f.Chart.modules,['line','lineElement','point','bar','barElement','linear','fill']);
  assert.deepEqual([...chart.options.events],['click']);assert.equal(chart.options.animation,false);assert.equal(chart.options.scales.x.type,'linear');
  assert.equal(readout.children[0].textContent,'20.123456');assert.equal(f.elements('button').find(b=>b.textContent==='Next reading').disabled,true);
  chart.options.onClick({x:f.samples[0].time+1});
  assert.equal(readout.children[0].textContent,'12.123456');assert.match(readout.children[1].textContent,/08:00:00/);
  assert.equal(f.elements('button').find(b=>b.textContent==='Previous reading').disabled,true);
  f.click(f.elements('button').find(b=>b.textContent==='Next reading'));
  assert.equal(readout.children[0].textContent,'40.123456');
  f.renderer.update({samples:[...f.samples,{time:f.end+1,value:99.123456}],format:value=>value.toFixed(2)});
  assert.equal(f.instances.length,1);assert.equal(f.elements('canvas')[0],canvas);assert.equal(readout.children[0].textContent,'40.12');
  assert.equal(chart.data.datasets[0].spanGaps,false);assert.equal(chart.data.datasets[0].tension,0);
  f.renderer.destroy();assert.equal(f.registry.size,0);assert.equal(chart.destroys,1);assert.equal(f.observers[0].disconnected,true);assert.equal(f.container.children.length,0);
});

test('scrubbing only previews exact samples, cancellation restores selection, and release commits once', () => {
  const reports = [], samples = Array.from({length: 1000}, (_, time) => ({time, value: time + .1234}));
  const f = fixture({samples, windows:false, range:{start:0, end:1000}, onSelect:time => reports.push(time)});
  const canvas = f.elements('canvas')[0], chart = f.instances[0], readout = f.findClass('history-reading').firstChild;
  const pointer = (type, x, y = 50, id = 1) => canvas.dispatchEvent(Object.assign(new Event(type), {
    pointerId:id, isPrimary:id === 1, button:0, clientX:x, clientY:y,
  }));
  let haptics = 0;
  f.container.addEventListener('haptic', () => haptics++);
  const before = chart.updates, initial = readout.textContent;
  assert.equal(Number(canvas.dataset.historyRenderedPoints) < samples.length, true);
  pointer('pointerdown', 10); pointer('pointermove', 19);
  assert.equal(readout.textContent, initial); assert.equal(canvas.captured, undefined);
  pointer('pointermove', 20); pointer('pointermove', 127);
  assert.equal(canvas.captured, 1); assert.equal(readout.textContent, '127.123400');
  assert.deepEqual(reports, [999]); assert.equal(haptics, 0); assert.equal(chart.updates, before);
  pointer('pointerdown', 160, 50, 2);
  assert.equal(readout.textContent, initial); assert.equal(canvas.captured, undefined);
  pointer('pointerup', 127); chart.options.onClick({x:127}); assert.deepEqual(reports, [999]);
  pointer('pointerdown', 20); pointer('pointermove', 21, 63); pointer('pointerup', 21, 63);
  chart.options.onClick({x:21}); assert.equal(readout.textContent, initial); assert.equal(haptics, 0);
  pointer('pointerdown', 20); pointer('pointermove', 62); pointer('pointercancel', 62);
  assert.equal(readout.textContent, initial); assert.deepEqual(reports, [999]);
  assert.equal(f.animations.length,0,'A native scroll or cancelled scrub never cues a selection');
  pointer('pointerdown', 20); pointer('pointermove', 127); pointer('pointerup', 128);
  chart.options.onClick({x:128});
  assert.equal(readout.textContent, '128.123400'); assert.deepEqual(reports, [999,128]); assert.equal(haptics, 1);
  const mark=f.findClass('history-mark');
  assert.equal(mark.dataset.shape,'point');assert.equal(mark.style.left,'123px');
  assert.equal(parseFloat(mark.style.top),200-128.1234-5);assert.equal(mark.style.width,'10px');
  assert.equal(f.animations.length,1);assert.equal(f.animations[0].timing.duration,280);
  f.renderer.update({samples});assert.equal(f.animations.length,1,'Passive redraw preserves the mark without a second effect');
  pointer('pointerdown', 80); pointer('pointerup', 81); chart.options.onClick({x:81});
  assert.deepEqual(reports, [999,128,81]); assert.equal(haptics, 2);
  assert.equal(f.animations[0].cancelled,true);assert.equal(f.animations.length,2);
  f.motion.matches=true;f.motion.dispatchEvent(new Event('change'));assert.equal(f.animations[1].cancelled,true);
  f.click(f.elements('button').find(button=>button.textContent==='Previous reading'));
  assert.equal(mark.style.left,'75px');assert.equal(readout.textContent,'80.123400');assert.equal(f.animations.length,2);
  f.renderer.destroy();
});

test('HA sample corrections during a drag refresh the preview without committing a replacement selection', () => {
  const reports = [], samples = [10,50,90].map(time => ({time,value:time}));
  const f = fixture({samples, windows:false, range:{start:0,end:100},onSelect:time=>reports.push(time)});
  const canvas = f.elements('canvas')[0], readout = f.findClass('history-reading').firstChild;
  const pointer = (type, x) => canvas.dispatchEvent(Object.assign(new Event(type), {
    pointerId:1, isPrimary:true, button:0, clientX:x, clientY:10,
  }));
  pointer('pointerdown',10); pointer('pointermove',50);
  f.renderer.update({samples:[samples[0], {time:50,value:55}, {time:80,value:80}]});
  assert.equal(readout.textContent,'55.000000'); assert.deepEqual(reports,[90]);
  pointer('pointerup',50);
  assert.deepEqual(reports,[90,50]); assert.equal(readout.textContent,'55.000000');
  f.renderer.destroy();
});

test('windows are read-only derived views, endpoint controls skip gaps and measurement summaries use all samples',()=>{
  const f=fixture(),chart=f.instances[0],first=f.samples[0];
  chart.options.onClick({x:first.time});f.click(f.elements('button').find(button=>button.textContent==='1h'));
  assert.equal(f.findClass('history-reading').children[0].textContent,'20.123456','Selection outside the new window reconciles to a valid reading');
  assert.equal(chart.data.datasets[0].data.length,3);assert.equal(f.samples.length,4);
  const summaries=f.elements('dd').map(element=>element.textContent);
  assert.deepEqual(summaries,['20.123456','40.123456','30.123456']);
  f.renderer.update({stateClass:'total_increasing'});assert.equal(f.elements('dl')[0].children[2].hidden,true);
  assert.equal(f.elements('button').find(button=>button.textContent==='Next reading').disabled,true);f.renderer.destroy();
});

test('unmeasurable mount waits for ResizeObserver; resize reuses one instance and destroy blocks later callbacks',()=>{
  const f=fixture();f.renderer.destroy();
  const g=fixture({loading:true});g.setWidth(0);g.renderer.update({loading:false});assert.equal(g.instances.length,0);
  g.setWidth(320);g.observers[0].callback();assert.equal(g.instances.length,1);
  g.observers[0].callback();assert.equal(g.instances.length,1);g.renderer.destroy();g.observers[0].callback();assert.equal(g.instances.length,1);
});

test('drawing errors retain readable values and require explicit retry instead of observer/update request loops',()=>{
  let requests=0;const f=fixture({loading:true,onRetry:()=>requests++});f.setFail(true);f.renderer.update({loading:false});
  assert.equal(f.attempts,1);assert.equal(f.registry.size,0);assert.equal(f.findClass('history-reading').children[0].textContent,'20.123456');
  assert.ok(f.elements('p').some(element=>/Could not draw history/.test(element.textContent)));
  f.observers[0].callback();f.renderer.update({stateClass:'measurement'});assert.equal(f.attempts,1);
  f.setFail(false);f.click(f.elements('button').find(button=>button.textContent==='Retry'));assert.equal(f.attempts,2);assert.equal(f.registry.size,1);assert.equal(requests,0,'Drawing retry must reuse raw history');f.renderer.destroy();
});

test('unavailable sources clear stale readouts and plots, hide summaries and disable controls without an error or retry',()=>{
  const f=fixture();f.renderer.update({unavailable:'Safe source unavailable',error:'Old recorder error'});
  assert.equal(f.findClass('history-reading').children[0].textContent,'—');assert.equal(f.findClass('history-reading').children[1].textContent,'');
  assert.equal(f.findClass('history-plot').hidden,false);assert.equal(f.elements('canvas')[0].hidden,true);assert.equal(f.registry.size,0);
  assert.equal(f.elements('dd').every(element=>element.textContent==='—'),true);
  assert.equal(f.elements('button').filter(button=>button.textContent!=='Retry').every(button=>button.disabled),true);
  assert.equal(f.elements('button').find(button=>button.textContent==='Retry').hidden,true);
  assert.ok(f.elements('p').some(element=>element.textContent==='Safe source unavailable'&&element.attributes.role==='status'));
  f.renderer.update({unavailable:false,error:''});assert.equal(f.registry.size,1);f.renderer.destroy();
});

test('unread offline days stay blank after resize while neighboring power readings keep their original dates', () => {
  const saved = Date.parse('2026-11-24T22:45:00Z');
  const missing = Date.parse('2026-11-25T00:00:00Z');
  const range = {start: saved - 3600000, end: missing + 86400000};
  const f = fixture({power: true, windows: false, range, extendLastState: false,
    samples: [{time: saved, value: 52}, {time: missing, value: null}], offlineCoverage: 'Part of this period is unavailable offline.'});
  assert.deepEqual(Array.from(f.instances[0].data.datasets[0].data, p => [p.x, p.y]), [[saved, 52], [missing, null]]);
  assert.equal(f.findClass('history-reading').children[1].dateTime, '2026-11-24T22:45:00.000Z');
  assert.ok(f.elements('p').some(p => !p.hidden && p.textContent === 'Part of this period is unavailable offline.'));
  f.renderer.update({samples: [{time: missing, value: null}], offlineCoverage: 'This period is unavailable offline.'});
  f.observers[0].callback();
  assert.equal(f.registry.size, 0);
  assert.ok(f.elements('p').some(p => !p.hidden && p.attributes.role === 'status' && p.textContent === 'This period is unavailable offline.'));
  assert.equal(f.elements('button').find(b => b.textContent === 'Retry').hidden, true);
  f.renderer.destroy();
});

test('Portuguese controls and HA timestamps remain DOM text; energy range hides independent windows and never adds climate units',()=>{
  const end=Date.parse('2026-10-18T12:00:00Z');const f=fixture({hass:{locale:{language:'pt'},config:{time_zone:'Asia/Kolkata'}},localize:key=>key,windows:false,range:{start:end-86400000,end},stateClass:'total',format:value=>value.toFixed(1)});
  assert.equal(f.elements('button').some(button=>button.textContent==='Leitura anterior'),true);assert.equal(f.findClass('history-actions').hidden,true);
  assert.equal(f.findClass('history-reading').children[0].textContent,'20.1');assert.match(f.findClass('history-reading').children[1].textContent,/17:30:00/);
  assert.equal(f.elements('dl')[0].children[2].hidden,true);f.renderer.destroy();
});

test('energy bars preserve interval gaps and zero, start at zero and expose exact day selection without sample summaries',()=>{
  const start=Date.parse('2026-10-01T00:00:00Z'),day=86400000;
  const samples=[2.125,0,null,3.75].map((value,index)=>({time:start+index*day,end:start+(index+1)*day,value}));
  const f=fixture({bars:true,interval:'day',windows:false,range:{start,end:start+4*day},samples,unit:'kWh',format:value=>`${value.toFixed(3)} kWh`,summaryLabel:'5.875 kWh · ≈ 1.47 EUR',coverageLimited:true});
  const chart=f.instances[0],readout=f.findClass('history-total');
  const visibleSections=()=>f.findClass('marao-history-chart').children.filter(element=>!element.hidden);
  const overviewSections=visibleSections();
  assert.equal(readout.children[0].textContent,'Total');
  assert.equal(readout.children[1].textContent,'5.875 kWh · ≈ 1.47 EUR');
  assert.equal(chart.data.datasets.length,1);assert.equal(chart.data.datasets[0].type,'bar');
  assert.deepEqual([...chart.data.datasets[0].data].map(point=>point.y),[2.125,0,null,3.75]);
  assert.equal(chart.data.datasets[0].data[0].x,start+day/2);assert.equal(chart.options.scales.y.beginAtZero,true);
  assert.equal(chart.options.scales.y.ticks.callback(30),'30');assert.equal(chart.options.scales.y.ticks.precision,0);
  assert.equal(f.elements('p').some(element=>!element.hidden&&/Incomplete history|Recorded coverage may be limited/.test(element.textContent)),false);
  assert.equal(f.findClass('history-unit').textContent,'kWh');assert.equal(f.findClass('history-unit').hidden,false);
  assert.deepEqual(f.findClass('history-actions history-selection').children.map(element=>element.attributes['aria-label']||element.textContent),['Full month','Previous day','Day','Next day']);
  assert.equal(readout.hidden,false);assert.equal(f.findClass('history-reset').disabled,true);
  assert.ok(chart.data.datasets[0].borderWidth.every(width=>width===0));
  f.click(f.elements('button').find(button=>button.attributes['aria-label']==='Previous day'));
  assert.equal(readout.hidden,false);
  assert.equal(f.elements('dl')[0].hidden,true);assert.equal(f.findClass('history-actions').hidden,true);
  assert.equal(f.findClass('history-reading').hidden,true,'Selection must not add a separate reading row');
  assert.deepEqual(visibleSections(),overviewSections,'Selection retains the same visible sections above the chart');
  assert.equal(readout.children[1].textContent,'3.750 kWh');assert.match(readout.children[0].textContent,/Oct 4/);assert.doesNotMatch(readout.children[0].textContent,/:/);
  f.click(f.elements('button').find(button=>button.attributes['aria-label']==='Previous day'));
  assert.equal(readout.children[1].textContent,'—');assert.match(readout.children[1].attributes['aria-label'],/No readings for this interval/);
  f.click(f.elements('button').find(button=>button.attributes['aria-label']==='Previous day'));
  assert.equal(readout.children[1].textContent,'0.000 kWh','A recorded zero must remain selectable');
  chart.options.onClick({x:start+day/2});assert.equal(readout.children[1].textContent,'2.125 kWh');
  assert.equal(f.elements('button').find(button=>button.attributes['aria-label']==='Previous day').disabled,true);
  chart.options.onClick({x:start+2.5*day});assert.equal(readout.children[1].textContent,'—','Click selection retains a missing interval rather than snapping to a different day');
  f.click(f.findClass('history-reset'));
  assert.equal(readout.children[0].textContent,'Total');
  assert.equal(readout.children[1].textContent,'5.875 kWh · ≈ 1.47 EUR');
  assert.deepEqual(visibleSections(),overviewSections,'Reset does not add or remove a readout row');
  assert.equal(readout.hidden,false);assert.ok(chart.data.datasets[0].borderWidth.every(width=>width===0));
  f.click(f.elements('button').find(button=>button.attributes['aria-label']==='Next day'));
  assert.equal(readout.children[1].textContent,'2.125 kWh');
  f.renderer.destroy();assert.equal(f.registry.size,0);
});

test('energy selection follows drawn bar geometry and keeps distinct zero and missing markers',()=>{
  const samples=[12,0,null,-3].map((value,index)=>({time:index*100,end:(index+1)*100,value}));
  const f=fixture({bars:true,interval:'day',windows:false,range:{start:0,end:400},samples});
  const mark=f.findClass('history-mark'),readout=f.findClass('history-total').children[1];
  const next=f.elements('button').find(button=>button.getAttribute('aria-label')==='Next day');
  assert.equal(mark.hidden,true);
  f.click(next);
  assert.equal(mark.dataset.shape,'bar');assert.equal(mark.hidden,false);
  assert.deepEqual(mark.style,{left:'41px',top:'188px',width:'18px',height:'12px'});
  f.click(next);
  assert.equal(mark.dataset.shape,'zero');assert.equal(mark.style.width,'18px');assert.equal(mark.style.top,'199px');
  assert.equal(readout.textContent,'0.000000');assert.equal(f.animations.length,2);
  f.instances[0].options.onClick({x:250});
  assert.equal(mark.dataset.shape,'gap');assert.deepEqual(mark.style,{left:'249px',top:'200px',width:'2px',height:'7px'});
  assert.equal(readout.textContent,'—');assert.match(readout.getAttribute('aria-label'),/No readings/);
  f.renderer.update({samples:samples.map(sample=>({...sample,value:null}))});
  assert.equal(f.elements('canvas')[0].hidden,false);assert.equal(mark.hidden,false);
  assert.equal(f.findClass('history-status').hidden,false);assert.equal(f.animations.length,3);
  f.click(f.findClass('history-reset'));assert.equal(mark.hidden,true);assert.equal(f.animations[2].cancelled,true);
  f.renderer.destroy();
});

test('monthly selection and reset keep the bar focus and contributor breakdown in the same period',()=>{
  const start=Date.parse('2026-10-01T00:00:00Z'),day=86400000;
  const samples=[2,5,null].map((value,index)=>({time:start+index*day,end:start+(index+1)*day,value}));
  const selected=[];
  const f=fixture({bars:true,interval:'day',windows:false,range:{start,end:start+3*day},samples,
    breakdownForSample:sample=>{selected.push(sample?.time);return {items:[{name:'Kitchen',energyLabel:sample?`${sample.value??'—'} kWh`:'7 kWh',value:sample?sample.value:7}]};}});
  const chart=f.instances[0],reset=f.findClass('history-reset');
  const panel=f.findClass('history-breakdown'),replace=panel.replaceChildren.bind(panel);
  panel.replaceChildren=(...children)=>{
    assert.ok(children.length,'Selection and HA refreshes must not temporarily empty the live breakdown');
    replace(...children);
  };
  for(const button of f.elements('button').filter(button=>/^(Previous|Next) day$/.test(button.attributes['aria-label']))){
    const icon=button.innerHTML;
    Object.defineProperty(button,'innerHTML',{get:()=>icon,set:()=>assert.fail('Navigation must retain focused arrow contents to preserve Safari popup scroll')});
  }
  assert.equal(selected.at(-1),undefined);assert.ok(f.elements('span').some(element=>element.textContent==='7 kWh'));
  chart.options.onClick({x:start+day/2});assert.equal(selected.at(-1),start);
  assert.ok(f.elements('span').some(element=>element.textContent==='2 kWh'));assert.ok(f.findClass('history-donut'));
  f.click(f.elements('button').find(button=>button.attributes['aria-label']==='Next day'));
  assert.equal(selected.at(-1),start+day);assert.ok(f.elements('span').some(element=>element.textContent==='5 kWh'));
  f.renderer.update({samples:[...samples]});assert.equal(selected.at(-1),start+day,'Normal HA updates retain selected day');
  f.click(f.elements('button').find(button=>button.attributes['aria-label']==='Next day'));
  assert.equal(selected.at(-1),start+2*day);assert.equal(f.findClass('history-donut').style.background,undefined,'Missing day keeps a neutral placeholder without monthly totals');
  f.click(reset);assert.equal(selected.at(-1),undefined);assert.ok(f.elements('span').some(element=>element.textContent==='7 kWh'));
  assert.equal(f.findClass('history-reading').hidden,true);assert.ok(chart.data.datasets[0].borderWidth.every(width=>width===0));
  chart.options.onClick({x:start+day/2});
  f.renderer.update({range:{start:start+3*day,end:start+6*day},samples:samples.map(sample=>({...sample,time:sample.time+3*day,end:sample.end+3*day}))});
  assert.equal(selected.at(-1),undefined,'Changing months returns to monthly overview');
  f.renderer.destroy();
});

test('hourly bar selection identifies repeated local hours with their UTC offsets and localizes controls',()=>{
  const start=Date.parse('2026-10-25T00:00:00Z'),hour=3600000;
  const f=fixture({bars:true,interval:'hour',windows:false,range:{start,end:start+2*hour},samples:[{time:start,end:start+hour,value:1},{time:start+hour,end:start+2*hour,value:2}],
    hass:{locale:{language:'pt'},config:{time_zone:'Europe/Lisbon'}}});
  const readout=f.findClass('history-reading');
  assert.match(readout.children[1].textContent,/01:00.*GMT/);
  assert.equal(f.findClass('history-selection-label').textContent,'Hora');assert.equal(f.findClass('history-selection-label').hidden,false);
  const lastTimestamp=readout.children[1].textContent;
  f.click(f.elements('button').find(button=>button.attributes['aria-label']==='Hora anterior'));
  assert.match(readout.children[1].textContent,/01:00.*GMT\+1/);assert.notEqual(readout.children[1].textContent,lastTimestamp);
  assert.match(readout.children[0].attributes['aria-label'],/^Hora selecionada/);
  assert.equal(f.elements('button').some(button=>button.attributes['aria-label']==='Hora seguinte'),true);f.renderer.destroy();
});

test('day navigation preserves scrolling across shadow roots, haptics and deferred WebView focus movement',()=>{
  const start=Date.parse('2026-10-01T00:00:00Z'),day=86400000;
  const f=fixture({bars:true,interval:'day',windows:false,range:{start,end:start+3*day},samples:[1,2,3].map((value,index)=>({time:start+index*day,end:start+(index+1)*day,value}))});
  const page={scrollHeight:1500,clientHeight:800,scrollTop:0};
  const sheet={scrollHeight:1100,clientHeight:675,scrollTop:180,parentElement:page};
  f.container.getRootNode=()=>({host:{parentElement:sheet}});
  let haptics=0;
  f.container.addEventListener('haptic',()=>{haptics++;sheet.scrollTop=0;page.scrollTop=20;});
  const previous=f.elements('button').find(button=>button.attributes['aria-label']==='Previous day');
  f.click(previous);assert.equal(sheet.scrollTop,180);assert.equal(page.scrollTop,0);
  sheet.scrollTop=53;f.flushFrames();assert.equal(sheet.scrollTop,180,'Post-click focus movement must not reset the popup');
  sheet.scrollTop=220;f.click(previous);f.flushFrames();assert.equal(sheet.scrollTop,220,'A later action uses the user’s new scroll position');
  f.renderer.update({breakdownForSample:()=>{sheet.scrollTop=0;return {items:[{name:'Kitchen',value:1}]};}});
  assert.equal(sheet.scrollTop,220,'A HA refresh preserves scrolling even if rebuilding its content clamps the scroller');
  f.click(f.findClass('history-reset'));assert.equal(sheet.scrollTop,220);f.flushFrames();assert.equal(sheet.scrollTop,220);
  assert.equal(haptics,3,'Each interaction dispatches one haptic');
  f.click(previous);f.renderer.destroy();sheet.scrollTop=75;f.flushFrames();assert.equal(sheet.scrollTop,75,'Closing the chart cancels deferred scroll restoration');
});

test('breakdown shares compare configured values, preserve missing rows and show estimate notes as text',()=>{
  const breakdown={metric:'energy',unit:'kWh',total:100,format:value=>`${value} kWh`,note:'≈ Cost uses the current rate.',items:[
    {name:'Kitchen <meter>',energyLabel:'1 kWh',costLabel:'≈ 0.25 EUR',value:1},
    {name:'Heat pump',energyLabel:'3 kWh',costLabel:'0.90 EUR',value:3},
    {name:'Garage',energyLabel:'—',costLabel:'—',value:null,problem:'History unavailable'},
  ]};
  const f=fixture({breakdown});
  assert.equal(f.findClass('history-breakdown').hidden,false);
  assert.equal(f.elements('li').length,3);assert.equal(f.elements('strong').some(element=>element.textContent==='Kitchen <meter>'),true);
  assert.deepEqual(f.elements('span').map(element=>element.textContent).filter(value=>/^[\d.]+%$/.test(value)),['25%','75%']);
  assert.match(f.findClass('history-donut').style.background,/0% 25%.*25% 100%/);
  assert.equal(f.elements('ul')[0].attributes['aria-label'],'Share of configured items');
  assert.ok(f.elements('p').some(element=>element.textContent===breakdown.note));
  assert.ok(f.elements('span').some(element=>element.textContent==='History unavailable'));
  assert.ok(f.elements('span').some(element=>element.textContent==='≈ 0.25 EUR'&&element.attributes['aria-label']==='Cost: ≈ 0.25 EUR'));
  f.renderer.update({breakdown:{...breakdown,items:[...breakdown.items,{name:'Export',energyLabel:'−2 kWh',costLabel:'—',value:-2}]}});
  assert.equal(f.findClass('history-donut').style.background,undefined);assert.equal(f.elements('li').length,4);
  f.renderer.update({breakdown:{...breakdown,items:[{name:'Kitchen',energyLabel:'0 kWh',costLabel:'0 EUR',value:0}]}});
  assert.equal(f.findClass('history-donut').style.background,undefined);assert.equal(f.elements('li').length,1);
  f.renderer.update({breakdown:{items:[],note:'No configured energy price.'}});
  assert.equal(f.findClass('history-breakdown').hidden,false);assert.ok(f.elements('p').some(element=>element.textContent==='No configured energy price.'));
  f.renderer.update({unavailable:true});assert.equal(f.findClass('history-breakdown').hidden,false);f.renderer.destroy();
});

test('local chart assets use selective registration and ship both exact dependency notices',()=>{
  const build=fs.readFileSync(new URL('../../frontend_src/build-editor.cjs',import.meta.url),'utf8');
  assert.match(build,/MaraoHistoryChart/);assert.match(build,/MaraoHistoryData/);assert.match(build,/Chart\.js must remain in the on-demand/);
  assert.doesNotMatch(source,/chart\.js\/auto|https?:\/\/|globalThis\.Chart/);
  const pkg=JSON.parse(fs.readFileSync(new URL('../../package.json',import.meta.url),'utf8'));assert.equal(pkg.devDependencies['chart.js'],'4.5.1');
  for(const [dependency,notice] of [['chart.js','ChartJS.LICENSE.txt'],['@kurkle/color','KurkleColor.LICENSE.txt']]){
    assert.equal(fs.readFileSync(new URL(`../../custom_components/marao_dashboard/frontend/${notice}`,import.meta.url),'utf8'),fs.readFileSync(new URL(`../../node_modules/${dependency}/LICENSE.md`,import.meta.url),'utf8'));
  }
});

test('history traces replace invisible colors without changing readings or line and fill preferences',()=>{
  const theme={'--ha-card-background':'#fff','--primary-color':'#506F79','--primary-text-color':'#263338','--active-text-color':'#fff'};
  const f=fixture({theme,color:'var(--active-text-color)'}),chart=f.instances[0];
  try{
    assert.equal(chart.data.datasets[0].borderColor,chartColor('#506F79').rgbString());
    assert.equal(chart.data.datasets[1].backgroundColor,chartColor('#506F79').rgbString());
    assert.deepEqual(chart.data.datasets[0].data.map(point=>point.y),f.samples.map(sample=>sample.value));
    f.renderer.update({color:'rgba(255, 255, 255, 0)'});
    assert.equal(chart.data.datasets[0].borderColor,chartColor('#506F79').rgbString());
    f.renderer.update({color:'#AD4E6C',showLine:false,showFill:false});
    assert.equal(chart.data.datasets[0].borderColor,chartColor('#AD4E6C').rgbString());
    assert.equal(chart.data.datasets[0].borderWidth,0);assert.equal(chart.data.datasets[0].fill,false);
    Object.assign(theme,{'--ha-card-background':'#17282E','--primary-color':'#A6C2CB','--primary-text-color':'#F1F3EC'});
    f.renderer.update({color:'#000'});
    assert.equal(chart.data.datasets[0].borderColor,chartColor('#A6C2CB').rgbString());
    f.renderer.update({color:'#fff'});
    assert.equal(chart.data.datasets[0].borderColor,chartColor('#fff').rgbString(),'White remains valid on a dark sheet');
  }finally{f.renderer.destroy();}
});

test('all ten landscape colors stay shared across power lines, legends and energy donuts after a theme change',()=>{
  const light=['#506F79','#8E5B83','#39755B','#947023','#A15F43','#79776D','#317F7B','#5476A4','#AD4E6C','#77659F'];
  const dark=['#A6C2CB','#CCA2C4','#91C9AA','#E2CD91','#DDA582','#C1BCAF','#80C6C0','#9FBCE8','#E49FB4','#B9ACE0'];
  const tokens=colors=>Object.fromEntries(colors.map((color,index)=>[`--marao-chart-${index+1}`,color]));
  const theme={'--ha-card-background':'#fff','--primary-text-color':'#263338','--primary-color':light[0],...tokens(light)};
  const end=Date.parse('2026-10-18T12:00:00Z'),samples=[{time:end-1000,value:1},{time:end,value:2}];
  const f=fixture({theme,power:true,samples,range:{start:end-1000,end},series:light.map((_,index)=>({name:`Device ${index+1}`,samples})),
    breakdown:{items:light.map((_,index)=>({name:`Device ${index+1}`,value:1}))}});
  try{
    for(const [index,color] of light.entries()){
      assert.equal(f.instances[0].data.datasets[index+1].borderColor,chartColor(color).rgbString());
      assert.ok(f.elements('span').some(node=>node.style.background===chartColor(color).rgbString()));
      assert.ok(f.findClass('history-donut').style.background.includes(chartColor(color).rgbString()));
    }
    Object.assign(theme,{'--ha-card-background':'#17282E','--primary-text-color':'#F1F3EC','--primary-color':dark[0],...tokens(dark)});
    f.renderer.update({});
    for(const [index,color] of dark.entries()){
      assert.equal(f.instances[0].data.datasets[index+1].borderColor,chartColor(color).rgbString());
      assert.ok(f.elements('span').some(node=>node.style.background===chartColor(color).rgbString()));
      assert.ok(f.findClass('history-donut').style.background.includes(chartColor(color).rgbString()));
    }
  }finally{f.renderer.destroy();}
});

test('power comparisons share the plot without smoothing peaks and report selected device readings',()=>{
  const end=Date.parse('2026-10-18T12:00:00Z');
  const samples=[{time:end-3600000,value:100},{time:end-1800000,value:9000},{time:end,value:200}];
  const f=fixture({samples,range:{start:end-3600000,end},windows:false,power:true,unit:'W',stepped:true,
    axisFormat:value=>String(value),format:value=>`${value} W`,stateClass:undefined,
    series:[{id:'house',name:'House',samples},{id:'fridge',name:'Fridge',color:'#f00',samples:[{time:end-3600000,value:40},{time:end,value:80}]}]});
  try{
    const chart=f.instances[0];assert.equal(chart.data.datasets.length,3);assert.equal(chart.data.datasets[0].stepped,true);
    assert.equal(chart.data.datasets[0].data[1].y,9000);assert.equal(chart.data.datasets[2].borderColor,chartColor('#f00').rgbString());
    assert.equal(chart.options.scales.y.ticks.callback(500),'500');assert.equal(f.findClass('history-unit').hidden,false);
    chart.options.onClick({x:end-1800000});
    const rows=f.findClass('history-comparison').children;assert.equal(rows[1].children.at(-1).textContent,'40 W');
    f.renderer.update({selection:{time:end-1800000,values:{fridge:{value:65}}}});
    assert.equal(f.findClass('history-comparison').children[1].children.at(-1).textContent,'65 W');
    f.renderer.update({loading:true});assert.equal(f.findClass('history-plot').hidden,false,'Loading retains plot space');
    assert.equal(f.findClass('history-comparison').hidden,false,'Loading retains device rows');
  }finally{f.renderer.destroy();}
});

test('unavailable breakdown retains names but never stale consumption', () => {
  const f=fixture({breakdown:{items:[{name:'Kitchen',value:42,energyLabel:'42 kWh',costLabel:'10 EUR'}]}});
  f.renderer.update({unavailable:true});
  assert.equal(f.elements('li').length,1);
  assert.ok(f.elements('strong').some(item=>item.textContent==='Kitchen'));
  assert.equal(f.findClass('history-donut').style.background,undefined);
  assert.ok(!f.elements('span').some(item=>['42 kWh','10 EUR'].includes(item.textContent)));
  f.renderer.destroy();
});
