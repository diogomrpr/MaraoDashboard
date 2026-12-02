const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ce342a67e75d6dd35d62d8fefaca442049174215f189ad84ba3795b6830cc699--MaraoCore.js')).core;
if (core.identity !== 'ce342a67e75d6dd35d62d8fefaca442049174215f189ad84ba3795b6830cc699') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
