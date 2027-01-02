const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea--MaraoCore.js')).core;
if (core.identity !== '4254a93cc3728f0ce5f3e18aae1c8fc3f9800dc7f0f6896678341dad39d549ea') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["dashboardEntityReady"];
const binding2 = module["isDashboardOfflineError"];
const binding3 = module["localConnectionReady"];
const binding4 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as dashboardEntityReady, binding2 as isDashboardOfflineError, binding3 as localConnectionReady, binding4 as observeDashboardConnection};
