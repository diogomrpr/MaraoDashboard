const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./397648c9b3fe3c72f879c1d02e38707a4f1d6f719a94422d1097e297301e0f83--MaraoCore.js')).core;
if (core.identity !== '397648c9b3fe3c72f879c1d02e38707a4f1d6f719a94422d1097e297301e0f83') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
