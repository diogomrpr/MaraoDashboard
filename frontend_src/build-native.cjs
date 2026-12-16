const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const esbuild = require('esbuild');
const {assetResolver, buildCore, coreFacade} = require('./build-frontend-core.cjs');
const root = path.resolve(__dirname,'..');
const hash = value => crypto.createHash('sha256').update(value).digest('base64');

async function buildConverter(destination = path.join(root,'ha-test/.cache/native-converter/marao-converter.html')) {
  const bundle = await esbuild.build({entryPoints:[path.join(__dirname,'converter.js')],bundle:true,write:false,minify:true,format:'iife',platform:'browser',target:'es2022',legalComments:'inline'});
  const script = bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  const fontRoot = path.join(root,'custom_components/marao_dashboard/frontend/fonts');
  const font = `@font-face{font-family:Montserrat;font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/ttf;base64,${fs.readFileSync(path.join(fontRoot,'Montserrat.ttf')).toString('base64')}) format('truetype')}`;
  const license = fs.readFileSync(path.join(fontRoot,'OFL.txt'),'utf8').replaceAll('&','&amp;').replaceAll('<','&lt;');
  let html = fs.readFileSync(path.join(__dirname,'converter.html'),'utf8').replace('__MARAO_FONT__',font).replace('__MARAO_LICENSE__',license).replace('__MARAO_SCRIPT__',() => script);
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const csp = `default-src 'none'; script-src 'sha256-${hash(script)}'; style-src 'sha256-${hash(style)}'; font-src data:; connect-src 'none'; img-src data:; base-uri 'none'; form-action 'none'`;
  html = html.replace('__MARAO_CSP__',csp);
  fs.mkdirSync(path.dirname(destination),{recursive:true}); fs.writeFileSync(destination,html);
  return destination;
}

async function buildFrontend(destination = path.join(root,'ha-test/.cache/native-frontend'), version = JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version, options) {
  const {assertPackageBoundary} = require('./build-hacs-dist.cjs');
  const {buildAuthoring,authoringFiles}=require('./build-authoring.cjs');
  const authoringRoot=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'marao-authoring-'));
  try {
  await buildAuthoring(authoringRoot,version);
  const frontend = path.join(root,'custom_components/marao_dashboard/frontend');
  const sourceFile=file=>path.join(authoringFiles.includes(file)?authoringRoot:frontend,file);
  assertPackageBoundary(frontend,{allowLocalCache:true});
  const files = [];
  const visit = (directory,prefix = '') => {for (const item of fs.readdirSync(directory,{withFileTypes:true}).sort((a,b) => a.name.localeCompare(b.name))) {
    if (item.name === '.DS_Store' || item.name === '__pycache__' || /\.py[co]$/.test(item.name)) continue;
    const relative = path.posix.join(prefix,item.name);
    if (item.isDirectory()) visit(path.join(directory,item.name),relative);
    else if (item.isFile()) files.push(relative);
  }};
  visit(frontend);
  const digest = crypto.createHash('sha256');
  digest.update('package_version\0'+version+'\0');
  digest.update(fs.readFileSync(__filename));
  const mediaHashes = new Map();
  for (const file of files) {
    const bytes = fs.readFileSync(sourceFile(file));
    digest.update(file+'\0').update(bytes);
    if (/\.(?:svg|png|jpe?g|webp|gif|ttf|woff2?|ico)$/i.test(file)) {
      mediaHashes.set(file, crypto.createHash('sha256').update(bytes).digest('hex'));
    }
  }
  const {code:coreCode, coreFiles} = await buildCore(frontend, files, mediaHashes, options);
  digest.update(coreCode).update(fs.readFileSync(require.resolve('./build-frontend-core.cjs')));
  const identity = digest.digest('hex');
  fs.rmSync(destination,{recursive:true,force:true});
  // Any attached release asset makes HACS prefer assets: upload the entire flat graph together.
  const dist = path.join(destination,'dist');
  fs.mkdirSync(dist,{recursive:true});
  // Executable dependencies share a release identity. Media can be reused by
  // any graph that references the exact same file contents.
  const names = Object.fromEntries(files.map(file=>[file,`${mediaHashes.get(file) || identity}--${file.replaceAll('/','--')}`]));
  if (new Set(files.map(file=>file.replaceAll('/','--'))).size !== files.length) throw new Error('Ambiguous flat asset names.');
  const resolver = `${identity}--MaraoAssetURL.js`;
  fs.writeFileSync(path.join(dist, resolver), assetResolver(files, mediaHashes, JSON.stringify(identity)));
  const temporary = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'marao-flat-build-'));
  try {
    const inject = path.join(temporary,'url.js');
    fs.writeFileSync(inject,`export {AssetURL as URL} from './${resolver}';`);
    const compiled = await esbuild.build({
      entryPoints:Object.fromEntries(files.filter(file=>file.endsWith('.js')).map(file=>[names[file].slice(0,-3),sourceFile(file)])),
      outdir:dist, bundle:true, write:false, metafile:true, format:'esm', platform:'browser', target:'es2022',
      minify:true, legalComments:'eof', inject:[inject], external:[`./${resolver}`], logLevel:'silent',
      plugins:[{name:'marao-shared-core', setup(build) {
        build.onResolve({filter:/^\.\.?\//}, args => {
          const file = path.relative(frontend, path.resolve(args.resolveDir, args.path)).split(path.sep).join('/');
          if (coreFiles.has(file)) return {path:'./'+names[file],external:true};
        });
      }}],
    });
    const details = new Map(Object.entries(compiled.metafile.outputs).map(([file, info]) => [path.resolve(file), info]));
    const originalNames = new Map(Object.entries(names).map(([file, flat]) => [flat, file]));
    for (const output of compiled.outputFiles) {
      const file = originalNames.get(path.basename(output.path));
      const contents = coreFiles.has(file) ? coreFacade(file, details.get(output.path).exports, identity) : output.contents;
      fs.writeFileSync(output.path, contents);
    }
  } finally {fs.rmSync(temporary,{recursive:true,force:true});}
  for (const file of files.filter(file=>!file.endsWith('.js'))) {
    if (file.endsWith('.css')) {
      const css=fs.readFileSync(sourceFile(file),'utf8').replace(/url\((['"]?)([^)'"\s]+)\1\)/g,(whole,quote,relative)=>{
        const target=path.posix.normalize(path.posix.join(path.posix.dirname(file),relative));
        return names[target] ? `url('${names[target]}')` : whole;
      });
      fs.writeFileSync(path.join(dist,names[file]),css);
    } else fs.copyFileSync(sourceFile(file),path.join(dist,names[file]));
  }
  // Persisted ordinary HA picture cards cannot follow our graph URL resolver.
  // Give owned images/fonts a stable flat address across package identities.
  for (const file of mediaHashes.keys()) {
    fs.copyFileSync(path.join(frontend,file),path.join(dist,'MaraoAsset--'+file.replaceAll('/','--')));
  }
  // Every HACS version installs the same entry name. A cached loader can read
  // this public record from the current installation, including after rollback.
  const releaseMarker = '// MaraoFrontend.release ';
  const record = JSON.stringify({compiler_contract:1, identity, package_version:version, preload:[]});
  const entry = releaseMarker + record + '\nconst MARAO_RELEASE=' + record + ';\n' + coreCode;
  fs.writeFileSync(path.join(dist,'MaraoFrontend.js'),entry);
  // Cached pre-bundle loaders request immutable module names. Those facades
  // can share this exact version even after another release replaces the entry.
  fs.writeFileSync(path.join(dist,identity+'--MaraoCore.js'),entry);
  fs.writeFileSync(path.join(dist,'MaraoAuthoring.json'),JSON.stringify({authoring_contract:1,package_version:version,identity,assets:{metadata:names['MaraoAuthoring.metadata.json'],schema:names['MaraoAuthoring.schema.json'],guide:names['MaraoAuthoring.md'],module:names['MaraoAuthoring.js'],cli:names['MaraoAuthoringCLI.mjs']}})+'\n');
  const hashes = Object.fromEntries(fs.readdirSync(dist).sort().map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(dist,file))).digest('hex')]));
  fs.writeFileSync(path.join(dist,'MaraoFrontend.release.json'),JSON.stringify({identity,package_version:version,compiler_contract:1,authoring:'MaraoAuthoring.json',files:hashes})+'\n');
  fs.writeFileSync(path.join(destination,'hacs.json'),JSON.stringify({name:'Marao Dashboard',filename:'MaraoFrontend.js',render_readme:true,homeassistant:'2025.12.0'})+'\n');
  fs.copyFileSync(path.join(root,'LICENSE'),path.join(destination,'LICENSE'));
  fs.writeFileSync(path.join(destination,'README.md'),'# Marao Dashboard\n\n**BREAKING v0.22.0:** existing Integration installations must follow [MIGRATION.md](MIGRATION.md) before changing packages. Do not update the old Integration in place. Keep the same repository and original dashboard address. Download the offline converter from the release assets.\n\nInstall this repository as a HACS Dashboard repository. The resource is `MaraoFrontend.js`. Requires Home Assistant 2025.12.0 or newer.\n\nAll runtime assets are in `dist/`. Commit this graph under the release tag. If attaching any release asset (including the converter), attach every dist file too: HACS prefers release assets over tagged files. Do not attach only the entry JavaScript or use an integration ZIP.\n\nExisting integration installations require the guided [migration procedure](MIGRATION.md) before removal. Export drafts, back up exact package/data, convert offline and retain the original dashboard address. No new legacy Integration release is required.\n');
  fs.copyFileSync(path.join(root,'docs/docs/installation/native-migration.md'),path.join(destination,'MIGRATION.md'));
  const attribution = fs.readFileSync(path.join(root,'README.md'),'utf8').split('\n').find(line=>line.startsWith('Inspired by '));
  if(attribution) fs.appendFileSync(path.join(destination,'README.md'),'\n'+attribution+'\n');
  assertPackageBoundary(destination);
  return {destination,identity,files:files.length};
  } finally {fs.rmSync(authoringRoot,{recursive:true,force:true});}
}
if (require.main === module) (async () => {
  if (!process.argv.includes('--frontend')) return buildConverter();
  const result = await buildFrontend();
  fs.rmSync(path.join(root,'dist'),{recursive:true,force:true});
  fs.cpSync(path.join(result.destination,'dist'),path.join(root,'dist'),{recursive:true});
  fs.copyFileSync(path.join(result.destination,'hacs.json'),path.join(root,'hacs.json'));
  return result;
})().then(result => console.log(result)).catch(error => {console.error(error.message);process.exitCode=1;});
module.exports = {buildConverter,buildFrontend};
