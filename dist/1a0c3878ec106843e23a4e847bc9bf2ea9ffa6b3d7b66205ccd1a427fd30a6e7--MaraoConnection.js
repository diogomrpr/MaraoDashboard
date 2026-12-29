const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1a0c3878ec106843e23a4e847bc9bf2ea9ffa6b3d7b66205ccd1a427fd30a6e7--MaraoCore.js')).core;
if (core.identity !== '1a0c3878ec106843e23a4e847bc9bf2ea9ffa6b3d7b66205ccd1a427fd30a6e7') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["dashboardEntityReady"];
const binding2 = module["isDashboardOfflineError"];
const binding3 = module["localConnectionReady"];
const binding4 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as dashboardEntityReady, binding2 as isDashboardOfflineError, binding3 as localConnectionReady, binding4 as observeDashboardConnection};
