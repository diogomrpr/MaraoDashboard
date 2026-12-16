const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./5be797ec233e36e78e0628dc1e73b693a2a94d71b61f6365c33cf7c5eb95f29d--MaraoCore.js')).core;
if (core.identity !== '5be797ec233e36e78e0628dc1e73b693a2a94d71b61f6365c33cf7c5eb95f29d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeBootstrap.js");
const binding0 = module["attachDashboardHost"];
const binding1 = module["discoverDashboardHosts"];
const binding2 = module["findDashboardHost"];
const binding3 = module["nativeHostCompatible"];
export {binding0 as attachDashboardHost, binding1 as discoverDashboardHosts, binding2 as findDashboardHost, binding3 as nativeHostCompatible};
