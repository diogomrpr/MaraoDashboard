import fs from 'node:fs';
import vm from 'node:vm';
import { color as chartColor } from 'chart.js/helpers';
import * as data from '../../frontend_src/history-data.js';
import { powerStateAt } from '../../frontend_src/power-history.js';
import { formatLocale, languageCode } from '../../custom_components/marao_dashboard/frontend/MaraoLocale.js';
const layoutSource=fs.readFileSync(new URL('../../custom_components/marao_dashboard/frontend/MaraoHistoryLayout.js',import.meta.url),'utf8');
const source=fs.readFileSync(new URL('../../frontend_src/history-chart.js',import.meta.url),'utf8');
export function historyChartFixture(options={}){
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
  const context=vm.createContext({...data,formatLocale,languageCode,Chart:FakeChart,LineController:'line',LineElement:'lineElement',PointElement:'point',BarController:'bar',BarElement:'barElement',LinearScale:'linear',Filler:'fill',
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
