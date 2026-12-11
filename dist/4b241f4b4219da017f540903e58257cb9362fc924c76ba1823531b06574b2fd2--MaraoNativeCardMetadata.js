const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4b241f4b4219da017f540903e58257cb9362fc924c76ba1823531b06574b2fd2--MaraoCore.js')).core;
if (core.identity !== '4b241f4b4219da017f540903e58257cb9362fc924c76ba1823531b06574b2fd2') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
