const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./d8d37c34a465adcc6d784daf82eb3fbd87d5bc9c2b68f817d4c5447f1794f71d--MaraoCore.js')).core;
if (core.identity !== 'd8d37c34a465adcc6d784daf82eb3fbd87d5bc9c2b68f817d4c5447f1794f71d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
