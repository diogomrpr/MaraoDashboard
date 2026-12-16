const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./5be797ec233e36e78e0628dc1e73b693a2a94d71b61f6365c33cf7c5eb95f29d--MaraoCore.js')).core;
if (core.identity !== '5be797ec233e36e78e0628dc1e73b693a2a94d71b61f6365c33cf7c5eb95f29d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
