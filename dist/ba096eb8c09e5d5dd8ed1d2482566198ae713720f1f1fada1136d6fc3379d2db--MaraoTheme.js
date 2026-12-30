const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db--MaraoCore.js')).core;
if (core.identity !== 'ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
const binding2 = module["setDashboardTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme, binding2 as setDashboardTheme};
