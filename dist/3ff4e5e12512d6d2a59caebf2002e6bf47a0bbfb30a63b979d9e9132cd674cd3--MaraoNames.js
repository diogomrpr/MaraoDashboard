const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3--MaraoCore.js')).core;
if (core.identity !== '3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
