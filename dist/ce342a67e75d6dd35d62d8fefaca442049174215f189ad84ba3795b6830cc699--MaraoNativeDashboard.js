const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ce342a67e75d6dd35d62d8fefaca442049174215f189ad84ba3795b6830cc699--MaraoCore.js')).core;
if (core.identity !== 'ce342a67e75d6dd35d62d8fefaca442049174215f189ad84ba3795b6830cc699') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeDashboard.js");
const binding0 = module["MaraoDashboardStrategy"];
export {binding0 as MaraoDashboardStrategy};
