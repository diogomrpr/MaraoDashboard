const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ab0a4809d28915d886c7bc9b5121bc9d41465000b1b92dbd283ac27947f4d5f2--MaraoCore.js')).core;
if (core.identity !== 'ab0a4809d28915d886c7bc9b5121bc9d41465000b1b92dbd283ac27947f4d5f2') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
