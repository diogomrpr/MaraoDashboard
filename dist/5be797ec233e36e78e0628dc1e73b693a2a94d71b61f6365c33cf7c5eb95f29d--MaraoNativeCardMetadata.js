const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./5be797ec233e36e78e0628dc1e73b693a2a94d71b61f6365c33cf7c5eb95f29d--MaraoCore.js')).core;
if (core.identity !== '5be797ec233e36e78e0628dc1e73b693a2a94d71b61f6365c33cf7c5eb95f29d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
