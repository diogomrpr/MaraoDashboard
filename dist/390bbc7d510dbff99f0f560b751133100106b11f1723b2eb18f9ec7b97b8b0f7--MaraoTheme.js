const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./390bbc7d510dbff99f0f560b751133100106b11f1723b2eb18f9ec7b97b8b0f7--MaraoCore.js')).core;
if (core.identity !== '390bbc7d510dbff99f0f560b751133100106b11f1723b2eb18f9ec7b97b8b0f7') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme};
