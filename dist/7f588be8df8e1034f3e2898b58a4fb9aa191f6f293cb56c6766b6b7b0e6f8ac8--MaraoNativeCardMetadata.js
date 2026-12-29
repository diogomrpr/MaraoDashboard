const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./7f588be8df8e1034f3e2898b58a4fb9aa191f6f293cb56c6766b6b7b0e6f8ac8--MaraoCore.js')).core;
if (core.identity !== '7f588be8df8e1034f3e2898b58a4fb9aa191f6f293cb56c6766b6b7b0e6f8ac8') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
