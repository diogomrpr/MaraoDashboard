const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./390bbc7d510dbff99f0f560b751133100106b11f1723b2eb18f9ec7b97b8b0f7--MaraoCore.js')).core;
if (core.identity !== '390bbc7d510dbff99f0f560b751133100106b11f1723b2eb18f9ec7b97b8b0f7') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
