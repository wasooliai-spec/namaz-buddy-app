// The film, the live prayer times and sky, and the "pick a buddy" invite.
(function () {
  var $ = function (id) { return document.getElementById(id); };

  // ---------- film ----------
  (function () {
    var film = $('film'), video = film.querySelector('video'), btn = $('pause');
    var tall = window.matchMedia('(max-aspect-ratio: 6/5)');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var paused = still; // paused by the visitor (or by their "less motion" setting)
    var done = false;
    var PAUSE = 'M7 5h4v14H7zM13 5h4v14h-4z', PLAY = 'M8 5v14l11-7z';

    function show() {
      btn.querySelector('path').setAttribute('d', paused ? PLAY : PAUSE);
      btn.setAttribute('aria-label', paused ? 'Play the video' : 'Pause the video');
    }
    function play() {
      var p = video.play();
      if (p) p.catch(function (e) { if (e.name === 'NotAllowedError') { paused = true; show(); } });
    }
    function load() {
      if (done) return;
      video.muted = true;
      video.src = tall.matches ? 'hook-tall.mp4' : 'hook-wide.mp4';
      if (!paused) play();
    }
    video.addEventListener('playing', function () { film.classList.add('ready'); });
    // The film plays once, then folds away and leaves its buttons in the section below.
    video.addEventListener('ended', function () {
      if (done) return;
      done = true;
      var cta = document.createElement('div');
      cta.className = 'cta';
      cta.appendChild(film.querySelector('.js-apk'));
      cta.appendChild($('hear'));
      $('now').querySelector('.lead').after(cta);
      // Trim what is already scrolled out of view, so the page doesn't jump.
      film.style.minHeight = '0';
      film.style.height = Math.max(0, film.offsetHeight - window.scrollY) + 'px';
      window.scrollTo({ top: 0, behavior: 'instant' });
      film.offsetHeight; // apply that height before animating from it
      film.style.height = '';
      film.classList.add('done');
      setTimeout(function () { film.remove(); }, 1000);
    });
    btn.addEventListener('click', function () { paused = !paused; if (paused) video.pause(); else play(); show(); });
    if (tall.addEventListener) tall.addEventListener('change', load);
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) { if (paused || done) return; if (es[es.length - 1].isIntersecting) play(); else video.pause(); }).observe(film);
    }
    load(); show();

    var hear = $('hear'), audio = null;
    function label() {
      var on = audio && !audio.paused;
      hear.setAttribute('aria-pressed', on ? 'true' : 'false');
      hear.querySelector('span').textContent = on ? 'Stop the azaan' : 'Hear the azaan';
    }
    hear.addEventListener('click', function () {
      if (!audio) {
        audio = new Audio('azaan-mishary.mp3');
        ['play', 'pause', 'ended', 'error'].forEach(function (e) { audio.addEventListener(e, label); });
      }
      if (audio.paused) { audio.currentTime = 0; audio.play().catch(label); } else audio.pause();
    });
  })();

  // ---------- pick a buddy ----------
  (function () {
    var here = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[)/.test(location.host);
    var link = here ? location.origin + location.pathname.replace(/[^/]*$/, '') : 'https://wasooliai-spec.github.io/namaz-buddy-app/';
    var input = $('b-name');
    function message() {
      var n = input.value.trim();
      return 'Assalamu alaikum' + (n ? ' ' + n : '') + '! Be my prayer buddy? I\'m using Namaz Buddy so we can remind each other to pray. Join me: ' + link;
    }
    function update() {
      var n = input.value.trim();
      $('pair').classList.toggle('on', !!n);
      $('b-shown').textContent = n || '?';
      $('b-msg').textContent = message();
      $('b-send').textContent = n ? 'Invite ' + n + ' on WhatsApp' : 'Invite on WhatsApp';
    }
    // The name goes into the link only when it's tapped.
    $('b-send').addEventListener('click', function () { this.href = 'https://wa.me/?text=' + encodeURIComponent(message()); });
    $('b-copy').addEventListener('click', function () {
      var b = this, done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy message'; }, 1800); };
      if (!navigator.clipboard) return done('Select the text above');
      navigator.clipboard.writeText(message()).then(function () { done('Copied'); }, function () { done('Select the text above'); });
    });
    input.addEventListener('input', update); update();
  })();

  // ---------- live prayer times ----------
  var A = window.adhan;
  if (!A || !window.Intl) return;

  // city, latitude, longitude, country, time zone. The first city of a time zone is the one a visitor there starts with.
  var CITIES = [
    ['Karachi', 24.86, 67.01, 'PK', 'Asia/Karachi'], ['Lahore', 31.55, 74.34, 'PK', 'Asia/Karachi'], ['Islamabad', 33.69, 73.06, 'PK', 'Asia/Karachi'],
    ['Rawalpindi', 33.6, 73.05, 'PK', 'Asia/Karachi'], ['Faisalabad', 31.42, 73.09, 'PK', 'Asia/Karachi'], ['Multan', 30.2, 71.47, 'PK', 'Asia/Karachi'],
    ['Peshawar', 34.01, 71.58, 'PK', 'Asia/Karachi'], ['Quetta', 30.18, 66.98, 'PK', 'Asia/Karachi'], ['Sialkot', 32.49, 74.53, 'PK', 'Asia/Karachi'], ['Hyderabad (Sindh)', 25.39, 68.36, 'PK', 'Asia/Karachi'],
    ['Delhi', 28.61, 77.21, 'IN', 'Asia/Kolkata'], ['Mumbai', 19.08, 72.88, 'IN', 'Asia/Kolkata'], ['Hyderabad (India)', 17.39, 78.49, 'IN', 'Asia/Kolkata'],
    ['Dhaka', 23.81, 90.41, 'BD', 'Asia/Dhaka'], ['Kabul', 34.56, 69.21, 'AF', 'Asia/Kabul'], ['Colombo', 6.93, 79.85, 'LK', 'Asia/Colombo'],
    ['Riyadh', 24.71, 46.68, 'SA', 'Asia/Riyadh'], ['Makkah', 21.42, 39.83, 'SA', 'Asia/Riyadh'], ['Madinah', 24.47, 39.61, 'SA', 'Asia/Riyadh'], ['Jeddah', 21.49, 39.19, 'SA', 'Asia/Riyadh'],
    ['Dubai', 25.2, 55.27, 'AE', 'Asia/Dubai'], ['Abu Dhabi', 24.45, 54.38, 'AE', 'Asia/Dubai'], ['Sharjah', 25.35, 55.42, 'AE', 'Asia/Dubai'],
    ['Doha', 25.29, 51.53, 'QA', 'Asia/Qatar'], ['Kuwait City', 29.38, 47.99, 'KW', 'Asia/Kuwait'], ['Manama', 26.23, 50.59, 'BH', 'Asia/Bahrain'], ['Muscat', 23.59, 58.41, 'OM', 'Asia/Muscat'],
    ['Baghdad', 33.31, 44.36, 'IQ', 'Asia/Baghdad'], ['Amman', 31.95, 35.93, 'JO', 'Asia/Amman'], ['Beirut', 33.89, 35.5, 'LB', 'Asia/Beirut'], ['Damascus', 33.51, 36.29, 'SY', 'Asia/Damascus'],
    ['Jerusalem', 31.78, 35.22, 'PS', 'Asia/Jerusalem'], ['Gaza', 31.5, 34.47, 'PS', 'Asia/Gaza'], ['Sanaa', 15.37, 44.19, 'YE', 'Asia/Aden'], ['Tashkent', 41.3, 69.24, 'UZ', 'Asia/Tashkent'], ['Almaty', 43.24, 76.89, 'KZ', 'Asia/Almaty'],
    ['Istanbul', 41.01, 28.98, 'TR', 'Europe/Istanbul'], ['Cairo', 30.04, 31.24, 'EG', 'Africa/Cairo'], ['Khartoum', 15.5, 32.56, 'SD', 'Africa/Khartoum'], ['Tripoli', 32.89, 13.19, 'LY', 'Africa/Tripoli'],
    ['Tunis', 36.81, 10.18, 'TN', 'Africa/Tunis'], ['Algiers', 36.75, 3.06, 'DZ', 'Africa/Algiers'], ['Casablanca', 33.57, -7.59, 'MA', 'Africa/Casablanca'], ['Lagos', 6.52, 3.38, 'NG', 'Africa/Lagos'],
    ['Nairobi', -1.29, 36.82, 'KE', 'Africa/Nairobi'], ['Johannesburg', -26.2, 28.05, 'ZA', 'Africa/Johannesburg'],
    ['Jakarta', -6.21, 106.85, 'ID', 'Asia/Jakarta'], ['Kuala Lumpur', 3.14, 101.69, 'MY', 'Asia/Kuala_Lumpur'], ['Singapore', 1.35, 103.82, 'SG', 'Asia/Singapore'], ['Brunei', 4.9, 114.94, 'BN', 'Asia/Brunei'],
    ['Bangkok', 13.76, 100.5, 'TH', 'Asia/Bangkok'], ['Manila', 14.6, 120.98, 'PH', 'Asia/Manila'], ['Hong Kong', 22.32, 114.17, 'HK', 'Asia/Hong_Kong'], ['Tokyo', 35.68, 139.69, 'JP', 'Asia/Tokyo'],
    ['Sydney', -33.87, 151.21, 'AU', 'Australia/Sydney'], ['Melbourne', -37.81, 144.96, 'AU', 'Australia/Melbourne'], ['Perth', -31.95, 115.86, 'AU', 'Australia/Perth'], ['Auckland', -36.85, 174.76, 'NZ', 'Pacific/Auckland'],
    ['London', 51.51, -0.13, 'GB', 'Europe/London'], ['Birmingham', 52.48, -1.9, 'GB', 'Europe/London'], ['Manchester', 53.48, -2.24, 'GB', 'Europe/London'], ['Dublin', 53.35, -6.26, 'IE', 'Europe/Dublin'],
    ['Paris', 48.86, 2.35, 'FR', 'Europe/Paris'], ['Berlin', 52.52, 13.41, 'DE', 'Europe/Berlin'], ['Amsterdam', 52.37, 4.9, 'NL', 'Europe/Amsterdam'], ['Brussels', 50.85, 4.35, 'BE', 'Europe/Brussels'],
    ['Madrid', 40.42, -3.7, 'ES', 'Europe/Madrid'], ['Rome', 41.9, 12.5, 'IT', 'Europe/Rome'], ['Vienna', 48.21, 16.37, 'AT', 'Europe/Vienna'], ['Zurich', 47.38, 8.54, 'CH', 'Europe/Zurich'],
    ['Copenhagen', 55.68, 12.57, 'DK', 'Europe/Copenhagen'], ['Stockholm', 59.33, 18.07, 'SE', 'Europe/Stockholm'], ['Oslo', 59.91, 10.75, 'NO', 'Europe/Oslo'], ['Sarajevo', 43.86, 18.41, 'BA', 'Europe/Sarajevo'], ['Moscow', 55.76, 37.62, 'RU', 'Europe/Moscow'],
    ['New York', 40.71, -74.01, 'US', 'America/New_York'], ['Washington, DC', 38.91, -77.04, 'US', 'America/New_York'], ['Detroit', 42.33, -83.05, 'US', 'America/Detroit'], ['Chicago', 41.88, -87.63, 'US', 'America/Chicago'], ['Houston', 29.76, -95.37, 'US', 'America/Chicago'], ['Dallas', 32.78, -96.8, 'US', 'America/Chicago'],
    ['Denver', 39.74, -104.99, 'US', 'America/Denver'], ['Phoenix', 33.45, -112.07, 'US', 'America/Phoenix'], ['Los Angeles', 34.05, -118.24, 'US', 'America/Los_Angeles'], ['Toronto', 43.65, -79.38, 'CA', 'America/Toronto'], ['Vancouver', 49.28, -123.12, 'CA', 'America/Vancouver'], ['Calgary', 51.05, -114.07, 'CA', 'America/Edmonton'],
    ['São Paulo', -23.55, -46.63, 'BR', 'America/Sao_Paulo']
  ].map(function (c) { return { name: c[0], lat: c[1], lng: c[2], cc: c[3], tz: c[4] }; });

  // The same defaults as the app (app/src/lib/prayer.ts).
  var METHOD = { AE: 'Dubai', OM: 'Dubai', BH: 'Dubai', SA: 'UmmAlQura', YE: 'UmmAlQura', PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi', US: 'NorthAmerica', CA: 'NorthAmerica', EG: 'Egyptian', SD: 'Egyptian', LY: 'Egyptian', TR: 'Turkey', QA: 'Qatar', KW: 'Kuwait', SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', BN: 'Singapore' };
  var HANAFI = ['PK', 'IN', 'BD', 'AF', 'TR'];
  var KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var EN = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
  var AR = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

  var myTz = ''; try { myTz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* old browser */ }
  var OLD = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Istanbul': 'Europe/Istanbul', 'Asia/Dacca': 'Asia/Dhaka' };
  myTz = OLD[myTz] || myTz;
  var mine = CITIES.filter(function (c) { return c.tz === myTz; })[0];
  var city = mine || CITIES.filter(function (c) { return c.name === 'Makkah'; })[0];
  try { var saved = localStorage.getItem('city'); city = CITIES.filter(function (c) { return c.name === saved; })[0] || city; } catch (e) { /* storage off */ }

  /** Today's date where the city is, as numbers. */
  function dayIn(tz, at) {
    var o = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'long' }).formatToParts(at)
      .forEach(function (p) { o[p.type] = p.value; });
    return o;
  }
  function timesFor(c, y, m, d) {
    var params = A.CalculationMethod[METHOD[c.cc] || 'MuslimWorldLeague']();
    params.madhab = HANAFI.indexOf(c.cc) >= 0 ? A.Madhab.Hanafi : A.Madhab.Shafi;
    return new A.PrayerTimes(new A.Coordinates(c.lat, c.lng), new Date(y, m, d, 12), params);
  }
  var clock = function (d, tz) { return d.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }); };

  var plan = null; // { key, list, next, prev, sky, until }
  function compute(now) {
    var o = dayIn(city.tz, now), y = +o.year, m = +o.month - 1, d = +o.day;
    var t = timesFor(city, y, m, d), yest = timesFor(city, y, m, d - 1), tom = timesFor(city, y, m, d + 1);
    var friday = o.weekday === 'Friday';
    var list = KEYS.map(function (k) { return { key: k, name: k === 'dhuhr' && friday ? "Jumu'ah" : EN[k], ar: k === 'dhuhr' && friday ? 'الجمعة' : AR[k], at: t[k] }; });
    if (list.some(function (p) { return isNaN(p.at); })) return null;
    var next = list.filter(function (p) { return p.at > now; })[0];
    var prev = list.filter(function (p) { return p.at <= now; }).pop();
    var prevAt = prev ? prev.at : yest.isha;
    if (!next) next = { key: 'fajr', name: 'Fajr', ar: AR.fajr, at: tom.fajr, tomorrow: true };
    var sky = !prev ? 'isha' : prev.key === 'fajr' ? (now < t.sunrise ? 'fajr' : 'morning') : prev.key;
    var until = sky === 'fajr' ? t.sunrise : next.at;
    return { list: list, next: next, prevAt: prevAt, sky: sky, until: until, weekday: o.weekday };
  }

  function hijri(now) {
    try {
      var o = {};
      new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: city.tz, day: 'numeric', month: 'long' }).formatToParts(now).forEach(function (p) { o[p.type] = p.value; });
      return o.day + ' ' + o.month;
    } catch (e) { return ''; }
  }

  function paint(now) {
    $('now').setAttribute('data-sky', plan.sky);
    $('l-name').textContent = plan.next.name; $('l-city').textContent = city.name; $('l-at').textContent = clock(plan.next.at, city.tz);
    $('p-city').textContent = city.name; $('p-name').textContent = plan.next.name; $('p-ar').textContent = plan.next.ar;
    var h = hijri(now); $('p-date').textContent = plan.weekday + (h ? ' · ' + h : '');
    var box = $('p-list'); box.textContent = '';
    plan.list.forEach(function (p) {
      var row = document.createElement('div'), a = document.createElement('span'), dot = document.createElement('span'), b = document.createElement('span');
      row.className = 's-row' + (p.at === plan.next.at ? ' next' : '');
      dot.className = 'tick' + (p.at <= now ? ' on' : ''); a.appendChild(dot); a.appendChild(document.createTextNode(p.name));
      b.className = 't'; b.textContent = clock(p.at, city.tz).replace(/ [AP]M$/, ''); row.appendChild(a); row.appendChild(b); box.appendChild(row);
    });
    $('live').hidden = false;
  }

  function tick() {
    var now = new Date();
    if (!plan || now >= plan.until) {
      plan = compute(now);
      if (!plan) { $('live').hidden = true; return; }
      paint(now);
    }
    var s = Math.max(0, Math.round((plan.next.at - now) / 1000));
    var txt = Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    $('l-count').textContent = txt; $('demo-count').textContent = txt;
    var k = Math.max(0, Math.min(1, (now - plan.prevAt) / (plan.next.at - plan.prevAt))), arc = $('p-arc');
    arc.setAttribute('stroke-dasharray', (k * 100).toFixed(2) + ' 200');
    // The point on the curve M8 50 Q100 -14 192 50, found along its length.
    var base = arc.getPointAtLength ? arc.getPointAtLength(arc.getTotalLength() * k) : null;
    if (base) { $('p-dot').setAttribute('cx', base.x); $('p-dot').setAttribute('cy', base.y); }
  }

  var pick = $('l-pick');
  CITIES.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (c) { pick.add(new Option(c.name, c.name)); });
  pick.value = city.name;
  pick.addEventListener('change', function () {
    city = CITIES.filter(function (c) { return c.name === pick.value; })[0];
    if (pick.options[0].value === '') pick.remove(0);
    try { localStorage.setItem('city', city.name); } catch (e) { /* storage off */ }
    $('l-note').textContent = 'The sky here follows the prayer times in ' + city.name + '.';
    plan = null; tick();
  });

  if (!navigator.geolocation || !myTz) $('l-gps').hidden = true;
  $('l-gps').addEventListener('click', function () {
    var b = this; b.disabled = true; b.textContent = 'Finding you…';
    navigator.geolocation.getCurrentPosition(function (pos) {
      city = { name: 'your area', lat: pos.coords.latitude, lng: pos.coords.longitude, cc: mine ? mine.cc : '', tz: myTz };
      if (pick.options[0].value !== '') pick.add(new Option('Your location', ''), 0);
      pick.value = ''; b.disabled = false; b.textContent = 'Use my location';
      $('l-note').textContent = 'Worked out in your browser. Your location isn\'t sent to us.';
      plan = null; tick();
    }, function () {
      b.disabled = false; b.textContent = 'Use my location';
      $('l-note').textContent = 'We couldn\'t get your location. Pick your city instead.';
    }, { timeout: 10000, maximumAge: 600000 });
  });

  var stars = ''; // a fixed scatter, so it looks the same on every visit
  for (var i = 1; i <= 90; i++) stars += '<circle cx="' + (i * 61.803 % 100).toFixed(2) + '%" cy="' + (i * i * 7.31 % 88).toFixed(2) + '%" r="' + (0.6 + i % 4 * 0.35).toFixed(2) + '" fill="#fff" opacity="' + (0.25 + i % 5 * 0.13).toFixed(2) + '"/>';
  document.querySelector('.stars').innerHTML = stars;

  tick();
  setInterval(tick, 1000);
})();
