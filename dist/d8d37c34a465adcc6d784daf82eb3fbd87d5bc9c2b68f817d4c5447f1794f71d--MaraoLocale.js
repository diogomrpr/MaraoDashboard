const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./d8d37c34a465adcc6d784daf82eb3fbd87d5bc9c2b68f817d4c5447f1794f71d--MaraoCore.js')).core;
if (core.identity !== 'd8d37c34a465adcc6d784daf82eb3fbd87d5bc9c2b68f817d4c5447f1794f71d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoLocale.js");
const binding0 = module["formatLocale"];
const binding1 = module["languageCode"];
export {binding0 as formatLocale, binding1 as languageCode};
