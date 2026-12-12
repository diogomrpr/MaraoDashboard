const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./676d913e81a99772ca045127dc66950d74454f9051fcb99d6c8bd5533961b547--MaraoCore.js')).core;
if (core.identity !== '676d913e81a99772ca045127dc66950d74454f9051fcb99d6c8bd5533961b547') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoConnection.js");
const binding0 = module["dashboardConnectionStatus"];
const binding1 = module["isDashboardOfflineError"];
const binding2 = module["localConnectionReady"];
const binding3 = module["observeDashboardConnection"];
export {binding0 as dashboardConnectionStatus, binding1 as isDashboardOfflineError, binding2 as localConnectionReady, binding3 as observeDashboardConnection};
