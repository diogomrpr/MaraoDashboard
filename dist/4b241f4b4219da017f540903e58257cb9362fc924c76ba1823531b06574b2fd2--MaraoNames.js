const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4b241f4b4219da017f540903e58257cb9362fc924c76ba1823531b06574b2fd2--MaraoCore.js')).core;
if (core.identity !== '4b241f4b4219da017f540903e58257cb9362fc924c76ba1823531b06574b2fd2') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
