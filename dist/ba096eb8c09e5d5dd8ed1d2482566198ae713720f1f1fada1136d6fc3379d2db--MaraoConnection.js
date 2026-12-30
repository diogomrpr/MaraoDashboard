const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db--MaraoCore.js')).core;
if (core.identity !== 'ba096eb8c09e5d5dd8ed1d2482566198ae713720f1f1fada1136d6fc3379d2db') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["dashboardEntityReady"];
const binding2 = module["isDashboardOfflineError"];
const binding3 = module["localConnectionReady"];
const binding4 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as dashboardEntityReady, binding2 as isDashboardOfflineError, binding3 as localConnectionReady, binding4 as observeDashboardConnection};
