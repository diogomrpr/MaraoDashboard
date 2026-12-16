const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./b64b8b8380f7eb29e2fb276f5ae837e640ca8eaa0c968734f433997182591757--MaraoCore.js')).core;
if (core.identity !== 'b64b8b8380f7eb29e2fb276f5ae837e640ca8eaa0c968734f433997182591757') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
