const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./b64b8b8380f7eb29e2fb276f5ae837e640ca8eaa0c968734f433997182591757--MaraoCore.js')).core;
if (core.identity !== 'b64b8b8380f7eb29e2fb276f5ae837e640ca8eaa0c968734f433997182591757') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
const binding2 = module["setDashboardTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme, binding2 as setDashboardTheme};
