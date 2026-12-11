const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4b241f4b4219da017f540903e58257cb9362fc924c76ba1823531b06574b2fd2--MaraoCore.js')).core;
if (core.identity !== '4b241f4b4219da017f540903e58257cb9362fc924c76ba1823531b06574b2fd2') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoLocale.js");
const binding0 = module["formatLocale"];
const binding1 = module["languageCode"];
export {binding0 as formatLocale, binding1 as languageCode};
