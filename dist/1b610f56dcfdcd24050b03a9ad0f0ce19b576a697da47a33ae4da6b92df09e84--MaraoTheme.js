const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1b610f56dcfdcd24050b03a9ad0f0ce19b576a697da47a33ae4da6b92df09e84--MaraoCore.js')).core;
if (core.identity !== '1b610f56dcfdcd24050b03a9ad0f0ce19b576a697da47a33ae4da6b92df09e84') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
const binding2 = module["setDashboardTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme, binding2 as setDashboardTheme};
