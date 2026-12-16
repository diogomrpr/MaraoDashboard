const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require('esbuild');

// These are the entry points selected by runtime name. Their static imports
// determine the rest of the core; editor and feature imports stay on demand.
const coreRoots = [
  'MaraoDashboard.js', 'MaraoNativeDashboard.js', 'MaraoNativeBootstrap.js', 'MaraoNativeCards.js',
  'MaraoNavigation.js', 'MaraoTheme.js', 'MaraoCards.js', 'MaraoRuntimeCore.js', 'MaraoFeatureRuntime.js',
  'MaraoCameraPreloadConfig.js', 'MaraoCardRendering.js', 'MaraoPressFeedback.js', 'MaraoLocation.js',
  'MaraoFrontendRefresh.js', 'MaraoFrontendUpdates.js', 'MaraoLocale.js', 'MaraoCameraOptions.js',
  'MaraoConnection.js',
];

const deferred = ['MaraoRuntime.js', 'MaraoHistoryChart.js', 'MaraoCamera.js', 'MaraoCameraPreload.js',
  'MaraoFrigateEventsCard.js', 'MaraoSchedules.js', 'MaraoFloorPlanCard.js', 'MaraoNativeCardEditor.js',
  'MaraoDashboardSettings.js', 'MaraoOrdinaryMigration.js'];

function assetResolver(files, mediaHashes, identity) {
  const entries = files.map(file => mediaHashes.has(file) ? [file, mediaHashes.get(file)] : [file]);
  return `const files = new Map(${JSON.stringify(entries)});
const root = new globalThis.URL('./', import.meta.url);
export function AssetURL(input, base) {
  const url = new globalThis.URL(input, base);
  if (url.origin === root.origin && url.pathname.startsWith(root.pathname)) {
    const file = url.pathname.slice(root.pathname.length);
    if (files.has(file)) url.pathname = root.pathname + (files.get(file) || ${identity}) + '--' + file.replaceAll('/', '--');
  }
  return url;
}
AssetURL.prototype = globalThis.URL.prototype;
Object.setPrototypeOf(AssetURL, globalThis.URL);
`;
}

async function buildCore(frontend, files, mediaHashes, {nocturnePreviewPath = ''} = {}) {
  const options = {absWorkingDir:frontend, bundle:true, write:false, format:'esm', platform:'browser', target:'es2022', legalComments:'eof'};
  const scan = await esbuild.build({...options, entryPoints:coreRoots, outdir:'out', metafile:true});
  const coreFiles = new Set(files.filter(file => file.endsWith('.js') && Object.hasOwn(scan.metafile.inputs, file)));
  const unexpected = deferred.filter(file => coreFiles.has(file));
  if (unexpected.length) throw new Error('On-demand modules imported into Marao startup: ' + unexpected.join(', '));
  const imports = [...coreFiles].map(file => JSON.stringify(file) + ': () => import(' + JSON.stringify('./'+file) + ')').join(',\n');

  const source = `import {startFrontend} from ${JSON.stringify(path.join(__dirname, 'frontend-entry.js'))};
import {installEntryRecovery} from ${JSON.stringify(path.join(__dirname, 'entry-recovery.js'))};
const modules = {${imports}};
const key = Symbol.for('marao.frontendCore');
const local = {
  identity: MARAO_RELEASE.identity,
  loadCoreModule(file) {
    if (!Object.hasOwn(modules, file)) throw new Error('Unknown Marao core module: '+file);
    return modules[file]();
  },
  start(entryURL) { return startFrontend(entryURL, MARAO_RELEASE, local.loadCoreModule); },
};
// The entry may be registered under two HACS URLs. Both and any later
// on-demand feature must use the exact same module and custom-element owners.
export const core = globalThis.window ? (globalThis[key] ||= local) : local;
if (globalThis.window) {
  const immutable = new globalThis.URL(import.meta.url).pathname.endsWith('/'+MARAO_RELEASE.identity+'--MaraoCore.js');
  const installed = window.MaraoInstalledFrontendPackage;
  if (!immutable) await core.start(import.meta.url);
  else if (globalThis.document?.documentElement && installed?.identity === core.identity && installed.entryURL) {
    // The historical loader owns startup and may already be awaiting this
    // facade. Mount recovery without joining its own pending startup promise.
    installEntryRecovery({entryURL:installed.entryURL, manifestURL:installed.manifestURL});
  }
}
`;
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'marao-core-build-'));
  try {
    const inject = path.join(temporary, 'asset-url.js');
    fs.writeFileSync(inject, assetResolver(files, mediaHashes, 'MARAO_RELEASE.identity') + '\nexport {AssetURL as URL};\n');
    const bundle = await esbuild.build({
      ...options, stdin:{contents:source, resolveDir:frontend}, inject:[inject], minify:true, metafile:true,
      define:{MARAO_NOCTURNE_PREVIEW_PATH:JSON.stringify(nocturnePreviewPath)},
      plugins:[{name:'marao-core-module-urls', setup(build) {
        build.onLoad({filter:/\.js$/}, async args => {
          const file = path.relative(frontend, args.path).split(path.sep).join('/');
          if (!coreFiles.has(file)) return;
          const contents = fs.readFileSync(args.path, 'utf8');
          if (!contents.includes('import.meta.url')) return;
          // Even when inlined, modules resolve optional files, media and their own
          // package identity exactly as if loaded from their immutable URLs.
          const module = await esbuild.transform(contents, {
            define:{'import.meta.url':'MARAO_MODULE_URL'}, format:'esm', target:'es2022', legalComments:'eof',
          });
          return {contents:`const MARAO_MODULE_URL = new globalThis.URL(MARAO_RELEASE.identity + ${JSON.stringify('--'+file.replaceAll('/','--'))}, import.meta.url).href;\n` + module.code,
            resolveDir:path.dirname(args.path), loader:'js'};
        });
      }}],
    });
    const output = Object.values(bundle.metafile.outputs)[0];
    if (output.imports.length) throw new Error('The Marao startup bundle cannot depend on another JavaScript file.');
    return {code:bundle.outputFiles[0].text, coreFiles};
  } finally { fs.rmSync(temporary, {recursive:true, force:true}); }
}

// A cached older HACS entry imports the old module names. Give those and
// deferred consumers the matching core's exported values without evaluating a
// second copy of the renderer, shared controller or custom-element definition.
function coreFacade(file, exports, identity) {
  const bindings = exports.map((name, i) => `const binding${i} = module[${JSON.stringify(name)}];`).join('\n');
  const specifiers = exports.map((name, i) => `binding${i} as ${name}`).join(', ');
  return `const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./${identity}--MaraoCore.js')).core;
if (core.identity !== '${identity}') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule(${JSON.stringify(file)});
${bindings}
export {${specifiers}};
`;
}

module.exports = {assetResolver, buildCore, coreFacade};
