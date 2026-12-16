const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d--MaraoCore.js')).core;
if (core.identity !== '1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
