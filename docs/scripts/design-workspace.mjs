import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import net from 'node:net';
import {context} from './card-context.mjs';
import {selectionFile,syncDesignSources} from './design-server.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const args=process.argv.slice(2),value=flag=>{const i=args.indexOf(flag);return i<0?undefined:args[i+1];};
const card=context(value('--card')||'climate');const id=value('--task')||randomUUID();
if(!/^[a-zA-Z0-9-]+$/.test(id))throw Error('Task ID must use letters, digits and hyphens.');
const workspace=path.join(root,'.card-design',id),manifest=path.join(workspace,'proposal.json');
async function linkDependencies(targetRoot){
 for(const dir of ['node_modules','docs/node_modules']){
  const target=path.join(targetRoot,dir);await fs.mkdir(target,{recursive:true});
  for(const entry of await fs.readdir(path.join(root,dir)))if(!entry.startsWith('.')||entry==='.bin'){
   await fs.symlink(path.join(root,dir,entry),path.join(target,entry),'dir').catch(error=>{if(error.code!=='EEXIST')throw error;});
  }
 }
}
let proposal;
try{proposal=JSON.parse(await fs.readFile(manifest,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const hash=data=>createHash('sha256').update(data).digest('hex');
if(!proposal){
 await fs.mkdir(workspace,{recursive:true});
 const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','--','docs','frontend_src','custom_components/marao_dashboard/frontend','custom_components/package.json','.agents/skills','tests','openspec','package.json','package-lock.json','AGENTS.md','.gitignore'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean);
 const tracked=new Set(execFileSync('git',['ls-files'],{cwd:root,encoding:'utf8'}).trim().split('\n'));
 const owned=file=>file.startsWith('docs/src/design/')||file.startsWith('.agents/skills/marao-card-design/')||['docs/examples/card-reference-overrides.json','docs/scripts/card-context.mjs','docs/scripts/design-workspace.mjs','docs/scripts/apply-card-design.mjs','docs/scripts/build-gallery.mjs','docs/scripts/prepare-preview.mjs','docs/scripts/design-preview-plugin.mjs','tests/docs/design-workflow.test.mjs','tests/docs/apply-card-design.test.mjs'].includes(file);
 const hashes={};
 for(const file of files){
  if(!tracked.has(file)&&!owned(file))continue;
  if(/(^|\/)(?:\.env[^/]*|local\.json|credentials[^/]*|secrets[^/]*)$/i.test(file))continue;
  const source=path.join(root,file);let stat;try{stat=await fs.lstat(source);}catch(e){if(e.code==='ENOENT')continue;throw e;}
  if(!stat.isFile())continue;
  const data=await fs.readFile(source);hashes[file]=hash(data);
  const target=path.join(workspace,file);await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,data);
 }
 execFileSync('git',['init','-q'],{cwd:workspace});
 execFileSync('git',['add','--',...Object.keys(hashes)],{cwd:workspace});
 execFileSync('git',['-c','core.hooksPath=/dev/null','-c','user.name=Marao Preview','-c','user.email=preview@localhost','commit','-qm','Preview baseline'],{cwd:workspace});
 proposal={task:id,source:root,commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),baseline:execFileSync('git',['rev-parse','HEAD'],{cwd:workspace,encoding:'utf8'}).trim(),card:card.card,revision:0,changeKind:null,affectedConsumers:[],scopeDecision:null,designApproved:false,applyAuthorized:false,hashes};
 await fs.writeFile(manifest,JSON.stringify(proposal,null,2));
 await linkDependencies(workspace);
 // Preserve a known implemented baseline independently of future proposal edits.
 await fs.mkdir(path.join(workspace,'docs/public/playground'),{recursive:true});
 for(const file of ['frame.html','icons.json'])try{await fs.copyFile(path.join(root,'docs/public/playground',file),path.join(workspace,'docs/public/playground',file));}catch(e){if(e.code!=='ENOENT')throw e;}
}
if(proposal.card!==card.card)throw Error('Task belongs to another card. Reuse its card or choose a new task.');
const drift=[];for(const [file,before] of Object.entries(proposal.hashes)){try{if(hash(await fs.readFile(path.join(root,file)))!==before)drift.push(file);}catch{drift.push(file);}}
console.log(JSON.stringify({workspace,task:id,card:card.card,sourceDrift:drift,proposalPreserved:true},null,2));
if(!args.includes('--no-start')){
 const host=path.join(root,'.card-design','.preview'),docs=path.join(host,'docs');
 const record=path.join(docs,'.astro/dev.json'),portFile=path.join(host,'.port');
 const requested=value('--port');
 if(args.includes('--port')&&(!/^\d+$/.test(requested)||Number(requested)<1024||Number(requested)>65535))throw Error('Choose a loopback port between 1024 and 65535.');
 await fs.mkdir(docs,{recursive:true});
 const lockPath=path.join(host,'.select.lock');
 const lock=await fs.open(lockPath,'wx').catch(error=>{if(error.code==='EEXIST')throw Error('Another documentation preview update is in progress. Reuse the same command after it completes.');throw error;});
 const status=async running=>{
  if(running?.url!==`http://127.0.0.1:${running?.port}`)return null;
  try{
   const response=await fetch(running.url+'/MaraoDashboard/design/frame.html',{method:'HEAD',signal:AbortSignal.timeout(1500)});
   if(response.ok&&response.headers.has('x-marao-design-task'))return {task:response.headers.get('x-marao-design-task')};
  }catch{}
  return null;
 };
 try{
  let running;
  try{running=JSON.parse(await fs.readFile(record,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  const ready=await status(running);
  if(ready&&requested&&Number(requested)!==running.port)throw Error('The documentation preview is already using port '+running.port+'.');
  if(!ready&&running?.pid){
   try{process.kill(running.pid,0);throw Error('The existing documentation server is unresponsive. Check its log before restarting it.');}
   catch(error){if(error.code!=='ESRCH')throw error;}
  }
  const selection=path.join(host,selectionFile);
  if(!ready){
   for(const entry of await fs.readdir(path.dirname(host))){
    if(!/^[\da-z-]+$/i.test(entry))continue;
    const legacy=await fs.readFile(path.join(path.dirname(host),entry,'docs/.astro/dev.json'),'utf8').catch(error=>{if(error.code==='ENOENT')return '';throw error;});
    if(!legacy)continue;
    const {pid,port}=JSON.parse(legacy);
    if(!Number.isInteger(pid)||pid<=0)continue;
    try{process.kill(pid,0);throw Error(`A legacy proposal server is running on port ${port}. Stop it before switching to the shared server with --port ${port}.`);}
    catch(error){if(error.code!=='ESRCH')throw error;}
   }
   for(const file of ['docs/scripts','docs/astro.config.mjs','docs/package.json'])await fs.cp(path.join(root,file),path.join(host,file),{recursive:true});
   // Keep Astro's caches inside the mirror, as in a proposal checkout.
   await linkDependencies(host);
   syncDesignSources(host,workspace);
   const baseline=path.join(docs,'public/playground');
   if(!await fs.stat(path.join(baseline,'frame.html')).catch(()=>null)){
    const {buildPreview}=await import('./build-preview.mjs');
    const {output}=await buildPreview();
    await fs.mkdir(baseline,{recursive:true});
    for(const file of ['frame.html','icons.json'])await fs.copyFile(path.join(path.dirname(output),file),path.join(baseline,file));
   }
  }
  if(!ready||ready.task!==id){
   const temporary=selection+'.tmp';await fs.writeFile(temporary,id+'\n');await fs.rename(temporary,selection);
  }
  if(!ready){
   const remembered=await fs.readFile(portFile,'utf8').catch(error=>{if(error.code==='ENOENT')return '';throw error;});
   const port=await new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',reject);server.listen(Number(requested||remembered)||0,'127.0.0.1',()=>{const port=server.address().port;server.close(()=>resolve(port));});});
   const result=spawnSync(process.execPath,['scripts/prepare-preview.mjs',String(port)],{cwd:docs,stdio:'inherit'});
   if(result.status!==0)throw Error('Preview startup failed. Inspect '+path.join(docs,'.astro/dev.log'));
   running=JSON.parse(await fs.readFile(record,'utf8'));
   await fs.writeFile(portFile,String(running.port));
  }
  for(let attempt=0;(await status(running))?.task!==id;attempt++){
   if(attempt===60)throw Error('Documentation preview did not update. Inspect '+path.join(docs,'.astro/dev.log'));
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  proposal.previewUrl=`http://localhost:${running.port}${card.url}`;
  await fs.writeFile(manifest,JSON.stringify(proposal,null,2));
  console.log(`Preview: ${proposal.previewUrl}`);
 }finally{
  await lock.close();await fs.unlink(lockPath);
 }
}
