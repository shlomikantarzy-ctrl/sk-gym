// SK Gym service worker.
// - The page and manifest: network first, but after 3 s fall back to the saved copy (weak gym reception).
// - Images and icons: saved in advance at install, then served from the cache.
// Bump V whenever a file in IMGS changes, and keep IMGS in step with the img/ folder.
const V = 'sk-gym-v3';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png'];
const IMGS = ['img/ab_machine-1.webp','img/ab_machine-2.webp','img/ab_wheel-1.webp','img/ab_wheel-2.webp','img/back_ext-1.webp','img/back_ext-2.webp','img/bench-1.webp','img/bench-2.webp','img/cable_curl-1.webp','img/cable_curl-2.webp','img/cable_row-1.webp','img/cable_row-2.webp','img/calf_stand-1.webp','img/calf_stand-2.webp','img/captain-1.webp','img/captain-2.webp','img/chest_press_m-1.webp','img/chest_press_m-2.webp','img/cs_row-1.webp','img/cs_row-2.webp','img/db_rdl-1.webp','img/db_rdl-2.webp','img/face_pull-1.webp','img/face_pull-2.webp','img/flat_db-1.webp','img/flat_db-2.webp','img/h_calf-1.webp','img/h_calf-2.webp','img/h_hammer-1.webp','img/h_hammer-2.webp','img/h_knee-1.webp','img/h_knee-2.webp','img/h_lateral-1.webp','img/h_lateral-2.webp','img/h_oh-1.webp','img/h_oh-2.webp','img/h_pullup-1.webp','img/h_pullup-2.webp','img/h_pushup-1.webp','img/h_pushup-2.webp','img/h_pushup_m-1.webp','img/h_pushup_m-2.webp','img/h_rear-1.webp','img/h_rear-2.webp','img/hack-1.webp','img/hack-2.webp','img/hanging-1.webp','img/hanging-2.webp','img/incline_bar-1.webp','img/incline_bar-2.webp','img/incline_curl-1.webp','img/incline_curl-2.webp','img/incline_db-1.webp','img/incline_db-2.webp','img/incline_fly-1.webp','img/incline_fly-2.webp','img/lateral_cable-1.webp','img/lateral_cable-2.webp','img/leg_ext-1.webp','img/leg_ext-2.webp','img/leg_press-1.webp','img/leg_press-2.webp','img/leg_press_glute-1.webp','img/leg_press_glute-2.webp','img/lying_curl-1.webp','img/lying_curl-2.webp','img/neutral_pulldown-1.webp','img/neutral_pulldown-2.webp','img/oh_cable-1.webp','img/oh_cable-2.webp','img/preacher-1.webp','img/preacher-2.webp','img/pulldown-1.webp','img/pulldown-2.webp','img/pullup_w-1.webp','img/pullup_w-2.webp','img/pushdown-1.webp','img/pushdown-2.webp','img/rdl-1.webp','img/rdl-2.webp','img/reverse_pec-1.webp','img/reverse_pec-2.webp','img/sa_cable_row-1.webp','img/sa_cable_row-2.webp','img/seated_calf-1.webp','img/seated_calf-2.webp','img/seated_curl-1.webp','img/seated_curl-2.webp','img/shoulder_db-1.webp','img/shoulder_db-2.webp','img/shoulder_m-1.webp','img/shoulder_m-2.webp','img/shrug-1.webp','img/shrug-2.webp','img/smith_incline-1.webp','img/smith_incline-2.webp','img/squat-1.webp','img/squat-2.webp','img/tbar-1.webp','img/tbar-2.webp'];
const NET_TIMEOUT = 3000;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c =>
    // core must succeed, or this version does not install and the previous one keeps working
    c.addAll(CORE).then(() => Promise.all(IMGS.map(u =>
      c.add(u).catch(err => console.warn('precache skipped', u, err)))))));
});

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));

function save(req, res) {
  if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); }
  return res;
}
function cached(req) {
  return caches.match(req, {ignoreSearch: true}).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;

  if (/\.(webp|png)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => save(req, res))));
    return;
  }

  const net = fetch(req, {cache: 'no-cache'}).then(res => save(req, res));
  e.waitUntil(net.catch(err => console.warn('network failed', req.url, err)));
  e.respondWith(new Promise(resolve => {
    let done = false;
    const give = r => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => cached(req).then(give), NET_TIMEOUT);
    net.then(res => { clearTimeout(timer); give(res); },
      () => { clearTimeout(timer); cached(req).then(r => r ? give(r) : net.catch(() => give(Response.error()))); });
  }));
});
