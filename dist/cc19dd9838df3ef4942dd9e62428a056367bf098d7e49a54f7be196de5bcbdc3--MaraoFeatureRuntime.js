const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./cc19dd9838df3ef4942dd9e62428a056367bf098d7e49a54f7be196de5bcbdc3--MaraoCore.js')).core;
if (core.identity !== 'cc19dd9838df3ef4942dd9e62428a056367bf098d7e49a54f7be196de5bcbdc3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
