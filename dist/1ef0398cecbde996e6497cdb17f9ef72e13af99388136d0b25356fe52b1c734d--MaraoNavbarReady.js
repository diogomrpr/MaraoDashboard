const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d--MaraoCore.js')).core;
if (core.identity !== '1ef0398cecbde996e6497cdb17f9ef72e13af99388136d0b25356fe52b1c734d') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoNavbarReady.js");
const binding0 = module["navbarHasUsableDestination"];
export {binding0 as navbarHasUsableDestination};
