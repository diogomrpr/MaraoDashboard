const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4de40928340eb33061bf80bec20997967b3ec3ed1df291d8f3ac6303ded7bfab--MaraoCore.js')).core;
if (core.identity !== '4de40928340eb33061bf80bec20997967b3ec3ed1df291d8f3ac6303ded7bfab') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
