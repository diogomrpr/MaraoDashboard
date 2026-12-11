const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./d8d37c34a465adcc6d784daf82eb3fbd87d5bc9c2b68f817d4c5447f1794f71d--MaraoCore.js')).core;
if (core.identity !== 'd8d37c34a465adcc6d784daf82eb3fbd87d5bc9c2b68f817d4c5447f1794f71d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
