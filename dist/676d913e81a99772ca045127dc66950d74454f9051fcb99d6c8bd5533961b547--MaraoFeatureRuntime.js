const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./676d913e81a99772ca045127dc66950d74454f9051fcb99d6c8bd5533961b547--MaraoCore.js')).core;
if (core.identity !== '676d913e81a99772ca045127dc66950d74454f9051fcb99d6c8bd5533961b547') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoFeatureRuntime.js");
const binding0 = module["installFeatureRuntime"];
const binding1 = module["registerSpecialtyRenderer"];
export {binding0 as installFeatureRuntime, binding1 as registerSpecialtyRenderer};
