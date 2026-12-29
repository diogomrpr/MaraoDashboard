const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1b610f56dcfdcd24050b03a9ad0f0ce19b576a697da47a33ae4da6b92df09e84--MaraoCore.js')).core;
if (core.identity !== '1b610f56dcfdcd24050b03a9ad0f0ce19b576a697da47a33ae4da6b92df09e84') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["dashboardEntityReady"];
const binding2 = module["isDashboardOfflineError"];
const binding3 = module["localConnectionReady"];
const binding4 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as dashboardEntityReady, binding2 as isDashboardOfflineError, binding3 as localConnectionReady, binding4 as observeDashboardConnection};
