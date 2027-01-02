import {languageCode} from '../custom_components/marao_dashboard/frontend/MaraoLocale.js';
import {createSettingsRow} from './settings-row.js';

// Only the switch and room pages belong to the shared dashboard.
export function mountLocationSettings(host,draft,hass,mountForm,schema,pageFor,haptic=()=>{}) {
  const pt=languageCode(hass)==='pt',t=(en,local)=>pt?local:en;
  const invalid=new Set();
  const section=document.createElement('section');section.className='shortcuts';host.append(section);
  const heading=document.createElement('h3');heading.textContent=t('Current room','Divisão atual');section.append(heading);
  const enabled=document.createElement('div'), device=document.createElement('div'), mappings=document.createElement('div');
  device.className='room-source';section.append(enabled,device,mappings);
  let current=draft.navbar.current_room;
  const ensure=()=>current ||= (draft.navbar.current_room={enabled:false,rooms:{}});
  const show=()=>{device.hidden=!current?.enabled;};
  mountForm(enabled,{enabled:current?.enabled===true},[schema('enabled',t('Show current room','Mostrar divisão atual'),{boolean:{}})],value=>{
    ensure().enabled=value.enabled;show();
  });
  show();

  const title=document.createElement('h4');title.textContent=t('Rooms and pages','Divisões e páginas');mappings.append(title);
  const list=document.createElement('div');list.setAttribute('data-mappings','rooms');mappings.append(list);
  const rows=new Set();let expanded;
  const expand=item=>{expanded=item;for(const saved of rows)saved.item.setExpanded(saved.item===expanded);};
  const duplicate=(id,own)=>Object.hasOwn(current?.rooms||{},id)&&own?.currentId!==id||[...rows].some(saved=>saved!==own&&saved.selectedId===id);
  const addRow=(id,entry,isNew=false)=>{
    const saved={currentId:isNew?undefined:id,selectedId:id},values={area:id,path:entry.path||''};
    const item=createSettingsRow(t('Mapping options','Opções da associação'),[{value:'remove',label:t('Remove','Remover'),icon:'delete-outline'}],action=>{
      if(action!=='remove')return;
      haptic('heavy');
      if(saved.currentId)delete ensure().rooms[saved.currentId];
      invalid.delete(item.row);rows.delete(saved);item.row.remove();
    });
    saved.item=item;rows.add(saved);
    const {row,toggle,fields}=item;list.append(row);
    toggle.onclick=()=>{haptic('heavy');expand(expanded===item?undefined:item);};
    const missing=document.createElement('p');missing.className='warning';missing.setAttribute('role','status');
    missing.textContent=t('This room or page is unavailable.','Esta divisão ou página está indisponível.');
    const updateHeading=()=>{
      const area=hass.areas?.[values.area],view=pageFor?.(values.path);
      item.update(area?.name||values.area||t('Room','Divisão'),view?.title||values.path||t('Choose a page','Escolha uma página'),
        area?.icon||view?.icon||'mdi:floor-plan');
      missing.hidden=isNew||!values.path||(!hass.areas||Boolean(area))&&(!pageFor||Boolean(view));
    };
    const warning=document.createElement('p');warning.className='warning';warning.setAttribute('role','alert');warning.hidden=!isNew;
    warning.textContent=t('Choose a unique room and its page, or remove this mapping.','Escolha uma divisão sem associação e a respetiva página ou remova esta associação.');
    mountForm(fields,values,[
      {...schema('area',t('Room','Divisão'),{area:{}}),required:true},
      {...schema('path',t('Room page','Página da divisão'),{navigation:{}}),required:true}
    ],value=>{
      Object.assign(values,value);saved.selectedId=value.area;
      const valid=Boolean(value.area&&value.path&&!duplicate(value.area,saved));
      warning.hidden=valid;updateHeading();
      if(!valid){invalid.add(row);return;}
      invalid.delete(row);
      const rooms=ensure().rooms ||= {};
      if(saved.currentId&&value.area!==saved.currentId)delete rooms[saved.currentId];
      rooms[value.area]={...entry,path:value.path};saved.currentId=value.area;isNew=false;updateHeading();
    });
    fields.append(missing,warning);updateHeading();
    if(isNew){invalid.add(row);expand(item);}
    return item;
  };
  for(const [id,entry] of Object.entries(current?.rooms||{}))addRow(id,entry);
  const add=document.createElement('div');mappings.append(add);
  const warning=document.createElement('p');warning.className='warning';warning.setAttribute('role','alert');warning.hidden=true;
  warning.textContent=t('This room already has a page.','Esta divisão já tem uma página.');
  const form=mountForm(add,{},[schema('area',t('Add room','Adicionar divisão'),{area:{}})],value=>{
    if(!value.area){invalid.delete(add);warning.hidden=true;return;}
    haptic('heavy');
    if(duplicate(value.area)){invalid.add(add);warning.hidden=false;return;}
    invalid.delete(add);warning.hidden=true;
    const item=addRow(value.area,{},true);form.data={};item.row.scrollIntoView?.({block:'nearest'});
  });
  add.append(warning);
  const validate=()=>{if(invalid.size)throw new Error(t('Complete or remove the invalid current room mappings.','Complete ou remova as associações inválidas da divisão atual.'));};
  validate.device=device;
  return validate;
}
