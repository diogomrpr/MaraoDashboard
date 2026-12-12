const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./676d913e81a99772ca045127dc66950d74454f9051fcb99d6c8bd5533961b547--MaraoCore.js')).core;
if (core.identity !== '676d913e81a99772ca045127dc66950d74454f9051fcb99d6c8bd5533961b547') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNativeBootstrap.js");
const binding0 = module["attachDashboardHost"];
const binding1 = module["discoverDashboardHosts"];
const binding2 = module["findDashboardHost"];
const binding3 = module["nativeHostCompatible"];
export {binding0 as attachDashboardHost, binding1 as discoverDashboardHosts, binding2 as findDashboardHost, binding3 as nativeHostCompatible};
