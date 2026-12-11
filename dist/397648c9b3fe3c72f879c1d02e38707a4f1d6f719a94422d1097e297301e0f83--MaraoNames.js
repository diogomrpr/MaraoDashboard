const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./397648c9b3fe3c72f879c1d02e38707a4f1d6f719a94422d1097e297301e0f83--MaraoCore.js')).core;
if (core.identity !== '397648c9b3fe3c72f879c1d02e38707a4f1d6f719a94422d1097e297301e0f83') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
