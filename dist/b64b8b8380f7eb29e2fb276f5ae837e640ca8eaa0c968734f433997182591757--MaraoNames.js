const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./b64b8b8380f7eb29e2fb276f5ae837e640ca8eaa0c968734f433997182591757--MaraoCore.js')).core;
if (core.identity !== 'b64b8b8380f7eb29e2fb276f5ae837e640ca8eaa0c968734f433997182591757') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
