const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3--MaraoCore.js')).core;
if (core.identity !== '3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
