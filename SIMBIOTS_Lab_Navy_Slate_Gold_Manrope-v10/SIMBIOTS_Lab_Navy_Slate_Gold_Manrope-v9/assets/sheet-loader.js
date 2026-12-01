/* =========================================================================
   SIMBIOTS Lab – Google Sheet content loader
   -------------------------------------------------------------------------
   Reads the lab's content sheet and fills the pages with it.

   >>> ONLY THING TO EDIT: paste your Google Sheet ID between the quotes. <<<
   The ID is the long code in the sheet's address:
   https://docs.google.com/spreadsheets/d/ THIS-LONG-CODE /edit

   The sheet must be shared as "Anyone with the link – Viewer".
   If the ID is left as-is, or Google can't be reached, the pages simply keep
   the content already written in the HTML files.
   ========================================================================= */
const SHEET_ID = '1ng7tyX4OGF2mF7MsDvjKzrwHNttFhTUhpk7SRXBmcyY';

(function () {
  'use strict';

  const configured = SHEET_ID && !/^PASTE_/.test(SHEET_ID);
  const root = document.documentElement;
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  /* ---------- tiny helpers ---------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Only allow normal links/paths; blocks things like javascript: typed into a cell.
  const url = u => { u = String(u || '').trim(); return !u ? '' : (/^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/|[\w@%~-][\w@%~\-./]*(\?[^\s]*)?$)/i.test(u) && !/^\s*(javascript|data|vbscript):/i.test(u)) ? u : ''; };
  const val = (r, k) => (r[k] == null ? '' : String(r[k]).trim());
  const visible = r => !/^(no|n|false|0|hide)$/i.test(val(r, 'Show on Site?') || 'yes');
  const num = (v, d) => { const n = parseFloat(v); return isNaN(n) ? d : n; };
  const byOrder = (a, b) => num(val(a, 'Order'), 1e9) - num(val(b, 'Order'), 1e9) || a.__i - b.__i;
  const clean = rows => rows.map((r, i) => (r.__i = i, r));

  /* ---------- CSV parser (handles quotes, commas, line breaks inside cells) ---------- */
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  /* ---------- fetch one tab; reject if it isn't the tab we expected ---------- */
  function getTab(name, mustHave) {
    const u = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(SHEET_ID) +
      '/gviz/tq?tqx=out:csv&headers=1&sheet=' + encodeURIComponent(name);
    return fetch(u).then(r => { if (!r.ok) throw new Error(name + ': HTTP ' + r.status); return r.text(); }).then(t => {
      const rows = parseCSV(t); const head = (rows.shift() || []).map(h => h.trim());
      // Google quietly returns a different tab if the name is wrong, so check the columns.
      if (!mustHave.every(h => head.includes(h))) throw new Error('Tab "' + name + '" not found or its headers were changed');
      return clean(rows.filter(r => r.some(c => c.trim() !== '')).map(r => { const o = {}; head.forEach((h, i) => { if (h) o[h] = r[i] == null ? '' : r[i]; }); return o; }));
    });
  }
  const asMap = (rows, kcol, vcol) => { const m = {}; rows.forEach(r => { const k = val(r, kcol); if (k) m[k] = val(r, vcol); }); return m; };

  /* ---------- shared renderers ---------- */
  const img = (src, alt, extra) => '<img src="' + esc(url(src)) + '" alt="' + esc(alt || '') + '"' + (extra || '') + '>';
  const link = (href, cls, text, blank) => url(href) ? '<a class="' + cls + '" href="' + esc(url(href)) + '"' + (blank ? ' target="_blank" rel="noopener"' : '') + '>' + text + '</a>' : '';
  const cardGrid = (rows, fn) => rows.map(fn).join('');
  const fillTo = (arr, min) => { if (!arr.length) return arr; const out = arr.slice(); while (out.length < min) out.push.apply(out, arr); return out; };
  const hideNotes = () => $$('.dev-note').forEach(n => n.style.display = 'none');
  function put(sel, html) { const el = typeof sel === 'string' ? $(sel) : sel; if (el) el.innerHTML = html; return el; }

  /* ---------- SETTINGS: header, footer, contact details, titles ---------- */
  function applySettings(S) {
    const g = k => (S[k] || '').trim();
    const text = (sel, v) => { if (v) $$(sel).forEach(e => e.textContent = v); };
    const attr = (sel, a, v) => { if (v) $$(sel).forEach(e => e.setAttribute(a, v)); };
    const keepLabel = (el, v) => { if (!el || !v) return; const lab = $('.footer-contact-label', el); el.innerHTML = (lab ? lab.outerHTML : '') + esc(v); };

    // generic bindings written into the page as data-set / data-set-href / data-set-src
    $$('[data-set]').forEach(e => { const v = g(e.dataset.set); if (v) e.textContent = (e.dataset.prefix || '') + v + (e.dataset.suffix || ''); });
    $$('[data-set-href]').forEach(e => { const v = g(e.dataset.setHref); if (v) e.setAttribute('href', (e.dataset.prefix || '') + v); });
    $$('[data-set-src]').forEach(e => { const v = g(e.dataset.setSrc); if (v) e.setAttribute('src', v.replace(/\{lat\}/, g('Map Latitude')).replace(/\{lng\}/, g('Map Longitude'))); });
    const mapFrame = $('#locationMap');
    if (mapFrame && g('Map Latitude') && g('Map Longitude'))
      mapFrame.src = 'https://maps.google.com/maps?q=' + encodeURIComponent(g('Map Latitude')) + ',' + encodeURIComponent(g('Map Longitude')) + '&z=17&output=embed';

    // header
    if (g('Institution Logo URL')) attr('.institution-logo', 'src', url(g('Institution Logo URL')));
    if (g('Homepage Banner Image URL')) {
      const hero = $('.hero');
      if (hero) hero.style.setProperty('background', "linear-gradient(90deg, rgba(32, 35, 77, 0.96), rgba(32, 35, 77, 0.80), rgba(32, 35, 77, 0.42)), url('" + url(g('Homepage Banner Image URL')) + "') center/cover", 'important');
    }
    
    if (g('Lab Name')) attr('.lab-wordmark', 'alt', g('Lab Name') + (g('Lab Full Name') ? ' – ' + g('Lab Full Name') : ''));
    if (g('Department')) $$('.department-name').forEach(e => e.innerHTML = esc(g('Department').toUpperCase()).replace(' &amp; ', ' &amp;<br>'));
    if (g('Department Website')) attr('a[href="https://apm.iitm.ac.in/"]', 'href', url(g('Department Website')));
    if (g('Apply Now URL')) attr('a[href="https://research.iitm.ac.in/"]', 'href', url(g('Apply Now URL')));

    // footer
    text('.footer-about h3', g('Lab Name'));
    text('.footer-institution', g('Institution'));
    text('.footer-about p:not(.footer-institution)', g('Footer Description'));
    if (g('Department')) $$('.footer-department-link').forEach(e => e.textContent = g('Department') + ' ↗');
    const fc = $('.footer-contact');
    if (fc) {
      const ps = $$('p', fc);
      keepLabel(ps[0], g('Address (Footer)'));
      if (ps[1] && (g('Phone 1') || g('Phone 2'))) {
        const lab = $('.footer-contact-label', ps[1]);
        const tel = p => p ? '<a href="tel:' + esc(p.replace(/[^\d+]/g, '')) + '">' + esc(p) + '</a>' : '';
        ps[1].innerHTML = (lab ? lab.outerHTML : '') + [g('Phone 1'), g('Phone 2')].filter(Boolean).map(tel).join('<br>');
      }
      if (g('Contact Email')) $$('a[href^="mailto:"]', fc).forEach(a => { a.href = 'mailto:' + g('Contact Email'); a.textContent = g('Contact Email'); });
    }
    text('.copyright', g('Copyright Line'));

    // browser-tab title: "Page | Lab Name - IIT Madras"
    if (g('Lab Name')) document.title = document.title.replace('SIMBIOTS Lab', g('Lab Name'));
  }

  /* ---------- PROFESSOR ---------- */
  function applyProfessor(P) {
    const g = k => (P[k] || '').trim();
    if (g('Photo URL')) $$('.profile-img').forEach(e => e.src = url(g('Photo URL')));
    if (g('Name')) $$('.profile-caption h3').forEach(e => e.textContent = g('Name'));
    if (g('Designation')) $$('.profile-caption p').forEach(e => e.textContent = g('Designation'));
    if (g('Google Scholar URL')) { const scholar = $('#scholarProfileLink'); if (scholar) scholar.href = url(g('Google Scholar URL')) || scholar.href; }
    $$('[data-prof]').forEach(e => { const v = g(e.dataset.prof); if (v) e.textContent = v; });
  }

  /* ---------- TIMELINE ---------- */
  const tlItem = (r) => '<div class="plain-profile-item"><p><strong>' + esc([val(r, 'Year / Period'), val(r, 'Title')].filter(Boolean).join(' — ')) + '</strong>' + (val(r, 'Institution') ? '<br>' + esc(val(r, 'Institution')) : '') + '</p></div>';
  function renderTimeline(rows) {
    if ((location.pathname.split('/').pop() || '').toLowerCase() === 'about.html') return;
    rows = rows.filter(r => visible(r) && val(r, 'Title')).sort(byOrder);
    const sec = s => rows.filter(r => val(r, 'Section').toLowerCase() === s);
    put('#timelineEducation', sec('education').map(r => tlItem(r)).join(''));
    put('#timelineExperience', sec('experience').map(r => tlItem(r)).join(''));
    put('#timelineHome', rows.filter(r => /^y/i.test(val(r, 'Show on Homepage?')))
      .sort((a, b) => (val(a, 'Section') === val(b, 'Section') ? 0 : val(a, 'Section') === 'Education' ? -1 : 1) || byOrder(a, b))
      .map(r => tlItem(r, true)).join(''));
  }

  /* ---------- HOMEPAGE: highlights + lab slideshow (both loop via CSS) ---------- */
  function renderHighlights(rows) {
    rows = rows.filter(r => visible(r) && val(r, 'Title')).sort(byOrder);
    const track = $('#highlightTrack'); if (!track) return;
    const card = (r, hidden) => '<a class="highlight-card"' + (hidden ? ' tabindex="-1"' : '') + ' href="' + esc(url(val(r, 'Link To')) || '#') + '">' + img(val(r, 'Image URL'), '') +
      '<div class="highlight-content"><span class="highlight-tag">' + esc(val(r, 'Tag')) + '</span><h3>' + esc(val(r, 'Title')) + '</h3><p>' + esc(val(r, 'Subtitle')) + '</p></div></a>';
    const items = fillTo(rows, 8);
    track.innerHTML = '<div class="carousel-group" data-carousel-group>' + items.map(r => card(r)).join('') + '</div><div class="carousel-group" aria-hidden="true">' + items.map(r => card(r, true)).join('') + '</div>';
  }
  function renderSlideshow(rows) {
    rows = rows.filter(r => visible(r) && val(r, 'Image URL')).sort(byOrder);
    const track = $('.lab-marquee-track'); if (!track) return;
    const slide = r => '<figure class="lab-slide">' + img(val(r, 'Image URL'), val(r, 'Short Description of Photo'), ' loading="eager"') + '</figure>';
    const items = fillTo(rows, 8);
    track.innerHTML = '<div class="carousel-group" data-carousel-group>' + items.map(slide).join('') + '</div><div class="carousel-group" aria-hidden="true">' + items.map(slide).join('') + '</div>';
  }

  /* ---------- PAGE LISTS ---------- */
  function renderResearch(rows) {
    put('#researchGrid', cardGrid(rows.filter(r => visible(r) && val(r, 'Title')).sort(byOrder), r => {
      const href = url(val(r, '"Learn more" Link (optional)') || val(r, 'Link') || val(r, 'URL'));
      const openAttr = href && /^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
      const imageHtml = href
        ? '<a class="card-image-link" href="' + esc(href) + '"' + openAttr + '>' + img(val(r, 'Image URL'), val(r, 'Title')) + '</a>'
        : '<div class="card-image-link">' + img(val(r, 'Image URL'), val(r, 'Title')) + '</div>';
      const titleHtml = href
        ? '<h3><a class="editorial-title-link" href="' + esc(href) + '"' + openAttr + '>' + esc(val(r, 'Title')) + ' ↗</a></h3>'
        : '<h3>' + esc(val(r, 'Title')) + '</h3>';
      return '<article class="card editorial-feature-card">' + imageHtml +
        '<div class="card-body">' + titleHtml + '<p>' + esc(val(r, 'Description')) + '</p></div></article>';
    }));
  }
  function renderPeople(rows) {
    rows = rows.filter(r => visible(r) && val(r, 'Name')).sort(byOrder);
    const isCollaborator = r => /collaborat/i.test(val(r, 'Status'));
    const isAlum = r => /alum/i.test(val(r, 'Status'));
    const teamRows = rows.filter(r => !isAlum(r) && !isCollaborator(r));

    const isPhd = r => /ph\.?\s*d/i.test(val(r, 'Role / Position') + ' ' + val(r, 'Status'));
    const isMs = r => !isPhd(r) && /(^|)(m\.?\s*s\.?|master)/i.test(val(r, 'Role / Position') + ' ' + val(r, 'Status'));

    const phdRows = teamRows.filter(isPhd);
    const msRows = teamRows.filter(isMs);


    const personCard = r => {
      const profileUrl = url(val(r, 'profile_link') || val(r, 'Website URL') || val(r, 'Profile URL'));
      const scholarUrl = url(val(r, 'scholar_link') || val(r, 'Google Scholar URL'));
      const actionLinks = [
        profileUrl ? '<a class="profile-pill-btn" href="' + esc(profileUrl) + '" target="_blank" rel="noopener noreferrer">View Profile</a>' : '',
        scholarUrl ? '<a class="profile-pill-btn secondary" href="' + esc(scholarUrl) + '" target="_blank" rel="noopener noreferrer">Google Scholar ↗</a>' : ''
      ].filter(Boolean).join('');

      return '<article class="card person-card">' +
        img(val(r, 'Photo URL'), val(r, 'Name')) +
        '<div class="card-body">' +
          '<h3>' + esc(val(r, 'Name')) + '</h3>' +
          '<p>' + esc(val(r, 'Role / Position')) + '</p>' +
          (actionLinks ? '<div class="profile-action-row">' + actionLinks + '</div>' : '') +
        '</div>' +
      '</article>';
    };

    const phdSub = $('#phdSubgroup');
    const msSub = $('#msSubgroup');


    if ($('#phdGrid')) {
      put('#phdGrid', cardGrid(phdRows, personCard));
      if (phdSub) phdSub.style.display = phdRows.length ? '' : 'none';
    }
    if ($('#msGrid')) {
      put('#msGrid', cardGrid(msRows, personCard));
      if (msSub) msSub.style.display = msRows.length ? '' : 'none';
    }


    // Alumni-only extended details. Team and Collaborator cards above/below
    // intentionally do not read or display any of these six fields.
    put('#alumniGrid', cardGrid(rows.filter(isAlum), r => {
      const thesis = val(r, 'thesis_title');
      const coordinates = val(r, 'current_coordinates');
      const coGuide = val(r, 'co_guide');
      const profileUrl = url(val(r, 'profile_link'));
      const workplaceLogo = url(val(r, 'workplace_logo'));
      const scholarUrl = url(val(r, 'scholar_link'));
      const roleYear = [val(r, 'Role / Position'), val(r, 'Alumni Year (alumni only)')]
        .filter(Boolean).join(' · ');
      const links = [
        profileUrl ? '<a class="profile-pill-btn" href="' + esc(profileUrl) + '" target="_blank" rel="noopener noreferrer">View Profile</a>' : '',
        scholarUrl ? '<a class="profile-pill-btn secondary" href="' + esc(scholarUrl) + '" target="_blank" rel="noopener noreferrer">Google Scholar ↗</a>' : ''
      ].filter(Boolean).join('');

      return '<article class="alumni-card">' +
        img(val(r, 'Photo URL'), val(r, 'Name'), ' class="alumni-photo" loading="lazy"') +
        '<div class="alumni-details">' +
          '<h3>' + esc(val(r, 'Name')) + '</h3>' +
          (roleYear ? '<p class="alumni-role">' + esc(roleYear) + '</p>' : '') +
          (thesis ? '<p class="alumni-meta"><strong>Thesis title:</strong> ' + esc(thesis) + '</p>' : '') +
          (coGuide ? '<p class="alumni-meta"><strong>Co-guide:</strong> ' + esc(coGuide) + '</p>' : '') +
          (coordinates ? '<p class="alumni-meta"><strong>Current position:</strong> ' + esc(coordinates) + '</p>' : '') +
          (workplaceLogo ? '<img class="alumni-workplace-logo" src="' + esc(workplaceLogo) + '" alt="' + esc(val(r, 'Name')) + ' workplace logo" loading="lazy">' : '') +
          (links ? '<div class="profile-action-row">' + links + '</div>' : '') +
        '</div>' +
      '</article>';
    }));
    put('#collaboratorsGrid', cardGrid(rows.filter(isCollaborator), r => {
      const website = url(val(r, 'Website URL'));
      const card = '<article class="alumni-card">' + img(val(r, 'Photo URL'), val(r, 'Name')) + '<div><h3>' + esc(val(r, 'Name')) + '</h3><p>' + esc(val(r, 'Role / Position')) + '</p>' + '' + '</div></article>';
      return website ? '<a href="' + esc(website) + '" target="_blank" rel="noopener" aria-label="Visit ' + esc(val(r, 'Name')) + ' website">' + card + '</a>' : card;
    }));
  }
  function renderPublications(rows) {
    const box = $('#publicationContainer'); if (!box) return;
    rows = rows.filter(r => visible(r) && val(r, 'Title')).sort((a, b) => num(val(b, 'Year'), 0) - num(val(a, 'Year'), 0) || a.__i - b.__i);
    const years = []; rows.forEach(r => { const y = val(r, 'Year') || 'Other'; if (!years.includes(y)) years.push(y); });
    box.innerHTML = years.map(y => '<div class="publication-year open" data-year="' + esc(y) + '"><button class="year-toggle"><span>' + esc(y) + '</span><span>▼</span></button><div class="publication-list">' +
      rows.filter(r => (val(r, 'Year') || 'Other') === y).map(r =>
        '<article class="publication-item">' + (url(val(r, 'Image URL')) ? img(val(r, 'Image URL'), val(r, 'Title'), ' class="publication-thumb" loading="lazy"') : '') + '<div class="publication-copy"><h4>' + (url(val(r, 'Link to Paper')) ? '<a class="publication-title-link" href="' + esc(url(val(r, 'Link to Paper'))) + '" target="_blank" rel="noopener">' + esc(val(r, 'Title')) + '</a>' : esc(val(r, 'Title'))) + '</h4><p>' + esc([val(r, 'Authors'), val(r, 'Journal / Conference'), val(r, 'Year')].filter(Boolean).join(' · ')) + '</p></div></article>').join('') + '</div></div>').join('');
    const sel = $('#publicationYearFilter');
    if (sel) { const cur = sel.value; sel.innerHTML = '<option value="all">All Years</option>' + years.map(y => '<option>' + esc(y) + '</option>').join(''); if (years.includes(cur)) sel.value = cur; }
  }
  function renderGallery(rows) {
    rows = rows.filter(r => visible(r) && val(r, 'Image URL')).sort(byOrder);
    const groups = new Map();
    rows.forEach(r => {
      const occasion = val(r, 'Occasion') || val(r, 'Title (optional)') || 'Laboratory Moments';
      if (!groups.has(occasion)) groups.set(occasion, []);
      groups.get(occasion).push(r);
    });
    put('#galleryGrid', Array.from(groups.entries()).map(([occasion, items]) => {
      const isOdd = items.length % 2 === 1;
      return '<section class="gallery-occasion"><h2>' + esc(occasion) + '</h2><div class="gallery-photo-row' + (isOdd ? ' has-odd-last' : '') + '">' +
        items.map((r, idx) => {
          const cap = val(r, 'Caption (optional)') || val(r, 'Description');
          const singleClass = (isOdd && idx === items.length - 1) ? ' gallery-photo-centered' : '';
          return '<figure class="gallery-photo' + singleClass + '">' +
            img(val(r, 'Image URL'), cap || occasion) +
            (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') +
          '</figure>';
        }).join('') +
      '</div></section>';
    }).join(''));
  }
  function renderNews(rows) {
    put('#newsGrid', cardGrid(rows.filter(r => visible(r) && val(r, 'Headline')).sort(byOrder), r => {
      const href = url(val(r, '"Learn more" Link (optional)') || val(r, 'Link') || val(r, 'URL'));
      const openAttr = href && /^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
      const imageHtml = href
        ? '<a class="card-image-link" href="' + esc(href) + '"' + openAttr + '>' + img(val(r, 'Image URL'), val(r, 'Headline')) + '</a>'
        : '<div class="card-image-link">' + img(val(r, 'Image URL'), val(r, 'Headline')) + '</div>';
      const titleHtml = href
        ? '<h3><a class="editorial-title-link" href="' + esc(href) + '"' + openAttr + '>' + esc(val(r, 'Headline')) + ' ↗</a></h3>'
        : '<h3>' + esc(val(r, 'Headline')) + '</h3>';
      return '<article class="card editorial-feature-card">' + imageHtml +
        '<div class="card-body">' +
          (val(r, 'Date (optional)') ? '<span class="event-type">' + esc(val(r, 'Date (optional)')) + '</span>' : '') +
          titleHtml +
          '<p>' + esc(val(r, 'Short Summary')) + '</p>' +
        '</div></article>';
    }));
  }
  function renderCourses(rows) {
    put('#coursesPanel', '<div class="plain-courses-list">' + rows.filter(r => visible(r) && val(r, 'Course Title')).sort(byOrder).map(r =>
      '<p><strong>' + esc(val(r, 'Course Title')) + '</strong>' + (val(r, 'Label (e.g. NPTEL)') ? '<br>' + esc(val(r, 'Label (e.g. NPTEL)')) : '') + (val(r, 'Description') ? '<br>' + esc(val(r, 'Description')) : '') + '</p>').join('') + '</div>');
  }
  function renderEvents(rows) {
    const grid = $('[data-event-category]'); if (!grid) return;
    const cat = grid.dataset.eventCategory.toLowerCase();
    put(grid, cardGrid(rows.filter(r => visible(r) && val(r, 'Event Title') && val(r, 'Category').toLowerCase() === cat)
      .sort((a, b) => num(val(b, 'Year'), 0) - num(val(a, 'Year'), 0) || a.__i - b.__i), r =>
      '<article class="card event-card">' + img(val(r, 'Image URL'), val(r, 'Event Title')) + '<div class="card-body"><span class="event-year">' + esc(val(r, 'Year')) + '</span><h3>' + esc(val(r, 'Event Title')) + '</h3><p>' + esc(val(r, 'Description (venue, date, details)')) + '</p></div></article>'));
  }
  function renderEnquiry(rows) {
    const sel = $('#enquiryType'); if (!sel) return;
    sel.innerHTML = '<option value="">Enquiry Type</option>' + rows.filter(r => visible(r) && val(r, 'Enquiry Type')).map(r => '<option>' + esc(val(r, 'Enquiry Type')) + '</option>').join('');
  }

  /* ---------- which tabs each page needs ---------- */
  const SET = ['Setting (don\'t edit)', 'Value (edit this)'], PROF = ['Field (don\'t edit)', 'Value (edit this)'];
  const jobs = [
    { tab: 'Site Settings', need: SET, always: true, run: rows => applySettings(asMap(rows, SET[0], SET[1])) },
    { tab: 'Professor', need: PROF, pages: ['index.html', 'about.html'], run: rows => applyProfessor(asMap(rows, PROF[0], PROF[1])) },
    { tab: 'Timeline', need: ['Section', 'Title'], pages: ['index.html', 'about.html'], run: renderTimeline },
    { tab: 'Homepage Highlights', need: ['Tag', 'Title'], pages: ['index.html'], run: renderHighlights },
    { tab: 'Lab Slideshow', need: ['Image URL', 'Short Description of Photo'], pages: ['index.html'], run: renderSlideshow },
    { tab: 'Research Areas', need: ['Title', 'Description'], pages: ['research.html'], run: renderResearch },
    { tab: 'People', need: ['Name', 'Status'], pages: ['people.html'], run: renderPeople },
    { tab: 'Publications', need: ['Year', 'Title'], pages: ['publications.html'], run: renderPublications },
    { tab: 'Gallery', need: ['Image URL', 'Caption (optional)'], pages: ['gallery.html'], run: renderGallery },
    { tab: 'News', need: ['Headline', 'Short Summary'], pages: ['news.html'], run: renderNews },
    { tab: 'Courses', need: ['Course Title'], pages: ['courses.html'], run: renderCourses },
    { tab: 'Events', need: ['Category', 'Event Title'], pages: ['conferences.html', 'workshops.html', 'invited-talks.html'], run: renderEvents },
    { tab: 'Contact Form Options', need: ['Enquiry Type'], pages: ['contact.html', 'apply.html'], run: renderEnquiry },
  ];

  /* ---------- go ---------- */
  function finish() { root.classList.remove('sheet-pending'); }
  if (!configured) { window.SITE_READY = Promise.resolve(false); return; }

  root.classList.add('sheet-pending');
  const timer = setTimeout(finish, 4000);               // never keep the page hidden for long
  window.SITE_READY = Promise.all(jobs.filter(j => j.always || j.pages.includes(page)).map(j =>
    getTab(j.tab, j.need).then(rows => { j.run(rows); return true; }).catch(err => { console.warn('[sheet] kept page content for "' + j.tab + '":', err.message); return false; })
  )).then(results => { if (results.some(Boolean)) hideNotes(); return true; }).then(() => { clearTimeout(timer); finish(); return true; });
})();
