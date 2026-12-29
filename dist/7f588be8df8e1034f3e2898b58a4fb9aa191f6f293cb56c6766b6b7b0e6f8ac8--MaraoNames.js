const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./7f588be8df8e1034f3e2898b58a4fb9aa191f6f293cb56c6766b6b7b0e6f8ac8--MaraoCore.js')).core;
if (core.identity !== '7f588be8df8e1034f3e2898b58a4fb9aa191f6f293cb56c6766b6b7b0e6f8ac8') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
