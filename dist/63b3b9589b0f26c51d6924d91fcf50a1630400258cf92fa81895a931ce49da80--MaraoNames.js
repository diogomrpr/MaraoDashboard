const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./63b3b9589b0f26c51d6924d91fcf50a1630400258cf92fa81895a931ce49da80--MaraoCore.js')).core;
if (core.identity !== '63b3b9589b0f26c51d6924d91fcf50a1630400258cf92fa81895a931ce49da80') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
