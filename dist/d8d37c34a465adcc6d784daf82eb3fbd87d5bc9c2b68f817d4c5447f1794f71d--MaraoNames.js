const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./d8d37c34a465adcc6d784daf82eb3fbd87d5bc9c2b68f817d4c5447f1794f71d--MaraoCore.js')).core;
if (core.identity !== 'd8d37c34a465adcc6d784daf82eb3fbd87d5bc9c2b68f817d4c5447f1794f71d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
