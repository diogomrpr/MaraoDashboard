const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d--MaraoCore.js')).core;
if (core.identity !== '1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
const binding2 = module["setDashboardTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme, binding2 as setDashboardTheme};
