const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./397648c9b3fe3c72f879c1d02e38707a4f1d6f719a94422d1097e297301e0f83--MaraoCore.js')).core;
if (core.identity !== '397648c9b3fe3c72f879c1d02e38707a4f1d6f719a94422d1097e297301e0f83') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoLocale.js");
const binding0 = module["formatLocale"];
const binding1 = module["languageCode"];
export {binding0 as formatLocale, binding1 as languageCode};
