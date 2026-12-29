const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1a0c3878ec106843e23a4e847bc9bf2ea9ffa6b3d7b66205ccd1a427fd30a6e7--MaraoCore.js')).core;
if (core.identity !== '1a0c3878ec106843e23a4e847bc9bf2ea9ffa6b3d7b66205ccd1a427fd30a6e7') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
const binding2 = module["setDashboardTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme, binding2 as setDashboardTheme};
