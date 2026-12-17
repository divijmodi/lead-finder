/* =========================================================
   Lead Finder: everything runs in your browser.
   Search data: OpenStreetMap via Nominatim (place lookup) and Overpass (businesses).
   Your leads, notes and settings are saved in this browser (localStorage).
   ========================================================= */

// ---------- Business types → OpenStreetMap tags ----------
const CATS = {
  'cafe': ['amenity=cafe'], 'restaurant': ['amenity=restaurant', 'amenity=fast_food'], 'bakery': ['shop=bakery', 'shop=confectionery', 'shop=pastry'],
  'sweet shop': ['shop=confectionery', 'shop=pastry'], 'bar / pub': ['amenity=bar', 'amenity=pub'], 'ice cream': ['amenity=ice_cream'],
  'dentist': ['amenity=dentist', 'healthcare=dentist'], 'clinic / doctor': ['amenity=clinic', 'amenity=doctors', 'healthcare=clinic', 'healthcare=doctor'],
  'hospital': ['amenity=hospital'], 'pharmacy': ['amenity=pharmacy', 'shop=chemist'], 'physiotherapist': ['healthcare=physiotherapist'],
  'optician': ['shop=optician'], 'veterinary': ['amenity=veterinary'], 'laboratory': ['healthcare=laboratory'],
  'salon / beauty parlour': ['shop=hairdresser', 'shop=beauty'], 'spa': ['leisure=spa', 'shop=massage', 'amenity=spa'],
  'gym': ['leisure=fitness_centre', 'leisure=sports_centre'], 'yoga': ['leisure=fitness_centre:yoga', 'sport=yoga'],
  'school': ['amenity=school'], 'coaching / tuition': ['amenity=training', 'office=educational_institution', 'amenity=prep_school', 'amenity=language_school', 'amenity=college'],
  'driving school': ['amenity=driving_school'], 'kindergarten / play school': ['amenity=kindergarten', 'amenity=childcare'],
  'hotel': ['tourism=hotel', 'tourism=guest_house', 'tourism=hostel'], 'travel agency': ['shop=travel_agency', 'office=travel_agent'],
  'clothes shop': ['shop=clothes', 'shop=boutique', 'shop=fashion'], 'jewellery shop': ['shop=jewelry'], 'shoe shop': ['shop=shoes'],
  'electronics / mobile shop': ['shop=electronics', 'shop=mobile_phone', 'shop=computer'], 'furniture shop': ['shop=furniture'],
  'hardware shop': ['shop=hardware', 'shop=doityourself'], 'grocery / supermarket': ['shop=supermarket', 'shop=convenience', 'shop=greengrocer'],
  'florist': ['shop=florist'], 'gift shop': ['shop=gift'], 'stationery / books': ['shop=stationery', 'shop=books'], 'photo studio': ['shop=photo', 'craft=photographer'],
  'car repair / garage': ['shop=car_repair', 'shop=tyres'], 'car dealer': ['shop=car'], 'bike / two-wheeler shop': ['shop=motorcycle', 'shop=bicycle'],
  'car wash': ['amenity=car_wash'], 'tailor': ['shop=tailor', 'craft=tailor'], 'laundry / dry cleaner': ['shop=laundry', 'shop=dry_cleaning'],
  'lawyer': ['office=lawyer'], 'CA / accountant': ['office=accountant', 'office=tax_advisor'], 'real estate agent': ['office=estate_agent'],
  'insurance agent': ['office=insurance'], 'architect / interior designer': ['office=architect', 'shop=interior_decoration', 'craft=interior_decorator'],
  'event venue / banquet': ['amenity=events_venue', 'amenity=conference_centre'], 'pet shop': ['shop=pet'], 'printing shop': ['shop=copyshop', 'craft=printer'],
};
const ALIASES = { 'coffee': 'cafe', 'doctor': 'clinic / doctor', 'clinic': 'clinic / doctor', 'salon': 'salon / beauty parlour', 'beauty': 'salon / beauty parlour', 'parlour': 'salon / beauty parlour', 'hair': 'salon / beauty parlour', 'tuition': 'coaching / tuition', 'coaching': 'coaching / tuition', 'classes': 'coaching / tuition', 'ca': 'CA / accountant', 'accountant': 'CA / accountant', 'chartered': 'CA / accountant', 'garage': 'car repair / garage', 'mechanic': 'car repair / garage', 'mobile': 'electronics / mobile shop', 'jewelry': 'jewellery shop', 'jeweller': 'jewellery shop', 'boutique': 'clothes shop', 'clothing': 'clothes shop', 'fitness': 'gym', 'grocery': 'grocery / supermarket', 'kirana': 'grocery / supermarket', 'supermarket': 'grocery / supermarket', 'interior': 'architect / interior designer', 'architect': 'architect / interior designer', 'real estate': 'real estate agent', 'property': 'real estate agent', 'chemist': 'pharmacy', 'medical': 'pharmacy', 'vet': 'veterinary', 'pet': 'pet shop', 'banquet': 'event venue / banquet', 'photographer': 'photo studio', 'studio': 'photo studio', 'play school': 'kindergarten / play school', 'preschool': 'kindergarten / play school', 'food': 'restaurant', 'hotels': 'hotel', 'pg': 'hotel', 'sweets': 'sweet shop', 'mithai': 'sweet shop', 'pub': 'bar / pub', 'bar': 'bar / pub', 'physio': 'physiotherapist' };
const QUICK = ['cafe', 'dentist', 'salon / beauty parlour', 'gym', 'coaching / tuition', 'clinic / doctor', 'restaurant', 'real estate agent', 'CA / accountant', 'clothes shop'];

const CHAIN_RE = /\b(caf[eé] coffee day|ccd|barista|barrista|starbucks|costa coffee|tim hortons|third wave|blue tokai|chaayos|chai point|domino|mcdonald|kfc|subway|pizza hut|burger king|haldiram|wow! ?momo|baskin|naturals ice|apollo|medplus|wellness forever|netmeds|max hospital|fortis|lenskart|titan|tanishq|reliance|d-?mart|more supermarket|big bazaar|spencer|star bazaar|croma|vijay sales|raymond|bata|metro shoes|lakm[eé] salon|jawed habib|naturals salon|cult\.?fit|gold'?s gym|anytime fitness|byju|aakash|allen|fiitjee|sbi|hdfc|icici|axis bank|kotak)\b/i;
const STATUSES = ['New', 'Contacted', 'Replied', 'Meeting', 'Proposal sent', 'Won', 'Lost'];
const SOCIAL_RE = /facebook\.com|fb\.com|instagram\.com|wa\.me|whatsapp|linktr\.ee|justdial|zomato|swiggy|sulekha|indiamart|business\.site|g\.page|maps\.app|goo\.gl/i;

const DEFAULT_SETTINGS = {
  srcOsm: true, srcGoogle: false, srcHere: false, srcTomtom: false, keyGoogle: '', keyHere: '', keyTomtom: '', maxResults: '20',
  myName: '', service: 'websites', link: '', cc: '91', followDays: 3, target: 'noweb',
  tNoWeb: 'Hi {name} team! 👋\n\nI came across {name} in {area} and noticed you don’t have a website yet. A simple website helps customers find you on Google, see your services and contact you directly.\n\nI make {service} for local businesses. Here’s some of my work: {link}\n\nWould you be open to a quick look at what yours could look like? It’s free to see.\n\n– {myName}',
  tHasWeb: 'Hi {name} team! 👋\n\nI came across {name} in {area}. I help local businesses with {service}, and I have a few quick ideas that could bring you more customers.\n\nHere’s some of my work: {link}\n\nWould you be open to a 10-minute chat this week?\n\n– {myName}',
  tFollow: 'Hi {name} team, just following up on my earlier message about {service}. Happy to share a free sample if you’re interested! – {myName}',
};

// ---------- Storage ----------
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('lf:' + k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem('lf:' + k, JSON.stringify(v)),
};
let settings = { ...DEFAULT_SETTINGS, ...store.get('settings', {}) };
let leads = store.get('leads', {}); // id -> lead
let results = [];
let lastSearch = null;
let sortBy = { key: 'score', dir: -1 };

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DAY = 86400000;
function status(msg, isErr) { $('status').innerHTML = isErr ? `<span class="err">${esc(msg)}</span>` : esc(msg); }

function resolveCategory(text) {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  const exact = Object.keys(CATS).find((k) => k.toLowerCase() === t);
  if (exact) return { label: exact, tags: CATS[exact] };
  const alias = Object.keys(ALIASES).sort((a, b) => b.length - a.length).find((a) => t.includes(a));
  if (alias) return { label: ALIASES[alias], tags: CATS[ALIASES[alias]] };
  const partial = Object.keys(CATS).find((k) => k.toLowerCase().includes(t) || t.includes(k.toLowerCase().split(' ')[0]));
  if (partial) return { label: partial, tags: CATS[partial] };
  if (/^[a-z_:]+=[a-z0-9_;:-]+$/i.test(t)) return { label: t, tags: [t] }; // raw OSM tag, for power users
  return { label: text.trim(), tags: [], nameSearch: t.replace(/s$/, '') };
}

function phoneDigits(raw) {
  if (!raw) return '';
  const first = String(raw).split(/[;,/]/)[0];
  let d = first.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d.slice(1);
  d = d.replace(/^0+/, '');
  const cc = String(settings.cc || '').replace(/\D/g, '');
  if (cc && d.length <= 10) return cc + d;
  return d;
}

function fill(tpl, lead) {
  const map = { name: lead.name, type: lead.type, area: lead.area || lead.city || 'your area', city: lead.city || '', myName: settings.myName || '', service: settings.service || '', link: settings.link || '' };
  return tpl.replace(/\{(\w+)\}/g, (m, k) => (k in map ? map[k] : m)).replace(/\n{3,}/g, '\n\n').trim();
}

// ---------- Scoring ----------
// "Buy chance": an estimate (0–100%) of how likely a business is to pay for your service.
// It adds up five things, each with a maximum:
//   Need (25)    · do they lack what you sell?
//   Budget (20)  · does this kind of business usually spend on marketing?
//   Crowd (20)   · how busy/popular are they? (reviews, or what you saw on Maps)
//   Rating (10)  · do they care about their reputation?
//   Reach (20)   · can you contact them directly?
//   + Established (5) · opening hours, full address, found by several sources
// It is a guide for who to contact FIRST, not a guarantee.
const BUDGET_HIGH = /dentist|clinic|doctor|hospital|physio|optician|veterinary|laboratory|real estate|lawyer|CA \/|accountant|architect|interior|hotel|jewel|car dealer|coaching|tuition|school|kindergarten|driving|gym|yoga|salon|beauty|spa|event venue|banquet|furniture|electronics|insurance/i;
const BUDGET_LOW = /grocery|supermarket|stationery|books|printing|tailor|laundry|hardware|ice cream|sweet/i;

function score(lead) {
  const f = []; // factors: [points, max, text]
  const add = (pts, max, text) => f.push([pts, max, text]);
  if (lead.brand || CHAIN_RE.test(lead.name)) {
    return { s: 5, level: 'cold', reasons: ['Big chain: has its own marketing team'], factors: [[5, 100, 'Big chain: has its own marketing team']], unknowns: [] };
  }
  if (lead.closed) return { s: 0, level: 'cold', reasons: ['You marked it as permanently closed'], factors: [[0, 100, 'Permanently closed']], unknowns: [] };
  if (lead.tempClosed) return { s: 10, level: 'cold', reasons: ['⚠️ Temporarily closed (Google)'], factors: [[10, 100, 'Temporarily closed according to Google']], unknowns: [] };
  const web = lead.website, noweb = settings.target === 'noweb';
  const unknowns = [];

  // 1. Need
  if (!web) add(noweb ? 25 : 15, 25, 'No website');
  else if (SOCIAL_RE.test(web)) add(noweb ? 20 : 15, 25, 'Only a social/listing page');
  else if (/^http:\/\//i.test(web)) add(noweb ? 12 : 12, 25, 'Old website (no HTTPS)');
  else add(noweb ? 4 : 12, 25, 'Already has a website');

  // 2. Budget (by type of business)
  const type = lead.type || '';
  if (BUDGET_HIGH.test(type)) add(20, 20, 'Business type that usually spends on marketing');
  else if (BUDGET_LOW.test(type)) add(6, 20, 'Low-margin business type');
  else add(13, 20, 'Average budget for this type');

  // 3. Crowd (reviews from Google, or what you saw yourself)
  const rv = lead.reviews;
  if (rv != null) {
    const pts = rv >= 300 ? 20 : rv >= 150 ? 17 : rv >= 75 ? 14 : rv >= 30 ? 10 : rv >= 10 ? 6 : 3;
    add(pts, 20, `${rv} reviews: ${rv >= 75 ? 'very busy' : rv >= 30 ? 'busy' : 'few customers online'}`);
  } else if (lead.busy) {
    add({ busy: 18, normal: 11, quiet: 4 }[lead.busy] ?? 8, 20, `You marked it as ${lead.busy}`);
  } else { add(8, 20, 'Crowd unknown'); unknowns.push('reviews or how busy'); }

  // 4. Rating
  const rt = lead.rating;
  if (rt != null) add(rt >= 4.5 ? 10 : rt >= 4 ? 8 : rt >= 3.5 ? 6 : 4, 10, `Rated ${rt}★${rt < 3.5 ? ' (may need help, but tighter budget)' : rt >= 4.5 ? ' (proud of its reputation)' : ''}`);
  else { add(5, 10, 'Rating unknown'); unknowns.push('rating'); }

  // 5. Reach
  if (lead.phone) add(20, 20, 'Phone / WhatsApp available');
  else if (lead.email) add(10, 20, 'Email only');
  else add(0, 20, 'No phone yet: click Add phone');

  // + Established
  const est = (lead.hours ? 2 : 0) + (lead.address ? 1 : 0) + ((lead.sources || []).length >= 2 ? 2 : 0);
  if (est) add(est, 5, 'Established listing');

  const staleYear = staleInfo(lead);
  if (staleYear) add(-10, 10, `⚠️ Not updated since ${staleYear}: may have closed, check Maps`);
  const s = Math.max(0, Math.min(100, Math.round(f.reduce((a, x) => a + x[0], 0))));
  const level = s >= 70 ? 'hot' : s >= 50 ? 'warm' : 'cold';
  // Short reasons for the table: the strongest positives and the biggest gaps.
  const reasons = [...f.filter((x) => x[0] < 0).map((x) => x[2]), ...f.filter((x) => x[0] >= 0 && (x[0] / x[1] >= 0.7 || x[0] / x[1] <= 0.3)).map((x) => x[2])].slice(0, 4);
  return { s, level, reasons, factors: f, unknowns };
}
const LEVEL_LABEL = { hot: '🔥 High', warm: 'Medium', cold: 'Low' };
function chanceBadge(l) {
  return `<button class="badge ${l.level} chanceBtn" data-why="${esc(l.id)}" title="Why this score?">${LEVEL_LABEL[l.level]} · ${l.score}%</button>`;
}

// ---------- Search ----------
async function geocode(q) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('Location lookup failed (' + r.status + ')');
  const j = await r.json();
  if (!j.length) throw new Error(`Couldn’t find “${q}”. Try adding the city, e.g. “Navrangpura, Ahmedabad”.`);
  return { lat: +j[0].lat, lon: +j[0].lon, label: j[0].display_name };
}

// Public OpenStreetMap servers, tried in order until one answers.
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

async function overpass(query) {
  let lastErr;
  // Servers sometimes answer "busy" with an HTML page and status 200, so check the body too.
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const ep of OVERPASS) {
      try {
        const r = await fetch(ep, { method: 'POST', body: 'data=' + encodeURIComponent(query), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
        const text = await r.text();
        if (r.ok && text.trimStart().startsWith('{')) {
          const json = JSON.parse(text);
          if (!json.remark || json.elements?.length) return json;
          lastErr = new Error('Map server: ' + json.remark);
        } else lastErr = new Error(r.ok ? 'server busy' : 'server error ' + r.status);
      } catch (e) { lastErr = e; }
      status(`Map server busy, trying another one…`);
      await sleep(1000);
    }
  }
  throw lastErr || new Error('Map servers unavailable. Try again in a minute.');
}

function buildQuery(cat, lat, lon, radius) {
  const around = `(around:${radius},${lat},${lon})`;
  const parts = [];
  for (const tag of cat.tags) {
    const [k, v] = tag.split('=');
    if (v.includes(':')) { const [v1, sub] = v.split(':'); parts.push(`nwr["${k}"="${v1}"]["name"~"${sub}",i]${around};`); }
    else parts.push(`nwr["${k}"="${v}"]${around};`);
  }
  if (cat.nameSearch) {
    const n = cat.nameSearch.replace(/["\\]/g, '');
    parts.push(`nwr["name"~"${n}",i]["shop"]${around};`, `nwr["name"~"${n}",i]["amenity"]${around};`, `nwr["name"~"${n}",i]["office"]${around};`, `nwr["name"~"${n}",i]["craft"]${around};`, `nwr["name"~"${n}",i]["healthcare"]${around};`, `nwr["name"~"${n}",i]["leisure"]${around};`);
  }
  return `[out:json][timeout:60];(${parts.join('')});out center meta 800;`;
}

// A blank lead with every field, so all sources produce the same shape.
function blankLead(over) {
  return { id: '', name: '', type: '', phone: '', email: '', website: '', social: '', address: '', area: lastSearch?.area || '', city: lastSearch?.city || '',
    hours: '', lat: null, lon: null, brand: false, rating: null, reviews: null, mapsUrl: '', sources: [], ...over };
}

// ---------- Source 1: OpenStreetMap (free, no key) ----------
function fromOSM(el, cat) {
  const t = el.tags || {};
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  const area = t['addr:suburb'] || t['addr:neighbourhood'] || t['addr:quarter'] || t['addr:district'] || '';
  const city = t['addr:city'] || t['addr:town'] || t['addr:village'] || lastSearch?.city || '';
  const social = t['contact:facebook'] || t.facebook || t['contact:instagram'] || t.instagram || '';
  return blankLead({
    id: `osm:${el.type}/${el.id}`,
    name: t.name || t['name:en'] || t.brand || '',
    type: cat.label,
    phone: t.phone || t['contact:phone'] || t.mobile || t['contact:mobile'] || t['contact:whatsapp'] || '',
    email: t.email || t['contact:email'] || '',
    website: t.website || t['contact:website'] || t.url || social, // a social page counts as "social only"
    social,
    address: [street, area, city, t['addr:postcode']].filter(Boolean).join(', ') || t['addr:full'] || '',
    area: area || lastSearch?.area || '',
    city,
    hours: t.opening_hours || '',
    lat: el.lat ?? el.center?.lat,
    lon: el.lon ?? el.center?.lon,
    brand: !!(t.brand || t['brand:wikidata']),
    updated: el.timestamp || '',
    sources: ['OSM'],
  });
}

// ---------- Closed businesses ----------
let closedHidden = 0; // how many closed listings the last search hid
function osmClosed(t) {
  const yes = (v) => v && v !== 'no';
  if (yes(t.disused) || yes(t.abandoned) || yes(t.closed) || yes(t['was:amenity']) || yes(t['disused:amenity']) || yes(t['disused:shop'])) return true;
  if (/^(closed|off)$/i.test(t.opening_hours || '')) return true;
  if (/\((permanently )?closed\)|\bclosed down\b|\bshut down\b/i.test(t.name || '')) return true;
  const end = t.end_date || t['end_date:date'];
  if (end && /^\d{4}/.test(end) && new Date(end) <= new Date()) return true;
  return false;
}
// Only OpenStreetMap knows this place, and nobody has updated it for years: it may have closed.
const STALE_YEARS = 4;
function staleInfo(l) {
  const src = l.sources || [];
  if (!l.updated || src.some((s) => s !== 'OSM')) return null; // another live source confirmed it
  const years = (Date.now() - new Date(l.updated)) / (365.25 * 24 * 3600 * 1000);
  return years >= STALE_YEARS ? new Date(l.updated).getFullYear() : null;
}

const SOURCES = {
  osm: {
    label: 'OpenStreetMap',
    async search(cat, place, radius) {
      if (!cat.tags.length && !cat.nameSearch) return [];
      const data = await overpass(buildQuery(cat, place.lat, place.lon, radius));
      const open = data.elements.filter((e) => e.tags && (e.tags.name || e.tags.brand) && !osmClosed(e.tags));
      closedHidden += data.elements.length - open.length - data.elements.filter((e) => !e.tags || !(e.tags.name || e.tags.brand)).length;
      return open.map((e) => fromOSM(e, cat));
    },
  },

  // ---------- Source 2: Google Places API (New): free monthly usage, needs a key ----------
  google: {
    label: 'Google Places',
    needsKey: 'keyGoogle',
    async search(cat, place, radius) {
      const key = settings.keyGoogle;
      const mask = ['id', 'displayName', 'formattedAddress', 'nationalPhoneNumber', 'internationalPhoneNumber', 'websiteUri', 'rating', 'userRatingCount',
        'businessStatus', 'location', 'googleMapsUri', 'regularOpeningHours.weekdayDescriptions', 'addressComponents'].map((f) => 'places.' + f).join(',') + ',nextPageToken';
      const out = [];
      let pageToken;
      const max = +settings.maxResults || 20;
      do {
        const body = { textQuery: `${cat.label.split(' / ')[0]} in ${lastSearch.where}`, pageSize: 20,
          locationBias: { circle: { center: { latitude: place.lat, longitude: place.lon }, radius: Math.min(radius, 50000) } } };
        if (pageToken) body.pageToken = pageToken;
        const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': mask }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error('Google: ' + (j.error?.message || r.status));
        for (const p of j.places || []) {
          if (p.businessStatus === 'CLOSED_PERMANENTLY') { closedHidden++; continue; } // skip closed businesses
          const comp = (type) => (p.addressComponents || []).find((c) => c.types?.includes(type))?.longText || '';
          out.push(blankLead({
            id: 'g:' + p.id,
            name: p.displayName?.text || '',
            type: cat.label,
            phone: p.internationalPhoneNumber || p.nationalPhoneNumber || '',
            website: p.websiteUri || '',
            address: p.formattedAddress || '',
            area: comp('sublocality_level_1') || comp('sublocality') || comp('neighborhood') || lastSearch?.area || '',
            city: comp('locality') || lastSearch?.city || '',
            hours: (p.regularOpeningHours?.weekdayDescriptions || []).join('; '),
            lat: p.location?.latitude, lon: p.location?.longitude,
            rating: p.rating ?? null, reviews: p.userRatingCount ?? null,
            mapsUrl: p.googleMapsUri || '',
            tempClosed: p.businessStatus === 'CLOSED_TEMPORARILY',
            sources: ['Google'],
          }));
        }
        pageToken = j.nextPageToken;
        if (pageToken) await sleep(1500); // Google needs a moment before the next page is ready
      } while (pageToken && out.length < max);
      return out;
    },
  },

  // ---------- Source 3: HERE Places: free monthly tier, needs a key ----------
  here: {
    label: 'HERE',
    needsKey: 'keyHere',
    async search(cat, place, radius) {
      const q = encodeURIComponent(cat.label.split(' / ')[0]);
      const url = `https://discover.search.hereapi.com/v1/discover?in=circle:${place.lat},${place.lon};r=${Math.min(radius, 50000)}&q=${q}&limit=100&apiKey=${encodeURIComponent(settings.keyHere)}`;
      const r = await fetch(url);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('HERE: ' + (j.title || j.error_description || r.status));
      return (j.items || []).filter((i) => i.resultType === 'place').map((i) => {
        const c = (i.contacts || [])[0] || {};
        const web = c.www?.[0]?.value || '';
        return blankLead({
          id: 'here:' + i.id,
          name: i.title,
          type: cat.label,
          phone: c.mobile?.[0]?.value || c.phone?.[0]?.value || '',
          email: c.email?.[0]?.value || '',
          website: web,
          address: i.address?.label || '',
          area: i.address?.district || lastSearch?.area || '',
          city: i.address?.city || lastSearch?.city || '',
          hours: (i.openingHours || []).map((h) => (h.text || []).join(', ')).join('; '),
          lat: i.position?.lat, lon: i.position?.lng,
          brand: !!(i.chains && i.chains.length),
          sources: ['HERE'],
        });
      });
    },
  },

  // ---------- Source 4: TomTom Search: free daily tier, needs a key ----------
  tomtom: {
    label: 'TomTom',
    needsKey: 'keyTomtom',
    async search(cat, place, radius) {
      const q = encodeURIComponent(cat.label.split(' / ')[0]);
      const url = `https://api.tomtom.com/search/2/search/${q}.json?key=${encodeURIComponent(settings.keyTomtom)}&lat=${place.lat}&lon=${place.lon}&radius=${Math.min(radius, 50000)}&limit=100&idxSet=POI`;
      const r = await fetch(url);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('TomTom: ' + (j.errorText || j.detailedError?.message || r.status));
      return (j.results || []).filter((x) => x.poi).map((x) => blankLead({
        id: 'tt:' + x.id,
        name: x.poi.name,
        type: cat.label,
        phone: x.poi.phone || '',
        website: x.poi.url || '',
        address: x.address?.freeformAddress || '',
        area: x.address?.municipalitySubdivision || lastSearch?.area || '',
        city: x.address?.municipality || lastSearch?.city || '',
        lat: x.position?.lat, lon: x.position?.lon,
        brand: !!(x.poi.brands && x.poi.brands.length),
        sources: ['TomTom'],
      }));
    },
  },
};

// ---------- Merge the same business found by several sources ----------
const normName = (n) => n.toLowerCase().replace(/\b(the|pvt|ltd|private|limited|llp|and|&)\b/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const digits = (p) => String(p || '').replace(/\D/g, '').slice(-10);

function mergeLeads(lists) {
  const merged = [];
  for (const lead of lists.flat()) {
    if (!lead.name) continue;
    const n = normName(lead.name), ph = digits(lead.phone);
    const same = merged.find((m) => {
      if (ph && ph.length >= 8 && digits(m.phone) === ph) return true;
      const near = m.lat == null || lead.lat == null || haversine(m.lat, m.lon, lead.lat, lead.lon) < 300;
      const mn = normName(m.name);
      return near && n && mn && (mn === n || (n.length > 5 && mn.length > 5 && (mn.includes(n) || n.includes(mn))));
    });
    if (!same) { merged.push({ ...lead, sources: [...lead.sources] }); continue; }
    // Fill in whatever the first source was missing.
    for (const k of ['phone', 'email', 'social', 'address', 'hours', 'mapsUrl']) if (!same[k] && lead[k]) same[k] = lead[k];
    const realSite = (w) => w && !SOCIAL_RE.test(w);
    if (!realSite(same.website) && realSite(lead.website)) same.website = lead.website;
    else if (!same.website && lead.website) same.website = lead.website;
    if (same.rating == null && lead.rating != null) { same.rating = lead.rating; same.reviews = lead.reviews; }
    if (same.lat == null) { same.lat = lead.lat; same.lon = lead.lon; }
    same.brand = same.brand || lead.brand;
    same.tempClosed = same.tempClosed || lead.tempClosed;
    if (!same.updated && lead.updated) same.updated = lead.updated;
    for (const s of lead.sources) if (!same.sources.includes(s)) same.sources.push(s);
  }
  return merged;
}

function finalize(lead, center) {
  lead.dist = lead.lat != null ? Math.round(haversine(center.lat, center.lon, lead.lat, lead.lon)) : null;
  const sc = score(lead);
  return { ...lead, score: sc.s, level: sc.level, reasons: sc.reasons, factors: sc.factors, unknowns: sc.unknowns };
}

function haversine(a, b, c, d) {
  const R = 6371000, toR = (x) => (x * Math.PI) / 180;
  const dLat = toR(c - a), dLon = toR(d - b);
  return 2 * R * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(toR(a)) * Math.cos(toR(c)) * Math.sin(dLon / 2) ** 2));
}

async function search() {
  const what = $('what').value, where = $('where').value.trim();
  const cat = resolveCategory(what);
  if (!cat) return status('Type a business type first, e.g. “cafe”.', true);
  if (!where) return status('Type where to search, e.g. “Navrangpura, Ahmedabad”.', true);
  $('go').disabled = true;
  try {
    status(`Finding “${where}”…`);
    const place = await geocode(where);
    const parts = where.split(',').map((s) => s.trim());
    lastSearch = { what: cat.label, where, area: parts.length > 1 ? parts[0] : '', city: parts[parts.length - 1], ...place };
    closedHidden = 0;
    const radius = +$('radius').value;
    const active = activeSources();
    status(`Searching ${active.map((k) => SOURCES[k].label).join(', ')} for ${cat.label} within ${radius / 1000} km…`);
    // Ask every source at the same time; one failing source doesn't stop the others.
    const settled = await Promise.allSettled(active.map((k) => SOURCES[k].search(cat, place, radius)));
    const report = [], errors = [];
    settled.forEach((r, i) => {
      const label = SOURCES[active[i]].label;
      if (r.status === 'fulfilled') report.push(`${label}: ${r.value.length}`);
      else errors.push(`${label} failed: ${r.reason?.message || r.reason}`);
    });
    const lists = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    results = mergeLeads(lists).map((l) => finalize(l, place));
    const msg = results.length
      ? `Found ${results.length} businesses near ${place.label.split(',').slice(0, 3).join(',')} (${report.join(' · ')}).`
      : !report.length
        ? 'Couldn’t reach the map servers right now. The free servers are shared and sometimes busy, so please try again in a minute.'
        : `No ${cat.label} found here. Try a bigger radius, a nearby area, or turn on more sources in Pitch & settings.`;
    $('status').innerHTML = esc(msg) + (errors.length ? `<br><span class="err">${esc(errors.join(' | '))}</span>` : '');
    $('results').classList.toggle('hidden', !results.length);
    renderResults();
  } catch (e) {
    status(e.message || String(e), true);
  } finally {
    $('go').disabled = false;
  }
}

// ---------- Rendering: search results ----------
function filteredResults() {
  const f = $('fScore').value, ph = $('fPhone').checked;
  return results.filter((l) => (!f || (f === 'hot' ? l.level === 'hot' : l.level !== 'cold')) && (!ph || l.phone));
}

function sortList(list) {
  const { key, dir } = sortBy;
  return [...list].sort((a, b) => {
    const x = a[key] ?? '', y = b[key] ?? '';
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * dir;
  });
}

function contactCell(l) {
  const out = [];
  if (l.phone) out.push(`📞 ${esc(l.phone.split(/[;,]/)[0])} <button class="linkBtn small" data-editinfo="${esc(l.id)}" title="Edit contact details">✏️</button>`);
  if (l.email) out.push(`✉️ <a href="mailto:${esc(l.email)}">${esc(l.email)}</a>`);
  if (l.website) out.push(`🌐 <a href="${esc(/^https?:/i.test(l.website) ? l.website : 'https://' + l.website)}" target="_blank" rel="noopener">${esc(l.website.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 32))}</a>`);
  // No phone? Let the user add one they found on Google Maps, so WhatsApp works.
  if (!l.phone) out.push(`<button class="addInfo" data-editinfo="${esc(l.id)}">📞 Add phone</button>`);
  return out.join('<br>');
}

function actionLinks(l, followUp) {
  const msg = followUp ? fill(settings.tFollow, l) : fill(l.website && !SOCIAL_RE.test(l.website) ? settings.tHasWeb : settings.tNoWeb, l);
  const a = [];
  const d = phoneDigits(l.phone);
  if (d) a.push(`<a class="wa" data-contact="${esc(l.id)}" href="https://wa.me/${d}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>`);
  if (d) a.push(`<a href="tel:+${d}" data-contact="${esc(l.id)}">Call</a>`);
  if (l.email) a.push(`<a data-contact="${esc(l.id)}" href="mailto:${esc(l.email)}?subject=${encodeURIComponent('Quick idea for ' + l.name)}&body=${encodeURIComponent(msg)}">Email</a>`);
  a.push(`<button data-copy="${esc(l.id)}" data-follow="${followUp ? 1 : 0}">Copy pitch</button>`);
  const q = encodeURIComponent(`${l.name} ${l.area || l.city || ''}`.trim());
  const maps = l.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${q}`;
  a.push(`<a href="${esc(maps)}" target="_blank" rel="noopener" title="Reviews, photos and phone on Google Maps">Maps</a>`);
  // Free lookups: find their Instagram, Justdial listing or a hidden website.
  a.push(`<a href="https://www.google.com/search?q=${encodeURIComponent(`"${l.name}" ${l.city || ''}`)}" target="_blank" rel="noopener" title="Search Google for their website, Instagram, Justdial…">Google</a>`);
  a.push(`<a href="https://www.google.com/search?q=${encodeURIComponent(`${l.name} ${l.city || ''} site:instagram.com`)}" target="_blank" rel="noopener" title="Find their Instagram page">Insta</a>`);
  return `<div class="acts">${a.join('')}</div>`;
}

const ratingLine = (l) => (l.rating != null ? `<div class="rating">⭐ ${l.rating} (${l.reviews ?? 0} reviews)</div>` : '');

function headCells(cols) {
  return '<tr>' + cols.map(([k, label]) => `<th data-sort="${k || ''}">${label}${sortBy.key === k ? (sortBy.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('') + '</tr>';
}

function renderResults() {
  const list = sortList(filteredResults());
  const hot = results.filter((r) => r.level === 'hot').length;
  $('resStat').textContent = `${list.length} shown · ${hot} hot · ${results.length} total`;
  const rows = list.map((l) => `<tr>
      <td>${chanceBadge(l)}<div class="why">${esc(l.reasons.join(' · '))}</div></td>
      <td><div class="name">${esc(l.name)}</div>${ratingLine(l)}<div class="addr">${esc(l.address || l.type)}</div>${l.hours ? `<div class="addr">🕒 ${esc(l.hours.slice(0, 90))}</div>` : ''}
        <div>${(l.sources || []).map((s) => `<span class="srcTag">${esc(s)}</span>`).join('')}</div></td>
      <td>${contactCell(l)}</td>
      <td>${l.dist != null ? (l.dist / 1000).toFixed(1) + ' km' : ''}</td>
      <td>${actionLinks(l)}</td>
      <td>${leads[l.id] ? `<span class="badge has">Saved · ${esc(leads[l.id].status)}</span>` : `<button class="ghost" data-save="${esc(l.id)}">⭐ Save</button>`}</td>
    </tr>`).join('');
  $('resTable').innerHTML = headCells([['score', 'Buy chance'], ['name', 'Business'], ['', 'Contact'], ['dist', 'Distance'], ['', 'Reach out'], ['', '']]) +
    (rows || '<tr><td colspan="6" class="empty">No leads match these filters.</td></tr>');
}

// ---------- CRM ----------
function saveLead(l) {
  if (leads[l.id]) return;
  leads[l.id] = { ...l, status: 'New', notes: '', savedAt: Date.now(), contactedAt: null, history: [] };
}
function persist() { store.set('leads', leads); $('leadCount').textContent = Object.keys(leads).length ? `(${Object.keys(leads).length})` : ''; }

function isDue(l) {
  return l.contactedAt && ['Contacted', 'Proposal sent'].includes(l.status) && Date.now() - l.contactedAt >= (settings.followDays || 3) * DAY;
}

function renderLeads() {
  const all = Object.values(leads);
  const count = (s) => all.filter((l) => l.status === s).length;
  $('kpis').innerHTML = [
    ['Saved', all.length], ['Contacted', all.filter((l) => l.status !== 'New').length], ['Replied', count('Replied') + count('Meeting') + count('Proposal sent') + count('Won')],
    ['Won', count('Won')], ['Follow-ups due', all.filter(isDue).length],
  ].map(([k, v]) => `<div class="kpi"><b>${v}</b><span>${k}</span></div>`).join('');

  const q = $('lSearch').value.toLowerCase(), st = $('lStatus').value, due = $('lDue').checked;
  const list = sortList(all.filter((l) => (!st || l.status === st) && (!due || isDue(l)) && (!q || (l.name + ' ' + l.notes + ' ' + l.address).toLowerCase().includes(q))));
  const rows = list.map((l) => `<tr>
      <td>${chanceBadge(l)}${isDue(l) ? '<div class="why" style="color:#dc2626;font-weight:700">⏰ Follow up</div>' : ''}</td>
      <td><div class="name">${esc(l.name)}</div>${ratingLine(l)}<div class="addr">${esc(l.type)} · ${esc(l.address || l.city)}</div></td>
      <td>${contactCell(l)}</td>
      <td><select data-status="${esc(l.id)}">${STATUSES.map((s) => `<option ${s === l.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
          ${l.contactedAt ? `<div class="addr">Contacted ${new Date(l.contactedAt).toLocaleDateString()}</div>` : ''}</td>
      <td><input class="note" data-note="${esc(l.id)}" value="${esc(l.notes)}" placeholder="Add a note…"></td>
      <td>${actionLinks(l, isDue(l))}</td>
      <td><button class="ghost" data-del="${esc(l.id)}" title="Remove">🗑</button></td>
    </tr>`).join('');
  $('leadTable').innerHTML = headCells([['score', 'Buy chance'], ['name', 'Business'], ['', 'Contact'], ['status', 'Status'], ['', 'Notes'], ['', 'Reach out'], ['', '']]) +
    (rows || `<tr><td colspan="7" class="empty">${all.length ? 'No leads match.' : 'No saved leads yet. Search, then click ⭐ Save.'}</td></tr>`);
}

// ---------- CSV / backup ----------
function toCSV(list) {
  const cols = ['name', 'type', 'level', 'phone', 'email', 'website', 'rating', 'reviews', 'address', 'area', 'city', 'hours', 'status', 'notes', 'sources', 'mapsUrl', 'lat', 'lon'];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return '\uFEFF' + [cols.join(','), ...list.map((l) => cols.map((c) => cell(l[c])).join(','))].join('\r\n');
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const stamp = () => new Date().toISOString().slice(0, 10);

// ---------- Events ----------
document.querySelector('header nav').addEventListener('click', (e) => {
  const v = e.target.closest('[data-view]')?.dataset.view;
  if (!v) return;
  document.querySelectorAll('header nav button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  ['search', 'leads', 'settings'].forEach((x) => $('view-' + x).classList.toggle('hidden', x !== v));
  if (v === 'leads') renderLeads();
});

$('go').onclick = search;
['what', 'where'].forEach((id) => $(id).addEventListener('keydown', (e) => e.key === 'Enter' && search()));
$('fScore').onchange = $('fPhone').onchange = renderResults;
$('lSearch').oninput = $('lStatus').onchange = $('lDue').onchange = renderLeads;

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-save],[data-copy],[data-contact],[data-del],[data-sort]');
  if (!t) return;
  if (t.dataset.sort !== undefined) {
    const k = t.dataset.sort;
    if (!k) return;
    sortBy = sortBy.key === k ? { key: k, dir: -sortBy.dir } : { key: k, dir: k === 'score' ? -1 : 1 };
    $('view-leads').classList.contains('hidden') ? renderResults() : renderLeads();
    return;
  }
  const id = t.dataset.save || t.dataset.copy || t.dataset.contact || t.dataset.del;
  const lead = leads[id] || results.find((r) => r.id === id);
  if (t.dataset.save) { saveLead(lead); persist(); renderResults(); }
  else if (t.dataset.copy) {
    const msg = t.dataset.follow === '1' ? fill(settings.tFollow, lead) : fill(lead.website && !SOCIAL_RE.test(lead.website) ? settings.tHasWeb : settings.tNoWeb, lead);
    await navigator.clipboard.writeText(msg).catch(() => prompt('Copy this message:', msg));
    t.textContent = '✅ Copied';
    setTimeout(() => (t.textContent = 'Copy pitch'), 1500);
  } else if (t.dataset.contact) {
    // Reaching out auto-saves the lead and marks it Contacted.
    saveLead(lead);
    const l = leads[id];
    if (l.status === 'New') l.status = 'Contacted';
    l.contactedAt = Date.now();
    l.history.push({ at: Date.now(), what: 'Contacted' });
    persist();
    setTimeout(() => ($('view-leads').classList.contains('hidden') ? renderResults() : renderLeads()), 300);
  } else if (t.dataset.del) {
    if (confirm(`Remove ${leads[id].name} from your leads?`)) { delete leads[id]; persist(); renderLeads(); }
  }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.status) {
    const l = leads[t.dataset.status];
    l.status = t.value;
    if (t.value === 'Contacted' || t.value === 'Proposal sent') l.contactedAt = Date.now();
    l.history.push({ at: Date.now(), what: t.value });
    persist(); renderLeads();
  } else if (t.dataset.note) { leads[t.dataset.note].notes = t.value; persist(); }
});

$('saveAll').onclick = () => { filteredResults().forEach(saveLead); persist(); renderResults(); };
$('exportRes').onclick = () => download(`leads-${(lastSearch?.what || 'search').replace(/\W+/g, '-')}-${stamp()}.csv`, toCSV(sortList(filteredResults())), 'text/csv');
$('exportLeads').onclick = () => download(`my-leads-${stamp()}.csv`, toCSV(Object.values(leads)), 'text/csv');
$('backup').onclick = () => download(`lead-finder-backup-${stamp()}.json`, JSON.stringify({ leads, settings }, null, 2), 'application/json');
$('importBtn').onclick = () => $('importFile').click();
$('importFile').onchange = async (e) => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    Object.assign(leads, data.leads || {});
    if (data.settings) { settings = { ...settings, ...data.settings }; store.set('settings', settings); loadSettingsForm(); }
    persist(); renderLeads();
  } catch { alert('That file isn’t a Lead Finder backup.'); }
};

// ---------- Settings form ----------
const FIELDS = { srcOsm: 'srcOsm', srcGoogle: 'srcGoogle', srcHere: 'srcHere', srcTomtom: 'srcTomtom', keyGoogle: 'keyGoogle', keyHere: 'keyHere', keyTomtom: 'keyTomtom',
  sMax: 'maxResults', sName: 'myName', sService: 'service', sLink: 'link', sCC: 'cc', sFollow: 'followDays', sTarget: 'target', tNoWeb: 'tNoWeb', tHasWeb: 'tHasWeb', tFollow: 'tFollow' };
function loadSettingsForm() {
  for (const [id, k] of Object.entries(FIELDS)) { const el = $(id); if (el.type === 'checkbox') el.checked = !!settings[k]; else el.value = settings[k] ?? ''; }
}
// Sources that are switched on and have a key (when they need one).
function activeSources() {
  const on = { osm: settings.srcOsm, google: settings.srcGoogle, here: settings.srcHere, tomtom: settings.srcTomtom };
  const list = Object.keys(SOURCES).filter((k) => on[k] && (!SOURCES[k].needsKey || String(settings[SOURCES[k].needsKey] || '').trim()));
  return list.length ? list : ['osm'];
}
$('saveSettings').onclick = () => {
  for (const [id, k] of Object.entries(FIELDS)) {
    const el = $(id);
    if (el.type === 'checkbox') settings[k] = el.checked;
    else if (k === 'followDays') settings[k] = Math.max(1, +el.value || 3);
    else settings[k] = /^t[A-Z]/.test(k) ? el.value : el.value.trim(); // keep line breaks in pitch templates
  }
  store.set('settings', settings);
  showSourceHint();
  results = results.map((l) => { const sc = score(l); return { ...l, score: sc.s, level: sc.level, reasons: sc.reasons, factors: sc.factors, unknowns: sc.unknowns }; });
  if (results.length) renderResults();
  $('savedMsg').textContent = '✅ Saved';
  setTimeout(() => ($('savedMsg').textContent = ''), 1500);
};

// ---------- Init ----------
$('catList').innerHTML = Object.keys(CATS).map((k) => `<option value="${esc(k)}">`).join('');
$('quick').innerHTML = QUICK.map((q) => `<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('');
$('quick').onclick = (e) => { const q = e.target.dataset.q; if (q) { $('what').value = q; $('where').value.trim() ? search() : $('where').focus(); } };
$('lStatus').innerHTML += STATUSES.map((s) => `<option>${s}</option>`).join('');
function showSourceHint() {
  const on = activeSources().map((k) => SOURCES[k].label);
  $('srcHint').innerHTML = `Searching: <b>${esc(on.join(' + '))}</b> · add Google, HERE or TomTom for more phone numbers in <a href="#" id="toSettings">Pitch &amp; settings</a>. Types not in the list search business names.`;
  $('toSettings').onclick = (e) => { e.preventDefault(); document.querySelector('[data-view=settings]').click(); };
}
loadSettingsForm();
showSourceHint();
persist();
