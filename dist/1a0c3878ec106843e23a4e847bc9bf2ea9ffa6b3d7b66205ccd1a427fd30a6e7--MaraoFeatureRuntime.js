const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1a0c3878ec106843e23a4e847bc9bf2ea9ffa6b3d7b66205ccd1a427fd30a6e7--MaraoCore.js')).core;
if (core.identity !== '1a0c3878ec106843e23a4e847bc9bf2ea9ffa6b3d7b66205ccd1a427fd30a6e7') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
