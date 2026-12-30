const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db--MaraoCore.js')).core;
if (core.identity !== 'ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeCardMetadata.js");
const binding0 = module["cameraEventsStub"];
const binding1 = module["nativeCandidates"];
const binding2 = module["nativeCardLabel"];
const binding3 = module["refreshCardMetadata"];
const binding4 = module["registerCardMetadata"];
export {binding0 as cameraEventsStub, binding1 as nativeCandidates, binding2 as nativeCardLabel, binding3 as refreshCardMetadata, binding4 as registerCardMetadata};
