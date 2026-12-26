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

// --- subway: next trains from STATION (live MTA GTFS-realtime, no key) ---
// The station is NOT in this public repo. Open the page once as  <site-url>/#<code>  and it is
// saved in this browser only (localStorage). <code> = base64url of JSON like
// {"name":"...","to":"...","lines":[{"name":"1","feed":"gtfs","stop":"101S","routes":["1"],"color":"#b933ad","text":"#fff"}]}
// `stop` = MTA stop id + direction letter (stops.txt). Feeds: gtfs (1-7,S), gtfs-ace, gtfs-bdfm,
// gtfs-nqrw, gtfs-l, gtfs-g, gtfs-jz, gtfs-si.
const str = (v, max = 40) => typeof v === 'string' && v.length > 0 && v.length <= max;
const hex = v => typeof v === 'string' && /^#[0-9a-f]{3,6}$/i.test(v);
function loadStation() {
  try {
    if (location.hash.length > 1) { // hash never reaches a server; strip it so it is not left in the address bar
      const code = location.hash.slice(1).replace(/-/g, '+').replace(/_/g, '/');
      localStorage.station = new TextDecoder().decode(Uint8Array.from(atob(code), c => c.charCodeAt(0)));
      history.replaceState(null, '', location.pathname + location.search);
    }
    const st = JSON.parse(localStorage.station);
    const ok = str(st.name) && str(st.to) && Array.isArray(st.lines) && st.lines.length > 0 && st.lines.length <= 6 && st.lines.every(L =>
      str(L.name, 8) && /^gtfs(-[a-z]+)?$/.test(L.feed) && /^[A-Z0-9]+[NS]$/.test(L.stop)
      && Array.isArray(L.routes) && L.routes.every(r => str(r, 3)) && hex(L.color) && hex(L.text));
    return ok ? st : null;
  } catch { return null; }
}
const STATION = loadStation();
const LINES = STATION ? STATION.lines : [];
const MTA = 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2F';
// Minimal protobuf reader: just enough for GTFS-realtime trip updates.
function varint(b, i) { let v = 0, m = 1, c; do { c = b[i++]; v += (c & 127) * m; m *= 128; } while (c & 128); return [v, i]; }
function* fields(b, i = 0, end = b.length) {
  while (i < end) {
    let t, n; [t, i] = varint(b, i);
    const f = Math.floor(t / 8), w = t % 8;
    if (w === 0) { [n, i] = varint(b, i); yield {f, v: n}; }
    else if (w === 2) { [n, i] = varint(b, i); yield {f, s: i, e: i + n}; i += n; }
    else if (w === 1) i += 8;
    else if (w === 5) i += 4;
    else throw new Error('bad protobuf');
  }
}
// Returns arrival times (unix seconds) at `stop` for `routes`, soonest first.
function arrivals(b, stop, routes) {
  const text = x => new TextDecoder().decode(b.subarray(x.s, x.e)), out = [];
  for (const ent of fields(b)) {
    if (ent.f !== 2) continue;
    for (const tu of fields(b, ent.s, ent.e)) {
      if (tu.f !== 3) continue;
      let route = '', time = 0;
      for (const p of fields(b, tu.s, tu.e)) {
        if (p.f === 1) for (const z of fields(b, p.s, p.e)) { if (z.f === 5) route = text(z); }
        if (p.f === 2) { // stop_time_update
          let id = '', arr = 0, dep = 0;
          for (const z of fields(b, p.s, p.e)) {
            if (z.f === 4) id = text(z);
            if (z.f === 2 || z.f === 3) for (const q of fields(b, z.s, z.e)) if (q.f === 2) { if (z.f === 2) arr = q.v; else dep = q.v; }
          }
          if (id === stop) time = arr || dep;
        }
      }
      if (time && routes.includes(route)) out.push(time);
    }
  }
  return out.sort((a, c) => a - c);
}
const mins = t => { const m = Math.round((t * 1000 - Date.now()) / 6e4); return m < 1 ? 'Now' : m + ' min'; };
async function subway() {
  try {
    const rows = await Promise.all(LINES.map(async L => {
      const r = await fetch(MTA + L.feed); if (!r.ok) throw new Error('mta');
      const next = arrivals(new Uint8Array(await r.arrayBuffer()), L.stop, L.routes)
        .filter(t => t * 1000 > Date.now() - 30e3).slice(0, 3);
      return [L, next];
    }));
    $('subway').className = ''; $('subway').replaceChildren(...rows.map(([L, next]) => {
      const row = document.createElement('div'), badge = document.createElement('span'), t = document.createElement('span');
      row.className = 'row'; badge.className = 'badge'; badge.textContent = L.name;
      badge.style.background = L.color; badge.style.color = L.text;
      t.textContent = next.length ? next.map(mins).join(' · ') : 'No trains listed';
      row.append(badge, t); return row;
    }));
  } catch {
    $('subway').className = 'err'; $('subway').textContent = 'Subway times unavailable. Retrying…';
  }
}
// --- end subway ---

// --- news: top 5 headlines, NYT or Tech (Hacker News); Left/Right on the remote switches ---
const httpsUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const NEWS = {
  NYT: async () => {
    const r = await fetch('https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml'); if (!r.ok) throw new Error('nyt');
    const x = new DOMParser().parseFromString(await r.text(), 'text/xml');
    return [...x.querySelectorAll('item')].map(i => ({t: i.querySelector('title')?.textContent, u: i.querySelector('link')?.textContent}));
  },
  Tech: async () => {
    const HN = 'https://hacker-news.firebaseio.com/v0/';
    const ids = (await (await fetch(HN + 'topstories.json')).json()).slice(0, 8);
    const items = await Promise.all(ids.map(async id => (await fetch(`${HN}item/${id}.json`)).json()));
    return items.map(i => ({t: i?.title, u: i?.url || `https://news.ycombinator.com/item?id=${i?.id}`}));
  },
};
let src = 'NYT';
async function news() {
  const name = src, box = $('headlines');
  document.querySelectorAll('#news button').forEach(b => b.classList.toggle('on', b.id === 'b-' + name));
  try {
    const list = (await NEWS[name]()).map(i => ({t: (i.t || '').trim(), u: httpsUrl(i.u)})).filter(i => i.t && i.u).slice(0, 5);
    if (name !== src) return; // user switched while loading
    if (!list.length) throw new Error('empty');
    box.className = '';
    box.replaceChildren(...list.map(i => { const a = document.createElement('a'); a.href = i.u; a.rel = 'noopener noreferrer'; a.textContent = i.t; return a; }));
  } catch {
    if (name === src) { box.className = 'err'; box.textContent = 'Headlines unavailable. Retrying…'; }
  }
}
const setSrc = n => { src = n; news(); };
$('b-NYT').onclick = () => setSrc('NYT');
$('b-Tech').onclick = () => setSrc('Tech');

// --- art: one public-domain Met highlight per New York day ---
const MET = 'https://collectionapi.metmuseum.org/public/collection/';
let artDay = '';
async function art() {
  const day = new Date().toLocaleDateString('en-CA', {timeZone: TZ});
  if (day === artDay) return;
  const box = $('artbox');
  try {
    const ids = (await (await fetch(MET + 'v1.1/search?isHighlight=true&hasImages=true&q=painting')).json()).objectIDs;
    const n = Math.floor(Date.parse(day) / 864e5);
    for (let k = 0; k < 10; k++) { // skip anything without a public-domain image
      const o = await (await fetch(`${MET}v1/objects/${ids[(n + k) % ids.length]}`)).json();
      const img = httpsUrl(o.primaryImageSmall), link = httpsUrl(o.objectURL);
      if (!o.isPublicDomain || !new URL(img || 'https://x').hostname.endsWith('.metmuseum.org') || !link) continue;
      const a = document.createElement('a'), im = document.createElement('img'), cap = document.createElement('div');
      a.href = link; a.rel = 'noopener noreferrer'; im.src = img; im.alt = o.title;
      cap.className = 'cap'; cap.textContent = [o.title, o.artistDisplayName, 'The Met'].filter(Boolean).join(' · ');
      a.append(im, cap); box.className = ''; box.replaceChildren(a); artDay = day; return;
    }
    throw new Error('none');
  } catch { box.className = 'err'; box.textContent = 'Artwork unavailable. Retrying…'; }
}

// Remote: Left/Right switch news source, Up/Down move focus through links, Select opens.
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') setSrc('NYT');
  else if (e.key === 'ArrowRight') setSrc('Tech');
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const f = [...document.querySelectorAll('#news button, #news a, #art a')], i = f.indexOf(document.activeElement);
    f[Math.max(0, Math.min(f.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  } else return;
  e.preventDefault();
});

tick(); setInterval(tick, 1000);
weather(); setInterval(weather, 15 * 60e3);
if (STATION) { $('station').textContent = `${STATION.name} → ${STATION.to}`; subway(); setInterval(subway, 30e3); }
else $('subway').textContent = 'Subway not set up on this device.';
news(); setInterval(news, 10 * 60e3);
art(); setInterval(art, 60 * 60e3);
