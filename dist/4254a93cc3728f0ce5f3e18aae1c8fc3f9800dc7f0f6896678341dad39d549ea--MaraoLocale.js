const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea--MaraoCore.js')).core;
if (core.identity !== '4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoLocale.js");
const binding0 = module["formatLocale"];
const binding1 = module["languageCode"];
export {binding0 as formatLocale, binding1 as languageCode};
