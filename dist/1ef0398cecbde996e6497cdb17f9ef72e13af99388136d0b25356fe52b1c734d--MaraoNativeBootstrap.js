const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d--MaraoCore.js')).core;
if (core.identity !== '1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeBootstrap.js");
const binding0 = module["attachDashboardHost"];
const binding1 = module["discoverDashboardHosts"];
const binding2 = module["findDashboardHost"];
const binding3 = module["nativeHostCompatible"];
export {binding0 as attachDashboardHost, binding1 as discoverDashboardHosts, binding2 as findDashboardHost, binding3 as nativeHostCompatible};
