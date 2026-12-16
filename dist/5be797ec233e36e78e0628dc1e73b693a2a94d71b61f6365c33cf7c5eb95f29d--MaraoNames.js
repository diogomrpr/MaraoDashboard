const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./5be797ec233e36e78e0628dc1e73b693a2a94d71b61f6365c33cf7c5eb95f29d--MaraoCore.js')).core;
if (core.identity !== '5be797ec233e36e78e0628dc1e73b693a2a94d71b61f6365c33cf7c5eb95f29d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
