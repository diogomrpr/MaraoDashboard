const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d--MaraoCore.js')).core;
if (core.identity !== '1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
