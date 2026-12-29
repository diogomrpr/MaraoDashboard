const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1a0c3878ec106843e23a4e847bc9bf2ea9ffa6b3d7b66205ccd1a427fd30a6e7--MaraoCore.js')).core;
if (core.identity !== '1a0c3878ec106843e23a4e847bc9bf2ea9ffa6b3d7b66205ccd1a427fd30a6e7') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoLocale.js");
const binding0 = module["formatLocale"];
const binding1 = module["languageCode"];
export {binding0 as formatLocale, binding1 as languageCode};
