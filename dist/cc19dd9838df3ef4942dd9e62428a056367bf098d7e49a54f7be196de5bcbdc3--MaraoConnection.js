const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./cc19dd9838df3ef4942dd9e62428a056367bf098d7e49a54f7be196de5bcbdc3--MaraoCore.js')).core;
if (core.identity !== 'cc19dd9838df3ef4942dd9e62428a056367bf098d7e49a54f7be196de5bcbdc3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
