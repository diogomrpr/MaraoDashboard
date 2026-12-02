const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ce342a67e75d6dd35d62d8fefaca442049174215f189ad84ba3795b6830cc699--MaraoCore.js')).core;
if (core.identity !== 'ce342a67e75d6dd35d62d8fefaca442049174215f189ad84ba3795b6830cc699') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
