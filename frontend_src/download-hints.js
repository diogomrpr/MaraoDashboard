// Download clients read these on demand. No observers, subscriptions or action calls.
function dependencies(config) {
  const views = config?.views;
  if (config?.strategy || !Array.isArray(views) || views.length > 512 ||
      views.some(view => !view || view.strategy)) return null;
  const routes = new Map(views.map((view, index) => [String(view.path || index), index]));
  if (routes.size !== views.length) return null;
  const edges = [];
  for (const view of views) {
    const targets = new Set();
    const pending = [view];
    const seen = new Set();
    while (pending.length) {
      const current = pending.pop();
      if (seen.has(current)) continue;
      seen.add(current);
      for (const [key, value] of Object.entries(current)) {
        if (key === 'popup_view' || key === 'linked_view' || key === 'view_path') {
          if (!routes.has(value)) return null;
          targets.add(routes.get(value));
        } else if (key === 'strategy' || key === 'linked_section') {
          return null;
        } else if (value && typeof value === 'object') pending.push(value);
      }
    }
    edges.push([...targets].sort((a,b) => a-b));
  }
  return edges;
}

function ready(root) {
  if (!root?.isConnected) return false;
  const pending = [root];
  let mounted = false;
  while (pending.length) {
    const element = pending.pop();
    const tag = element.localName;
    if (element.hidden) continue;
    if (element.getAttribute?.('aria-busy') === 'true' || element.hasUpdated === false ||
        element._loading || element._detailLoading || element.isUpdatePending ||
        (tag === 'img' && !element.complete) ||
        (tag === 'ha-circular-progress' && element.hasAttribute('active'))) return false;
    if (tag === 'hui-card' || tag === 'hui-badge') {
      const child = element._element || element.firstElementChild;
      if (!child?.localName.startsWith('marao-')) return false;
    }
    if (tag?.startsWith('marao-')) {
      if (!element.isConnected || !customElements.get(tag)) return false;
      const content = element.shadowRoot || element;
      if (!content.childElementCount) return false;
      mounted = true;
    }
    if (element.shadowRoot) pending.push(element.shadowRoot);
    for (const child of element.children) pending.push(child);
  }
  return mounted && root.ownerDocument?.fonts?.status !== 'loading';
}

export const downloadHints = Object.freeze({version:1, dependencies, ready});
