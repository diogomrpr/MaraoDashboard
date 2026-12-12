const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3--MaraoCore.js')).core;
if (core.identity !== '3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
