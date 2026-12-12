import {registerSpecialtyRenderer} from './MaraoFeatureRuntime.js';
// Historical resources can point directly at this module. Give them the same
// navbar, ordinary cards and feature activation as the registered entry.
const query = new URL(import.meta.url).search;
const load = file => import(new URL(`./${file}${query}`, import.meta.url));
if (!window.MaraoDashboardRuntime) await load('MaraoDashboard.js');
await window.MaraoDashboardRuntime.ready;

const owner = globalThis[Symbol.for('marao.frontendCore')];
const loadCore = owner && owner.identity === window.MaraoFrontendPackage?.identity ? owner.loadCoreModule : load;
const [connection, {bindHistoryScrub}, cards, history, {escapeHtml, localize}] = await Promise.all([
  loadCore('MaraoConnection.js'), load('MaraoHistoryLayout.js'), loadCore('MaraoCards.js'),
  load('MaraoHistoryData.js'), loadCore('MaraoRuntimeCore.js'),
]);
const {dashboardConnectionStatus, isDashboardOfflineError, observeDashboardConnection} = connection;
const {periodRange:historyPeriodRange, energyBuckets, statisticsBuckets, energyTotal} = history;
const {volumeFactors, isVolumeUnit, isMetricVolume, periodCommodity, periodMeterError,
  waterDisplayError, waterSources, translatePeriodError} = await load('MaraoPeriodUnits.js');

const {
  nativeEditing, bindNativeEditing, loadHistoryChart, createHistoryPlaceholder, historySamples, energyFormatting,
  energyUnits, energyValue, energyHistoryValue, energyLabel, binaryState, cardProblem, problemStyle, focusRestorer, haptic,
  controlGridStyles, updateCardSurface, problemLabel, showCardDetails, layoutState, formatLocale,
} = cards;

function historyEntityState(hass, config) {
  if (!hass || hass.connected === false || hass.connection?.connected === false) return "unavailable";
  const state = hass.states?.[config?.entity]?.state;
  if (!state || state === "unknown") return "unknown";
  return state === "unavailable" ? "unavailable" : "";
}

class MaraoStateTimelineCard extends HTMLElement {
  static async getConfigElement(){await import(new URL('./MaraoNativeCardEditor.js'+new URL(import.meta.url).search,import.meta.url));return document.createElement('marao-native-card-editor');}
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._history = null;
    this._loadId = 0;
  }

  get preview() { return Boolean(this._preview || this.nativeOwner?.preview || nativeEditing(this)); }
  set preview(value) { this._preview = Boolean(value); }

  connectedCallback() {
    this._stopConnection?.();
    this._stopConnection = observeDashboardConnection(() => this._hass, status => {
      if (status === 'online') { this._loadedKey = ''; this._loadHistory(); }
    });
    this._stopNativeEditing?.(); this._stopNativeEditing = bindNativeEditing(this, () => { this._detailsPopup?._close(false); this._render(); });
    this._resizeObserver ??= new ResizeObserver(() => this._spaceTicks());
    this._resizeObserver.observe(this);
    if (this._config) {
      this._render();
      this._spaceTicks();
      this._loadHistory();
      return;
    }
    const entity = this.getAttribute("entity");
    if (!entity) return;
    const encodedName = this.getAttribute("data-name") || "";
    this.setConfig({ entity, name: decodeURIComponent(encodedName) });
    this.hass = this.getRootNode()?.host?._hass;
  }

  disconnectedCallback() {
    this._stopConnection?.(); this._stopConnection = null;
    this._trackingEvents?.abort();
    this._trackingEvents = null;
    this._renderedMarkup = null;
    this._stopNativeEditing?.(); this._stopNativeEditing = null;
    this._detailsPopup?._close(false);
    this._resizeObserver?.disconnect();
    // HA can temporarily detach this same card while moving the dashboard shell.
  }

  setConfig(config) {
    if (!config?.entity) throw new Error(localize("timeline.entity_required", this._hass));
    this._trackingEvents?.abort();
    this._selectedTime = undefined;
    this._config = { ...config }; this._layoutMetadata = {};
    this._history = null;
    this._loadedKey = "";
    this._loadId += 1;
    this._loading = false;
    this._error = false; this._offline = false;
    this._render();
    this._loadHistory();
  }

  set hass(hass) {
    const wasUnavailable = this._availabilityState;
    const entity = hass?.states?.[this._config?.entity];
    const marker = entity ? `${entity.state}:${entity.last_updated}` : "missing";
    const changed = marker !== this._stateMarker;
    this._hass = hass;
    this._stateMarker = marker;
    const unavailable = historyEntityState(hass, this._config);
    this._availabilityState = unavailable;
    if (unavailable !== wasUnavailable || this._range && Date.now() - this._range.end >= 86400000) {
      this._selectedTime = undefined;
      this._loadId += 1;
      this._loading = false;
      this._loadedKey = "";
      this._history = null; this._range = null;
      this._error = false; this._offline = false;
    } else if (!unavailable && changed && this._history?.length && !this._error) {
      this._history.push(entity);
      const end = Date.now();
      this._range = { start: end - 24 * 60 * 60 * 1000, end };
    }
    this._render();
    this._loadHistory();
  }

  getCardSize() {
    return 3;
  }

  getGridOptions() {
    return { columns: 12, rows: 3, min_columns: 6, min_rows: 3 };
  }

  async _loadHistory() {
    if (this.isConnected === false || !this._config?.entity || historyEntityState(this._hass, this._config) || this._loadedKey === this._config.entity) return;
    this._loadedKey = this._config.entity;
    this._loading = true;
    const loadId = ++this._loadId;
    if (!this._history) this._render();
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    const query = new URLSearchParams({
      filter_entity_id: this._config.entity,
      end_time: end.toISOString(),
      minimal_response: "",
      no_attributes: "",
    });
    try {
      const response = await this._hass.callApi(
        "GET",
        `history/period/${start.toISOString()}?${query}`
      );
      if (loadId === this._loadId && this.isConnected !== false) {
        this._history = Array.isArray(response?.[0]) ? response[0] : [];
        this._range = { start: start.getTime(), end: end.getTime() };
        this._error = false; this._offline = false;
      }
    } catch (error) {
      const offline = await isDashboardOfflineError(error);
      if (loadId === this._loadId && this.isConnected !== false) {
        this._offline = offline; this._error = !offline;
        this._history = null; this._range = null;
      }
    } finally {
      if (loadId === this._loadId) {
        this._loading = false;
        if (this.isConnected === false) this._loadedKey = "";
        this._render();
      }
    }
  }

  _segments() {
    if (!this._range || !this._history?.length) return [];
    const { start, end } = this._range;
    const records = this._history
      .map((record) => ({
        state: String(record.state ?? "unknown"),
        time: new Date(record.last_changed || record.last_updated).getTime(),
      }))
      .filter((record) => Number.isFinite(record.time) && record.time <= end)
      .sort((left, right) => left.time - right.time);
    if (!records.length) return [];

    const segments = [];
    for (let index = 0; index < records.length; index += 1) {
      const from = Math.max(start, records[index].time);
      const to = Math.min(end, records[index + 1]?.time ?? end);
      if (to <= start || to <= from) continue;
      const previous = segments[segments.length - 1];
      if (previous?.state === records[index].state && previous.to === from) previous.to = to;
      else segments.push({ state: records[index].state, from, to });
    }
    if (segments.length && segments[0].from > start) segments[0].from = start;
    return segments;
  }

  _stateColor(state) {
    const normalized = state.toLowerCase();
    if (["on", "open", "unlocked", "home", "playing", "heating", "cooling", "detected"].includes(normalized)) {
      return "var(--primary-color)";
    }
    if (["off", "closed", "locked", "not_home", "idle", "paused", "standby"].includes(normalized)) {
      return "var(--divider-color)";
    }
    if (["opening", "closing", "unlocking", "locking", "pending"].includes(normalized)) {
      return "var(--color-yellow)";
    }
    if (["unknown", "unavailable"].includes(normalized)) return "var(--disabled-color)";
    const colors = ["var(--color-blue)", "var(--color-green)", "var(--color-purple)", "var(--color-orange)"];
    const hash = [...normalized].reduce((total, character) => total + character.charCodeAt(0), 0);
    return colors[hash % colors.length];
  }

  _stateLabel(state) {
    const localized = localize(`common.${state}`, this._hass);
    if (localized !== `common.${state}`) return localized;
    return state.replaceAll("_", " ").replace(/^./, (character) => character.toUpperCase());
  }

  _formatTime(timestamp, includeDate = false) {
    const language = formatLocale(this._hass);
    return new Intl.DateTimeFormat(language, includeDate
      ? { weekday: "short", hour: "2-digit", minute: "2-digit" }
      : { hour: "2-digit", minute: "2-digit" }
    ).format(new Date(timestamp));
  }

  _formatTick(timestamp) {
    const language = formatLocale(this._hass);
    return new Intl.DateTimeFormat(language, { hour: "2-digit", hourCycle: "h23" })
      .format(new Date(timestamp));
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const entity = layoutState(this, this._hass?.states?.[this._config.entity]);
    const name = this._config.name || entity?.attributes?.friendly_name || localize("timeline.title", this._hass);
    const unavailable = historyEntityState(this._hass, this._config);
    const problem = cardProblem(this._config, this._hass, { contentError: this._error ? localize("timeline.history_unavailable", this._hass) : "", loading: this._loading });
    const binary = unavailable ? null : binaryState(this._config.entity, entity);
    const currentState = !this._hass?.states ? localize("common.loading", this._hass) : this._stateLabel(unavailable || entity?.state || "unavailable");
    const segments = unavailable || this._error ? [] : this._segments();
    const range = this._range;
    const duration = range ? range.end - range.start : 1;
    const status = !this._hass?.states ? localize("common.loading", this._hass) : unavailable
      ? localize(`common.${unavailable}`, this._hass)
      : this._offline ? localize('history.offline_range', this._hass) : this._error
      ? localize("timeline.history_unavailable", this._hass)
      : this._loading && !this._history
        ? localize("timeline.loading", this._hass)
        : localize("timeline.no_history", this._hass);
    const historyState = !this._hass?.states ? "loading" : unavailable || (this._offline ? "offline" : this._error ? "error" : this._loading ? "loading" : segments.length ? "ready" : "empty");
    const segmentMarkup = segments.map((segment) => {
      const left = ((segment.from - range.start) / duration) * 100;
      const width = ((segment.to - segment.from) / duration) * 100;
      return `<span class="segment" data-state="${escapeHtml(segment.state)}" style="left:${left}%;width:${width}%;background:${this._stateColor(segment.state)}"></span>`;
    }).join("");
    const ticks = range ? Array.from({ length: 7 }, (_unused, index) => {
      const timestamp = range.start + index * 4 * 60 * 60 * 1000;
      const edge = index === 0 ? " first" : index === 6 ? " last" : "";
      return `<span class="tick${edge}" style="left:${index * 100 / 6}%"><i></i><b>${escapeHtml(this._formatTick(timestamp))}</b></span>`;
    }).join("") : "";
    const states = [...new Set(segments.map((segment) => segment.state))].slice(-5);
    const legend = states.map((state) => `<span><i style="background:${this._stateColor(state)}"></i>${escapeHtml(this._stateLabel(state))}</span>`).join("");

    const markup = `
      <style>
        :host { display: block; width: 100%; }
        :host([data-marao-control-cell]) { display:grid; min-width:0; }
        :host([data-marao-control-cell]) ha-card { height:100%; }
        ha-card { display:block; width:100%; min-width:0; box-sizing: border-box; min-height: 168px; padding: 13px 20px; border-radius:var(--ha-card-border-radius,20px); background: var(--ha-card-background); color: var(--primary-text-color); }
        header { display: grid; gap: 12px; margin-bottom: 8px; }
        ha-card[data-binary=true] { background: var(--color-blue); color: var(--color-black); --subtext-color: var(--color-black); }
        .binary-state { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
        button { min-width:48px; min-height:48px; padding:10px 12px; border:0; border-radius:12px; font:inherit; font-family:var(--primary-font-family); font-size:var(--font-size-secondary,1rem); font-weight:var(--font-weight-secondary,500); overflow-wrap:anywhere; color:var(--primary-text-color); background:var(--secondary-background-color); cursor:pointer; }
        button:focus { outline:none; }
        h2 { margin: 0; min-width: 0; overflow-wrap: anywhere; font-size: var(--font-size-primary, 18px); font-weight: var(--font-weight-primary, 700); letter-spacing: 0; }
        header span { height:1.25em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; color: var(--subtext-color); overflow-wrap: anywhere; font-size: var(--font-size-state, 12px); font-weight: var(--font-weight-secondary, 500); }
        .plot { position: relative; height: 48px; border: 1px solid var(--divider-color); border-radius: 8px; box-sizing: border-box; overflow: visible; background: var(--marao-card-background); touch-action: pan-y pinch-zoom; user-select: none; -webkit-user-select: none; }
        .segments { position: absolute; inset: 0; overflow: hidden; border-radius: 7px; }
        .segment { position: absolute; top: 0; bottom: 0; }
        .ticks { position: absolute; inset: 0; pointer-events: none; }
        .tick { position: absolute; top: 0; bottom: 0; transform: translateX(-50%); }
        .tick.first { transform: none; }
        .tick.last { transform: translateX(-100%); }
        .tick i { display: block; height: 100%; border-left: 1px solid var(--divider-color); opacity: .7; }
        .tick b { display: block; margin-top: 4px; color: var(--subtext-color); font-size: var(--font-size-secondary, 18px); font-weight: var(--font-weight-secondary, 500); line-height: 1.25; letter-spacing: 0; white-space: nowrap; }
        .plot.staggered .tick:nth-child(even) b { transform: translateY(1.3em); }
        .plot.staggered + .legend { margin-top: calc(var(--font-size-secondary,18px) * 2.6 + 8px); }
        .cursor { position: absolute; z-index: 2; top: -5px; bottom: -5px; width: 2px; display: none; background: var(--primary-text-color); pointer-events: none; }
        .tooltip { position: absolute; z-index: 3; top: -51px; display: none; min-width: 96px; padding: 6px 8px; border: 1px solid var(--divider-color); border-radius: 6px; box-sizing: border-box; transform: translateX(-50%); background: var(--ha-card-background); color: var(--primary-text-color); font-size: var(--font-size-primary, 18px); line-height: 1.25; text-align: center; white-space: nowrap; pointer-events: none; box-shadow: var(--ha-card-box-shadow); }
        .plot.tracking .cursor, .plot.tracking .tooltip { display: block; }
        .inspect-hint { margin:6px 0 0; color:var(--subtext-color); font-size:var(--font-size-caption,.9375rem); }
        .legend { display: flex; flex-wrap: nowrap;height:1.25em;line-height:1.25;overflow-x:auto; gap: 8px; min-height: 16px; margin-top: calc(var(--font-size-secondary,18px) * 2.6 + 8px); color: var(--subtext-color); font-size: var(--font-size-secondary, 16px); font-weight: var(--font-weight-secondary, 500); }
        .legend span { flex:none;white-space:nowrap; display: flex; min-width: 0; max-width: 100%; align-items: center; gap: 5px; overflow-wrap: anywhere; }
        .legend i { width: 7px; height: 7px; flex: 0 0 7px; border-radius: 50%; }
        .status { display: grid; min-height: 64px; padding: 12px; place-items: center; border: 1px solid var(--divider-color); border-radius: 8px; background: var(--marao-card-background); color: var(--subtext-color); font-size: var(--font-size-primary, 18px); font-weight: var(--font-weight-secondary, 500); text-align: center; overflow-wrap: anywhere; }
        .status { position:absolute;inset:0;min-height:0;margin:0;padding:4px 8px;border:0;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:var(--font-size-secondary,1rem); }
        .status button{height:48px;margin-left:auto;flex:none;padding:0 8px}
      </style>
      <ha-card${problem ? ` data-problem="${problem.kind}" style="${problemStyle(problem)}"` : ""} data-history-state="${historyState}"${binary === null ? "" : ` data-binary="${binary}"`}>
        <header><h2>${escapeHtml(name)}</h2><span${binary !== null ? ' style="visibility:hidden"' : ''}>${escapeHtml(currentState)}</span>${binary !== null ? `<span class="binary-state" role="img" aria-label="${escapeHtml(name + ": " + currentState)}"></span>` : ""}</header>
        <div class="plot" role="img" aria-label="${escapeHtml(name)}"><div class="segments">${segmentMarkup}</div><div class="ticks">${ticks}</div><div class="cursor"></div><div class="tooltip"></div>${!segments.length ? `<div class="status" role="${problem?.kind === "error" ? "alert" : "status"}">${escapeHtml(problem ? problemLabel(problem, this._hass) : status)}${this._error && !unavailable ? `<button type="button" data-history-retry>${escapeHtml(localize('common.retry', this._hass))}</button>` : ''}</div>` : ''}</div><div class="legend">${legend || '&nbsp;'}</div>${segments.length ? `<p class="inspect-hint">${escapeHtml(localize('timeline.inspect',this._hass))}</p>` : ''}
      </ha-card>`;
    if (markup === this._renderedMarkup && this.shadowRoot.querySelector('ha-card')) return;
    // Keep the finger's plot mounted until the native gesture has finished.
    if (segments.length && !unavailable && this._scrub?.tracking) {
      this._deferredTimelineRender = true;
      return;
    }
    this._trackingEvents?.abort();
    this._trackingEvents = null;
    this._scrub = null;
    updateCardSurface(this.shadowRoot, markup);
    this._renderedMarkup = this.isConnected === false ? null : markup;
    this.shadowRoot.querySelector('[data-history-retry]')?.addEventListener('click', () => {
      if (!this._error || historyEntityState(this._hass, this._config) || this._loading) return;
      this._loadedKey = "";
      this._error = false; this._offline = false;
      this._history = null;
      window.MaraoDashboard?.haptic?.("heavy");
      this._loadHistory();
    });
    if (segments.length && this.isConnected !== false) this._bindTracking();
    this._spaceTicks();
  }

  _spaceTicks() {
    const plot = this.shadowRoot?.querySelector(".plot");
    const labels = [...(plot?.querySelectorAll(".tick b") || [])];
    const overlaps = labels.some((label, index) => {
      const next = labels[index + 1];
      return next && label.getBoundingClientRect().right + 4 > next.getBoundingClientRect().left;
    });
    plot?.classList.toggle("staggered", overlaps);
  }

  _bindTracking() {
    const plot = this.shadowRoot.querySelector(".plot");
    const events = this._trackingEvents = new AbortController();
    const range = this._range, segments = this._segments();
    const cursor = plot.querySelector('.cursor'), tooltip = plot.querySelector('.tooltip');
    const timeAt = clientX => {
      const rect = plot.getBoundingClientRect();
      const position = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      return range.start + position * (range.end - range.start);
    };
    const show = timestamp => {
      if (!Number.isFinite(timestamp) || timestamp < range.start || timestamp > range.end) {
        plot.classList.remove('tracking');
        return;
      }
      const rect = plot.getBoundingClientRect();
      const x = (timestamp - range.start) * rect.width / Math.max(1, range.end - range.start);
      const segment = segments.find(item => timestamp >= item.from && timestamp < item.to)
        || (timestamp === range.end ? segments.at(-1) : undefined);
      plot.classList.add('tracking');
      cursor.style.left = `${x}px`;
      tooltip.style.left = `${Math.max(48, Math.min(rect.width - 48, x))}px`;
      tooltip.innerHTML = `${escapeHtml(this._formatTime(timestamp, true))}<br><strong>${escapeHtml(this._stateLabel(segment?.state || 'unknown'))}</strong>`;
    };
    const finish = () => {
      if (!this._deferredTimelineRender) return;
      this._deferredTimelineRender = false;
      queueMicrotask(() => { if (!events.signal.aborted) this._render(); });
    };
    const commit = clientX => {
      this._selectedTime = timeAt(clientX);
      show(this._selectedTime);
      window.MaraoDashboard?.haptic?.('heavy');
      finish();
    };
    const scrub = this._scrub = bindHistoryScrub(plot, {
      preview: clientX => show(timeAt(clientX)),
      commit,
      cancel: () => { show(this._selectedTime); finish(); },
    }, events.signal);
    plot.addEventListener('click', event => {
      if (!scrub.consumeClick()) commit(event.clientX);
    }, { signal: events.signal });
    plot.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' && !event.buttons) show(timeAt(event.clientX));
    }, { signal: events.signal });
    plot.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse' && !scrub.tracking) show(this._selectedTime);
    }, { signal: events.signal });
    show(this._selectedTime);
  }
}

registerSpecialtyRenderer('marao-state-timeline-card', MaraoStateTimelineCard);

function waterValue(raw, source, target, variables) {
  const reading = energyValue(raw, source, { ...Object.hasOwn(variables, 'display_precision') && { display_precision: variables.display_precision } });
  if (!reading || reading.error) return reading;
  if (!isVolumeUnit(source) || !isVolumeUnit(target)) return { ...reading, error: 'unit' };
  const value = source === target ? reading.value : reading.value * volumeFactors[source] / volumeFactors[target];
  return Number.isFinite(value) ? { value, unit: target } : { ...reading, error: 'unit' };
}

function waterHistoryValue(record, liveUnit, target, variables, statistics = false) {
  const unit = record.attributes?.unit_of_measurement;
  const reading = waterValue(record.state, unit, target, variables);
  if (!reading || reading.error || statistics || unit === liveUnit || isMetricVolume(unit) && isMetricVolume(liveUnit)) return reading;
  return { ...reading, error: 'unit' };
}

function waterTariff(config, hass, preferences) {
  if (config.calculate_cost !== true) return {};
  const currency = hass?.config?.currency, unavailable = { reason: 'water.price_unavailable' };
  if (!currency) return unavailable;
  if (Object.hasOwn(config, 'cost_per_m3')) {
    return Number.isFinite(config.cost_per_m3) && config.cost_per_m3 >= 0
      ? { value: config.cost_per_m3, currency, source: 'energy.price_override' } : unavailable;
  }
  const matches = waterSources(preferences, config.entity);
  if (matches.length !== 1) return unavailable;
  const source = matches[0];
  const price = hass?.states?.[source.entity_energy_price];
  const [money, denominator, extra] = (price?.attributes?.unit_of_measurement || '').split('/');
  const amount = source.entity_energy_price ? energyValue(price?.state, '', {})?.value : source.number_energy_price;
  const priceUnit = source.entity_energy_price ? denominator : hass.config.unit_system?.length === 'mi' ? 'gal' : 'm³';
  if (!Number.isFinite(amount) || amount < 0 || !isVolumeUnit(priceUnit) || source.entity_energy_price && (money !== currency || extra !== undefined)) return unavailable;
  const value = amount / volumeFactors[priceUnit];
  return Number.isFinite(value) ? { value, currency, source: source.entity_energy_price ? 'energy.price_current' : 'energy.price_home_assistant' } : unavailable;
}

function energyTariff(config, hass, preferences) {
  const currency = hass?.config?.currency;
  if (!currency) return { reason: 'energy.price_missing' };
  if (Object.hasOwn(config, 'cost_per_kwh')) {
    return Number.isFinite(config.cost_per_kwh) && config.cost_per_kwh >= 0
      ? { value: config.cost_per_kwh, currency, source: 'energy.price_override' }
      : { reason: 'energy.price_missing' };
  }
  const imports = (preferences?.energy_sources || []).filter(source => source.type === 'grid')
    .flatMap(source => source.flow_from || (source.stat_energy_from ? [source] : []));
  const matches = imports.filter(source => source.stat_energy_from === config.entity);
  const source = matches.length === 1 ? matches[0] : imports.length === 1 ? imports[0] : null;
  if (!source) return { reason: imports.length > 1 ? 'energy.price_ambiguous' : 'energy.price_missing' };
  if (source.entity_energy_price) {
    const state = hass.states?.[source.entity_energy_price];
    const [money, unit] = (state?.attributes?.unit_of_measurement || '').split('/');
    const amount = energyValue(state?.state, '', {}), scale = energyValue(1, unit, { display_unit: 'kWh' });
    if (!amount || amount.value < 0 || money !== currency || !scale || scale.error) return { reason: 'energy.price_unavailable', entity:source.entity_energy_price };
    return { value: amount.value / scale.value, currency, source: 'energy.price_current' };
  }
  return Number.isFinite(source.number_energy_price) && source.number_energy_price >= 0
    ? { value: source.number_energy_price, currency, source: 'energy.price_home_assistant' }
    : { reason: 'energy.price_missing' };
}

class MaraoEnergyPeriodCard extends HTMLElement {
  static async getConfigElement(){await import(new URL('./MaraoNativeCardEditor.js'+new URL(import.meta.url).search,import.meta.url));return document.createElement('marao-native-card-editor');}
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._selectedStart = null;
    this._history = []; this._series = {};
    this._loadId = 0;
    this._clearPeriodCache();
  }

  setConfig(config) {
    // Accept the legacy generated key while keeping `entity` canonical.  This
    // lets dashboards generated before the period-card migration render while
    // they are regenerated, instead of producing an error card.
    const entity = config?.entity || config?.entity_id || null;
    const next = { period: "day", popup: false, ...config, entity };
    if (next.sub_entities !== undefined && (!Array.isArray(next.sub_entities) || next.sub_entities.some(item => !item || !/^sensor\.[a-z0-9_]+$/.test(item.entity_id) || (item.cost_entity != null && item.cost_entity !== '' && !/^sensor\.[a-z0-9_]+$/.test(item.cost_entity)) || (item.name !== undefined && typeof item.name !== 'string')))) throw new Error(localize("energy.invalid_sub_entities", this._hass));
    if (new Set((next.sub_entities || []).map(item => item.entity_id)).size !== (next.sub_entities || []).length) throw new Error(localize("energy.duplicate_sources", this._hass));
    if (next.cost_per_kwh !== undefined && (!Number.isFinite(next.cost_per_kwh) || next.cost_per_kwh < 0)) throw new Error(localize("energy.invalid_tariff", this._hass));
    if (Object.hasOwn(next, 'cost_per_m3') && (!Number.isFinite(next.cost_per_m3) || next.cost_per_m3 < 0)) throw new Error(localize('water.invalid_tariff', this._hass));
    if (Object.hasOwn(next, 'commodity') && !['energy', 'water'].includes(next.commodity)) throw new Error(localize('water.invalid_commodity', this._hass));
    if (next.calculate_cost !== undefined && typeof next.calculate_cost !== 'boolean') throw new Error(localize("energy.invalid_cost", this._hass));
    const changed = !this._config || ["entity", "period", "popup", "calculate_cost", "cost_per_kwh", "commodity", "cost_per_m3"].some(key => this._config[key] !== next[key]) || JSON.stringify(this._config.sub_entities) !== JSON.stringify(next.sub_entities);
    this._config = next;
    if (changed) { this._layoutMetadata = {}; this._breakdownNames = {}; }
    if (changed) {
      this._detailGeneration = (this._detailGeneration || 0) + 1;
      this._detailChart?.destroy(); this._detailChart = null; this._detailLoading = false; this._detailFailed = false;
      this._selectedStart = null;
      this._clearPeriodCache();
      this._loadId += 1;
      this._loading = false;
      this._loadedKey = "";
      this._history = []; this._series = {};
      this._error = false; this._preferences = null; this._priceError = false; this._priceOffline = false;
    }
    this._render();
    this._load();
  }

  _isWater(hass = this._hass) {
    return periodCommodity(this._config || {}, hass?.states?.[this._config?.entity]?.attributes) === 'water';
  }

  _sourceIds() {
    const config = this._config;
    const includeCost = !this._isWater() || config?.calculate_cost === true;
    return [...new Set([config?.entity, ...(config?.popup ? config.sub_entities || [] : [])
      .flatMap(item => includeCost ? [item.entity_id, item.cost_entity] : [item.entity_id])].filter(Boolean))];
  }

  _meterProblem() {
    const config = this._config, state = this._hass?.states?.[config?.entity];
    if (!config || !state) return '';
    const water = this._isWater(), commodity = water ? 'water' : 'energy';
    const key = water ? 'cost_per_kwh' : 'cost_per_m3';
    if ((config.commodity || state.attributes?.unit_of_measurement || water) && Object.hasOwn(config, key)) return `${key} is incompatible with ${commodity}.`;
    return periodMeterError(config.entity, state.attributes, commodity, energyUnits, config.commodity === 'energy' || config.calculate_cost === true)
      || (water && Object.hasOwn(config, 'display_unit') ? waterDisplayError(state.attributes?.unit_of_measurement, config.display_unit) : '');
  }

  _meterState() {
    const state = historyEntityState(this._hass, this._config);
    if (state === 'unknown' && this._hass?.states && !this._hass.states[this._config?.entity]) return 'missing';
    if (!state && this._isWater() && !this._hass.states[this._config.entity]?.attributes?.unit_of_measurement) return 'unknown';
    return state;
  }

  _tariff() {
    if (this._isWater()) return waterTariff(this._config, this._hass, this._preferences);
    return energyTariff(this._config || {}, this._hass, this._preferences);
  }

  set hass(hass) {
    const wasUnavailable = this._availabilityState;
    const previousSources = this._sourceAvailability;
    const previousZone = this._hass?.config?.time_zone;
    const previousThemes = this._hass?.themes;
    this._hass = hass;
    this._availabilityState = this._meterState();
    const sources = this._sourceIds();
    this._sourceAvailability = JSON.stringify([this._isWater(), sources.map(entity => {
      const attributes = hass?.states?.[entity]?.attributes;
      return [entity, historyEntityState(hass, { entity }), attributes?.unit_of_measurement, attributes?.state_class];
    })]);
    if (this._availabilityState !== wasUnavailable || previousSources !== undefined && previousSources !== this._sourceAvailability || previousZone !== hass?.config?.time_zone) {
      this._clearPeriodCache();
      this._loadId += 1;
      this._loading = false;
      this._loadedKey = "";
      this._history = []; this._series = {};
      this._error = false; this._preferences = null; this._priceError = false; this._priceOffline = false;
    }
    const renderKey = JSON.stringify([this._availabilityState, this._sourceAvailability,
      sources.map(id => { const state = hass?.states?.[id]; return [state?.state, state?.attributes]; }),
      hass?.locale, hass?.language, hass?.config?.time_zone, this._tariff(), this._config && +this._range().start]);
    if (renderKey !== this._hassRenderKey || previousThemes !== hass?.themes) {
      this._hassRenderKey = renderKey;
      this._render();
    }
    this._load();
  }

  get preview() { return Boolean(this._preview || this.nativeOwner?.preview || nativeEditing(this)); }
  set preview(value) { const next = Boolean(value); if (next === Boolean(this._preview)) return; this._preview = next; this._nativeModeChanged(); }
  _nativeModeChanged() {
    if (this.preview) { clearTimeout(this._refreshTimer); this._detailsPopup?._close(false); this._detailGeneration = (this._detailGeneration || 0) + 1; this._detailChart?.destroy(); this._detailChart = null; this._detailLoading = false; }
    this._render(); this._load(); this._scheduleRefresh();
  }
  connectedCallback() {
    this._stopConnection?.();
    this._stopConnection = observeDashboardConnection(() => this._hass, status => {
      if (status === 'online') {
        this._clearPeriodCache(); this._loadedKey = ''; this._load();
      }
    });
    this._stopNativeEditing?.(); this._stopNativeEditing = bindNativeEditing(this, () => this._nativeModeChanged()); this._load(); this._scheduleRefresh(); }

  _scheduleRefresh() {
    clearTimeout(this._refreshTimer);
    if (!this.isConnected || this.preview) return;
    this._refreshTimer = setTimeout(() => {
      this._load();
      this._scheduleRefresh();
    }, 60000);
  }

  getCardSize() { return this._config?.popup ? 5 : 2; }

  disconnectedCallback() {
    this._stopConnection?.(); this._stopConnection = null;
    this._stopNativeEditing?.(); this._stopNativeEditing = null;
    clearTimeout(this._refreshTimer);
    this._detailsPopup?._close(false);
    queueMicrotask(() => { if (!this.isConnected) { this._detailGeneration = (this._detailGeneration || 0) + 1; this._detailChart?.destroy(); this._detailChart = null; this._detailLoading = false; this._loadId++; this._clearPeriodCache(); this._loading = false; this._loadedKey = ''; } });
  }
  async _syncDetail(host, options) {
    this._detailOptions = options;
    if (!host || this.preview) return;
    if (this._detailChart) { this._detailChart.update(options); return; }
    if (this._detailLoading || this._detailFailed) return;
    const generation = this._detailGeneration || 0;
    this._detailLoading = true;
    host.replaceChildren();
    const placeholder = createHistoryPlaceholder(host, { ...options, loadingText:localize('timeline.loading', this._hass) });
    try {
      const module = await loadHistoryChart();
      if (this.isConnected === false || generation !== (this._detailGeneration || 0) || this.shadowRoot.querySelector('.chart') !== host) return;
      host.replaceChildren(); this._detailChart = module.createHistoryChart(host, this._detailOptions);
    } catch (error) {
      if (generation !== (this._detailGeneration || 0) || this.isConnected === false) return;
      this._detailFailed = true;
      placeholder.status.textContent = localize('history.load_error', this._hass);
      const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = localize('common.retry', this._hass);
      retry.style.cssText = 'min-width:48px;min-height:48px;font:inherit';
      retry.onclick = () => { haptic('heavy'); this._detailFailed = false; this._syncDetail(host, this._detailOptions); };
      placeholder.retry.hidden = false; placeholder.retry.disabled = false;
      placeholder.retry.textContent = retry.textContent; placeholder.retry.onclick = retry.onclick;
    } finally { if (generation === (this._detailGeneration || 0)) this._detailLoading = false; }
  }

  _range(offset = 0) {
    return historyPeriodRange(this._selectedStart ?? Date.now(), offset, this._config.period, this._hass?.config?.time_zone || 'UTC');
  }

  _periodLabel() {
    const { start } = this._range();
    const language = formatLocale(this._hass);
    return this._config.period === "month"
      ? new Intl.DateTimeFormat(language, { month: "long", year: "numeric", timeZone: this._hass?.config?.time_zone || "UTC" }).format(start)
      : new Intl.DateTimeFormat(language, { weekday: "short", day: "numeric", month: "short", timeZone: this._hass?.config?.time_zone || "UTC" }).format(start);
  }

  _clearPeriodCache() {
    this._periodCache = new Map();
    this._periodContext = {};
    this._consumptionCache = new Map();
  }

  _nearbyPeriods() {
    return [0, -1, 1, -2, 2, -3, 3, -4, 4]
      .map(distance => this._range(distance)).filter(range => +range.start <= Date.now());
  }

  _requestPeriod(range) {
    const key = range.start.toISOString();
    let entry = this._periodCache.get(key);
    if (!entry) {
      entry = { requestedAt: Date.now() };
      this._periodCache.set(key, entry);
      entry.promise = this._fetchPeriod(range).then(result => (entry.result = { ...result, loadedAt: Date.now() }));
    }
    return entry;
  }

  async _prefetchPeriods() {
    const cache = this._periodCache;
    if (dashboardConnectionStatus(this._hass) !== 'online' || !this._config.popup || this._prefetching === cache) return;
    this._prefetching = cache;
    try {
      // Yield past the selected period's paint before starting background work.
      await new Promise(resolve => (globalThis.requestAnimationFrame || globalThis.setTimeout)(resolve));
      await new Promise(resolve => setTimeout(resolve, 0));
      while (cache === this._periodCache && this.isConnected !== false && !this._loading && dashboardConnectionStatus(this._hass) === 'online') {
        const range = this._nearbyPeriods().find(range => !cache.has(range.start.toISOString()));
        if (!range) break;
        await this._requestPeriod(range).promise;
      }
    } finally { if (this._prefetching === cache) this._prefetching = null; }
  }

  async _fetchPeriod({ start, end }) {
    const config = this._config, hass = this._hass, context = this._periodContext;
    const ids = this._sourceIds();
    const water = this._isWater();
    const quantities = new Set([config.entity, ...(config.sub_entities || []).map(item => item.entity_id)]);
    const volumeUnit = id => hass.states?.[id]?.attributes?.unit_of_measurement;
    const usable = ids.filter(entity => !historyEntityState(hass, { entity }));
    const needsPrice = config.calculate_cost || !water && config.popup && (config.sub_entities || []).some(item => !item.cost_entity);
    const loadPrice = async () => {
      if (!needsPrice || config[water ? 'cost_per_m3' : 'cost_per_kwh'] !== undefined || !hass.callWS) return {};
      try { return { preferences: await (context.price ||= hass.callWS({ type: 'energy/get_prefs' })) }; }
      catch (error) { context.price = null; return await isDashboardOfflineError(error) ? { priceOffline: true } : { priceError: error?.code !== 'not_found' }; }
    };
    const loadHistory = async () => {
      let metadata = [], statistics = {}, statisticsOffline = false;
      const statisticsUnits = new Map();
      try {
        if (hass.callWS) metadata = await (context.metadata ||= hass.callWS({ type: 'recorder/get_statistics_metadata', statistic_ids: usable }));
        if (context !== this._periodContext || this.isConnected === false) return {};
        const groups = new Map();
        for (const item of metadata.filter(item => item.has_sum)) {
          const id = item.statistic_id;
          const unit = item.statistics_unit_of_measurement;
          const volume = water && quantities.has(id);
          const target = volume && isVolumeUnit(volumeUnit(id)) ? (isMetricVolume(volumeUnit(id)) ? 'm³' : volumeUnit(id)) : null;
          const key = water ? target : 'kWh';
          // Recorder converts only statistics with a compatible stored unit and unit class.
          statisticsUnits.set(id, volume ? target && isVolumeUnit(unit) ? target : unit
            : energyUnits[unit]?.[0] === 'energy' ? 'kWh' : unit);
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(id);
        }
        for (const [unit, meters] of groups) {
          if (context !== this._periodContext || this.isConnected === false) return {};
          const units = water ? unit ? { volume: unit } : {} : { energy: 'kWh' };
          const response = await hass.callWS({ type: 'recorder/statistics_during_period', statistic_ids: meters,
            start_time: start.toISOString(), end_time: end.toISOString(), period: config.period === 'month' ? 'day' : 'hour', units, types: ['change'] });
          Object.assign(statistics, response);
        }
      } catch (error) {
        if (!await isDashboardOfflineError(error)) throw error;
        statisticsOffline = true;
      }
      if (context !== this._periodContext || this.isConnected === false) return {};
      const hasStatistics = entity => statistics[entity]?.length && (!water || statistics[entity].some(row =>
        energyValue(row.change, '', {}) != null));
      const missing = usable.filter(entity => !hasStatistics(entity));
      let records = {}, historyFailed = false, historyOffline = false;
      if (missing.length) {
        const query = new URLSearchParams({ filter_entity_id: missing.join(','), end_time: end.toISOString() });
        try {
          const response = await hass.callApi('GET', `history/period/${start.toISOString()}?${query}`);
          records = Object.fromEntries((response || []).filter(items => items?.[0]?.entity_id).map(items => [items[0].entity_id, items]));
        } catch (error) {
          historyOffline = await isDashboardOfflineError(error);
          historyFailed = !historyOffline;
        }
      }
      return Object.fromEntries(usable.map(entity => {
        if (hasStatistics(entity)) return [entity, { statistics: statistics[entity], unit: statisticsUnits.get(entity) }];
        if (historyFailed) return [entity, { error: true }];
        if (historyOffline || statisticsOffline && !records[entity]?.length) return [entity, { offline: true }];
        return [entity, { records: records[entity] || [] }];
      }));
    };
    try {
      const [series, price] = await Promise.all([loadHistory(), loadPrice()]);
      return { series, ...price, failed: Boolean(price.priceError || Object.values(series).some(item => item.error)) };
    } catch {
      context.metadata = null;
      return { series: {}, error: true, failed: true };
    }
  }

  async _load() {
    if (this.isConnected === false || this.preview || globalThis.document?.visibilityState === "hidden" || !this._config || this._meterState() || this._meterProblem()) return;
    const range = this._range(), key = range.start.toISOString();
    const cached = this._periodCache.get(key), now = Date.now();
    // Only a read issued after the boundary can cover the complete day or month.
    const expired = dashboardConnectionStatus(this._hass) === 'online' && (now >= +range.end ? cached?.requestedAt < +range.end
      : cached?.result && !cached.result.failed && now - cached.result.loadedAt >= 60000);
    if (this._loadedKey === key && !expired) return;
    this._loadedKey = key;
    const loadId = ++this._loadId;
    if (this._periodCache.size) {
      const nearby = new Set(this._nearbyPeriods().map(range => range.start.toISOString()));
      for (const cachedKey of this._periodCache.keys()) if (!nearby.has(cachedKey)) this._periodCache.delete(cachedKey);
    }
    if (expired || cached?.result?.failed) this._periodCache.delete(key);
    const entry = this._requestPeriod(range);
    if (!entry.result) {
      this._loading = true;
      this._error = false;
      this._history = []; this._series = {};
      this._render();
    }
    const result = entry.result || await entry.promise;
    if (loadId !== this._loadId || this.isConnected === false) return;
    const needsFinalRead = dashboardConnectionStatus(this._hass) === 'online'
      && entry.requestedAt < +range.end && Date.now() >= +range.end;
    if (key !== this._range().start.toISOString() || needsFinalRead) return this._load();
    this._series = result.series;
    this._history = result.series[this._config.entity]?.records || [];
    this._error = Boolean(result.error || result.series[this._config.entity]?.error);
    this._preferences = result.preferences; this._priceError = result.priceError; this._priceOffline = result.priceOffline;
    this._loading = false;
    this._render();
    if (!result.failed) this._prefetchPeriods();
  }

  _consumption(entityId, variables = this._config, range = this._range(), water = this._isWater()) {
    const state = this._hass?.states?.[entityId], series = this._series?.[entityId] || {};
    const unavailable = historyEntityState(this._hass, { entity: entityId });
    if (unavailable) return { samples: [], total: null, reason: `common.${unavailable}` };
    if (series.offline) return { samples: [], total: null, reason: 'history.offline_range' };
    if (series.error) return { samples: [], total: null, reason: 'timeline.history_unavailable' };
    const sourceUnit = state?.attributes?.unit_of_measurement;
    if (water && (!isVolumeUnit(sourceUnit) || periodMeterError(entityId, state?.attributes, 'water', energyUnits))) {
      return { samples: [], total: null, reason: 'energy.format_error' };
    }
    const records = series.statistics || (entityId === this._config.entity ? this._history : series.records);
    const key = JSON.stringify([entityId, +range.start, +range.end, this._config.period,
      this._hass?.config?.time_zone, state?.attributes?.state_class, state?.attributes?.unit_of_measurement,
      variables.display_unit, variables.display_precision, water, series.unit, Math.floor(Date.now() / 60000)]);
    this._consumptionCache ||= new Map();
    const cached = this._consumptionCache.get(key);
    if (cached && cached.records === records) return cached.result;
    let error = false;
    const options = { range, period: this._config.period, timeZone: this._hass?.config?.time_zone || 'UTC', stateClass: state?.attributes?.state_class,
      convert: (value, record) => {
        const source = series.statistics ? { state: value, attributes: { unit_of_measurement: series.unit } } : record;
        const converted = water ? waterHistoryValue(source, sourceUnit, variables.display_unit ?? sourceUnit, variables, !!series.statistics)
          : energyHistoryValue(source, sourceUnit, variables);
        if (converted?.error) error = true;
        return converted?.error ? null : converted?.value;
      } };
    const data = series.statistics ? statisticsBuckets(series.statistics, options)
      : energyBuckets(entityId === this._config.entity ? this._history : series.records || [], options);
    const unit = water ? variables.display_unit ?? sourceUnit : energyValue(0, sourceUnit, variables)?.unit || '';
    const result = { ...data, unit, total: error ? null : energyTotal(data.samples), reason: error ? 'energy.format_error' : null };
    if (this._consumptionCache.size >= 64) this._consumptionCache.delete(this._consumptionCache.keys().next().value);
    this._consumptionCache.set(key, { records, result });
    return result;
  }

  _breakdown(tariff, metric, range) {
    if (!this._config.sub_entities?.length && !this._config.calculate_cost) return undefined;
    const format = (value, unit) => energyLabel({ value, unit }, this._config, this._hass);
    const water = this._isWater(), showCost = !water || this._config.calculate_cost === true;
    const unit = water ? this._config.display_unit ?? this._hass?.states?.[this._config.entity]?.attributes?.unit_of_measurement : 'kWh';
    this._breakdownNames ||= {};
    const items = (this._config.sub_entities || []).map(item => {
      const energy = this._consumption(item.entity_id, { display_unit: unit }, range);
      const cost = showCost && item.cost_entity ? this._consumption(item.cost_entity, {}, range, false) : null;
      const currency = cost?.unit || tariff.currency;
      const expectedCurrency = metric === 'cost' && !this._config.calculate_cost ? this._hass?.states?.[this._config.entity]?.attributes?.unit_of_measurement : this._hass?.config?.currency;
      const compatible = !cost || !!currency && currency === expectedCurrency;
      const costValue = !compatible ? null : cost ? cost.total : energy.total != null && tariff.value != null ? energy.total * (water ? volumeFactors[unit] : 1) * tariff.value : null;
      const reason = energy.reason || cost?.reason || (!compatible ? 'energy.format_error' : null);
      return { name: item.name || (this._breakdownNames[item.entity_id] = this._hass?.states?.[item.entity_id]?.attributes?.friendly_name || this._breakdownNames[item.entity_id]) || item.entity_id,
        energyLabel: energy.total == null ? '—' : `${energy.limited ? '≈ ' : ''}${format(energy.total, unit)}`,
        costLabel: costValue == null ? '—' : `${!cost || cost.limited ? '≈ ' : ''}${format(costValue, currency)}`,
        value: metric === 'cost' ? cost?.reason || !compatible ? null : costValue : energy.reason ? null : energy.total,
        problem: reason ? localize(reason, this._hass) : energy.total == null || showCost && costValue == null && (!water || cost || tariff.value != null) ? localize('energy.incomplete', this._hass) : '' };
    });
    const derived = this._config.calculate_cost || !water && this._config.sub_entities.some(item => !item.cost_entity);
    const note = derived ? this._priceOffline ? localize('history.offline_range', this._hass) : this._priceError ? localize(water ? 'water.price_error' : 'energy.price_error', this._hass)
      : tariff.reason ? localize(tariff.reason, this._hass)
        : `${localize('energy.estimated_cost', this._hass)} · ${format(tariff.value, `${tariff.currency}/${water ? 'm³' : 'kWh'}`)}` : '';
    return { items, metric, note, ...(water ? { quantityLabel: 'Volume', showCost } : {}) };
  }

  _values() {
    const unit = this._hass?.states?.[this._config.entity]?.attributes?.unit_of_measurement;
    let error = false;
    const values = historySamples(this._history, { convert: (_value, record) => {
      const reading = this._isWater() ? waterHistoryValue(record, unit, this._config.display_unit ?? unit, this._config)
        : energyHistoryValue(record, unit, this._config);
      if (reading?.error) error = true;
      return reading?.error ? null : reading?.value;
    } });
    return {values, error};
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const restoreFocus = this.shadowRoot.activeElement ? focusRestorer(this.shadowRoot.activeElement) : null;
    const entity = layoutState(this, this._hass?.states?.[this._config.entity]);
    const title = this._config.name || entity?.attributes?.friendly_name || this._config.entity;
    const unavailable = this._meterState();
    const water = this._isWater(), meterProblem = unavailable ? '' : this._meterProblem();
    const localizedMeterProblem = formatLocale(this._hass).toLowerCase().startsWith('pt') ? translatePeriodError(meterProblem) : meterProblem;
    const formatting = energyFormatting(this._config);
    const sourceUnit = entity?.attributes?.unit_of_measurement;
    const reading = water ? waterValue(entity?.state, sourceUnit, this._config.display_unit ?? sourceUnit, this._config)
      : formatting ? energyValue(entity?.state, sourceUnit, this._config) : null;
    const history = unavailable ? {values: [], error: false} : this._values();
    const consumption = !unavailable && !meterProblem ? this._consumption(this._config.entity) : { samples: [], total: null };
    const tariff = this._tariff();
    const costMode = this._config.calculate_cost;
    const costValue = value => {
      const source = consumption.unit || sourceUnit;
      const quantity = water ? waterValue(value, source, 'm³', {}) : energyValue(value, source, { display_unit: 'kWh' });
      return quantity && !quantity.error && tariff.value != null ? quantity.value * tariff.value : null;
    };
    const offline = consumption.reason === 'history.offline_range' || !water && costMode && this._priceOffline;
    const offlineLabel = offline ? localize('history.offline_range', this._hass) : '';
    const priceProblem = costMode && !this._loading && !unavailable
      ? this._priceOffline ? water ? localize('history.offline_range', this._hass) : ''
        : this._priceError ? localize(water ? 'water.price_error' : 'energy.price_error', this._hass) : tariff.reason ? localize(tariff.reason, this._hass) : '' : '';
    const formatError = localizedMeterProblem || (!unavailable && (reading?.error || history.error || consumption.reason === 'energy.format_error'
      || !water && costMode && energyValue(1, sourceUnit, { display_unit: 'kWh' })?.error) ? localize('energy.format_error', this._hass) : '');
    const contentError = formatError || (!water ? priceProblem : '') || (this._error ? localize('timeline.history_unavailable', this._hass) : '');
    const problem = cardProblem(this._config, this._hass, { contentSource: !water && priceProblem && !formatError ? tariff.entity || '' : this._config.entity, contentError, loading: this._loading });
    this._faultSourceIds = problem?.sources || [];
    const values = consumption.samples.filter(record => Number.isFinite(record.value));
    let current = !this._hass?.states ? localize("common.loading", this._hass) : unavailable ? localize(`common.${unavailable}`, this._hass) : '—';
    if (!unavailable && !this._loading && consumption.total != null) {
      const estimate = costMode ? costValue(consumption.total) : null;
      const showEstimate = costMode && (!water || estimate != null);
      const amount = showEstimate ? estimate : consumption.total;
      if (amount != null) current = `${showEstimate || consumption.limited ? '≈ ' : ''}${energyLabel({ value: amount, unit: showEstimate ? tariff.currency : consumption.unit }, this._config, this._hass)}`;
    }
    const period = this._periodLabel();
    const range = this._range();
    const unit = reading?.unit || entity?.attributes?.unit_of_measurement || "";
    const chartCost = costMode && !water;
    const bound = value => energyLabel({value, unit: chartCost ? tariff.currency : unit}, this._config, this._hass);
    const waterEstimate = water && costMode && consumption.total != null ? costValue(consumption.total) : null;
    const rate = waterEstimate == null ? '' : energyLabel({value:tariff.value, unit:`${tariff.currency}/m³`}, this._config, this._hass);
    const samples = chartCost ? consumption.samples.map(sample => ({ ...sample, value: sample.value == null ? null : costValue(sample.value) })) : consumption.samples;
    const total = chartCost ? energyTotal(samples) : consumption.total;
    const metric = !water && (costMode || entity?.attributes?.device_class === 'monetary' || unit === this._hass?.config?.currency) ? 'cost' : 'energy';
    const previous = localize("energy.previous_period", this._hass);
    const next = localize("energy.next_period", this._hass);
    const disabled = unavailable || meterProblem || this._loading;
    const status = contentError || offlineLabel || (!this._hass?.states ? localize("common.loading", this._hass) : unavailable ? localize(`common.${unavailable}`, this._hass)
      : this._loading ? localize("timeline.loading", this._hass)
        : this._error ? localize("timeline.history_unavailable", this._hass) : localize("energy.no_data", this._hass));
    const historyState = !this._hass?.states ? "loading" : unavailable || (this._loading ? "loading" : contentError ? "error" : offline ? "offline" : values.length ? "ready" : "empty");
    const body = this._config.popup
      ? `<h2>${escapeHtml(title)}</h2><div class="period-nav"><button data-period="previous" aria-label="${escapeHtml(previous)}"${disabled ? " disabled" : ""}><ha-icon icon="mdi:chevron-left" aria-hidden="true"></ha-icon></button><strong>${escapeHtml(period)}</strong><button data-period="next" aria-label="${escapeHtml(next)}"${disabled || this._selectedStart == null ? " disabled" : ""}><ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon></button></div><div class="chart" aria-label="${escapeHtml(`${title} ${period}`)}"><span class="empty" role="status">${escapeHtml(status)}</span></div>`
      : `<span class="value${problem && problem.kind !== "loading" ? " placeholder" : ""}">${escapeHtml(problem ? "—" : String(current))}</span><span class="period">${escapeHtml(problem && problem.kind !== "loading" ? problemLabel(problem, this._hass) : offlineLabel || (!this._loading && consumption.total == null ? localize("energy.no_data", this._hass) : period))}</span>${water && costMode && !unavailable && !contentError && !this._loading
        ? `<span class="water-price">${escapeHtml(priceProblem || (rate ? `${localize('energy.estimated_cost', this._hass)} · ${rate}` : ''))}</span>` : ''}`;
    const surfaceTag = this._config.popup ? "div" : "button";
    const surfaceAttributes = this._config.popup ? "" : ` type="button" aria-label="${escapeHtml(`${title}${formatting || water ? ` ${current}` : ""}`)}"${this.preview || unavailable ? ' disabled aria-disabled="true"' : ""}`;
    const markup = `<style>
      :host{display:block;width:100%;container:marao-energy / inline-size;}:host([data-marao-control-cell]){display:grid;min-width:0}:host([data-marao-control-cell])>.surface{height:100%} .surface{display:flex;min-height:112px;min-width:0;max-width:100%;width:100%;box-sizing:border-box;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;padding:18px 20px;border:0;border-radius:var(--ha-card-border-radius,18px);background:var(--ha-card-background);color:var(--primary-text-color);font:inherit;text-align:left;cursor:pointer;} .surface:focus{outline:none;} .surface:disabled{cursor:default;color:var(--secondary-text-color);} .surface>*{min-width:0;max-width:100%;overflow-wrap:anywhere;} h2{width:100%;margin:0;font-size:var(--font-size-primary,18px);font-weight:var(--font-weight-primary,700);} .value{font-size:clamp(var(--font-size-primary,18px),9cqi,calc(var(--font-size-primary,18px) * 1.78));font-weight:800;line-height:1.25;} .period{color:var(--secondary-text-color);font-size:var(--font-size-secondary,14px);} .period-nav{position:sticky;top:var(--marao-popup-header-height,0px);z-index:1;background:var(--ha-card-background,var(--card-background-color));display:grid;grid-template-columns:48px minmax(0,1fr) 48px;align-items:center;width:100%;gap:8px;padding:8px 0 12px;text-align:center;} .period-nav strong{font-size:var(--font-size-primary,18px);} .surface>[data-history-retry]{min-width:48px;min-height:48px;padding:10px 12px;border:0;border-radius:12px;background:var(--secondary-background-color);color:var(--primary-text-color);font:inherit;font-family:var(--primary-font-family);font-size:var(--font-size-secondary,1rem);font-weight:var(--font-weight-secondary,500);overflow-wrap:anywhere;} .surface>[data-history-retry]:focus{outline:none;} .period-nav button{display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:var(--secondary-background-color);color:var(--primary-text-color);} .period-nav ha-icon{--mdc-icon-size:24px;width:24px;height:24px;pointer-events:none;} .period-nav button:focus{outline:none;} .period-nav button:disabled{opacity:.35;} .chart{display:grid;position:relative;width:100%;min-height:190px;overflow:hidden;} svg{grid-area:1/1;display:block;width:100%;height:100%;min-height:190px;} polyline{fill:none;stroke:var(--primary-color);stroke-width:2.5;vector-effect:non-scaling-stroke;} .scale{grid-area:1/1;position:relative;margin:8px;min-height:174px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;justify-content:space-between;color:var(--secondary-text-color);font-size:var(--font-size-caption,14px);} .scale span{max-width:100%;overflow-wrap:anywhere;}.scale span:last-child{align-self:flex-end;} .empty{display:grid;min-height:190px;place-items:center;padding:16px;color:var(--secondary-text-color);font-size:var(--font-size-primary,18px);text-align:center;} @container marao-energy (max-width:240px){.surface{padding:12px 8px}.period-nav{grid-template-columns:repeat(2,minmax(0,1fr));justify-items:center}.period-nav strong{grid-column:1/-1;grid-row:1}}
      div.surface{padding:var(--marao-popup-card-padding,18px 20px);padding-top:0;cursor:default} div.surface>h2{display:var(--marao-popup-detail-title-display,block)} @container marao-energy (max-width:240px){div.surface{padding:var(--marao-popup-card-padding,12px 8px);padding-top:0}}
      .value{height:1.25em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.period{height:1.25em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.placeholder{visibility:hidden}
      [data-history-state="offline"] .period{height:auto;white-space:normal}
      ${water ? '.surface .value,.surface .period{height:auto;white-space:normal}.water-price{font-size:var(--font-size-secondary,14px);color:var(--secondary-text-color)}.water-price:empty{display:none}' : ''}
      .problem{font-family:var(--primary-font-family);font-size:var(--font-size-secondary,1rem);font-weight:var(--font-weight-secondary,500);line-height:1.25;}
    </style><${surfaceTag} class="surface"${problem ? ` data-problem="${problem.kind}" style="${problemStyle(problem)}"` : ""} data-history-state="${historyState}"${surfaceAttributes}>${this._config.popup ? body : `<h2>${escapeHtml(title)}</h2>${body}`}</${surfaceTag}>`;
    if (!this._config.popup && markup === this._renderedMarkup && this.shadowRoot.querySelector('.surface')) return;
    const retainedChart = this._config.popup && this.shadowRoot.querySelector('.chart');
    updateCardSurface(this.shadowRoot, markup, '.surface', retainedChart ? (surface, next) => {
      const old = [...surface.childNodes];
      for (const child of [...next.childNodes]) if (!child.classList?.contains('chart')) surface.insertBefore(child, retainedChart);
      for (const child of old) if (child !== retainedChart) child.remove();
    } : undefined);
    this._renderedMarkup = markup;
    if (this._config.popup) this._syncDetail(this.shadowRoot.querySelector('.chart'), {
      samples, bars: true, interval: this._config.period === 'month' ? 'day' : 'hour', range, windows: false, unit: chartCost ? tariff.currency : unit,
      ...(water ? { quantityLabel: 'Volume' } : {}),
      summaryLabel: total == null || this._loading || unavailable ? '' : `${chartCost || consumption.limited ? '≈ ' : ''}${bound(total)}${waterEstimate == null ? '' : ` · ≈ ${energyLabel({ value: waterEstimate, unit: tariff.currency }, this._config, this._hass)}`}`,
      breakdownGridStyles: controlGridStyles('.history-breakdown-layout'),
      breakdown: this._breakdown(tariff, metric), hass: this._hass, stateClass: entity?.attributes?.state_class,
      breakdownForSample: this._config.period === 'month' && !this._loading && !unavailable
        ? sample => this._breakdown(tariff, metric, sample ? { start: new Date(sample.time), end: new Date(sample.end) } : undefined) : undefined,
      format: bound, offlineCoverage: offlineLabel, unavailable: unavailable ? localize(`common.${unavailable}`, this._hass) : "", loading: Boolean(this._loading), error: contentError,
      localize: key => localize(key, this._hass), onRetry: () => { this._loadedKey = ''; this._load(); },
      coverageLimited: Boolean(consumption.limited),
    });
    if (this._config.popup) {
      this.shadowRoot.querySelectorAll("[data-period]").forEach((button) => button.addEventListener("click", (event) => {
        event.stopPropagation();
        if (button.disabled || this._meterState() || this._loading || (button.dataset.period === "next" && this._selectedStart == null)) return;
        const selected = this._range(button.dataset.period === "previous" ? -1 : 1);
        this._selectedStart = +selected.end > Date.now() ? null : selected.start;
        window.MaraoDashboard?.haptic?.("heavy");
        this._history = [];
        this._load();
      }));
    } else {
      const surface = this.shadowRoot.querySelector(".surface");
      surface?.addEventListener("click", () => {
        if (this.preview || this._meterState()) return;
        if (problem && problem.kind !== 'loading') { showCardDetails(this, problem.reason, surface, problem.sources); return; }
        if (this._meterState()) return;
        surface.focus?.({ preventScroll: true });
        window.MaraoDashboard?.haptic?.("heavy");
        const hash = this._config.popup_hash;
        if (hash) window.history.pushState({}, "", `${window.location.pathname}${window.location.search}${hash}`), window.dispatchEvent(new HashChangeEvent("hashchange"));
      });
    }
    restoreFocus?.();
  }
}

registerSpecialtyRenderer('marao-energy-period-card', MaraoEnergyPeriodCard);
