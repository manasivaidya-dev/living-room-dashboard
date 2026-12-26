const $ = id => document.getElementById(id);
const TZ = 'America/New_York';
let sun = null; // {rise, set} as ms timestamps, from Open-Meteo

// --- clock ---
function tick() {
  const n = new Date();
  $('time').textContent = n.toLocaleTimeString('en-US', {timeZone: TZ, hour: 'numeric', minute: '2-digit'});
  $('date').textContent = n.toLocaleDateString('en-US', {timeZone: TZ, weekday: 'long', month: 'long', day: 'numeric'});
  paintSky(n);
}

// --- sky: gradient + animated weather layer (like the iOS weather backdrop) ---
let kind = 'clear', built = '';
const KIND = c => c<=1?'clear':c==2?'partly':c==3||c==45||c==48?'cloudy':c>=95?'storm':c>=71&&c<=77||c==85||c==86?'snow':'rain';
const SKYTXT = {clear:'clear',partly:'partly cloudy',cloudy:'grey',rain:'rainy',snow:'snowy',storm:'stormy'};
const G = { // [top, bottom] per phase and kind
  day:  {clear:['#2f7fd8','#9fd3ff'],partly:['#4a86c8','#a9cdea'],cloudy:['#6f7f90','#b4bec8'],rain:['#3d4856','#6b7886'],snow:['#7d8a99','#c5ced8'],storm:['#232a36','#4a5462']},
  dusk: {clear:['#3b4a8c','#ff9a5a'],partly:['#4a5080','#e08f6a'],cloudy:['#444a64','#a88a80'],rain:['#33394d','#7a6e74'],snow:['#4f5670','#b09a9a'],storm:['#232a36','#4a5462']},
  night:{clear:['#050b24','#1b2a55'],partly:['#0a1230','#232f55'],cloudy:['#12172a','#2b3347'],rain:['#0d111c','#252d3a'],snow:['#1c2233','#3a4457'],storm:['#07090f','#1d222c']}
};
const CLOUDS = {clear:0,partly:3,cloudy:7,rain:7,snow:6,storm:8};
const rnd = (a, b) => a + Math.random() * (b - a);

function paintSky(n) {
  let phase;
  if (sun) {
    const h = (n - sun.rise) / 36e5, hs = (sun.set - n) / 36e5; // hours since rise / until set
    phase = Math.abs(h) < 0.75 || Math.abs(hs) < 0.75 ? 'dusk' : h > 0 && hs > 0 ? 'day' : 'night';
  } else { const hr = n.getHours(); phase = hr >= 7 && hr < 18 ? 'day' : 'night'; } // weather not loaded yet
  const key = phase + kind;
  if (key === built) return; // rebuild only when scene changes
  built = key;
  $('sky').style.background = `linear-gradient(${G[phase][kind].join(',')})`;
  const dark = kind === 'rain' || kind === 'storm', fair = kind === 'clear' || kind === 'partly';
  const rgb = dark ? '90,100,115' : phase === 'night' ? '110,120,150' : kind === 'cloudy' ? '225,230,235' : '255,255,255';
  let h = '';
  if (phase === 'night' && fair) for (let i = 0; i < 70; i++) h += `<i class="star" style="left:${rnd(0,100)}%;top:${rnd(0,70)}%;animation-delay:-${rnd(0,4)}s"></i>`;
  if (phase === 'night' && fair) h += '<i class="moon"></i>';
  if (phase !== 'night' && fair) h += `<i class="sun" style="top:${phase === 'dusk' ? 45 : 8}%"></i>`;
  for (let i = 0; i < CLOUDS[kind]; i++) { const w = rnd(25, 45); h += `<i class="cloud" style="--c:${rgb};top:${rnd(0,45)}%;width:${w}vw;height:${w*.3}vw;animation-duration:${rnd(120,240)}s;animation-delay:-${rnd(0,240)}s"></i>`; }
  if (kind === 'rain' || kind === 'storm') h += '<div class="rain"></div><div class="rain r2"></div>';
  if (kind === 'snow') h += '<div class="snow"></div>';
  if (kind === 'storm') h += '<div class="bolt"></div>';
  $('fx').innerHTML = h;
}

// --- weather ---
const WMO = c => c==0?'Clear':c<=3?'Partly cloudy':c<=48?'Fog':c<=57?'Drizzle':c<=67?'Rain':c<=77?'Snow':c<=82?'Showers':c<=86?'Snow showers':'Thunderstorm';
// Plain rules, no AI: feels-like temp picks the clothes, rain chance / snow picks what to carry.
function dress(feel, wind, pop) {
  const t = feel<32?['freezing','heavy coat, hat and gloves']:feel<45?['cold','warm coat']:feel<60?['cool','light jacket']
    :feel<70?['mild','long sleeves']:feel<85?['warm','t-shirt']:['hot','light, breathable clothes'];
  const rain = pop >= 40 || kind === 'rain' || kind === 'storm';
  return `A ${t[0]}${wind >= 18 ? ', windy' : ''}, ${SKYTXT[kind]} day: ${t[1]}${kind === 'snow' ? ' and boots' : ''}.` + (rain ? ' Carry an umbrella.' : '');
}
async function weather() {
  try {
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=40.71&longitude=-74.01&temperature_unit=fahrenheit&wind_speed_unit=mph'
      + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m'
      + '&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,sunrise,sunset&forecast_days=2&timezone=' + TZ;
    const r = await fetch(u); if (!r.ok) throw 0;
    const d = await r.json(), c = d.current, D = d.daily;
    // sunrise/sunset strings are NY local with no zone; add the offset
    sun = {rise: +new Date(D.sunrise[0] + nyOffset()), set: +new Date(D.sunset[0] + nyOffset())};
    kind = KIND(c.weather_code);
    paintSky(new Date());
    $('wx').className = '';
    $('wx').innerHTML = `<div class="big">${Math.round(c.temperature_2m)}°F</div><div>${WMO(c.weather_code)} · feels ${Math.round(c.apparent_temperature)}°</div>`
      + `<div class="dress">${dress(c.apparent_temperature, c.wind_speed_10m, D.precipitation_probability_max[0])}</div>`
      + `<div class="row"><span>Tomorrow</span><span>${Math.round(D.temperature_2m_min[1])}° / ${Math.round(D.temperature_2m_max[1])}° ${WMO(D.weather_code[1])}, ${D.precipitation_probability_max[1]}% rain</span></div>`;
  } catch {
    $('wx').className = 'err'; $('wx').textContent = 'Weather unavailable. Retrying…';
  }
}
// "-05:00" or "-04:00" for New York right now (Open-Meteo times have no zone)
function nyOffset() {
  const p = new Intl.DateTimeFormat('en-US', {timeZone: TZ, timeZoneName: 'longOffset'}).formatToParts(new Date()).find(x => x.type === 'timeZoneName').value;
  return p === 'GMT' ? 'Z' : p.slice(3);
}

tick(); setInterval(tick, 1000);
weather(); setInterval(weather, 15 * 60e3);
