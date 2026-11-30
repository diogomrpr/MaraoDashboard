// Disposable example. Every output is an input_boolean; never a household relay.
const fs=require('node:fs'),path=require('node:path'),YAML=require('yaml');
const prefix='marao_dashboard_test_manual';
const ids={climate:'climate.'+prefix,temperature:'sensor.'+prefix+'_temperature',switch:'switch.'+prefix+'_heat',reading:'input_boolean.'+prefix+'_reading',permission:'input_boolean.'+prefix+'_permission',a:'input_boolean.'+prefix+'_output_a',b:'input_boolean.'+prefix+'_output_b',memory:'input_text.'+prefix+'_heat_memory',request:'input_boolean.'+prefix+'_manual_request'};
function packageConfig(){
 let source=fs.readFileSync(path.join(__dirname,'../docs/examples/manual-heating/package.yaml'),'utf8');
 source=source.replaceAll('script.marao_manual_heat','script.'+prefix+'_controller').replace('  marao_manual_heat:', '  '+prefix+'_controller:').replaceAll('sample_climate_dispatch',prefix+'_dispatch').replaceAll('marao_shared_manual_heat_reconciliation',prefix+'_reconciliation').replaceAll('binary_sensor.sample_heat_permitted',ids.permission).replaceAll('switch.sample_zone_output_a',ids.a).replaceAll('switch.sample_zone_output_b',ids.b).replaceAll('sample_zone',prefix).replaceAll('switch.turn_on','input_boolean.turn_on').replaceAll('switch.turn_off','input_boolean.turn_off');
 const p=YAML.parse(source);
 p.script[prefix+'_controller'].alias=prefix+'_controller';
 p.script[prefix+'_dispatch'].alias=prefix+'_dispatch';
 // Match friendly-name-derived entity IDs explicitly with default_entity_id.
 const template=p.template[0];template.binary_sensor[0].name=prefix+'_temperature_valid';template.binary_sensor[0].default_entity_id='binary_sensor.'+prefix+'_temperature_valid';
 template.switch[0].name='Aquecimento manual de exemplo';template.switch[0].default_entity_id=ids.switch;
 p.input_boolean[prefix+'_reading']={name:'Exemplo: leitura de temperatura disponível'};
 p.input_boolean[prefix+'_permission']={name:'Exemplo: controlador permite aquecer'};
 p.input_boolean[prefix+'_output_a']={name:'Exemplo: saída fictícia A'};
 p.input_boolean[prefix+'_output_b']={name:'Exemplo: saída fictícia B'};
 template.sensor=[{name:'Temperatura de exemplo',unique_id:prefix+'_temperature',default_entity_id:ids.temperature,device_class:'temperature',unit_of_measurement:'°C',state:'20',availability:`{{ is_state('${ids.reading}','on') }}`}];
 p.climate=[{platform:'marao_test_climate',name:prefix,initial_state:'off'}];
 p.automation[0].alias='Exemplo Marão: reconciliação de aquecimento manual';
 return p;
}
function cards(){return [
 {type:'custom:marao-title-card',name:'Aquecimento manual — exemplo'},
 {type:'markdown',content:'**Só entidades fictícias.** Com a leitura desligada, usa **Ligar aquecimento** e **Desligar** no cartão ou popup. Liga a leitura para recuperar o modo anterior. Para ver resposta parcial, desliga uma das saídas durante o aquecimento.'},
 {type:'custom:marao-climate-card',entity_id:ids.climate,name:'Divisão fictícia',variables:{temperature_entity:ids.temperature,manual_heat_entity:ids.switch}},
 {type:'entities',title:'Simulação segura',show_header_toggle:false,entities:[{entity:ids.reading,name:'Leitura de temperatura disponível'},{entity:ids.permission,name:'Controlador permite aquecer'},{entity:ids.a,name:'Saída fictícia A'},{entity:ids.b,name:'Saída fictícia B'}]}
 ];}
// HA loads YAML 1.1: preserve command/mode strings such as on and off.
function packageYAML(){return YAML.stringify(packageConfig(),{version:'1.1'});}
module.exports={packageConfig,packageYAML,cards,ids};
