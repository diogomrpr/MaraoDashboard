import test from 'node:test';
import assert from 'node:assert/strict';

test('only explicit, resolvable popup edges can be captured independently', async () => {
  const {downloadHints:h} = await import('../../frontend_src/download-hints.js');
  const views = [{path:'home', cards:[{popup_view:'room'}, {popup_view:'room'}]}, {path:'room'}];
  assert.deepEqual(h.dependencies({views}), [[1], []]);
  assert.equal(h.dependencies({views, strategy:{}}), null);
  assert.equal(h.dependencies({views:[...views, {path:'room'}]}), null);
  views[0].cards[0].popup_view = 'missing';
  assert.equal(h.dependencies({views}), null);
});

test('readiness requires mounted Marão content and settled descendants', async () => {
  const {downloadHints:h} = await import('../../frontend_src/download-hints.js');
  const prior = globalThis.customElements;
  try {
    globalThis.customElements = {get: tag => tag === 'marao-card'};
    const image = {localName:'img', complete:false, children:[]};
    const root = {localName:'marao-card', isConnected:true, childElementCount:1, children:[image]};
    assert.equal(h.ready(root), false);
    image.complete = true;
    assert.equal(h.ready(root), true);
    root._loading = true;
    assert.equal(h.ready(root), false);
    assert.equal(h.ready({isConnected:true, children:[]}), false);
  } finally { globalThis.customElements = prior; }
});
