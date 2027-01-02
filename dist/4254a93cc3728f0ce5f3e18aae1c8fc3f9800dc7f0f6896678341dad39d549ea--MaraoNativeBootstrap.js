const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea--MaraoCore.js')).core;
if (core.identity !== '4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeBootstrap.js");
const binding0 = module["attachDashboardHost"];
const binding1 = module["discoverDashboardHosts"];
const binding2 = module["findDashboardHost"];
const binding3 = module["nativeHostCompatible"];
export {binding0 as attachDashboardHost, binding1 as discoverDashboardHosts, binding2 as findDashboardHost, binding3 as nativeHostCompatible};
