const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./63b3b9589b0f26c51d6924d91fcf50a1630400258cf92fa81895a931ce49da80--MaraoCore.js')).core;
if (core.identity !== '63b3b9589b0f26c51d6924d91fcf50a1630400258cf92fa81895a931ce49da80') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
