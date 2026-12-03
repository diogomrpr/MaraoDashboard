const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./b800a78c3bea164dcc7cb5b83b2531412d024bf03eeccb4769f46898732676a3--MaraoCore.js')).core;
if (core.identity !== 'b800a78c3bea164dcc7cb5b83b2531412d024bf03eeccb4769f46898732676a3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme};
