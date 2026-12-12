const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ab0a4809d28915d886c7bc9b5121bc9d41465000b1b92dbd283ac27947f4d5f2--MaraoCore.js')).core;
if (core.identity !== 'ab0a4809d28915d886c7bc9b5121bc9d41465000b1b92dbd283ac27947f4d5f2') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
