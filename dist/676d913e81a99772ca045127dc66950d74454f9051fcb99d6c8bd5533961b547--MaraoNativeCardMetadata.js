const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./676d913e81a99772ca045127dc66950d74454f9051fcb99d6c8bd5533961b547--MaraoCore.js')).core;
if (core.identity !== '676d913e81a99772ca045127dc66950d74454f9051fcb99d6c8bd5533961b547') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
