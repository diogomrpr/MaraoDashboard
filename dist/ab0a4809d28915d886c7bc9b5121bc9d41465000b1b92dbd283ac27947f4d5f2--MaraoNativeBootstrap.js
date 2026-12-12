const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ab0a4809d28915d886c7bc9b5121bc9d41465000b1b92dbd283ac27947f4d5f2--MaraoCore.js')).core;
if (core.identity !== 'ab0a4809d28915d886c7bc9b5121bc9d41465000b1b92dbd283ac27947f4d5f2') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeBootstrap.js");
const binding0 = module["attachDashboardHost"];
const binding1 = module["discoverDashboardHosts"];
const binding2 = module["findDashboardHost"];
const binding3 = module["nativeHostCompatible"];
export {binding0 as attachDashboardHost, binding1 as discoverDashboardHosts, binding2 as findDashboardHost, binding3 as nativeHostCompatible};
