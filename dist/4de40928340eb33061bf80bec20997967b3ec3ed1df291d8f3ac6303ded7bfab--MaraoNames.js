const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4de40928340eb33061bf80bec20997967b3ec3ed1df291d8f3ac6303ded7bfab--MaraoCore.js')).core;
if (core.identity !== '4de40928340eb33061bf80bec20997967b3ec3ed1df291d8f3ac6303ded7bfab') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
