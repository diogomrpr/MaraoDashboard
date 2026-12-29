const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1b610f56dcfdcd24050b03a9ad0f0ce19b576a697da47a33ae4da6b92df09e84--MaraoCore.js')).core;
if (core.identity !== '1b610f56dcfdcd24050b03a9ad0f0ce19b576a697da47a33ae4da6b92df09e84') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
