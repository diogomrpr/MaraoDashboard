const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4b241f4b4219da017f540903e58257cb9362fc924c76ba1823531b06574b2fd2--MaraoCore.js')).core;
if (core.identity !== '4b241f4b4219da017f540903e58257cb9362fc924c76ba1823531b06574b2fd2') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
