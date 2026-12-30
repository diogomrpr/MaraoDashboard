const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db--MaraoCore.js')).core;
if (core.identity !== 'ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoLocale.js");
const binding0 = module["formatLocale"];
const binding1 = module["languageCode"];
export {binding0 as formatLocale, binding1 as languageCode};
