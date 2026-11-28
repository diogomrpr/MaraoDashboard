import path from 'node:path';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {buildPreview} from './build-preview.mjs';
import {followDesignTask} from './design-server.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
export default function designPreview(){
 return {name:'marao-design-preview',apply:'serve',async configureServer(server){
   let timer,busy=false,queued=false,closed=false,html,etag,selected,rendered;
   const base=server.config.base.replace(/\/$/,'');
   const starlightStyles='/@fs'+new URL('style/',import.meta.resolve('@astrojs/starlight')).pathname;
   async function build(){
     const task=selected;
     const result=await buildPreview({design:true});html=await fs.readFile(result.output);
     etag='"'+createHash('sha256').update(html).digest('hex')+'"';
     rendered=task;
   }
   server.middlewares.use((req,res,next)=>{
     const url=new URL(req.url,'http://local'),pathname=url.pathname;
     const file=base && pathname.startsWith(base+'/') ? pathname.slice(base.length) : pathname;
     // Astro loads CSS URL imports as dev modules, including styles in symlinked dependencies.
     if(url.origin==='http://local' && ['GET','HEAD'].includes(req.method) && file.startsWith(starlightStyles)
       && /^[\w.-]+\.css$/.test(file.slice(starlightStyles.length)) && url.searchParams.has('url') && url.searchParams.has('no-inline')
       && (!req.headers['sec-fetch-dest'] || req.headers['sec-fetch-dest']==='script')){
       const params=url.search.slice(1).split('&').filter(param=>!new URLSearchParams(param).has('url'));
       res.setHeader('Content-Type','text/javascript; charset=utf-8');res.setHeader('Cache-Control','no-cache');
       return res.end(req.method==='HEAD' ? undefined : 'export default '+JSON.stringify(pathname+'?'+params.join('&'))+';\n');
     }
     if(!['/design/frame.html',base+'/design/frame.html'].includes(pathname))return next();
     res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-cache');res.setHeader('ETag',etag);
     if(rendered)res.setHeader('X-Marao-Design-Task',rendered);
     if(req.headers['if-none-match']===etag){res.statusCode=304;return res.end();}
     res.end(html);
   });
   const inputs=['custom_components/marao_dashboard/frontend','frontend_src','docs/playground'].map(p=>path.join(root,p));
   async function rebuild(){
     if(closed)return;
     if(busy){queued=true;return;}
     busy=true;
     try{await build();server.ws.send({type:'full-reload'});server.config.logger.info('Marao design preview rebuilt');}
     catch(error){server.config.logger.error(error.stack||error.message);server.ws.send({type:'error',err:{message:error.message,stack:error.stack}});}
     finally{busy=false;if(queued){queued=false;rebuild();}}
   }
   const stopFollowing=followDesignTask(root,task=>{selected=task;if(html)void rebuild();},error=>server.config.logger.error(error.message));
   try { await build(); } catch(error) { stopFollowing?.(); throw error; }
   if(!stopFollowing){
     server.watcher.add(inputs);
     server.watcher.on('all',(_,file)=>{if(inputs.some(dir=>file.startsWith(dir+path.sep))){clearTimeout(timer);timer=setTimeout(rebuild,80);}});
   }
   server.httpServer?.once('close',()=>{closed=true;clearTimeout(timer);stopFollowing?.();});
 }};
}
