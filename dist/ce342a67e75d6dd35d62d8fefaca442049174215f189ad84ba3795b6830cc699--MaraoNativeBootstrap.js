const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ce342a67e75d6dd35d62d8fefaca442049174215f189ad84ba3795b6830cc699--MaraoCore.js')).core;
if (core.identity !== 'ce342a67e75d6dd35d62d8fefaca442049174215f189ad84ba3795b6830cc699') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeBootstrap.js");
const binding0 = module["attachDashboardHost"];
const binding1 = module["discoverDashboardHosts"];
const binding2 = module["findDashboardHost"];
const binding3 = module["nativeHostCompatible"];
export {binding0 as attachDashboardHost, binding1 as discoverDashboardHosts, binding2 as findDashboardHost, binding3 as nativeHostCompatible};
