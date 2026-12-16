const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4de40928340eb33061bf80bec20997967b3ec3ed1df291d8f3ac6303ded7bfab--MaraoCore.js')).core;
if (core.identity !== '4de40928340eb33061bf80bec20997967b3ec3ed1df291d8f3ac6303ded7bfab') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeBootstrap.js");
const binding0 = module["attachDashboardHost"];
const binding1 = module["discoverDashboardHosts"];
const binding2 = module["findDashboardHost"];
const binding3 = module["nativeHostCompatible"];
export {binding0 as attachDashboardHost, binding1 as discoverDashboardHosts, binding2 as findDashboardHost, binding3 as nativeHostCompatible};
