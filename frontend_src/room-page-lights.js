const containers = new Set(['grid', 'horizontal-stack', 'vertical-stack', 'custom:marao-control-grid']);

export function lightSourceError(card) {
  if (!Object.hasOwn(card, 'light_source_pages')) return;
  const room = card.template === 'md_room_card';
  if (!room && !(card.template === 'md_entity_group_card' && card.entity_type === 'light')) {
    return 'Only Room cards and light groups can follow room pages.';
  }
  const paths = card.light_source_pages;
  if (!Array.isArray(paths) || !paths.length || (room && paths.length !== 1) ||
      paths.some(path => typeof path !== 'string' || !path.trim()) || new Set(paths).size !== paths.length) {
    return room ? 'Choose one room page.' : 'Choose distinct room pages.';
  }
}

function collectLights(cards, lights) {
  for (const card of cards || []) {
    if (!card) continue;
    if (containers.has(card.type)) {
      collectLights(card.cards, lights);
      continue;
    }
    const marao = card.type === 'custom:marao-light-card' ||
      (card.type === 'custom:marao-card' && ['md_light_card', 'hc_light_card'].includes(card.template));
    if (!marao && card.type !== 'light' && card.type !== 'tile') continue;
    const id = marao ? card.entity_id || card.entity : card.entity;
    if (typeof id === 'string' && /^light\.[a-z0-9_]+$/.test(id)) lights.add(id);
  }
}

export function resolveRoomPageLights(paths, dashboard) {
  if (paths === undefined) return;
  const ids = new Set();
  for (const path of paths) {
    const matches = dashboard?.views?.filter(view => view.path === path) || [];
    if (matches.length !== 1 || matches[0].strategy) return { ids: [], missing: path };
    const view = matches[0];
    collectLights(view.cards, ids);
    for (const section of view.sections || []) collectLights(section.cards, ids);
  }
  return { ids: [...ids] };
}
