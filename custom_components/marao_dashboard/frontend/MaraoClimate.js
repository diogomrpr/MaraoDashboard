import { languageCode, formatLocale } from './MaraoLocale.js';
export const climatePickerStyles = `
.marao-popup-sheet:has(>.marao-climate-picker){position:relative}
.marao-climate-picker{position:absolute;inset:var(--marao-popup-header-height) 0 0;z-index:2;display:flex;flex-direction:column;box-sizing:border-box;min-height:0;padding:0 12px 12px;overflow:hidden;background:var(--ha-card-background,var(--card-background-color));color:var(--primary-text-color);font:inherit}
.marao-popup-sheet[data-climate-surface]{--climate-detail-inset:16px}
.marao-popup-sheet[data-climate-surface=""]{--climate-selector-width:max(60px,3.25rem);--marao-popup-bottom-gap:var(--climate-detail-inset)}
.marao-popup-sheet[data-climate-surface=""]>.marao-popup-head{gap:12px;padding:12px var(--climate-detail-inset) 4px}
.marao-popup-sheet[data-climate-surface=""]:not([data-inline-climate-mode]) .marao-popup-close{margin-inline:calc((var(--climate-selector-width) - 48px) / 2)}
.marao-popup-sheet[data-climate-surface]:not([data-climate-return-measure]):has(>.climate-duration-sheet){min-block-size:min(var(--marao-popup-max-height),calc(var(--marao-popup-header-height) + max(260px,16.5rem)))}
.marao-popup-sheet[data-climate-surface=""]>.marao-popup-scroll{padding-inline:var(--climate-detail-inset)}
.marao-popup-sheet[data-climate-surface=""]>.marao-climate-picker,
.marao-popup-sheet[data-climate-surface]>.climate-duration-sheet{padding-inline:var(--climate-detail-inset);background:inherit;color:inherit}
.marao-popup-sheet[data-climate-surface]>.marao-popup-head :is(.climate-picker-back,.marao-popup-close){background:color-mix(in srgb,currentColor 12%,transparent);color:inherit}
.marao-popup-sheet[data-inline-climate-mode]{animation:none}
.marao-popup-sheet[data-inline-climate-mode]>.marao-popup-scroll{display:none}
.marao-popup-sheet[data-inline-climate-mode]>.marao-climate-mode-view{position:relative;inset:auto;padding-block:8px max(16px,env(safe-area-inset-bottom,0px))}
.marao-popup-sheet:not([data-climate-return-measure])>.marao-popup-head:has(>.climate-picker-heading)>h2,
[data-climate-return-measure]>.marao-popup-head>.climate-picker-heading{display:none}
.climate-picker-heading{display:flex;align-items:center;gap:12px;min-width:0;flex:1}
.climate-picker-back{display:grid;place-items:center;box-sizing:border-box;flex:0 0 48px;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:var(--secondary-background-color);color:inherit;cursor:pointer;--mdc-icon-size:24px}
.climate-picker-back:focus,.climate-duration-sheet button:focus{outline:none}
.marao-popup-sheet:has(>.climate-duration-sheet)>.marao-popup-head{z-index:3;background:transparent}
.marao-popup-sheet:has(>.climate-duration-sheet)>.marao-popup-scroll{isolation:isolate}
.marao-climate-mode-view button{box-sizing:border-box;display:flex;align-items:center;gap:12px;min-width:48px;min-height:48px;border:0;border-radius:var(--marao-control-radius,16px);background:var(--secondary-background-color);color:var(--primary-text-color);font:inherit;text-align:start;overflow-wrap:anywhere;cursor:pointer}
.marao-climate-mode-view button:focus{outline:none}
.marao-climate-mode-view ha-icon{flex:none;--mdc-icon-size:24px}
.climate-mode-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:8px;min-height:0;overflow:auto;overscroll-behavior:contain}
.climate-mode-choices button{width:100%;gap:8px;padding:10px 12px}
.climate-mode-choices button span{min-width:0}
.climate-mode-choices button[aria-pressed=true]{background:var(--primary-color);color:var(--text-primary-color,var(--primary-text-color));font-weight:var(--font-weight-primary,700)}

.climate-duration-sheet{container:climate-duration / size;overflow:auto;overscroll-behavior:contain}
.climate-duration-form{--wheel-row:max(48px,2.7rem);--wheel-padding:var(--wheel-row);display:flex;flex:1 0 auto;flex-direction:column;justify-content:center;gap:10px;padding-block:4px}
@container climate-duration (min-height:350px){.climate-duration-form{--wheel-padding:calc(var(--wheel-row) * 2)}}
  .climate-duration-sheet .duration-labels,.climate-duration-sheet .duration-wheels {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));text-align:center;}
  .climate-duration-sheet .duration-labels {font-size:var(--font-size-secondary,1rem);font-weight:600;overflow-wrap:anywhere;}
  .climate-duration-sheet .duration-wheels {isolation:isolate;position:relative;background:var(--secondary-background-color);border-radius:var(--ha-card-border-radius,20px);overflow:hidden;}
  .climate-duration-sheet .duration-wheels::before {content:'';position:absolute;inset:50% 6px auto;height:var(--wheel-row);transform:translateY(-50%);background:var(--ha-card-background,var(--card-background-color));border-radius:14px;box-shadow:inset 0 0 0 1px var(--divider-color);pointer-events:none;}
  .climate-duration-sheet .duration-wheel {position:relative;height:calc(var(--wheel-padding) * 2 + var(--wheel-row));overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scroll-snap-type:y mandatory;scrollbar-width:none;outline:none;mask-image:linear-gradient(to bottom,transparent,#000 22%,#000 78%,transparent);}
  .climate-duration-sheet .duration-wheel::-webkit-scrollbar {display:none;}
  .climate-duration-sheet .duration-wheel::before,.climate-duration-sheet .duration-wheel::after {content:'';display:block;height:var(--wheel-padding);}
  .climate-duration-sheet .duration-wheel span {display:grid;place-items:center;height:var(--wheel-row);scroll-snap-align:center;font-size:1.35rem;font-variant-numeric:tabular-nums;color:var(--secondary-text-color);cursor:pointer;user-select:none;}
  .climate-duration-sheet .duration-wheel [data-selected] {color:var(--primary-text-color);font-size:1.7rem;font-weight:700;}
  .climate-duration-sheet .duration-confirm {box-sizing:border-box;width:100%;min-height:48px;border:0;cursor:pointer;font:inherit;padding:8px 16px;border-radius:24px;background:var(--primary-color);color:var(--text-primary-color);font-weight:700;overflow-wrap:anywhere;}
  .climate-duration-sheet .duration-confirm:disabled {opacity:.5;cursor:default;}
`;

const durationPickers = new WeakMap();

export function prepareClimateDurationExit(view) {
  const picker = durationPickers.get(view);
  view.inert = true;
  if (picker?.stopReturn) picker.stopReturn(true);
  else picker?.stopEntrance?.(true);
  if (picker) picker.dismissing = true;
  return picker?.finishExit;
}

function durationOutline(topLeft, topRight, top, bottomLeft, bottomRight, bottom, radius) {
  // Keep the command sequence identical so the rounded corners and curved sides interpolate together.
  const corner = radius * (1 - 0.55228475);
  const upper = top + radius;
  const lower = bottom - radius;
  const upperControl = upper + (lower - upper) * .44;
  const lowerControl = lower - (lower - upper) * .44;
  return `path("M ${topLeft + radius} ${top} H ${topRight - radius}
    C ${topRight - corner} ${top} ${topRight} ${top + corner} ${topRight} ${upper}
    C ${topRight} ${upperControl} ${bottomRight} ${lowerControl} ${bottomRight} ${lower}
    C ${bottomRight} ${bottom - corner} ${bottomRight - corner} ${bottom} ${bottomRight - radius} ${bottom}
    H ${bottomLeft + radius}
    C ${bottomLeft + corner} ${bottom} ${bottomLeft} ${bottom - corner} ${bottomLeft} ${lower}
    C ${bottomLeft} ${lowerControl} ${topLeft} ${upperControl} ${topLeft} ${upper}
    C ${topLeft} ${top + corner} ${topLeft + corner} ${top} ${topLeft + radius} ${top} Z")`.replace(/\s+/g, ' ');
}

// Translate an interpolated outline into a resized body's coordinate space.
function moveDurationOutline(path, dx, dy) {
  return path.replace(/([MLHVC])([^MLHVCZ]+)|Z/g, (segment, command, values) => {
    if (!command) return segment;
    let index = 0;
    return command + values.replace(/-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi, value => {
      const shift = command === 'H' ? dx : command === 'V' ? dy : index++ % 2 === 0 ? dx : dy;
      return String(Number(value) + shift);
    });
  });
}

function durationMotionPosition(element, translate) {
  const [x = 0, y = 0] = translate === 'none' ? [] : translate.split(/\s+/).map(parseFloat);
  const {left, top, width, height} = element.getBoundingClientRect();
  return {left:left - x, top:top - y, width, height, x, y};
}

function retargetDurationTranslate(previous, current) {
  return `${current.x + previous.left - current.left}px ${current.y + previous.top - current.top}px`;
}

function durationGeometry(bounds, start, buttonRadius, minimumTop = -Infinity) {
  const left = start.left - bounds.left;
  const right = start.right - bounds.left;
  const top = start.top - bounds.top;
  const bottom = start.bottom - bounds.top;
  const peak = Math.max(minimumTop, top - Math.max(top * .56, Math.min(16, start.height / 4)));
  const radius = Math.min(buttonRadius, start.width / 2, start.height / 2);
  const mix = (from, to, amount) => from + (to - from) * amount;
  const outline = (upperWidth, upper, lowerWidth, lowerLift, roundness, overlap = 0) => {
    const lower = Math.max(mix(bottom, bounds.height, lowerLift), upper + Math.min(start.height, bounds.height));
    return durationOutline(
      mix(left, 0, upperWidth), mix(right, bounds.width, upperWidth), upper + overlap,
      mix(left, 0, lowerWidth), mix(right, bounds.width, lowerWidth), lower + overlap,
      radius * roundness,
    );
  };
  return {left, right, top, bottom, peak, outlines: (overlap = 0) => [
    outline(0, top, 0, 0, 1, overlap),
    outline(.67, peak, .06, .04, .8, overlap),
    outline(.96, peak * .14, .46, .42, .42, overlap),
    outline(1, 0, 1, 1, 0, overlap),
  ]};
}

function durationColors(surface, button, overlap) {
  const unfoldingColor = `color-mix(in srgb,${surface} 90%,currentColor)`;
  const originColor = button === surface
    ? `color-mix(in srgb,${surface} 70%,currentColor)`
    : overlap ? unfoldingColor : button;
  return {originColor, unfoldingColor};
}

function animateDurationEntrance(view, picker, start, buttonRadius, backgroundColor, sheet, header, originalSheet) {
  const bounds = view.getBoundingClientRect();
  if (!view.animate || !start.width || !start.height || !bounds.width || !bounds.height) return;
  const {left, right, top, bottom, peak, outlines} = durationGeometry(bounds, start, buttonRadius);
  // Lift even when a wrapped heading puts the final body below the trigger.
  // Extend the paint area through the peak, keeping the form at its final size.
  let overlap = Math.max(0, -peak);
  const extendPaint = () => {
    view.style.marginTop = `-${overlap}px`;
    view.style.paddingTop = `${overlap}px`;
  };
  if (overlap) extendPaint();
  const [origin, lift, unfold, full] = outlines(overlap);
  const timing = {duration:300, easing:'cubic-bezier(.36,0,.2,1)', fill:'backwards'};
  // Hold the final clip until the temporary paint extension has been removed.
  const clipTiming = {...timing, fill:'both'};
  const surfaceColor = picker.surfaceColor = getComputedStyle(view).backgroundColor;
  const {originColor, unfoldingColor} = durationColors(surfaceColor, backgroundColor, overlap);
  let clip = view.animate([
    {clipPath:origin, backgroundColor:originColor},
    {clipPath:lift, backgroundColor:unfoldingColor, offset:.34},
    {clipPath:unfold, offset:.68},
    {clipPath:full},
  ], clipTiming);
  const nudge = delta => Math.max(-18, Math.min(18, delta * .2));
  const content = view.firstElementChild;
  let form = content.animate([
    {opacity:0, translate:`${nudge((left + right - bounds.width) / 2)}px ${overlap ? 0 : nudge((top + bottom - bounds.height) / 2)}px`},
    {opacity:.25, offset:.34},
    {opacity:1, translate:'0px 0px'},
  ], timing);
  let paintBounds = view.getBoundingClientRect();
  let sheetBounds = sheet.getBoundingClientRect();
  // Ignore scrolling when comparing the form's layout positions.
  const measureForm = translate => {
    const position = durationMotionPosition(content, translate);
    position.left += view.scrollLeft;
    position.top += view.scrollTop;
    return position;
  };
  let formPosition = measureForm(getComputedStyle(content).translate);
  let headerPosition = durationMotionPosition(header, getComputedStyle(header).translate);
  // Wrapping can shift the centered controls inside the header and form independently.
  const measureControl = ({element, container, centerInline}) => {
    const position = durationMotionPosition(element, getComputedStyle(element).translate);
    const {left, top} = container.getBoundingClientRect();
    position.left -= left;
    if (centerInline) position.left += position.width / 2;
    position.top += position.height / 2 - top;
    return position;
  };
  const wheels = content.querySelector('.duration-wheels');
  const controls = [
    ...Array.from(header.querySelectorAll('.climate-picker-heading > *, .marao-popup-close'), element => ({element, container:header})),
    ...Array.from(content.children, element => ({element, container:content})),
    // Keep the shared band with the form and compensate each wheel's center for column resizing.
    ...Array.from(wheels.children, element => ({element, container:wheels, centerInline:true})),
  ];
  for (const control of controls) control.position = measureControl(control);
  let remainingTime = timing.duration;
  const growth = Math.max(0, originalSheet.top - sheetBounds.top);
  const savedSheetClip = sheet.style.clipPath || '';
  const savedHeaderTranslate = header.style.translate || '';
  let shell, headingMotion;
  const animateShell = (inset, motionTiming) => sheet.animate([
    {clipPath:`inset(${inset}px 0 0 round 36px)`},
    {clipPath:'inset(0px 0 0 round 36px)'},
  ], motionTiming);
  const animateHeading = (translate, motionTiming) => header.animate([
    {translate}, {translate:'0px 0px'},
  ], motionTiming);
  if (growth && sheet.animate && header.animate) {
    shell = animateShell(growth, timing);
    headingMotion = animateHeading(`0px ${growth}px`, timing);
  }
  const resize = new ResizeObserver(() => {
    let current = view.getBoundingClientRect();
    const currentSheet = sheet.getBoundingClientRect();
    const controlPositions = controls.map(measureControl);
    if (current.width === paintBounds.width && current.height === paintBounds.height &&
        current.left === paintBounds.left && current.top === paintBounds.top &&
        currentSheet.top === sheetBounds.top && controls.every(({position}, index) => {
          const next = controlPositions[index];
          return Math.abs(position.left - next.left) < .01 && Math.abs(position.top - next.top) < .01;
        })) return;
    remainingTime = Math.max(1, remainingTime - (Number(clip.currentTime) || 0));
    if (current.top > paintBounds.top) {
      // A taller heading can move the body below the outline that is still visible.
      overlap += current.top - paintBounds.top;
      extendPaint();
      current = view.getBoundingClientRect();
    }
    const painted = getComputedStyle(view);
    const paintedContent = getComputedStyle(content);
    const currentForm = measureForm(paintedContent.translate);
    const currentHeader = durationMotionPosition(header, getComputedStyle(header).translate);
    const frame = {clipPath:moveDurationOutline(painted.clipPath, paintBounds.left - current.left, paintBounds.top - current.top), backgroundColor:painted.backgroundColor};
    const contentFrame = {opacity:paintedContent.opacity, translate:retargetDurationTranslate(formPosition, currentForm)};
    const inset = shell ? parseFloat(getComputedStyle(sheet).clipPath.match(/inset\(\s*(-?[\d.]+)px/)?.[1]) || 0 : 0;
    const shellInset = Math.max(0, inset + sheetBounds.top - currentSheet.top);
    const headerTranslate = retargetDurationTranslate(headerPosition, currentHeader);
    clip.cancel();
    form.cancel();
    shell?.cancel();
    headingMotion?.cancel();
    const nextTiming = {...timing, duration:remainingTime};
    clip = view.animate([frame, {clipPath:durationOutline(0, current.width, overlap, 0, current.width, current.height, 0)}], {...clipTiming, duration:remainingTime});
    form = content.animate([contentFrame, {opacity:1, translate:'0px 0px'}], nextTiming);
    shell = shellInset && sheet.animate ? animateShell(shellInset, nextTiming) : null;
    headingMotion = headerTranslate !== '0px 0px' && header.animate ? animateHeading(headerTranslate, nextTiming) : null;
    controls.forEach((control, index) => {
      const position = controlPositions[index];
      const translate = retargetDurationTranslate(control.position, position);
      control.motion?.cancel();
      control.motion = translate === '0px 0px' ? null : control.element.animate([
        {translate}, {translate:'0px 0px'},
      ], nextTiming);
      control.position = position;
    });
    paintBounds = current;
    sheetBounds = currentSheet;
    formPosition = currentForm;
    headerPosition = currentHeader;
    clip.onfinish = finish;
  });
  function cleanup() {
    resize.disconnect();
    for (const control of controls) control.motion?.cancel();
    if (!view.inert && overlap) {
      view.style.marginTop = '';
      view.style.paddingTop = '';
    }
    picker.stopEntrance = null;
  }
  function finish() {
    if (this !== clip || !picker.stopEntrance) return;
    cleanup();
    clip.cancel();
  }
  picker.stopEntrance = freeze => {
    if (freeze) {
      // Keep the painted frame while the containing thermostat slides out.
      const {clipPath, backgroundColor} = getComputedStyle(view);
      const {opacity, translate} = getComputedStyle(content);
      Object.assign(view.style, {clipPath, backgroundColor});
      Object.assign(content.style, {opacity, translate});
      if (shell) sheet.style.clipPath = getComputedStyle(sheet).clipPath;
      if (headingMotion) header.style.translate = getComputedStyle(header).translate;
      for (const control of controls) {
        if (!control.motion) continue;
        control.savedTranslate = control.element.style.translate || '';
        control.element.style.translate = getComputedStyle(control.element).translate;
      }
    }
    clip.cancel();
    form.cancel();
    shell?.cancel();
    headingMotion?.cancel();
    cleanup();
  };
  picker.entranceControls = () => controls.filter(control => control.savedTranslate !== undefined);
  picker.restoreEntrance = () => {
    if (view.inert) {
      if (shell) sheet.style.clipPath = savedSheetClip;
      if (headingMotion) header.style.translate = savedHeaderTranslate;
      for (const {element, savedTranslate} of controls) {
        if (savedTranslate !== undefined) element.style.translate = savedTranslate;
      }
    }
  };
  clip.onfinish = finish;
  resize.observe(view);
  resize.observe(sheet);
  for (const {element} of controls) resize.observe(element);
}

function timerViewport(scroll) {
  const bounds = scroll.getBoundingClientRect();
  const left = bounds.left + scroll.clientLeft;
  const top = bounds.top + scroll.clientTop;
  return {left, top, right:left + scroll.clientWidth, bottom:top + scroll.clientHeight};
}

function visibleTimerTrigger(trigger, scroll) {
  if (!trigger?.isConnected || trigger.disabled) return null;
  const {visibility} = getComputedStyle(trigger);
  if (visibility === 'hidden' || visibility === 'collapse') return null;
  const bounds = trigger.getBoundingClientRect();
  const area = timerViewport(scroll);
  return bounds.width && bounds.height && bounds.right > area.left && bounds.left < area.right &&
    bounds.bottom > area.top && bounds.top < area.bottom ? trigger : null;
}

function measureDurationDestination(sheet, header, scroll, trigger) {
  const {scrollTop, scrollLeft} = scroll;
  // Resolve the real flex layout synchronously without detaching the picker or painting a frame.
  sheet.setAttribute('data-climate-return-measure', '');
  try {
    const start = trigger.getBoundingClientRect();
    const area = timerViewport(scroll);
    const top = sheet.getBoundingClientRect().top;
    const heading = durationMotionPosition(header, getComputedStyle(header).translate);
    const close = sheet.querySelector('.marao-popup-close');
    const closePosition = durationMotionPosition(close, getComputedStyle(close).translate);
    return {start, area, top, headerTop:heading.top, closeTop:closePosition.top - heading.y};
  } finally {
    sheet.removeAttribute('data-climate-return-measure');
    scroll.scrollTop = scrollTop;
    scroll.scrollLeft = scrollLeft;
  }
}

function animateDurationReturn(view, sheet, header, scroll, picker, getTrigger, finish) {
  const content = view.firstElementChild;
  const close = sheet.querySelector('.marao-popup-close');
  const interrupted = Boolean(picker.stopEntrance);
  const surface = interrupted ? picker.surfaceColor : getComputedStyle(view).backgroundColor;
  picker.stopEntrance?.(true);
  const controls = new Map(picker.entranceControls?.().map(({element, savedTranslate}) => [element, savedTranslate]));
  if (!controls.has(close)) controls.set(close, close.style.translate || '');
  let clip, form, geometry, observedTrigger, previousSheetTop;
  let auxiliary = [];
  let remaining = 300;
  const resize = new ResizeObserver(retarget);
  resize.observe(view);
  resize.observe(header);
  resize.observe(scroll);
  scroll.addEventListener('scroll', retarget);

  function stop(freeze) {
    resize.disconnect();
    scroll.removeEventListener('scroll', retarget);
    if (freeze && clip) {
      const {clipPath, backgroundColor} = getComputedStyle(view);
      const {opacity, translate} = getComputedStyle(content);
      Object.assign(view.style, {clipPath, backgroundColor});
      Object.assign(content.style, {opacity, translate});
      const saved = auxiliary.map(({element, property}) => {
        const value = element.style[property];
        element.style[property] = getComputedStyle(element)[property];
        return {element, property, value};
      });
      picker.restoreReturn = () => {
        for (const {element, property, value} of saved) element.style[property] = value;
      };
    }
    clip?.cancel();
    form?.cancel();
    for (const {motion} of auxiliary) motion.cancel();
    picker.stopReturn = picker.retargetReturn = null;
  }

  function retarget() {
    if (!picker.stopReturn) return;
    const trigger = getTrigger();
    if (!trigger?.isConnected || !view.isConnected) { finish(); return; }
    if (trigger !== observedTrigger) {
      if (observedTrigger) resize.unobserve(observedTrigger);
      resize.observe(trigger);
      observedTrigger = trigger;
    }
    const destination = measureDurationDestination(sheet, header, scroll, trigger);
    const {start, area} = destination;
    const sheetTop = sheet.getBoundingClientRect().top;
    const headerPosition = durationMotionPosition(header, getComputedStyle(header).translate);
    const closePosition = durationMotionPosition(close, getComputedStyle(close).translate);
    const before = view.getBoundingClientRect();
    const painted = getComputedStyle(view);
    const current = {clipPath:painted.clipPath, backgroundColor:painted.backgroundColor};
    const paintedContent = getComputedStyle(content);
    const contentFrame = {opacity:paintedContent.opacity, translate:paintedContent.translate};
    const padding = parseFloat(view.style.paddingTop) || 0;
    const body = {left:before.left, top:before.top + padding, width:before.width, height:before.height - padding};
    if (!start.width || !start.height || !body.width || body.height <= 0 ||
        start.left < Math.max(body.left, area.left) || start.right > Math.min(body.left + body.width, area.right) ||
        start.top < Math.max(sheetTop, area.top) || start.bottom > Math.min(body.top + body.height, area.bottom)) {
      finish();
      return;
    }
    const {backgroundColor, borderTopLeftRadius} = getComputedStyle(trigger);
    const shape = durationGeometry(body, start, parseFloat(borderTopLeftRadius) || 0, sheetTop - body.top);
    const overlap = Math.max(padding, -shape.peak, body.top - start.top);
    const paintTop = body.top - overlap;
    const growth = Math.max(0, destination.top - sheetTop);
    const headerY = destination.headerTop - headerPosition.top;
    const closeY = destination.closeTop - closePosition.top + headerPosition.y - headerY;
    const coordinates = [before.left, paintTop, before.width, body.height, overlap, start.left, start.top,
      start.width, start.height, growth, headerY, closeY, backgroundColor, borderTopLeftRadius];
    if (coordinates.every((value, index) => Math.abs(value - geometry?.[index]) < .01 || value === geometry?.[index])) return;

    if (overlap !== padding) {
      view.style.marginTop = `-${overlap}px`;
      view.style.paddingTop = `${overlap}px`;
    }
    const [origin, lift, unfold, full] = shape.outlines(overlap);
    const {originColor, unfoldingColor} = durationColors(surface, backgroundColor, overlap);
    const continuing = clip || interrupted;
    current.clipPath = continuing && current.clipPath.startsWith('path(')
      ? moveDurationOutline(current.clipPath, (geometry?.[0] ?? before.left) - before.left, (geometry?.[1] ?? before.top) - paintTop)
      : full;
    const frames = continuing ? [current, {backgroundColor:unfoldingColor, offset:.66}] : [
      current, {clipPath:unfold, offset:.32}, {clipPath:lift, backgroundColor:unfoldingColor, offset:.66},
    ];
    frames.push({clipPath:origin, backgroundColor:originColor});
    const inset = value => `inset(${value}px 0 0 round 36px)`;
    const shellInset = parseFloat(getComputedStyle(sheet).clipPath.match(/inset\(\s*(-?[\d.]+)px/)?.[1]) || 0;
    const tracks = [
      {element:sheet, property:'clipPath', from:inset(Math.max(0, shellInset + (geometry ? previousSheetTop - sheetTop : 0))), to:inset(growth)},
      {element:header, property:'translate', from:`${headerPosition.x}px ${headerPosition.y}px`, to:`0px ${headerY}px`},
      ...Array.from(controls, ([element, saved]) => {
        const from = getComputedStyle(element).translate;
        return {element, property:'translate', from:from === 'none' ? '0px 0px' : from,
          to:element === close ? `0px ${closeY}px` : saved || '0px 0px'};
      }),
    ];
    remaining = Math.max(1, remaining - (Number(clip?.currentTime) || 0));
    clip?.cancel();
    form?.cancel();
    for (const {motion} of auxiliary) motion.cancel();
    const timing = {duration:remaining, easing:'cubic-bezier(.8,0,.64,1)', fill:'both'};
    clip = view.animate(frames, timing);
    form = content.animate([contentFrame, {opacity:0}], timing);
    auxiliary = tracks.filter(({from, to}) => from !== to).map(({element, property, from, to}) =>
      ({element, property, motion:element.animate([{[property]:from}, {[property]:to}], timing)}));
    clip.onfinish = function () {
      if (this !== clip || !picker.stopReturn) return;
      // The button can move without resizing, for example when a preceding card reflows.
      retarget();
      if (this === clip && picker.stopReturn) finish();
    };
    geometry = coordinates;
    previousSheetTop = sheetTop;
  }
  picker.stopReturn = stop;
  picker.retargetReturn = retarget;
  retarget();
}

// Both pickers use the thermostat's existing modal, header, focus trap and close button.
function openPickerView(sheet, trigger, view, {backLabel, haptic, onClose, managedPalette, canReturnToSubmittedTimer}, update) {
  const header = sheet.querySelector('.marao-popup-head');
  const scroll = sheet.querySelector('.marao-popup-scroll');
  const start = trigger.getBoundingClientRect();
  const originalSheet = sheet.getBoundingClientRect();
  const durationPicker = view.classList.contains('climate-duration-sheet');
  const triggerStyle = durationPicker ? getComputedStyle(trigger) : null;
  const buttonRadius = parseFloat(triggerStyle?.borderTopLeftRadius) || 0;
  const buttonBackground = triggerStyle?.backgroundColor;
  const source = trigger.dataset.pickerSource;
  const wasInert = scroll.inert;
  const standalone = sheet.hasAttribute('data-inline-climate-mode');
  const duration = durationPicker ? {finishExit: () => removePicker(false), stopEntrance: null} : null;
  // Hide the source in its grid slot before a taller heading can move it.
  if (durationPicker) trigger.setAttribute('aria-expanded', 'true');
  // Managed layouts keep their authored surface outside the duration picker.
  const originalColors = durationPicker && managedPalette
    ? {background:sheet.style.background, color:sheet.style.color} : null;
  if (originalColors) sheet.dataset.climateSurface = 'managed';
  let heading, back, liveTrigger = trigger, submitted = false;
  if (standalone) {
    // The sheet already has its own Mode heading and Close control.
    view.removeAttribute('role');
    view.removeAttribute('aria-label');
  } else {
    heading = document.createElement('div');
    heading.className = 'climate-picker-heading';
    heading.innerHTML = '<button type="button" class="climate-picker-back"><ha-icon icon="mdi:arrow-left" aria-hidden="true"></ha-icon></button><h2></h2>';
    back = heading.querySelector('button');
    back.setAttribute('aria-label', backLabel);
    back.onclick = () => { if (!view.inert) { haptic('heavy'); close(); } };
    heading.querySelector('h2').textContent = view.getAttribute('aria-label');
    header.prepend(heading);
  }
  view.classList.add('marao-climate-picker');
  sheet.append(view);
  scroll.inert = true;
  if (durationPicker) {
    durationPickers.set(view, duration);
    // Measure against the timer heading now, before the popup's header observer runs.
    sheet.parentElement.style.setProperty('--marao-popup-header-height', `${header.getBoundingClientRect().height}px`);
  }

  function close(returnFocus = true, startTimer) {
    if (duration?.dismissing || !view.parentNode) return;
    if (!returnFocus) { removePicker(false); return; }
    if (view.inert) return;
    if (!duration) { removePicker(true); return; }
    submitted = Boolean(startTimer);
    view.inert = true;
    back.disabled = true;
    let finishImmediately = true;
    let dispatching = true;
    if (view.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sheet.querySelector('.marao-popup-close')?.focus({preventScroll:true});
      finishImmediately = false;
      // If the destination is offscreen, finish after the synchronous service rerender.
      animateDurationReturn(view, sheet, header, scroll, duration, () => liveTrigger, () => {
        if (dispatching) finishImmediately = true;
        else removePicker(true);
      });
    }
    startTimer?.();
    dispatching = false;
    if (finishImmediately) removePicker(true);
  }
  function removePicker(returnFocus) {
    if (!view.parentNode) return;
    duration?.stopReturn?.();
    duration?.stopEntrance?.();
    if (duration) {
      durationPickers.delete(view);
      duration.restoreReturn?.();
      duration.restoreEntrance?.();
      if (liveTrigger?.hasAttribute('aria-haspopup')) liveTrigger.setAttribute('aria-expanded', 'false');
      else liveTrigger?.removeAttribute('aria-expanded');
    }
    sheet.removeEventListener('keydown', onKey);
    view.remove();
    heading?.remove();
    if (duration && sheet.isConnected) {
      sheet.parentElement?.style.setProperty('--marao-popup-header-height', `${header.getBoundingClientRect().height}px`);
    }
    if (view.inert) {
      Object.assign(view.style, {clipPath:'', backgroundColor:'', marginTop:'', paddingTop:''});
      Object.assign(view.firstElementChild.style, {opacity:'', translate:''});
    }
    if (originalColors) {
      delete sheet.dataset.climateSurface;
      Object.assign(sheet.style, originalColors);
    }
    // Once the popup takes over for exit, only a cancelled dismissal can unlock it.
    if (!duration?.dismissing) scroll.inert = wasInert;
    onClose(returnFocus, duration && returnFocus ? visibleTimerTrigger(liveTrigger, scroll) : undefined);
  }
  function onKey(event) {
    if (event.key !== 'Escape' || duration?.dismissing) return;
    event.preventDefault();
    event.stopPropagation();
    if (!view.inert) close();
  }
  function sync(nextTrigger, appearance = managedPalette) {
    const sameSource = nextTrigger?.dataset.pickerSource === source;
    const idle = sameSource && !nextTrigger.disabled && nextTrigger.hasAttribute('aria-haspopup');
    liveTrigger = sameSource ? nextTrigger : null;
    if (duration?.dismissing) {
      liveTrigger?.setAttribute('aria-expanded', 'true');
      return;
    }
    if (!idle && !(submitted && sameSource && canReturnToSubmittedTimer(source))) {
      removePicker(true);
      return;
    }
    liveTrigger.setAttribute('aria-expanded', 'true');
    if (view.inert) { duration?.retargetReturn?.(); return; }
    if (originalColors) {
      sheet.style.background = appearance.background || '';
      sheet.style.color = appearance.text || '';
    } else if (standalone) {
      const palette = liveTrigger.closest('ha-card').style;
      sheet.style.background = palette.getPropertyValue('--marao-card-background');
      sheet.style.color = palette.getPropertyValue('--marao-card-text-color');
    }
    update?.(liveTrigger);
  }
  sheet.addEventListener('keydown', onKey);
  sync(trigger);
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const motion = {duration:220, easing:'cubic-bezier(.2,.8,.2,1)'};
    if (standalone) {
      const bounds = sheet.getBoundingClientRect();
      sheet.animate([
        {transformOrigin:'top left', transform:`translate(${start.left-bounds.left}px,${start.top-bounds.top}px) scale(${start.width/bounds.width},${start.height/bounds.height})`},
        {transformOrigin:'top left', transform:'none'},
      ], motion);
    } else if (durationPicker) {
      animateDurationEntrance(view, duration, start, buttonRadius, buttonBackground, sheet, header, originalSheet);
    } else {
      const bounds = view.getBoundingClientRect();
      const inset = [start.top - bounds.top, bounds.right - start.right, bounds.bottom - start.bottom, start.left - bounds.left];
      const radius = getComputedStyle(trigger).borderTopLeftRadius;
      view.animate([
        {clipPath:`inset(${inset.map(value => Math.max(0, value) + 'px').join(' ')} round ${radius})`},
        {clipPath:'inset(0 round 0px)'},
      ], motion);
    }
  }
  return {close, sync};
}

export function openClimateModeView(sheet, trigger, options) {
  const view = trigger.parentElement.querySelector('template').content.firstElementChild.cloneNode(true);
  const buttons = [...view.querySelectorAll('[data-climate-mode]')];
  let selected;
  const picker = openPickerView(sheet, trigger, view, options, liveTrigger => {
    selected = liveTrigger.dataset.currentMode;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.climateMode === selected));
  });
  for (const button of buttons) button.onclick = () => {
    const mode = button.dataset.climateMode;
    picker.close();
    if (mode === selected) options.haptic('heavy');
    else options.onSelect(mode);
  };
  const active = buttons.find(button => button.dataset.climateMode === selected) || buttons[0];
  active?.focus({preventScroll:true});
  if (active) {
    const list = active.parentElement;
    list.scrollTop += Math.max(0, active.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom);
  }
  return picker;
}

function countdownText(seconds) {
  if (!Number.isFinite(seconds)) return '--:--';
  const minutes = Math.floor(seconds / 60);
  const twoDigits = value => String(value).padStart(2, '0');
  const prefix = minutes >= 60 ? Math.floor(minutes / 60) + ':' + twoDigits(minutes % 60) : String(minutes);
  return prefix + ':' + twoDigits(seconds % 60);
}

export function pausedClimateCountdown(remaining) {
  const parts = /^(?:(\d+) days?,\s*)?(\d+):([0-5]\d):([0-5]\d)(?:\.\d+)?$/.exec(remaining || '');
  return countdownText(parts ? Number(parts[1] || 0) * 86400 + Number(parts[2]) * 3600 + Number(parts[3]) * 60 + Number(parts[4]) : NaN);
}

// Only the readout ticks. An open picker and its surrounding card retain focus.
if (globalThis.customElements && !customElements.get('marao-climate-countdown')) {
  customElements.define('marao-climate-countdown', class extends HTMLElement {
    connectedCallback() {
      const end = Number(this.dataset.until);
      const update = () => {
        const remaining = Math.max(0, end - Date.now());
        const seconds = Math.ceil(remaining / 1000);
        const label = countdownText(seconds);
        if (this.textContent !== label) this.textContent = label;
        if (remaining > 0) {
          this._tick = setTimeout(update, remaining % 1000 || 1000);
        }
      };
      update();
    }

    disconnectedCallback() { clearTimeout(this._tick); }
  });
}

function bindDurationWheel(wheel, initial, changed, haptic) {
  const rows = wheel.children;
  const max = rows.length - 1;
  const rowHeight = () => rows[0].getBoundingClientRect().height;
  const value = () => Math.min(max, Math.max(0, Math.round(wheel.scrollTop / rowHeight())));
  let selected;
  const sync = () => {
    const next = value();
    if (selected === next) return;
    rows[selected]?.removeAttribute('data-selected');
    selected = next;
    rows[selected].setAttribute('data-selected', '');
    wheel.setAttribute('aria-valuenow', String(selected));
    changed();
  };
  const move = next => {
    wheel.scrollTop = Math.min(max, Math.max(0, next)) * rowHeight();
    sync();
  };
  wheel.onscroll = sync;
  wheel.onclick = event => {
    const row = event.target.closest('[data-value]');
    if (row) { haptic('heavy'); move(Number(row.dataset.value)); }
  };
  wheel.onkeydown = event => {
    const current = value();
    const next = {ArrowUp:current + 1, ArrowDown:current - 1, PageUp:current + 10, PageDown:current - 10, Home:0, End:max}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  };
  move(initial);
  return value;
}

export function openClimateDurationPicker(sheet, trigger, options) {
  const {minutes, action, translate, haptic, onStart} = options;
  const view = document.createElement('section');
  view.className = 'climate-duration-sheet';
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-label', action === 'on' ? translate('On timer','Temporizador para ligar') : translate('Off timer','Temporizador para desligar'));
  const hoursLabel = translate('Hours','Horas'), minutesLabel = translate('Minutes','Minutos');
  const wheel = (unit, label, max) => {
    const rows = Array.from({length:max + 1}, (_, n) =>
      `<span aria-hidden="true" data-value="${n}">${unit === 'minutes' ? String(n).padStart(2,'0') : n}</span>`).join('');
    return `<div class="duration-wheel" data-wheel="${unit}" tabindex="0" role="spinbutton" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}">${rows}</div>`;
  };
  view.innerHTML = `<div class="climate-duration-form">
    <div class="duration-labels" aria-hidden="true"><span>${hoursLabel}</span><span>${minutesLabel}</span></div>
    <div class="duration-wheels">${wheel('hours',hoursLabel,120)}${wheel('minutes',minutesLabel,59)}</div>
    <button class="duration-confirm" type="button">${translate('Start timer','Iniciar temporizador')}</button></div>`;
  const picker = openPickerView(sheet, trigger, view, options);
  const confirm = view.querySelector('.duration-confirm');
  let hours, mins;
  const total = () => hours() * 60 + mins();
  const sync = () => { if (hours && mins) confirm.disabled = total() === 0; };
  hours = bindDurationWheel(view.querySelector('[data-wheel="hours"]'), Math.floor(minutes / 60), sync, haptic);
  mins = bindDurationWheel(view.querySelector('[data-wheel="minutes"]'), minutes % 60, sync, haptic);
  sync();
  confirm.onclick = () => {
    if (view.inert || !view.parentNode) return;
    const duration = total();
    if (!duration) return;
    picker.close(true, () => onStart(duration));
  };
  view.querySelector('[data-wheel="hours"]').focus({preventScroll:true});
  return picker;
}

export function climateConfigError(variables = {}, hass) {
  variables ||= {};
  const pt=languageCode(hass) === 'pt';
  if(Object.hasOwn(variables,'enable_popup') && typeof variables.enable_popup!=='boolean')return pt?'Ativar popup de climatização tem de ser um valor booleano.':'Enable climate popup must be a boolean.';
  if (Object.hasOwn(variables,'enable_timers') && typeof variables.enable_timers !== 'boolean') return pt ? 'Ativar temporizadores tem de ser um valor booleano.' : 'Enable countdown timers must be a boolean.';
  for (const helper of [variables.on_timer_entity, variables.off_timer_entity]) {
    if (helper != null && helper !== '' && (typeof helper !== 'string' || !/^timer\.[a-z0-9_]+$/.test(helper))) return pt ? 'Escolha uma entidade de temporizador.' : 'Choose a timer helper.';
  }
  if (variables.on_timer_entity && variables.on_timer_entity === variables.off_timer_entity) return pt ? 'Escolha temporizadores diferentes para ligar e desligar.' : 'Choose separate on and off timer helpers.';
  if(variables.humidity_entity!=null && variables.humidity_entity!=='' && (typeof variables.humidity_entity!=='string' || !/^sensor\.[a-z0-9_]+$/.test(variables.humidity_entity)))return pt?'Escolha um sensor de humidade.':'Choose a humidity sensor.';
  for(const [key,domain,label,ptLabel] of [['temperature_entity','sensor','Choose a temperature sensor.','Escolha um sensor de temperatura.'],['manual_heat_entity','switch','Choose a manual heating switch.','Escolha um interruptor de aquecimento manual.']]) {
    if(variables[key]!=null&&variables[key]!==''&&(typeof variables[key]!=='string'||!new RegExp('^'+domain+'\\.[a-z0-9_]+$').test(variables[key])))return pt?ptLabel:label;
  }
  return '';
}
export function climateHumidity(variables,hass) {
  if(!variables?.humidity_entity)return null;
  const raw=hass?.states?.[variables.humidity_entity]?.state;
  const value=typeof raw==='string'&&raw.trim()!==''?Number(raw):NaN;
  return Number.isFinite(value)&&value>=0&&value<=100?new Intl.NumberFormat(formatLocale(hass),{style:'percent',maximumFractionDigits:1}).format(value/100):'—';
}

// Only the selected raw sensor and the controller's explicit validity signal
// can establish a reading; climate.current_temperature may be retained data.
export function climateManualState(config = {}, hass = {}) {
  hass ||= {};
  const variables=config.variables||{},sensor=variables.temperature_entity,target=variables.manual_heat_entity;
  if (!sensor) {
    const entity = config.entity || config.entity_id;
    const thermostat = hass.states?.[entity];
    const raw = thermostat?.attributes?.current_temperature;
    const reading = typeof raw === 'number' || typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
    const available = Boolean(thermostat?.state && !['unknown', 'unavailable'].includes(thermostat.state));
    const missing = available && !Number.isFinite(reading);
    if (!missing) return {configured:false, missing:false};
    const enabled = thermostat.state !== 'off';
    const features = Number(thermostat.attributes?.supported_features) || 0;
    const modes = Array.isArray(thermostat.attributes?.hvac_modes) ? thermostat.attributes.hvac_modes : [];
    const runningModes = modes.filter(mode => mode !== 'off');
    const command = enabled ? 'off' : 'on';
    const nativePower = Boolean(features & (enabled ? 128 : 256));
    const mode = enabled ? (modes.includes('off') ? 'off' : null) : (runningModes.length === 1 ? runningModes[0] : null);
    const ready = !target && (nativePower || mode !== null) && hass.connected !== false && hass.connection?.connected !== false && typeof hass.callService === 'function';
    return {configured:false, missing, fallback:true, command, status:enabled ? 'on' : 'off',
      canStart:!enabled && ready, canStop:enabled && ready, target:entity,
      powerService:nativePower ? 'turn_' + command : 'set_hvac_mode', powerMode:nativePower ? null : mode};
  }
  const source=hass.states?.[sensor],raw=source?.state,number=typeof raw==='string'&&raw.trim()!==''?Number(raw):NaN;
  const logical=hass.states?.[target],report=logical?.attributes?.marao_manual_heat;
  const identity=report?.climate_entity===(config.entity||config.entity_id)&&report?.temperature_entity===sensor;
  const outputs=Array.isArray(report?.outputs)?report.outputs:[];
  const valid=report?.version===1&&identity&&typeof report.temperature_valid==='boolean'&&typeof report.heat_permitted==='boolean'&&typeof report.requested==='boolean'
    && ['automatic','manual','transition'].includes(report.owner)&&['idle','entering','manual','stopping','restoring','interrupted','error'].includes(report.phase)
    && outputs.length>0&&new Set(outputs.map(output=>output?.entity_id)).size===outputs.length
    && outputs.every(output=>typeof output?.entity_id==='string'&&/^(switch|input_boolean)\.[a-z0-9_]+$/.test(output.entity_id)&&['on','off','unknown','unavailable'].includes(output.state));
  const readingValid=Number.isFinite(number)&&!(valid&&report.temperature_valid===false);
  let temperature=readingValid?number:null;
  const unit=source?.attributes?.unit_of_measurement,targetUnit=hass.states?.[config.entity||config.entity_id]?.attributes?.temperature_unit||hass.config?.unit_system?.temperature;
  if(temperature!==null&&unit&&targetUnit&&unit!==targetUnit){
    const c=unit==='°F'?(temperature-32)*5/9:unit==='K'?temperature-273.15:unit==='°C'?temperature:null;
    temperature=c===null?null:targetUnit==='°F'?c*9/5+32:targetUnit==='K'?c+273.15:targetUnit==='°C'?c:null;
  }
  const connected=hass.connected!==false&&hass.connection?.connected!==false&&typeof hass.callService==='function';
  const ready=connected&&/^switch\.[a-z0-9_]+$/.test(target||'')&&['on','off'].includes(logical?.state);
  const on=outputs.filter(output=>output?.state==='on').length,off=outputs.filter(output=>output?.state==='off').length;
  const status=!valid?'unconfirmed':on===outputs.length?'on':off===outputs.length?'off':'partial';
  const missing=temperature===null;
  const fallback=missing||Boolean(valid&&(report.requested||report.owner!=='automatic'||!['idle','interrupted'].includes(report.phase)));
  const canStart=missing&&ready&&logical.state==='off'&&valid&&report.heat_permitted&&report.temperature_valid===false&&!report.requested
    && report.owner==='automatic'&&['idle','interrupted'].includes(report.phase)&&['heat','off'].includes(hass.states?.[config.entity||config.entity_id]?.state)&&on+off===outputs.length;
  // During partial feedback or handoff the single control must still offer Stop.
  const stop = logical?.state === 'on' || status !== 'off' || valid && (report.requested || report.owner !== 'automatic' || !['idle','interrupted'].includes(report.phase));
  return {configured:true,missing,fallback,command:stop ? 'off' : 'on',temperature:temperature===null?null:Math.round(temperature*100)/100,target,valid,status,on,off,total:outputs.length,
    canStart:Boolean(canStart),canStop:Boolean(ready&&(!report||identity)),error:valid&&typeof report.error==='string'?report.error:!valid&&target?'Manual heating controller is unavailable or incompatible.':''};
}
