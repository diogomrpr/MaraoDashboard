const core = globalThis[Symbol.for('marao.frontendCore')] || (await import('./3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3--MaraoCore.js')).core;
if (core.identity !== '3ff4e5e12512d6d2a59caebf2002e6bf47a0bbfb30a63b979d9e9132cd674cd3') throw new Error('Marao frontend version changed. Reload this dashboard.');
const module = await core.loadCoreModule("MaraoTheme.js");
const binding0 = module["applyTheme"];
const binding1 = module["releaseTheme"];
export {binding0 as applyTheme, binding1 as releaseTheme};
