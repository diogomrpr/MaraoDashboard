// Outline system for the Nocturne surfaces, on a 32 unit grid.
const paths = {
  house:'M3.3 14.5 15 3.8q1-1 2 0l11.7 10.7v12.4q0 2-2 2H5.3q-2 0-2-2Z',
  grid:'M5 3h7q2 0 2 2v7q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM20 3h7q2 0 2 2v7q0 2-2 2h-7q-2 0-2-2V5q0-2 2-2ZM5 18h7q2 0 2 2v7q0 2-2 2H5q-2 0-2-2v-7q0-2 2-2ZM20 18h7q2 0 2 2v7q0 2-2 2h-7q-2 0-2-2v-7q0-2 2-2Z',
  chart:'M5 27v-7m7.4 7V14m7.3 13V9M27 27V3',
  time:'M30 16a14 14 0 1 1-28 0 14 14 0 1 1 28 0ZM16 6.7V16h7',
  settings:'M11.5 5.3 13 1.8h6l1.5 3.5 2.7 1.5 3.9-.4 3 5.2-2.4 3.1v2.9l2.4 3-3 5.2-3.9-.5-2.7 1.5-1.5 3.5h-6l-1.5-3.5-2.7-1.5-3.9.5-3-5.2 2.4-3v-2.9l-2.4-3.1 3-5.2 3.9.4z M21.5 16a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0Z',
  bell:'M13.5 4Q16 .5 18.5 4C29 6.5 22 17 28 22q2 2-1 2H5q-3 0-1-2C10 17 3 6.5 13.5 4ZM12 27a4.5 4.5 0 0 0 8 0',
  down:'M6 11l10 10 10-10',close:'M7 7l18 18M25 7 7 25',check:'M4 16l8 8L28 7',
  diagonal:'M6 26 26 6M10 6h16v16',
  cloud:'M8 25a6 6 0 0 1-.2-12A8.3 8.3 0 0 1 24 12.4 6.3 6.3 0 1 1 24 25z',
  temp:'M12 17.4V5.8a4 4 0 1 1 8 0v11.6a7.2 7.2 0 1 1-8 0ZM16 12v7.4Q12 21.6 14 26',
  drop:'M16 3C10 11.6 6.4 15.7 6.4 20a9.6 9.6 0 1 0 19.2 0C25.6 15.7 22 11.6 16 3Z',
  bolt:'M20 2 6.7 17.6h8.8L12 30l13.4-16.6H17Z',
  sun:'M24 16a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 1v4m0 22v4M1 16h4m22 0h4M5.4 5.4l2.8 2.8m15.6 15.6 2.8 2.8M5.4 26.6l2.8-2.8M23.8 8.2l2.8-2.8',
  gridtower:'M8 30 16 2l8 28-14-12 10-6H5l11-7 11 7h-5m-11 0 11 6L8 30M5 12v2m22-2v2M4 19l12-4 12 4H4v2m24-2v2',
  sofa:'M4.6 13V10q0-4 4-4H23q4.4 0 4.4 4v3M5.2 22v3m21.6-3v3M6.5 17v-2a2.6 2.6 0 0 0-5.2 0v5q0 2 2 2h25.4q2 0 2-2v-5a2.6 2.6 0 0 0-5.2 0v2Z',
  bed:'M4.5 14V9q0-3 3-3h17q3 0 3 3v5M1.5 21.5v-4q0-3.5 3.5-3.5h22q3.5 0 3.5 3.5v4Zm3 0v3.5m23-3.5v3.5M7 14q0-3.5 2-3.5h4q2 0 2 3.5m2 0q0-3.5 2-3.5h4q2 0 2 3.5',
  food:'M1 13h30M5 13q1-4 7-4h8q6 0 7 4M13.5 9V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M5 13v9q0 4 4 4h14q4 0 4-4v-9M2 16h3m22 0h3',
  desk:'M1 15h30M3 15V7q0-1.5 1.5-1.5h22Q28 5.5 28 7v8M4.5 15v11m23-11v11M4.5 18h3v-3m20 3h-3v-3'
};
function icon(name){
  const stroke = ['bed','sofa','food','desk'].includes(name) ? 1.02 : name==='cloud' ? 1.2 : 1.5;
  return `<svg aria-hidden="true" viewBox="0 0 32 32" style="fill:none" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
Object.assign(paths,{
 up:'M6 21l10-10 10 10',right:'M11 6l10 10-10 10',left:'M21 6 11 16l10 10',
 back:'M28 16H4m10-10L4 16l10 10',
 power:'M16 2v12M9 6a12.6 12.6 0 1 0 14 0',
 fire:'M14 2c0 6-4 9-5 13l-2-4c-6 10-1 16 6.5 19-4-5 1-8 3-11 0 5 6 6 2 11 8-2 12-10 6-19l-3 5C19 12 20 9 14 2Z',
 snow:'M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4M12 27l4-4 4 4M5 14l5-1-2-5m19 10-5 1 2 5M5 18l5 1-2 5m19-10-5-1 2-5',
 timer:'M28.5 18A12.5 12.5 0 1 1 3.5 18a12.5 12.5 0 1 1 25 0ZM16 10v8h4M16 2v3M13 2h6m6 7 2-2m-1-1 2 2',
 bulb:'M11 24c0-6-5-6-5-12a10 10 0 1 1 20 0c0 6-5 6-5 12Zm1 3h8m-6 3h4M16 24V14m-4-2 4 3 4-3',
 lock:'M6 13h20q1.5 0 1.5 2v12q0 2-2 2h-19q-2 0-2-2V15q0-2 1.5-2ZM9 13V9a7 7 0 0 1 14 0v4M16 19v4',
 unlocked:'M6 13h20q1.5 0 1.5 2v12q0 2-2 2h-19q-2 0-2-2V15q0-2 1.5-2ZM9 13V9a7 7 0 0 1 14 0M16 19v4',
 person:'M30 16a14 14 0 1 1-28 0 14 14 0 1 1 28 0ZM21 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM6 25q10-12 20 0',
 play:'M8 4 27 16 8 28Z',pause:'M10 5v22M22 5v22',minus:'M5 16h22',plus:'M5 16h22M16 5v22',
 wave:'M2 25h28M3 19l7-9 5 6L28 4',
 moon:'M28 19A13 13 0 0 1 13 3a13.6 13.6 0 1 0 15 16Z',
 fan:'M19 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM14 13Q7 0 20 2q6 2 1 6l-4 5m2 3q15 0 8 10-5 5-7-2l-3-5m-4-2Q6 30 2 18q-1-7 6-4l5 1',
 eye:'M2 16q14-21 28 0-14 21-28 0ZM21 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
 plug:'M6 10h20v6a10 10 0 0 1-20 0ZM11 10V3m10 7V3M16 26v4',
 shield:'M16 2 4 7v9q0 8 12 14 12-6 12-14V7ZM10 15l4 4 8-8',
 music:'M12 24a4.5 4 0 1 1-4-4h4V6l15-3v18a4.5 4 0 1 1-4-4h4',
 tv:'M2 6h28v18H2zM11 28h10',
 dots:'M5 16h1M15.5 16h1M26 16h1',
 search:'M23 13a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM20.5 20.5 29 29',
 book:'M2 5q7-3 14 1 7-4 14-1v22q-7-3-14 1-7-4-14-1ZM16 6v22',
 list:'M4 7h1m5 0h18M4 16h1m5 0h18M4 25h1m5 0h18',
 reload:'M28 14A12 12 0 1 0 26 23M28 5v9h-8',
});
Object.assign(paths,{
 'lightbulb-off-outline':'M3 3l26 26M8 8a10 10 0 0 0-2 5c0 5 5 6 5 11h10M13 3a10 10 0 0 1 11 15M12 27h8m-6 3h4',
 'door-open':'M2 27h28M6 27V5h18v22M6 5l13-3v28L6 27m9-12v2',
 'door-closed':'M2 28h28M7 28V4h18v24M19 16h2',
 'home-export-outline':'M14 28H5V14L16 3l11 11v2m-11 7h14m-5-5 5 5-5 5',
 'account':'M22 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM4 28c0-12 24-12 24 0Z',
 'battery-charging':'M12 5V2h8v3M8 5h16v24H8ZM18 10l-6 8h7l-5 7',
 'silverware-fork-knife':'M4 3v7q0 5 5 5t5-5V3M9 3v26M25 29V3q-7 6-7 15h7',
 'ceiling-light':'M16 3v5M3 20a13 12 0 0 1 26 0ZM11 23q5 9 10 0',
 'palette':'M15 30A14 14 0 1 1 30 16q0 5-5 5h-5q-5 0-2 5t-3 4ZM8 15a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM14 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM22 10a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
 'information-outline':'M30 16a14 14 0 1 1-28 0 14 14 0 1 1 28 0ZM16 23v-9m0-5v1',
 'alert-circle-outline':'M30 16a14 14 0 1 1-28 0 14 14 0 1 1 28 0ZM16 9v9m0 4v1',
 'radio':'M3 10h26v17H3ZM3 10l23-8M17 18.5a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm4-3h4m-4 4h4',
 'dishwasher':'M5 2h22v28H5zM5 9h22m-17-4h3m8 0h1m0 13a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0Z',
});
const names={
 'timer-fast-outline':'timer',refresh:'reload',autorenew:'reload','progress-clock':'time',water:'drop',
 home:'house','home-outline':'house',thermometer:'temp',thermostat:'temp','water-percent':'drop',
 flash:'bolt','lightning-bolt':'bolt','view-dashboard':'grid','chart-bar':'chart','chart-line':'wave',
 'weather-night':'moon','weather-cloudy':'cloud','weather-sunny':'sun',
 'lightbulb-outline':'bulb','lightbulb-on':'bulb',lightbulb:'bulb',
 'chevron-up':'up','chevron-down':'down','chevron-left':'left','chevron-right':'right',
 'arrow-left':'back','arrow-top-right':'diagonal','timer-play-outline':'timer','timer-stop-outline':'timer','timer-outline':'timer',
 snowflake:'snow','lock-open-variant':'unlocked','power-socket-eu':'plug','account-circle':'person',
 history:'time','clock-outline':'time',television:'tv','dots-horizontal':'dots','shield-check':'shield',
};

// Keep HA's icon elements and accessible labels. Only known glyphs are
// masked; custom icon sets and all other state icons keep their own art.
export function outlineRules() {
  const aliases = new Map(Object.keys(paths).map(key => [key, [key]]));
  for (const [name, key] of Object.entries(names)) aliases.get(key)?.push(name);
  return [...aliases].map(([key, ids]) => {
    const selectors = ids.map(id => `ha-icon[icon="mdi:${id}"],ha-state-icon[data-nd-icon="mdi:${id}"]`);
    const svg = icon(key).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    const mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / contain no-repeat`;
    return `${selectors.join(',')} { background-color: currentColor; -webkit-mask: ${mask}; mask: ${mask}; }`;
  }).join('\n');
}
