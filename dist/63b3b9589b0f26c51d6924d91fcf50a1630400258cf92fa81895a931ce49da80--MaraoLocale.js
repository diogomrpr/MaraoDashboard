const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./63b3b9589b0f26c51d6924d91fcf50a1630400258cf92fa81895a931ce49da80--MaraoCore.js')).core;
if (core.identity !== '63b3b9589b0f26c51d6924d91fcf50a1630400258cf92fa81895a931ce49da80') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoLocale.js");
const binding0 = module["formatLocale"];
const binding1 = module["languageCode"];
export {binding0 as formatLocale, binding1 as languageCode};
