const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea--MaraoCore.js')).core;
if (core.identity !== '4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
const binding2 = module["setDashboardTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme, binding2 as setDashboardTheme};
