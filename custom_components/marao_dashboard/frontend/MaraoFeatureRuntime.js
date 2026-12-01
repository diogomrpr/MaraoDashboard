// Native card adapters and raw Lovelace views share the same optional renderers.
const features = new Map([
  ['custom:marao-schedules-runtime', 'MaraoSchedules.js'],
  ['custom:marao-floor-plan-card', 'MaraoFloorPlanCard.js'],
  ['custom:marao-camera-events-card', 'MaraoFrigateEventsCard.js'],
  ['custom:marao-frigate-events-card', 'MaraoFrigateEventsCard.js'],
  ['custom:marao-energy-period-card', 'MaraoRuntime.js'],
  ['custom:marao-state-timeline-card', 'MaraoRuntime.js'],
]);

export function installFeatureRuntime(load) {
  const state = window.MaraoDashboardRuntime ||= {};
  if (state.requestContent) return state;
  const requests = new Map();
  function request(file) {
    if (!requests.has(file)) requests.set(file, Promise.resolve().then(() => load(file)).catch(error => {
      requests.delete(file); // A later visit or a reopened sheet can retry a failed download.
      throw error;
    }));
    return requests.get(file);
  }
  state.requestContent = types => {
    if (!Array.isArray(types)) return state.ready;
    const files = new Set(types.map(type => features.get(type)).filter(Boolean));
    const needed = [...files].map(request);
    if (types.some(type => type?.startsWith('custom:marao-') && !features.has(type) && !customElements.get(type.slice(7)))) needed.push(state.ready);
    return Promise.all(needed);
  };
  state.loadViewContent = view => {
    const files = new Set();
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      if (['custom:marao-popup-card', 'custom:marao-native-popup-card'].includes(node.type) || node.template === 'md_popup_card') return;
      const file = features.get(node.type);
      if (file && !customElements.get(node.type.slice(7))) files.add(file);
      for (const children of [node.sections, node.cards, node.badges, node.elements]) {
        if (Array.isArray(children)) children.forEach(visit);
      }
      for (const child of [node.card, node.header, node.footer]) if (child) visit(child);
    }
    visit(view);
    if (!files.size) return;
    // HA renders an error card for each missing element. Let its healthy
    // siblings mount even when one dependency in this view or popup fails.
    return Promise.all([...files].map(file => request(file).catch(error => {
      console.error(`Marao could not load ${file}`, error);
    })));
  };
  return state;
}
