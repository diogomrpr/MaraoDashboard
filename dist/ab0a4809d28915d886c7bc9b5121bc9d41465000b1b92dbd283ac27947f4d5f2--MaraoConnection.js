const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ab0a4809d28915d886c7bc9b5121bc9d41465000b1b92dbd283ac27947f4d5f2--MaraoCore.js')).core;
if (core.identity !== 'ab0a4809d28915d886c7bc9b5121bc9d41465000b1b92dbd283ac27947f4d5f2') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
