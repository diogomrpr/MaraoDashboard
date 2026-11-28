export function lightColorCapabilities(state) {
  const attrs = state?.attributes || {};
  const modes = Array.isArray(attrs.supported_color_modes) ? attrs.supported_color_modes : [];
  const color = modes.some(mode => ['hs', 'xy', 'rgb', 'rgbw', 'rgbww'].includes(mode));
  const minKelvin = attrs.min_color_temp_kelvin, maxKelvin = attrs.max_color_temp_kelvin;
  const temperature = modes.includes('color_temp') && Number.isFinite(minKelvin)
    && Number.isFinite(maxKelvin) && minKelvin > 0 && maxKelvin > minKelvin;
  return {
    color, temperature,
    brightness: color || modes.some(mode => ['color_temp', 'brightness', 'white'].includes(mode)),
    minKelvin: temperature ? minKelvin : null,
    maxKelvin: temperature ? maxKelvin : null,
  };
}

// HA supplies converted RGB for HS, XY, RGBW, RGBWW and white-temperature modes.
export function lightColorAppearance(state) {
  const caps = lightColorCapabilities(state), rgb = state?.attributes?.rgb_color;
  if (state?.state !== 'on' || !(caps.color || caps.temperature) || !Array.isArray(rgb)
    || rgb.length !== 3 || !rgb.every(value => Number.isFinite(value) && value >= 0 && value <= 255)) return null;
  const foreground = colorForeground(rgb);
  const darkText = foreground === '#000';
  const background = `rgb(${rgb.map(Math.round).join(', ')})`;
  return { background, text:foreground, icon:foreground,
    iconBackground:darkText ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.18)', accent:background, unavailable:false };
}

function luminance(rgb) {
  const channels = rgb.map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}

export function colorForeground(rgb) {
  const brightness = luminance(rgb);
  const darkText = (brightness + .05) / .05 >= 1.05 / (brightness + .05);
  return darkText ? '#000' : '#fff';
}

export const lightRingStyles = `
.light-toggle-ring{position:absolute;left:50%;top:50%;box-sizing:border-box;width:18px;height:18px;border:2px solid currentColor;border-radius:50%;transform:translate(-50%,-50%);opacity:0;pointer-events:none}
`;
export const lightRingMarkup = '<i class="light-toggle-ring" aria-hidden="true"></i>';

const localToggles = new WeakMap();

export function clearLightToggle(surface) {
  const current = localToggles.get(surface);
  if (!current) return;
  localToggles.delete(surface);
  current.animation?.cancel();
}

function confirmLightToggle(surface, current) {
  if (!current.response || current.report !== current.response || current.animation) return;
  const ring = surface.querySelector('.light-toggle-ring');
  const preference = surface.ownerDocument?.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!ring?.isConnected || !ring.animate || surface.ownerDocument.hidden || preference?.matches) {
    clearLightToggle(surface);
    return;
  }
  const animation = ring.animate([
    {transform:'translate(-50%,-50%) scale(1)', opacity:1},
    {transform:'translate(-50%,-50%) scale(1.5556)', opacity:0},
  ], {duration:320, easing:'ease-out'});
  current.animation = animation;
  const stop = () => animation.cancel();
  preference?.addEventListener('change',stop);
  const clean = () => {
    preference?.removeEventListener('change',stop);
    if (localToggles.get(surface) === current) localToggles.delete(surface);
  };
  animation.finished.then(clean,clean);
}

// The service response and state update can arrive in either order. Only their shared HA
// context attributes the transition to this control. Repeated reports cannot replay it.
export function beginLightToggle(surface, state) {
  clearLightToggle(surface);
  if (!surface?.isConnected || !['on','off'].includes(state?.state) || !surface.querySelector('.light-toggle-ring')) return;
  const current = {lastState:state.state};
  localToggles.set(surface,current);
  return result => {
    if (localToggles.get(surface) !== current) return;
    current.response = result?.context?.id;
    if (typeof current.response !== 'string' || !current.response) { clearLightToggle(surface); return; }
    confirmLightToggle(surface,current);
  };
}

export function observeLightToggle(surface, state, ready) {
  const current = localToggles.get(surface);
  if (!current) return;
  if (!ready || !surface.isConnected || !['on','off'].includes(state?.state)) { clearLightToggle(surface); return; }
  const context = state.context?.id;
  if (state.state !== current.lastState) {
    current.lastState = state.state;
    current.report = context;
  } else if (current.report !== context) current.report = undefined;
  confirmLightToggle(surface,current);
}

const lightPaint = new WeakMap();

function opaqueRgb(color) {
  const match = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(color);
  return match && match.slice(1).map(Number);
}

function readableLightBlend(surface, view, from, to, ink) {
  const start = opaqueRgb(from), end = opaqueRgb(to);
  if (!start || !end) return false;
  // Each sRGB channel stays between its endpoints, but the darkest point
  // may be between two bright colors. Bound the entire blend per channel.
  const darkest = luminance(start.map((channel, index) => Math.min(channel, end[index])));
  const lightest = luminance(start.map((channel, index) => Math.max(channel, end[index])));
  const readable = color => {
    const rgb = opaqueRgb(color);
    if (!rgb) return false;
    const text = luminance(rgb);
    return darkest + .05 >= 4.5 * (text + .05) || text + .05 >= 4.5 * (lightest + .05);
  };
  if (!readable(ink)) return false;
  for (const label of surface.querySelectorAll('.state:not(.placeholder), .climate:not(.placeholder), .title')) {
    const style = view.getComputedStyle(label);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    if (Number(style.opacity) < 1 || !readable(style.color)) return false;
  }
  return true;
}

export function clearLightTint(surface) {
  lightPaint.get(surface)?.animation?.cancel();
  lightPaint.delete(surface);
}

// Capture the currently drawn tint before the renderer applies the next HA report.
// Sample foregrounds in the live theme; snap if the new ink cannot span both tints.
export function prepareLightTint(surface, identity, appearance, ready) {
  const background = appearance?.background || '', ink = appearance?.text || '';
  const previous = surface && lightPaint.get(surface);
  if (previous && previous.identity === identity && previous.background === background && previous.ink === ink && previous.ready === ready) return;
  const view = surface?.ownerDocument?.defaultView;
  const preference = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const canBlend = ready && previous?.ready && previous.identity === identity && surface?.isConnected
    && surface.animate && view?.getComputedStyle && !surface.ownerDocument.hidden && !preference?.matches;
  const before = canBlend ? view.getComputedStyle(surface) : null;
  const from = before?.backgroundColor;
  previous?.animation?.cancel();
  return target => {
    if (!target) return;
    const report = {identity, background, ink, ready};
    lightPaint.set(target, report);
    if (!from || target !== surface) return;
    const after = view.getComputedStyle(target), to = after.backgroundColor;
    if (from === to || !readableLightBlend(target, view, from, to, after.color)) return;
    const time = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(after.getPropertyValue('--marao-motion-light').trim());
    const animation = target.animate([{backgroundColor:from}, {backgroundColor:to}], {
      duration:time ? Number(time[1]) * (time[2] === 's' ? 1000 : 1) : 200,
      easing:after.getPropertyValue('--marao-motion-ease').trim() || 'cubic-bezier(0.23, 1, 0.32, 1)',
    });
    report.animation = animation;
    const stop = () => animation.cancel();
    preference?.addEventListener?.('change', stop);
    const clean = () => { preference?.removeEventListener?.('change', stop); delete report.animation; };
    animation.finished.then(clean, clean);
  };
}
