const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea--MaraoCore.js')).core;
if (core.identity !== '4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
