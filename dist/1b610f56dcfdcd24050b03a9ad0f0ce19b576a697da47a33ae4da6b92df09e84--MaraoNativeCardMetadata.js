const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1b610f56dcfdcd24050b03a9ad0f0ce19b576a697da47a33ae4da6b92df09e84--MaraoCore.js')).core;
if (core.identity !== '1b610f56dcfdcd24050b03a9ad0f0ce19b576a697da47a33ae4da6b92df09e84') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
