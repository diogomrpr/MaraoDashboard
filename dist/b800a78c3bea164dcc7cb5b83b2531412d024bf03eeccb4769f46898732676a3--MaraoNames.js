const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./b800a78c3bea164dcc7cb5b83b2531412d024bf03eeccb4769f46898732676a3--MaraoCore.js')).core;
if (core.identity !== 'b800a78c3bea164dcc7cb5b83b2531412d024bf03eeccb4769f46898732676a3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNames.js");
const binding0 = module["canonicalCard"];
const binding1 = module["canonicalOptions"];
const binding2 = module["canonicalTemplate"];
const binding3 = module["legacyOptions"];
const binding4 = module["legacyTemplates"];
export {binding0 as canonicalCard, binding1 as canonicalOptions, binding2 as canonicalTemplate, binding3 as legacyOptions, binding4 as legacyTemplates};
