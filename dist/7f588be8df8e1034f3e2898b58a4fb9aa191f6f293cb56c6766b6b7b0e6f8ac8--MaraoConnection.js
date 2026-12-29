const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./7f588be8df8e1034f3e2898b58a4fb9aa191f6f293cb56c6766b6b7b0e6f8ac8--MaraoCore.js')).core;
if (core.identity !== '7f588be8df8e1034f3e2898b58a4fb9aa191f6f293cb56c6766b6b7b0e6f8ac8') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["dashboardEntityReady"];
const binding2 = module["isDashboardOfflineError"];
const binding3 = module["localConnectionReady"];
const binding4 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as dashboardEntityReady, binding2 as isDashboardOfflineError, binding3 as localConnectionReady, binding4 as observeDashboardConnection};
