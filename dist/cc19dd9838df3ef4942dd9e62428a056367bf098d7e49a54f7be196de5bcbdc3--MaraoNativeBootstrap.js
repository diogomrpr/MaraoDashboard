const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./cc19dd9838df3ef4942dd9e62428a056367bf098d7e49a54f7be196de5bcbdc3--MaraoCore.js')).core;
if (core.identity !== 'cc19dd9838df3ef4942dd9e62428a056367bf098d7e49a54f7be196de5bcbdc3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeBootstrap.js");
const binding0 = module["attachDashboardHost"];
const binding1 = module["discoverDashboardHosts"];
const binding2 = module["findDashboardHost"];
const binding3 = module["nativeHostCompatible"];
export {binding0 as attachDashboardHost, binding1 as discoverDashboardHosts, binding2 as findDashboardHost, binding3 as nativeHostCompatible};
