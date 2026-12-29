const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./7f588be8df8e1034f3e2898b58a4fb9aa191f6f293cb56c6766b6b7b0e6f8ac8--MaraoCore.js')).core;
if (core.identity !== '7f588be8df8e1034f3e2898b58a4fb9aa191f6f293cb56c6766b6b7b0e6f8ac8') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
const binding2 = module["setDashboardTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme, binding2 as setDashboardTheme};
