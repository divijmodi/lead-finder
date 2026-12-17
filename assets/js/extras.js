/* =========================================================
   Lead Finder extras (loaded after app.js):
   - Guided API key setup with a "Test key" button
   - First-run setup (name, service, link, pitch language)
   - Pitch templates in English, Hindi and Gujarati
   - Preview/edit the pitch before sending
   - Recent searches
   - Toasts, and a hint banner when only free data is used
   ========================================================= */

// ---------- Small UI helpers ----------
function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3200);
}

function openModal(html, { wide = false, onClose } = {}) {
  closeModal();
  const bg = document.createElement('div');
  bg.className = 'modalBg';
  bg.id = 'modalBg';
  bg.innerHTML = `<div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><button class="modalX" data-close aria-label="Close">×</button>${html}</div>`;
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) { closeModal(); onClose && onClose(); } });
  document.body.appendChild(bg);
  const first = bg.querySelector('input, textarea, select');
  if (first) setTimeout(() => first.focus(), 50);
  return bg.querySelector('.modal');
}
function closeModal() { document.getElementById('modalBg')?.remove(); }
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeModal());

function saveSettingsNow() {
  store.set('settings', settings);
  loadSettingsForm();
  showSourceHint();
  renderKeyBanner();
}

// ---------- 1. API key setup wizard ----------
const KEY_GUIDES = {
  google: {
    name: 'Google Places',
    field: 'keyGoogle', toggle: 'srcGoogle',
    why: 'Best data for Indian cities: phone numbers, websites, ratings and review counts. Google gives free monthly usage, but ⚠️ you must add a credit/debit card first. No card? Use TomTom instead.',
    steps: () => `
      <li><a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">Create a Google Cloud project</a> (any name, e.g. “Lead Finder”).</li>
      <li><a href="https://console.cloud.google.com/apis/library/places.googleapis.com" target="_blank" rel="noopener">Enable “Places API (New)”</a> and click <b>Enable</b>.</li>
      <li><a href="https://console.cloud.google.com/billing" target="_blank" rel="noopener">Add billing</a>. Google requires a card even for free usage.</li>
      <li><b>Protect yourself:</b> <a href="https://console.cloud.google.com/billing/budgets" target="_blank" rel="noopener">create a budget alert</a> (e.g. ₹100) and lower the daily quota in <a href="https://console.cloud.google.com/apis/api/places.googleapis.com/quotas" target="_blank" rel="noopener">Quotas</a> (e.g. 100/day).</li>
      <li><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Credentials</a> → <b>Create credentials → API key</b>. Copy it (starts with <code>AIza</code>).</li>
      <li>Click the key → <b>API restrictions:</b> Places API (New). <b>Website restrictions:</b> add
        <code id="originCode">${esc(location.origin)}/*</code> <button class="mini" data-copytext="${esc(location.origin)}/*">Copy</button></li>`,
    async test(key) {
      const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id' },
        body: JSON.stringify({ textQuery: 'cafe in Mumbai', pageSize: 1 }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) return { ok: true };
      const m = j.error?.message || 'Error ' + r.status;
      let hint = '';
      if (/not been used|disabled|SERVICE_DISABLED/i.test(m + JSON.stringify(j))) hint = 'Enable “Places API (New)” (step 2) and wait 2–3 minutes.';
      else if (/referer|referrer/i.test(m)) hint = `Add ${location.origin}/* to the key’s website restrictions (step 6).`;
      else if (/billing/i.test(m)) hint = 'Billing isn’t set up on this project yet (step 3).';
      else if (/API key not valid|API_KEY_INVALID/i.test(m)) hint = 'The key is wrong. Copy it again from Credentials.';
      else if (/blocked|API_KEY_SERVICE_BLOCKED/i.test(m)) hint = 'The key’s API restrictions don’t include Places API (New).';
      return { ok: false, msg: m, hint };
    },
  },
  here: {
    name: 'HERE',
    field: 'keyHere', toggle: 'srcHere',
    why: 'Adds phone numbers, websites and emails. Free monthly tier, but HERE may ask for a card when you sign up. No card? Use TomTom instead.',
    steps: () => `
      <li><a href="https://platform.here.com/sign-up" target="_blank" rel="noopener">Create a free HERE account</a>.</li>
      <li>Open <a href="https://platform.here.com/admin/apps" target="_blank" rel="noopener">Access Manager → Apps</a> and click <b>Register new app</b>.</li>
      <li>In the app, go to <b>Credentials → API Keys → Create API key</b> and copy it.</li>
      <li>Optional: set usage alerts in your HERE account’s billing settings.</li>`,
    async test(key) {
      const r = await fetch(`https://discover.search.hereapi.com/v1/discover?at=19.076,72.877&q=cafe&limit=1&apiKey=${encodeURIComponent(key)}`);
      const j = await r.json().catch(() => ({}));
      if (r.ok) return { ok: true };
      return { ok: false, msg: j.title || j.error_description || 'Error ' + r.status, hint: r.status === 401 || r.status === 403 ? 'Check the key was copied fully and the app is active.' : '' };
    },
  },
  tomtom: {
    name: 'TomTom',
    field: 'keyTomtom', toggle: 'srcTomtom',
    why: '✅ No card needed. Adds phone numbers and websites, with free daily requests. Best choice if you don’t have a card.',
    steps: () => `
      <li><a href="https://developer.tomtom.com/user/register" target="_blank" rel="noopener">Register for a free TomTom developer account</a>.</li>
      <li>Open your <a href="https://developer.tomtom.com/user/me/apps" target="_blank" rel="noopener">dashboard → Keys</a>. A key is usually created for you; otherwise create one.</li>
      <li>Make sure the key has the <b>Search API</b> enabled, then copy it.</li>`,
    async test(key) {
      const r = await fetch(`https://api.tomtom.com/search/2/search/cafe.json?key=${encodeURIComponent(key)}&lat=19.076&lon=72.877&limit=1`);
      const j = await r.json().catch(() => ({}));
      if (r.ok) return { ok: true };
      return { ok: false, msg: j.errorText || j.detailedError?.message || 'Error ' + r.status, hint: r.status === 403 ? 'Make sure the Search API is enabled for this key.' : '' };
    },
  },
};

function openKeyWizard(id) {
  const g = KEY_GUIDES[id];
  const m = openModal(`
    <h2>Connect ${esc(g.name)}</h2>
    <p class="muted">${esc(g.why)}</p>
    <ol class="steps">${g.steps()}</ol>
    <label for="wizKey">Paste your ${esc(g.name)} API key</label>
    <div class="row">
      <input id="wizKey" type="password" autocomplete="off" value="${esc(settings[g.field] || '')}" placeholder="API key">
      <button class="ghost" id="wizShow" type="button">Show</button>
    </div>
    <div id="wizResult" class="wizResult"></div>
    <div class="modalActions">
      ${settings[g.field] ? '<button class="ghost danger" id="wizRemove">Remove key</button>' : ''}
      <span style="flex:1"></span>
      <button class="ghost" data-close>Cancel</button>
      <button class="primary" id="wizTest">Test &amp; save</button>
    </div>
    <p class="muted small">🔒 The key is saved only in this browser and sent only to ${esc(g.name)}.</p>`, { wide: true });

  m.querySelector('#wizShow').onclick = (e) => {
    const inp = m.querySelector('#wizKey');
    inp.type = inp.type === 'password' ? 'text' : 'password';
    e.target.textContent = inp.type === 'password' ? 'Show' : 'Hide';
  };
  m.querySelector('#wizRemove')?.addEventListener('click', () => {
    settings[g.field] = '';
    settings[g.toggle] = false;
    saveSettingsNow();
    closeModal();
    toast(`${g.name} key removed`);
  });
  m.querySelector('#wizTest').onclick = async () => {
    const key = m.querySelector('#wizKey').value.trim();
    const out = m.querySelector('#wizResult');
    if (!key) { out.innerHTML = '<span class="err">Paste a key first.</span>'; return; }
    const btn = m.querySelector('#wizTest');
    btn.disabled = true;
    btn.textContent = 'Testing…';
    out.innerHTML = '<span class="muted">Checking the key with ' + esc(g.name) + '…</span>';
    let res;
    try { res = await g.test(key); } catch (e) { res = { ok: false, msg: e.message || String(e), hint: 'Check your internet connection, or try again in a minute.' }; }
    btn.disabled = false;
    btn.textContent = 'Test & save';
    if (res.ok) {
      settings[g.field] = key;
      settings[g.toggle] = true;
      saveSettingsNow();
      out.innerHTML = `<span class="okText">✅ It works! ${esc(g.name)} is now switched on.</span>`;
      toast(`${g.name} connected ✅`, 'ok');
      setTimeout(closeModal, 1200);
    } else {
      out.innerHTML = `<span class="err">❌ ${esc(res.msg)}</span>${res.hint ? `<div class="hintBox">💡 ${esc(res.hint)}</div>` : ''}`;
    }
  };
}

// "Set up" buttons next to each key field in Pitch & settings.
for (const [id, g] of Object.entries(KEY_GUIDES)) {
  const field = $(g.field);
  if (!field) continue;
  const b = document.createElement('button');
  b.className = 'ghost';
  b.type = 'button';
  b.textContent = '🔑 Guided setup & test';
  b.onclick = () => openKeyWizard(id);
  field.insertAdjacentElement('afterend', b);
}

document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copytext]');
  if (!c) return;
  await navigator.clipboard.writeText(c.dataset.copytext).catch(() => {});
  c.textContent = 'Copied';
});

// Banner on the search page while only free OpenStreetMap data is used.
function renderKeyBanner() {
  let el = $('keyBanner');
  const onlyFree = activeSources().every((k) => k === 'osm');
  if (!onlyFree || store.get('bannerDismissed', false)) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'keyBanner';
    el.className = 'banner';
    $('view-search').prepend(el);
  }
  el.innerHTML = `<span>📞 <b>Want more phone numbers?</b> Connect a free TomTom key: <b>no card needed</b>, about 3 minutes.</span>
    <span class="bannerBtns"><button class="primary small" data-wizard="tomtom">Set up TomTom (free)</button>
    <button class="ghost small" data-wizard="google" title="Google asks for a card">Google (needs card)</button>
    <button class="linkBtn" id="bannerX" title="Hide">Hide</button></span>`;
  el.querySelector('#bannerX').onclick = () => { store.set('bannerDismissed', true); el.remove(); };
}
document.addEventListener('click', (e) => {
  const w = e.target.closest('[data-wizard]');
  if (w) openKeyWizard(w.dataset.wizard);
});

// ---------- 2. Pitch templates (English / Hindi / Gujarati) ----------
const PITCH_PRESETS = {
  en: {
    label: 'English',
    tNoWeb: DEFAULT_SETTINGS.tNoWeb,
    tHasWeb: DEFAULT_SETTINGS.tHasWeb,
    tFollow: DEFAULT_SETTINGS.tFollow,
  },
  hi: {
    label: 'हिंदी (Hindi)',
    tNoWeb: 'नमस्ते {name} टीम! 👋\n\nमैंने {area} में {name} देखा और ध्यान दिया कि आपकी अभी कोई वेबसाइट नहीं है। एक सिंपल वेबसाइट से ग्राहक आपको Google पर आसानी से ढूंढ सकते हैं और सीधे संपर्क कर सकते हैं।\n\nमेरी सर्विस: लोकल बिज़नेस के लिए {service}। मेरा काम यहाँ देखें: {link}\n\nक्या आप एक फ्री सैंपल देखना चाहेंगे?\n\n– {myName}',
    tHasWeb: 'नमस्ते {name} टीम! 👋\n\nमैंने {area} में {name} देखा। मेरी सर्विस: लोकल बिज़नेस के लिए {service}। मेरे पास कुछ आइडिया हैं जिनसे आपको और ग्राहक मिल सकते हैं।\n\nमेरा काम: {link}\n\nक्या इस हफ्ते 10 मिनट बात हो सकती है?\n\n– {myName}',
    tFollow: 'नमस्ते {name} टीम, {service} के बारे में मेरे पिछले मैसेज पर एक छोटा सा रिमाइंडर। अगर आप चाहें तो मैं एक फ्री सैंपल शेयर कर दूँ? – {myName}',
  },
  gu: {
    label: 'ગુજરાતી (Gujarati)',
    tNoWeb: 'નમસ્તે {name} ટીમ! 👋\n\nમેં {area} માં {name} જોયું અને ધ્યાન આવ્યું કે તમારી હજી કોઈ વેબસાઇટ નથી. એક સરળ વેબસાઇટથી ગ્રાહકો તમને Google પર સરળતાથી શોધી શકે અને સીધો સંપર્ક કરી શકે.\n\nમારી સેવા: લોકલ બિઝનેસ માટે {service}. મારું કામ અહીં જુઓ: {link}\n\nશું તમે એક ફ્રી સેમ્પલ જોવા માંગશો?\n\n– {myName}',
    tHasWeb: 'નમસ્તે {name} ટીમ! 👋\n\nમેં {area} માં {name} જોયું. મારી સેવા: લોકલ બિઝનેસ માટે {service}. મારી પાસે થોડા આઇડિયા છે જેનાથી તમને વધુ ગ્રાહકો મળી શકે.\n\nમારું કામ: {link}\n\nશું આ અઠવાડિયે 10 મિનિટ વાત થઈ શકે?\n\n– {myName}',
    tFollow: 'નમસ્તે {name} ટીમ, {service} વિશેના મારા અગાઉના મેસેજ માટે એક નાનું રિમાઇન્ડર. જો તમે ઇચ્છો તો હું એક ફ્રી સેમ્પલ શેર કરું? – {myName}',
  },
};

function applyPreset(lang) {
  const p = PITCH_PRESETS[lang];
  if (!p) return;
  settings.tNoWeb = p.tNoWeb;
  settings.tHasWeb = p.tHasWeb;
  settings.tFollow = p.tFollow;
  settings.lang = lang;
}

// Language picker + preview option, added to the Pitch messages card.
(() => {
  const first = $('tNoWeb');
  if (!first) return;
  const box = document.createElement('div');
  box.className = 'row';
  box.style.marginBottom = '12px';
  box.innerHTML = `<select id="presetLang">${Object.entries(PITCH_PRESETS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join('')}</select>
    <button class="ghost" type="button" id="loadPreset">Load template</button>`;
  first.previousElementSibling.insertAdjacentElement('beforebegin', box);
  $('presetLang').value = settings.lang || 'en';
  $('loadPreset').onclick = () => {
    if ((settings.tNoWeb !== DEFAULT_SETTINGS.tNoWeb) && !confirm('Replace your current pitch messages with this template?')) return;
    applyPreset($('presetLang').value);
    saveSettingsNow();
    toast('Template loaded and saved', 'ok');
  };

  const opt = document.createElement('label');
  opt.className = 'checkRow';
  opt.innerHTML = `<input type="checkbox" id="sPreview"> Preview and edit each pitch before it opens in WhatsApp/email`;
  $('saveSettings').insertAdjacentElement('beforebegin', opt);
  $('sPreview').checked = settings.preview !== false;
  $('sPreview').onchange = (e) => { settings.preview = e.target.checked; store.set('settings', settings); };
})();

// ---------- 3. First-run setup ----------
const SERVICES = [
  ['websites', 'Websites', 'noweb'],
  ['online stores (Shopify/WooCommerce)', 'Online stores', 'noweb'],
  ['social media management and reels', 'Social media & reels', 'any'],
  ['Google Business profile and local SEO', 'Google listing & SEO', 'any'],
  ['photography and video', 'Photography & video', 'any'],
  ['logo and branding design', 'Logo & branding', 'any'],
  ['WhatsApp chatbots and automation', 'Chatbots & automation', 'any'],
];

function openOnboarding() {
  const m = openModal(`
    <h2>👋 Welcome to Lead Finder</h2>
    <p class="muted">Three quick questions so your pitches sound like you. You can change these any time in <b>Pitch &amp; settings</b>.</p>
    <label for="obName">Your name</label>
    <input id="obName" placeholder="e.g. Divij" value="${esc(settings.myName || '')}">
    <label for="obService" style="margin-top:12px">What do you sell?</label>
    <select id="obService">${SERVICES.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}<option value="__other">Something else…</option></select>
    <input id="obOther" class="hidden" placeholder="e.g. interior design" style="margin-top:6px">
    <label for="obLink" style="margin-top:12px">Portfolio or sample link (optional)</label>
    <input id="obLink" placeholder="https://…" value="${esc(settings.link || '')}">
    <label for="obLang" style="margin-top:12px">Pitch language</label>
    <select id="obLang">${Object.entries(PITCH_PRESETS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join('')}</select>
    <div class="modalActions"><button class="ghost" data-close>Skip</button><span style="flex:1"></span><button class="primary" id="obSave">Start finding leads →</button></div>`,
    { onClose: () => store.set('onboarded', true) });
  const svc = m.querySelector('#obService');
  svc.onchange = () => m.querySelector('#obOther').classList.toggle('hidden', svc.value !== '__other');
  m.querySelector('#obSave').onclick = () => {
    const chosen = SERVICES.find(([v]) => v === svc.value);
    settings.myName = m.querySelector('#obName').value.trim();
    settings.service = svc.value === '__other' ? (m.querySelector('#obOther').value.trim() || 'my services') : svc.value;
    settings.target = chosen ? chosen[2] : 'any';
    settings.link = m.querySelector('#obLink').value.trim();
    applyPreset(m.querySelector('#obLang').value);
    if ($('presetLang')) $('presetLang').value = settings.lang;
    store.set('onboarded', true);
    saveSettingsNow();
    closeModal();
    toast('All set! Now search for a business type and area.', 'ok');
    $('what').focus();
  };
}

// ---------- 4. Preview the pitch before sending ----------
function markContacted(id, lead) {
  saveLead(lead);
  const l = leads[id];
  if (l.status === 'New') l.status = 'Contacted';
  l.contactedAt = Date.now();
  l.history.push({ at: Date.now(), what: 'Contacted' });
  persist();
  $('view-leads').classList.contains('hidden') ? renderResults() : renderLeads();
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a.wa[data-contact], a[href^="mailto:"][data-contact]');
  if (!a || settings.preview === false) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const id = a.dataset.contact;
  const lead = leads[id] || results.find((r) => r.id === id);
  if (!lead) return;
  const isWa = a.classList.contains('wa');
  const url = new URL(a.href);
  const text = isWa ? url.searchParams.get('text') || '' : decodeURIComponent((a.href.split('body=')[1] || '').replace(/\+/g, ' '));
  const m = openModal(`
    <h2>${isWa ? '💬 WhatsApp' : '✉️ Email'} to ${esc(lead.name)}</h2>
    <p class="muted">${esc(isWa ? lead.phone : lead.email)} · edit the message if you like.</p>
    <textarea id="pvText" style="min-height:220px">${esc(text)}</textarea>
    <div class="modalActions">
      <button class="ghost" id="pvCopy">Copy</button>
      <span style="flex:1"></span>
      <button class="ghost" data-close>Cancel</button>
      <button class="primary" id="pvSend">${isWa ? 'Open WhatsApp' : 'Open email'} →</button>
    </div>`, { wide: true });
  m.querySelector('#pvCopy').onclick = async () => { await navigator.clipboard.writeText(m.querySelector('#pvText').value).catch(() => {}); toast('Copied'); };
  m.querySelector('#pvSend').onclick = () => {
    const msg = m.querySelector('#pvText').value;
    let target;
    if (isWa) { url.searchParams.set('text', msg); target = url.toString(); }
    else target = a.href.split('&body=')[0] + '&body=' + encodeURIComponent(msg);
    window.open(target, '_blank', 'noopener');
    markContacted(id, lead);
    closeModal();
    toast(`Marked ${lead.name} as Contacted`, 'ok');
  };
}, true);

// ---------- 5. Recent searches ----------
function renderRecent() {
  let box = $('recent');
  const list = store.get('recent', []);
  if (!list.length) { box?.remove(); return; }
  if (!box) {
    box = document.createElement('div');
    box.id = 'recent';
    box.className = 'chips recent';
    $('quick').insertAdjacentElement('afterend', box);
  }
  box.innerHTML = '<span class="muted small">Recent:</span>' + list.map((r, i) =>
    `<button class="chip ghostChip" data-recent="${i}">${esc(r.what)} · ${esc(r.where)}</button>`).join('');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-recent]');
  if (!b) return;
  const r = store.get('recent', [])[+b.dataset.recent];
  if (!r) return;
  $('what').value = r.what;
  $('where').value = r.where;
  $('radius').value = r.radius;
  search();
});

// Wrap the app's search() to remember searches and to suggest keys when free servers fail.
const baseSearch = search;
search = async function () {
  await baseSearch();
  if (lastSearch && results.length) {
    const entry = { what: $('what').value.trim(), where: $('where').value.trim(), radius: $('radius').value };
    const list = store.get('recent', []).filter((r) => !(r.what.toLowerCase() === entry.what.toLowerCase() && r.where.toLowerCase() === entry.where.toLowerCase()));
    store.set('recent', [entry, ...list].slice(0, 6));
    renderRecent();
  }
  if (!results.length && /reach the map servers/i.test($('status').textContent) && activeSources().every((k) => k === 'osm')) {
    $('status').insertAdjacentHTML('beforeend', ' <button class="linkBtn" data-wizard="tomtom">Connect a free TomTom key (no card) so this doesn’t stop you →</button>');
  }
};
$('go').onclick = search;

// ---------- 6. Installable app (PWA) ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ---------- Start ----------
renderKeyBanner();
renderRecent();
if (!store.get('onboarded', false) && !settings.myName) setTimeout(openOnboarding, 400);
$('saveSettings').addEventListener('click', () => setTimeout(renderKeyBanner, 0));

// ---------- 7. Add / edit contact details by hand (no paid data needed) ----------
function openEditInfo(id) {
  const lead = leads[id] || results.find((r) => r.id === id);
  if (!lead) return;
  const q = encodeURIComponent(`${lead.name} ${lead.area || lead.city || ''}`.trim());
  const m = openModal(`
    <h2>📞 Contact details: ${esc(lead.name)}</h2>
    <p class="muted">Find the number for free on
      <a href="${esc(lead.mapsUrl || 'https://www.google.com/maps/search/?api=1&query=' + q)}" target="_blank" rel="noopener">Google Maps</a>,
      <a href="https://www.google.com/search?q=${encodeURIComponent(`"${lead.name}" ${lead.city || ''} phone`)}" target="_blank" rel="noopener">Google search</a> or
      <a href="https://www.justdial.com/" target="_blank" rel="noopener">Justdial</a>, then paste it here.</p>
    <label for="eiPhone">Phone / WhatsApp number</label>
    <input id="eiPhone" inputmode="tel" placeholder="e.g. 98250 12345" value="${esc(lead.phone || '')}">
    <label for="eiEmail" style="margin-top:10px">Email (optional)</label>
    <input id="eiEmail" type="email" placeholder="name@business.com" value="${esc(lead.email || '')}">
    <label for="eiWeb" style="margin-top:10px">Website or Instagram (optional)</label>
    <input id="eiWeb" placeholder="https://…" value="${esc(lead.website || '')}">
    <h3 style="margin:18px 0 4px;font-size:15px">📊 Crowd &amp; rating <span class="muted small">(improves the buy chance; copy from Google Maps)</span></h3>
    <div class="row">
      <div style="flex:1"><label for="eiRating">Rating ★</label><input id="eiRating" type="number" min="1" max="5" step="0.1" placeholder="e.g. 4.3" value="${lead.rating ?? ''}"></div>
      <div style="flex:1"><label for="eiReviews">No. of reviews</label><input id="eiReviews" type="number" min="0" step="1" placeholder="e.g. 250" value="${lead.reviews ?? ''}"></div>
    </div>
    <label for="eiBusy" style="margin-top:10px">How busy does it look? <span class="muted small">(photos, “Popular times”, or a visit)</span></label>
    <select id="eiBusy">
      <option value="">Don’t know</option>
      <option value="busy" ${lead.busy === 'busy' ? 'selected' : ''}>Busy: lots of customers</option>
      <option value="normal" ${lead.busy === 'normal' ? 'selected' : ''}>Normal</option>
      <option value="quiet" ${lead.busy === 'quiet' ? 'selected' : ''}>Quiet: few customers</option>
    </select>
    <div class="modalActions"><button class="ghost danger" id="eiClosed">🚫 Mark as permanently closed</button><span style="flex:1"></span><button class="ghost" data-close>Cancel</button><button class="primary" id="eiSave">Save</button></div>`);
  m.querySelector('#eiClosed').onclick = () => markClosed(id);
  m.querySelector('#eiSave').onclick = () => {
    const phone = m.querySelector('#eiPhone').value.trim();
    if (phone && phone.replace(/\D/g, '').length < 8) { toast('That phone number looks too short'); return; }
    const num = (id2, min, max) => { const v = m.querySelector(id2).value.trim(); if (v === '') return null; const n = +v; return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };
    const patch = { phone, email: m.querySelector('#eiEmail').value.trim(), website: m.querySelector('#eiWeb').value.trim(),
      rating: num('#eiRating', 1, 5), reviews: num('#eiReviews', 0, 1e6), busy: m.querySelector('#eiBusy').value };
    if (patch.reviews != null) patch.reviews = Math.round(patch.reviews);
    const rescore = (l) => { Object.assign(l, patch); Object.assign(l, rescored(l)); };
    const inResults = results.find((r) => r.id === id);
    if (inResults) rescore(inResults);
    saveLead(inResults || lead); // keep it in My leads so the number isn't lost
    rescore(leads[id]);
    persist();
    closeModal();
    $('view-leads').classList.contains('hidden') ? renderResults() : renderLeads();
    toast(`Saved. Buy chance is now ${leads[id].score}%`, 'ok');
  };
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-editinfo]');
  if (b) openEditInfo(b.dataset.editinfo);
});

// ---------- 8. Buy chance: breakdown window ----------
function rescored(l) {
  const sc = score(l);
  return { score: sc.s, level: sc.level, reasons: sc.reasons, factors: sc.factors, unknowns: sc.unknowns };
}

function openWhy(id) {
  const lead = leads[id] || results.find((r) => r.id === id);
  if (!lead) return;
  const sc = score(lead);
  const rows = sc.factors.map(([pts, max, text]) => {
    const pct = pts < 0 ? 100 : Math.round((pts / max) * 100);
    const color = pts < 0 ? '#dc2626' : pct >= 70 ? '#16a34a' : pct >= 40 ? '#ea580c' : '#dc2626';
    return `<div class="factor"><div class="fTop"><span>${esc(text)}</span><b>${pts >= 0 ? '+' : ''}${pts}<span class="muted"> ${pts >= 0 ? '/ ' + max : 'pts'}</span></b></div>
      <div class="fBar"><i style="width:${pct}%;background:${color}"></i></div></div>`;
  }).join('');
  const tip = sc.level === 'hot' ? 'Contact these first. Good chance they’ll be interested.'
    : sc.level === 'warm' ? 'Worth a try after your High leads.'
    : 'Lower chance. Contact only if you have time.';
  const m = openModal(`
    <h2>${esc(lead.name)}</h2>
    <div class="bigChance ch-${sc.level}">${sc.s}% <span>${LEVEL_LABEL[sc.level]} buy chance</span></div>
    <p class="muted">${tip}</p>
    ${rows}
    ${sc.unknowns.length ? `<div class="hintBox">💡 This is a rough estimate because the <b>${esc(sc.unknowns.join(' and '))}</b> ${sc.unknowns.length > 1 ? 'are' : 'is'} unknown.
      Check the business on <a href="${esc(lead.mapsUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lead.name + ' ' + (lead.area || lead.city || '')))}" target="_blank" rel="noopener">Google Maps</a>
      and add them for a better score. <button class="linkBtn" data-editinfo="${esc(id)}">Add details →</button></div>` : ''}
    <p class="muted small" style="margin-top:12px">This is an estimate to help you decide who to contact first. Nobody can promise who will say yes.</p>
    <div class="modalActions"><span style="flex:1"></span><button class="primary" data-close>Got it</button></div>`);
  m.querySelector('[data-editinfo]')?.addEventListener('click', () => closeModal(), true);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-why]');
  if (b) openWhy(b.dataset.why);
});

// Re-score saved leads with the current formula (older saves used the old Hot/Warm score).
for (const l of Object.values(leads)) Object.assign(l, rescored(l));
persist();

// ---------- 9. Map view (Leaflet + free OpenStreetMap tiles) ----------
// Leaflet is loaded only the first time you open a map.
let leafletReady = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (leafletReady) return leafletReady;
  leafletReady = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    css.crossOrigin = '';
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.crossOrigin = '';
    js.onload = resolve;
    js.onerror = () => { leafletReady = null; reject(new Error('Could not load the map library. Check your internet connection.')); };
    document.head.appendChild(js);
  });
  return leafletReady;
}

const LEVEL_COLOR = { hot: '#dc2626', warm: '#ea580c', cold: '#9ca3af' };
const maps = {}; // view -> { map, layer, wrap, mode }

function setupMapToggle(view, tableId, exportBtnId) {
  const tableWrap = $(tableId).closest('.tableWrap');
  const mapWrap = document.createElement('div');
  mapWrap.className = 'mapWrap hidden';
  mapWrap.innerHTML = `<div class="map" id="map-${view}"></div>
    <div class="legend"><span><i style="background:${LEVEL_COLOR.hot}"></i>High</span><span><i style="background:${LEVEL_COLOR.warm}"></i>Medium</span><span><i style="background:${LEVEL_COLOR.cold}"></i>Low</span><span class="muted small" id="mapCount-${view}"></span></div>`;
  tableWrap.insertAdjacentElement('afterend', mapWrap);

  const toggle = document.createElement('div');
  toggle.className = 'seg';
  toggle.innerHTML = `<button class="on" data-mode="table">☰ Table</button><button data-mode="map">🗺️ Map</button>`;
  $(exportBtnId).insertAdjacentElement('beforebegin', toggle);
  maps[view] = { wrap: mapWrap, tableWrap, mode: store.get('mapMode-' + view, 'table') };

  toggle.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (b) setMode(view, b.dataset.mode, toggle);
  });
  if (maps[view].mode === 'map') setMode(view, 'map', toggle);
}

async function setMode(view, mode, toggle) {
  const m = maps[view];
  m.mode = mode;
  store.set('mapMode-' + view, mode);
  toggle.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.mode === mode));
  m.tableWrap.classList.toggle('hidden', mode === 'map');
  m.wrap.classList.toggle('hidden', mode !== 'map');
  if (mode === 'map') await drawMap(view, true);
}

function mapLeads(view) {
  return view === 'search' ? sortList(filteredResults()) : Object.values(leads);
}

function popupHtml(l) {
  return `<div class="pop">
    <div class="popName">${esc(l.name)}</div>
    ${chanceBadge(l)}
    ${l.rating != null ? `<div class="rating">⭐ ${l.rating} (${l.reviews ?? 0} reviews)</div>` : ''}
    <div class="addr">${esc(l.address || l.type)}</div>
    <div style="margin:6px 0">${contactCell(l)}</div>
    ${actionLinks(l, view === 'leads' && isDue(l))}
    ${leads[l.id] ? `<div class="addr" style="margin-top:6px">⭐ Saved · ${esc(leads[l.id].status)}</div>` : `<button class="ghost small" data-save="${esc(l.id)}" style="margin-top:6px">⭐ Save lead</button>`}
  </div>`;
}
let view = 'search';

async function drawMap(v, fit) {
  const m = maps[v];
  if (!m || m.mode !== 'map') return;
  try { await loadLeaflet(); } catch (e) { m.wrap.querySelector('.map').innerHTML = `<div class="empty err">${esc(e.message)}</div>`; return; }
  if (!m.map) {
    m.map = L.map('map-' + v, { scrollWheelZoom: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m.map);
    m.layer = L.layerGroup().addTo(m.map);
    m.map.setView([lastSearch?.lat ?? 22.97, lastSearch?.lon ?? 78.65], lastSearch ? 13 : 5);
  }
  setTimeout(() => m.map.invalidateSize(), 50); // the map was hidden until now
  m.layer.clearLayers();
  const list = mapLeads(v).filter((l) => l.lat != null && l.lon != null);
  // Search centre and radius
  if (v === 'search' && lastSearch) {
    L.circle([lastSearch.lat, lastSearch.lon], { radius: +$('radius').value, color: '#4f46e5', weight: 1, fillOpacity: 0.04, interactive: false }).addTo(m.layer);
    L.circleMarker([lastSearch.lat, lastSearch.lon], { radius: 5, color: '#4f46e5', fillColor: '#4f46e5', fillOpacity: 1 }).bindTooltip('Search centre').addTo(m.layer);
  }
  // Low first so High pins sit on top.
  const order = { cold: 0, warm: 1, hot: 2 };
  for (const l of [...list].sort((a, b) => order[a.level] - order[b.level])) {
    const mk = L.circleMarker([l.lat, l.lon], {
      radius: l.level === 'hot' ? 10 : 8, color: '#fff', weight: 2, fillColor: LEVEL_COLOR[l.level] || '#9ca3af', fillOpacity: 0.95,
    });
    mk.bindTooltip(`${l.name} · ${l.score}%`);
    mk.bindPopup(() => { view = v; return popupHtml(l); }, { maxWidth: 300 });
    mk.addTo(m.layer);
  }
  const missing = mapLeads(v).length - list.length;
  $('mapCount-' + v).textContent = `${list.length} on map${missing ? ` · ${missing} without a location` : ''}`;
  if (fit && list.length) {
    const pts = list.map((l) => [l.lat, l.lon]);
    if (v === 'search' && lastSearch) pts.push([lastSearch.lat, lastSearch.lon]);
    m.map.fitBounds(pts, { padding: [30, 30], maxZoom: 16 });
  }
}

setupMapToggle('search', 'resTable', 'exportRes');
setupMapToggle('leads', 'leadTable', 'exportLeads');

// Keep the map in sync whenever the table re-renders (new search, filter, save, edit).
const baseRenderResults = renderResults;
let lastFitKey = '';
renderResults = function () {
  baseRenderResults();
  const key = lastSearch ? `${lastSearch.lat},${lastSearch.lon},${results.length}` : '';
  drawMap('search', key !== lastFitKey);
  lastFitKey = key;
};
const baseRenderLeads = renderLeads;
renderLeads = function () { baseRenderLeads(); drawMap('leads', false); };
document.querySelector('header nav').addEventListener('click', (e) => {
  if (e.target.closest('[data-view="leads"]')) setTimeout(() => drawMap('leads', true), 60);
});

// ---------- 10. Plan visits by area ----------
// Groups saved leads by area, orders the stops with a "nearest next stop" route,
// splits them into days, and opens each day in Google Maps.
const areaOf = (l) => (l.area || l.city || 'Unknown area').trim() || 'Unknown area';
let routeData = null;

function openPlanner() {
  const all = Object.values(leads).filter((l) => !['Won', 'Lost'].includes(l.status));
  if (!all.length) { toast('Save some leads first (⭐ Save), then plan your visits.'); return; }
  const groups = {};
  for (const l of all) (groups[areaOf(l)] ||= []).push(l);
  const areas = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  const avg = (ls) => Math.round(ls.reduce((s, l) => s + (l.score || 0), 0) / ls.length);
  const saved = store.get('planPrefs', { minChance: 50, perDay: 8, mode: 'driving', start: 'first' });

  const m = openModal(`
    <h2>🚶 Plan visits by area</h2>
    <p class="muted">Pick the areas you want to cover. Lead Finder puts the stops in the shortest order and splits them into days.</p>
    <div class="areaList">${areas.map(([a, ls]) => `
      <label class="areaRow"><input type="checkbox" data-area="${esc(a)}" checked>
        <span class="areaName">${esc(a)}</span>
        <span class="muted small">${ls.length} lead${ls.length > 1 ? 's' : ''} · avg ${avg(ls)}%</span></label>`).join('')}</div>
    <div class="row" style="margin-top:12px">
      <div style="flex:1"><label for="plMin">Only leads with buy chance of at least</label>
        <select id="plMin"><option value="0">Any</option><option value="50">50% (Medium+)</option><option value="70">70% (High only)</option></select></div>
      <div style="flex:1"><label for="plPer">Stops per day</label>
        <select id="plPer">${[4, 6, 8, 10, 12, 15].map((n) => `<option>${n}</option>`).join('')}</select></div>
    </div>
    <div class="row" style="margin-top:10px">
      <div style="flex:1"><label for="plStart">Start from</label>
        <select id="plStart"><option value="first">The highest-chance lead</option><option value="me">My current location</option>${lastSearch ? '<option value="search">My last search centre</option>' : ''}</select></div>
      <div style="flex:1"><label for="plMode">Travel by</label>
        <select id="plMode"><option value="driving">🛵 Bike / car</option><option value="walking">🚶 Walking</option><option value="transit">🚌 Public transport</option></select></div>
    </div>
    <label class="checkRow"><input type="checkbox" id="plSkipDone" checked> Skip leads I already contacted in the last 7 days</label>
    <div class="modalActions"><span class="muted small" id="plCount"></span><span style="flex:1"></span><button class="ghost" data-close>Cancel</button><button class="primary" id="plGo">Plan my route →</button></div>`, { wide: true });

  m.querySelector('#plMin').value = saved.minChance;
  m.querySelector('#plPer').value = saved.perDay;
  m.querySelector('#plMode').value = saved.mode;
  if ([...m.querySelector('#plStart').options].some((o) => o.value === saved.start)) m.querySelector('#plStart').value = saved.start;

  const pick = () => {
    const chosen = new Set([...m.querySelectorAll('[data-area]:checked')].map((c) => c.dataset.area));
    const min = +m.querySelector('#plMin').value;
    const skip = m.querySelector('#plSkipDone').checked;
    return all.filter((l) => chosen.has(areaOf(l)) && (l.score || 0) >= min &&
      !(skip && l.contactedAt && Date.now() - l.contactedAt < 7 * DAY));
  };
  const update = () => {
    const ls = pick();
    const noLoc = ls.filter((l) => l.lat == null).length;
    m.querySelector('#plCount').textContent = `${ls.length - noLoc} stops${noLoc ? ` (${noLoc} skipped: no location)` : ''}`;
  };
  m.addEventListener('change', update);
  update();

  m.querySelector('#plGo').onclick = async () => {
    const prefs = { minChance: +m.querySelector('#plMin').value, perDay: +m.querySelector('#plPer').value, mode: m.querySelector('#plMode').value, start: m.querySelector('#plStart').value };
    store.set('planPrefs', prefs);
    const stops = pick().filter((l) => l.lat != null && l.lon != null);
    if (!stops.length) { toast('No leads with a location match these settings.'); return; }
    let start = null;
    if (prefs.start === 'me') {
      m.querySelector('#plGo').textContent = 'Getting your location…';
      start = await new Promise((res) => navigator.geolocation
        ? navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lon: p.coords.longitude, name: 'My location' }), () => res(null), { timeout: 8000 })
        : res(null));
      if (!start) toast('Couldn’t get your location; starting from the best lead instead.');
    } else if (prefs.start === 'search' && lastSearch) start = { lat: lastSearch.lat, lon: lastSearch.lon, name: 'Search centre' };
    routeData = buildRoute(stops, start, prefs);
    showRoute();
  };
}

function buildRoute(stops, start, prefs) {
  const left = [...stops];
  let cur = start;
  if (!cur) { // begin at the highest-chance lead
    left.sort((a, b) => (b.score || 0) - (a.score || 0));
    const first = left.shift();
    cur = first;
    var ordered = [first];
  } else var ordered = [];
  // Nearest next stop each time: simple and good for city visits.
  while (left.length) {
    let bi = 0, bd = Infinity;
    for (let i = 0; i < left.length; i++) {
      const d = haversine(cur.lat, cur.lon, left[i].lat, left[i].lon);
      if (d < bd) { bd = d; bi = i; }
    }
    cur = left.splice(bi, 1)[0];
    ordered.push(cur);
  }
  // Split into days, keeping an area together: start a new day when the day is full,
  // or when the next stop is in a different area and the day is already at least half full.
  const days = [];
  let day = [];
  for (let i = 0; i < ordered.length; i++) {
    day.push(ordered[i]);
    const next = ordered[i + 1];
    const full = day.length >= prefs.perDay;
    const areaChange = next && areaOf(next) !== areaOf(ordered[i]) && day.length >= Math.ceil(prefs.perDay / 2);
    if (full || areaChange || !next) { days.push(day); day = []; }
  }
  return { start, days, mode: prefs.mode };
}

const km = (m) => (m / 1000).toFixed(1) + ' km';
function dayDistance(day, start) {
  let d = 0, prev = start || day[0];
  for (const s of day) { d += haversine(prev.lat, prev.lon, s.lat, s.lon); prev = s; }
  return d;
}

function gmapsUrl(day, start, mode) {
  // Google Maps allows up to 9 stops in between; longer days are opened in parts.
  const pts = (start ? [start, ...day] : day).map((p) => `${p.lat},${p.lon}`);
  const origin = pts[0], dest = pts[pts.length - 1], way = pts.slice(1, -1).slice(0, 9);
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}${way.length ? '&waypoints=' + encodeURIComponent(way.join('|')) : ''}&travelmode=${mode}`;
}

function planText() {
  const { days, start } = routeData;
  return days.map((day, i) => {
    let prev = start || null;
    const lines = day.map((s, j) => {
      const leg = prev ? ` (${km(haversine(prev.lat, prev.lon, s.lat, s.lon))})` : '';
      prev = s;
      return `${j + 1}. ${s.name}${leg}${s.phone ? ' · ' + s.phone : ''}\n   ${s.address || areaOf(s)}`;
    });
    return `📅 Day ${i + 1}: ${day.length} stops, about ${km(dayDistance(day, start))}\n${lines.join('\n')}\nRoute: ${gmapsUrl(day, start, routeData.mode)}`;
  }).join('\n\n');
}

function showRoute() {
  const { days, start, mode } = routeData;
  const total = days.reduce((s, d) => s + d.length, 0);
  const m = openModal(`
    <h2>🗺️ Your visit plan</h2>
    <p class="muted">${total} stops in ${days.length} day${days.length > 1 ? 's' : ''}${start ? `, starting from ${esc(start.name)}` : ', starting at your best lead'}. Distances are straight-line estimates.</p>
    ${days.map((day, i) => `
      <div class="dayCard">
        <div class="dayHead"><b>Day ${i + 1}</b> <span class="muted small">${day.length} stops · ~${km(dayDistance(day, start))}</span>
          <span style="flex:1"></span>
          <a class="btnLink" href="${gmapsUrl(day, start, mode)}" target="_blank" rel="noopener">Open in Google Maps ↗</a></div>
        ${day.length > 10 ? '<div class="muted small">Google Maps shows the first 10 stops of this day; open the rest from the map pins.</div>' : ''}
        <ol class="stops">${day.map((s) => `
          <li><span class="stopName">${esc(s.name)}</span> <span class="badge ${s.level}" style="font-size:10px">${s.score}%</span>
            <div class="addr">${esc(s.address || areaOf(s))}${s.phone ? ' · 📞 ' + esc(s.phone) : ''}</div>
            <div class="acts" style="margin-top:3px">
              <a href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}&travelmode=${mode}" target="_blank" rel="noopener">Directions</a>
              ${s.phone ? `<a href="tel:+${phoneDigits(s.phone)}">Call</a>` : ''}
              <button data-visited="${esc(s.id)}">${leads[s.id]?.notes?.includes('Visited') ? '✅ Visited' : 'Mark visited'}</button>
            </div></li>`).join('')}</ol>
      </div>`).join('')}
    <div class="modalActions">
      <button class="ghost" id="rtCopy">📋 Copy plan</button>
      <button class="ghost" id="rtPrint">🖨️ Print</button>
      <span style="flex:1"></span>
      <button class="ghost" id="rtBack">← Change</button>
      <button class="primary" id="rtMap">Show on map</button>
    </div>`, { wide: true });

  m.querySelector('#rtCopy').onclick = async () => { await navigator.clipboard.writeText(planText()).catch(() => {}); toast('Plan copied. Paste it in WhatsApp or Notes.', 'ok'); };
  m.querySelector('#rtPrint').onclick = printPlan;
  m.querySelector('#rtBack').onclick = openPlanner;
  m.querySelector('#rtMap').onclick = async () => { closeModal(); await drawRouteOnMap(); };
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-visited]');
  if (!b) return;
  const l = leads[b.dataset.visited];
  if (!l) return;
  const stamp = `Visited ${new Date().toLocaleDateString()}`;
  if (!l.notes.includes('Visited')) l.notes = (l.notes ? l.notes + ' · ' : '') + stamp;
  if (l.status === 'New') l.status = 'Contacted';
  l.contactedAt = Date.now();
  l.history.push({ at: Date.now(), what: 'Visited' });
  persist();
  b.textContent = '✅ Visited';
});

function printPlan() {
  const w = window.open('', '_blank');
  if (!w) { toast('Allow pop-ups to print the plan'); return; }
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Visit plan</title>
    <style>body{font:14px/1.5 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px}h1{font-size:20px}pre{white-space:pre-wrap;font:inherit}</style></head>
    <body><h1>🎯 Lead Finder: visit plan</h1><pre>${esc(planText())}</pre><script>print()<\/script></body></html>`);
  w.document.close();
}

async function drawRouteOnMap() {
  document.querySelector('header nav [data-view="leads"]').click();
  const toggle = document.querySelector('#view-leads .seg');
  await setMode('leads', 'map', toggle);
  const mp = maps.leads;
  if (!mp.map) return;
  mp.routeLayer?.remove();
  mp.routeLayer = L.layerGroup().addTo(mp.map);
  const colors = ['#4f46e5', '#0891b2', '#16a34a', '#c026d3', '#ea580c', '#0f766e'];
  const all = [];
  routeData.days.forEach((day, di) => {
    const pts = (routeData.start ? [routeData.start, ...day] : day).map((p) => [p.lat, p.lon]);
    all.push(...pts);
    L.polyline(pts, { color: colors[di % colors.length], weight: 4, opacity: 0.8, dashArray: '8 6' }).bindTooltip(`Day ${di + 1}`).addTo(mp.routeLayer);
    day.forEach((s, si) => {
      L.marker([s.lat, s.lon], { icon: L.divIcon({ className: 'stopNum', html: `<span style="background:${colors[di % colors.length]}">${si + 1}</span>`, iconSize: [24, 24], iconAnchor: [12, 12] }) })
        .bindTooltip(`Day ${di + 1}, stop ${si + 1}: ${s.name}`).addTo(mp.routeLayer);
    });
  });
  if (routeData.start) L.marker([routeData.start.lat, routeData.start.lon], { icon: L.divIcon({ className: 'stopNum', html: '<span style="background:#111827">▶</span>', iconSize: [24, 24], iconAnchor: [12, 12] }) }).bindTooltip(routeData.start.name).addTo(mp.routeLayer);
  mp.map.fitBounds(all, { padding: [30, 30], maxZoom: 16 });
  toast('Numbers show the visiting order; each day has its own colour.');
}

// Button in My leads.
(() => {
  const b = document.createElement('button');
  b.className = 'primary small';
  b.id = 'planBtn';
  b.textContent = '🚶 Plan visits';
  b.onclick = openPlanner;
  $('exportLeads').insertAdjacentElement('beforebegin', b);
})();

// ---------- 11. Your current location ----------
// "Near me" search, a live "you are here" dot on the maps, and nearest-to-me sorting.
let myPos = null;          // latest { lat, lon, acc }
let watchId = null;
const nearMeFor = {};      // place text -> exact coordinates, so search uses your real position

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Your browser can’t share its location.'));
    navigator.geolocation.getCurrentPosition(
      (p) => { myPos = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }; resolve(myPos); },
      (err) => reject(new Error(err.code === 1
        ? 'Location is blocked. Allow location for this site in your browser (🔒 icon in the address bar), then try again.'
        : 'Couldn’t get your location. Turn on GPS/location and try again.')),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  });
}

// Turn coordinates into "Area, City" so pitches can say {area}.
async function placeName(lat, lon) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&lat=${lat}&lon=${lon}`, { headers: { Accept: 'application/json' } });
    const a = (await r.json()).address || {};
    const area = a.suburb || a.neighbourhood || a.quarter || a.city_district || a.village || '';
    const city = a.city || a.town || a.county || a.state_district || '';
    return [area, city].filter(Boolean).join(', ') || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  } catch { return `${lat.toFixed(4)}, ${lon.toFixed(4)}`; }
}

// Search uses the exact GPS point instead of looking the name up again.
const baseGeocode = geocode;
geocode = async function (q) {
  const p = nearMeFor[q];
  return p ? { lat: p.lat, lon: p.lon, label: '📍 your location, ' + q } : baseGeocode(q);
};

async function nearMe(btn) {
  const old = btn.textContent;
  btn.disabled = true;
  btn.textContent = '📍 Locating…';
  try {
    const p = await getPosition();
    const name = await placeName(p.lat, p.lon);
    nearMeFor[name] = p;
    $('where').value = name;
    if (!$('what').value.trim()) { toast('Now pick a business type, e.g. “cafe”.'); $('what').focus(); }
    else await search();
    startWatching();
  } catch (e) {
    toast(e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = old;
  }
}

(() => {
  const where = $('where');
  const wrap = document.createElement('div');
  wrap.className = 'row';
  where.replaceWith(wrap);
  wrap.appendChild(where);
  const b = document.createElement('button');
  b.className = 'ghost nearMe';
  b.type = 'button';
  b.title = 'Search around where you are right now';
  b.textContent = '📍 Near me';
  b.onclick = () => nearMe(b);
  wrap.appendChild(b);
  // Typing a different place switches back to a normal search.
  where.addEventListener('input', () => { for (const k in nearMeFor) if (k !== where.value) delete nearMeFor[k]; });
})();

// Live position: keep updating while the page is open, once you've allowed it.
function startWatching() {
  if (watchId != null || !navigator.geolocation) return;
  watchId = navigator.geolocation.watchPosition((p) => {
    myPos = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy };
    updateMeOnMaps();
    if ($('lNear')?.classList.contains('on')) renderLeads();
  }, () => {}, { enableHighAccuracy: true, maximumAge: 15000 });
  store.set('locOn', true);
}

function updateMeOnMaps() {
  if (!myPos || !window.L) return;
  for (const m of Object.values(maps)) {
    if (!m.map) continue;
    if (!m.me) {
      m.meAcc = L.circle([myPos.lat, myPos.lon], { radius: myPos.acc || 30, color: '#2563eb', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(m.map);
      m.me = L.marker([myPos.lat, myPos.lon], { icon: L.divIcon({ className: 'meDot', html: '<span></span>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000 })
        .bindTooltip('You are here').addTo(m.map);
    } else {
      m.me.setLatLng([myPos.lat, myPos.lon]);
      m.meAcc.setLatLng([myPos.lat, myPos.lon]).setRadius(myPos.acc || 30);
    }
  }
}

// "Center on me" button on each map.
function addLocateControl(m) {
  if (m.locCtl || !m.map) return;
  const Ctl = L.Control.extend({
    onAdd() {
      const b = L.DomUtil.create('button', 'locBtn');
      b.title = 'Show my location';
      b.innerHTML = '📍';
      L.DomEvent.disableClickPropagation(b);
      b.onclick = async () => {
        try { await getPosition(); startWatching(); updateMeOnMaps(); m.map.setView([myPos.lat, myPos.lon], Math.max(m.map.getZoom(), 15)); }
        catch (e) { toast(e.message); }
      };
      return b;
    },
  });
  m.locCtl = new Ctl({ position: 'topleft' }).addTo(m.map);
}

// Hook into map drawing so every map gets the button and the dot.
const baseDrawMap = drawMap;
drawMap = async function (v, fit) {
  await baseDrawMap(v, fit);
  const m = maps[v];
  if (m && m.map) { addLocateControl(m); m.me = m.me && m.map.hasLayer(m.me) ? m.me : null; updateMeOnMaps(); }
};

// Distance from you, shown in popups and used for "Nearest to me" sorting.
const basePopup = popupHtml;
popupHtml = function (l) {
  const html = basePopup(l);
  if (!myPos || l.lat == null) return html;
  const d = haversine(myPos.lat, myPos.lon, l.lat, l.lon);
  return html.replace('<div class="popName">', `<div class="muted small">📍 ${km(d)} from you</div><div class="popName">`);
};

(() => {
  const b = document.createElement('button');
  b.className = 'ghost';
  b.id = 'lNear';
  b.type = 'button';
  b.textContent = '📍 Nearest to me';
  b.title = 'Sort saved leads by distance from where you are now';
  b.onclick = async () => {
    if (b.classList.contains('on')) { b.classList.remove('on'); sortBy = { key: 'score', dir: -1 }; renderLeads(); return; }
    try { if (!myPos) await getPosition(); startWatching(); b.classList.add('on'); renderLeads(); toast('Sorted by distance from you'); }
    catch (e) { toast(e.message); }
  };
  $('lDue').closest('label').insertAdjacentElement('afterend', b);
})();

const baseRenderLeads2 = renderLeads;
renderLeads = function () {
  if ($('lNear')?.classList.contains('on') && myPos) {
    for (const l of Object.values(leads)) l.distMe = l.lat != null ? Math.round(haversine(myPos.lat, myPos.lon, l.lat, l.lon)) : 1e9;
    sortBy = { key: 'distMe', dir: 1 };
  }
  baseRenderLeads2();
  // Show "x km away" under each lead's name while sorting by distance.
  if ($('lNear')?.classList.contains('on') && myPos) {
    document.querySelectorAll('#leadTable [data-status]').forEach((sel) => {
      const l = leads[sel.dataset.status];
      const nameCell = sel.closest('tr')?.children[1];
      if (l && nameCell && l.distMe < 1e9 && !nameCell.querySelector('.distMe')) nameCell.insertAdjacentHTML('afterbegin', `<div class="distMe">📍 ${km(l.distMe)} away</div>`);
    });
  }
};

// If you allowed location before, keep the live dot going (no new prompt).
if (store.get('locOn', false) && navigator.permissions) {
  navigator.permissions.query({ name: 'geolocation' }).then((s) => { if (s.state === 'granted') startWatching(); }).catch(() => {});
}

// ---------- 12. Closed businesses ----------
// Hidden closed listings are counted in the search message; you can also mark one closed yourself.
function markClosed(id) {
  const lead = leads[id] || results.find((r) => r.id === id);
  if (!lead || !confirm(`Mark “${lead.name}” as permanently closed? It will be hidden from searches and visit plans.`)) return;
  saveLead(lead);
  const l = leads[id];
  l.closed = true;
  l.status = 'Lost';
  l.notes = (l.notes ? l.notes + ' · ' : '') + `Closed (checked ${new Date().toLocaleDateString()})`;
  l.history.push({ at: Date.now(), what: 'Marked closed' });
  Object.assign(l, rescored(l));
  // Remember closed places for this site so future searches hide them too.
  const closedIds = store.get('closedIds', []);
  if (!closedIds.includes(id)) store.set('closedIds', [...closedIds, id]);
  persist();
  closeModal();
  $('view-leads').classList.contains('hidden') ? renderResults() : renderLeads();
  toast(`${lead.name} marked as closed and hidden`, 'ok');
}

// Hide businesses you marked closed from search results.
const baseFiltered = filteredResults;
filteredResults = function () {
  const closedIds = new Set(store.get('closedIds', []));
  return baseFiltered().filter((l) => !closedIds.has(l.id) && !leads[l.id]?.closed);
};

// Add "N closed hidden" to the search message.
const baseSearch2 = search;
search = async function () {
  await baseSearch2();
  const mine = results.filter((l) => new Set(store.get('closedIds', [])).has(l.id)).length;
  const total = closedHidden + mine;
  if (total && results.length) {
    $('status').insertAdjacentHTML('beforeend', `<div class="closedNote">🚫 Hid ${total} closed business${total > 1 ? 'es' : ''}${closedHidden ? ' (marked closed in the map data' + (mine ? ' or by you' : '') + ')' : ' (marked by you)'}.</div>`);
  }
  const doubtful = results.filter((l) => staleInfo(l) || l.tempClosed).length;
  if (doubtful) $('status').insertAdjacentHTML('beforeend', `<div class="closedNote">⚠️ ${doubtful} may be closed (temporarily closed, or not updated for ${STALE_YEARS}+ years). Check them on Maps before visiting.</div>`);
};
$('go').onclick = search;
