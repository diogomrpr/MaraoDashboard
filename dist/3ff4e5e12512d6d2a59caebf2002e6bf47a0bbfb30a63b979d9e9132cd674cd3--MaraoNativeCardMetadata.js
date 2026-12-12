const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3--MaraoCore.js')).core;
if (core.identity !== '3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
