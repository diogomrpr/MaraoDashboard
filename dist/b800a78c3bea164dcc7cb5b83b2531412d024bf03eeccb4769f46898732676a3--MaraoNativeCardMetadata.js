const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./b800a78c3bea164dcc7cb5b83b2531412d024bf03eeccb4769f46898732676a3--MaraoCore.js')).core;
if (core.identity !== 'b800a78c3bea164dcc7cb5b83b2531412d024bf03eeccb4769f46898732676a3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
