const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4de40928340eb33061bf80bec20997967b3ec3ed1df291d8f3ac6303ded7bfab--MaraoCore.js')).core;
if (core.identity !== '4de40928340eb33061bf80bec20997967b3ec3ed1df291d8f3ac6303ded7bfab') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
