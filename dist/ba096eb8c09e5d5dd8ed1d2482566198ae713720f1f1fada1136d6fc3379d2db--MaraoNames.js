const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db--MaraoCore.js')).core;
if (core.identity !== 'ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
