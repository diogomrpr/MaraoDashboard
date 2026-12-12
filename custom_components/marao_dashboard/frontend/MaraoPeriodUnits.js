export const volumeFactors = Object.freeze({ 'm³': 1, L: 0.001, gal: 0.003785411784, 'ft³': 0.3048 ** 3, CCF: 100 * 0.3048 ** 3 });
export const isVolumeUnit = unit => Object.hasOwn(volumeFactors, unit);
export const isMetricVolume = unit => unit === 'm³' || unit === 'L';

export function periodCommodity(options, metadata) {
  return options.commodity ?? (metadata?.device_class === 'water' || isVolumeUnit(metadata?.unit_of_measurement) ? 'water' : 'energy');
}

export function periodIcon(card) {
  return card.icon || (periodCommodity(card.variables || {}, card) === 'water' ? 'mdi:water' : 'mdi:flash');
}

export function waterSources(preferences, entity) {
  return (preferences?.energy_sources || []).filter(source => source.type === 'water' && source.stat_energy_from === entity);
}

export function periodMeterError(entity, metadata, commodity, energyUnits, contributor = false) {
  const unit = metadata?.unit_of_measurement;
  if (!unit) return '';
  if (commodity === 'water' && (!isVolumeUnit(unit) || (metadata.state_class && !['total', 'total_increasing'].includes(metadata.state_class)))) {
    return `${entity} (${unit}) requires a cumulative water volume sensor.`;
  }
  if (commodity === 'energy' && energyUnits[unit]?.[0] !== 'energy' && (contributor || isVolumeUnit(unit))) {
    return `${entity} (${unit}): cost calculations and breakdowns require energy sensors.`;
  }
  return '';
}

export function waterDisplayError(unit, target) {
  if (!isMetricVolume(target)) return 'Choose m³ or L as the water display unit.';
  return isVolumeUnit(unit) && !isMetricVolume(unit) ? `${unit} meters require Auto for display unit.` : '';
}

const periodErrors = [
  [/^(.+) \((.+)\) requires a cumulative water volume sensor\.$/, '$1 ($2) requer um sensor de volume de água acumulado.'],
  [/^(.+) \((.+)\): cost calculations and breakdowns require energy sensors\.$/, '$1 ($2): os cálculos de custo e as distribuições requerem sensores de energia.'],
  [/^(.+) meters require Auto for display unit\.$/, 'Os contadores em $1 requerem a unidade de apresentação Automática.'],
  [/^(cost_per_kwh|cost_per_m3) is incompatible with (energy|water)\.$/, (_, key, commodity) => `${key} é incompatível com ${commodity === 'water' ? 'água' : 'energia'}.`],
  [/^Choose m³ or L as the water display unit\.$/, 'Escolha m³ ou L como unidade de apresentação da água.'],
];

export function translatePeriodError(message) {
  for (const [pattern, translation] of periodErrors) if (pattern.test(message)) return message.replace(pattern, translation);
  return message;
}
