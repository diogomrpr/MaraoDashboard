const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./b64b8b8380f7eb29e2fb276f5ae837e640ca8eaa0c968734f433997182591757--MaraoCore.js')).core;
if (core.identity !== 'b64b8b8380f7eb29e2fb276f5ae837e640ca8eaa0c968734f433997182591757') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
