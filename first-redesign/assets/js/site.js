/*
  allaboutjesus.info - the new website's script.

  - opens and closes the menu on phones
  - builds the timeline from the small text files in the content folder
    (content/timeline.txt gives the order and chapters, content/events has one
    file per event)
  - builds the four "My pick from recent talks" cards (content/home-picks.txt)
  - the secret door to the classic site (see "Easter egg" at the bottom)

  No build step: the browser reads the text files directly.
*/
(function () {
  'use strict';

  // This copy of the first redesign lives in the first-redesign/ folder but
  // reads the same talk files as the current website.
  var ROOT = '../';
  function fromRoot(href) {
    return /^(https?:)?\/\//i.test(href || '') || !href ? href : ROOT + href;
  }

  var GOSPELS = [
    { key: 'matthew', book: 'Matthew', short: 'Matt' },
    { key: 'mark', book: 'Mark', short: 'Mark' },
    { key: 'luke', book: 'Luke', short: 'Luke' },
    { key: 'john', book: 'John', short: 'John' }
  ];
  var TYPE_NAMES = { parable: 'Parable', healing: 'Healing', miracle: 'Miracle', saying: 'Saying' };

  var ICONS = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 3H6v18h12V7zM14 3v4h4"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>'
  };

  // ---------- Small helpers ----------

  // Read "name: value" lines. Lines starting with # are comments.
  function parseFields(text) {
    var fields = {};
    text.split(/\r?\n/).forEach(function (line) {
      if (/^\s*#/.test(line)) return;
      var i = line.indexOf(':');
      if (i < 0) return;
      var name = line.slice(0, i).trim().toLowerCase();
      if (name) fields[name] = line.slice(i + 1).trim();
    });
    return fields;
  }

  function fetchText(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' (' + r.status + ')');
      return r.text();
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function extLink(href, inner, attrs) {
    return '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"' + (attrs || '') + '>' + inner + '</a>';
  }

  function youTubeId(url) {
    var m = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(url || '');
    return m ? m[1] : '';
  }

  // "13:1-9 13:18-23", "Acts 1:16-20" or "1st Cor 15:5" -> links to Bible Gateway (NIV)
  function scripture(value, gospel) {
    if (!value) return '';
    var links = [];
    var re = /((?:[1-3](?:st|nd|rd)?\s+)?[A-Za-z]+\s+)?(\d+:\d+(?:-\d+(?::\d+)?)?)/g;
    var m, label = gospel.short;
    while ((m = re.exec(value))) {
      var book = gospel.book;
      var shown = m[2];
      if (m[1]) {
        book = m[1].trim().replace(/^([1-3])(st|nd|rd)\s+/, '$1 ').replace(/\bCor$/, 'Corinthians');
        shown = m[0].trim();
      }
      var url = 'https://www.biblegateway.com/passage/?search=' + encodeURIComponent(book + ' ' + m[2]) + '&version=NIV';
      links.push(extLink(url, esc(shown), ' aria-label="' + esc(book + ' ' + m[2]) + ' (opens Bible Gateway)"'));
    }
    if (!links.length) links.push(esc(value));
    return '<span class="ref"><b>' + label + '</b>' + links.join(', ') + '</span>';
  }

  // ---------- Menu on phones ----------
  function setUpMenu() {
    var nav = document.querySelector('.site-nav');
    var btn = nav && nav.querySelector('.nav-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
  }

  // ---------- Timeline ----------
  function isSoon(notes) { return /^coming soon$/i.test(notes || ''); }

  function eventItem(ev) {
    var type = (ev.type || 'event').toLowerCase();
    var title = ev.title || '';
    var refs = GOSPELS.map(function (g) { return scripture(ev[g.key], g); }).join('');

    var acts = '';
    if (ev.talk) {
      acts += extLink(ev.talk, ICONS.play + 'Listen',
        ' class="act act-listen" title="' + esc(ev['talk title'] || 'Listen to the talk') + '"' +
        ' aria-label="Listen to the talk: ' + esc(ev['talk title'] || title) + ' (YouTube)"');
    }
    if (isSoon(ev.notes)) {
      acts += '<span class="act act-soon" title="The notes for this talk are being added">' + ICONS.doc + 'Notes soon</span>';
    } else if (ev.notes) {
      acts += extLink(fromRoot(ev.notes), ICONS.doc + 'Read',
        ' class="act act-read" aria-label="Read the notes for ' + esc(title) + ' (PDF)"');
    }
    if (ev.link) {
      acts += extLink(ev.link, ICONS.link + 'Link',
        ' class="act act-link" title="' + esc(ev['link title'] || 'A related link') + '"' +
        ' aria-label="' + esc(ev['link title'] || 'Related link for ' + title) + '"');
    }

    return '<li class="tl-item type-' + esc(type) + '" id="' + esc(ev._name) + '">' +
      '<span class="tl-dot" aria-hidden="true"></span>' +
      '<div><h3 class="tl-title"><a href="#' + esc(ev._name) + '">' + esc(title) + '</a>' +
      (TYPE_NAMES[type] ? '<span class="tag">' + TYPE_NAMES[type] + '</span>' : '') + '</h3>' +
      (refs ? '<div class="refs">' + refs + '</div>' : '') + '</div>' +
      (acts ? '<div class="tl-actions">' + acts + '</div>' : '') +
      '</li>';
  }

  function buildTimeline() {
    var box = document.getElementById('timeline');
    if (!box) return;

    fetchText(ROOT + 'content/timeline.txt').then(function (text) {
      // Lines: "## Chapter name", "event-file-name", "---" (classic site only) or "# comment"
      var chapters = [];
      var current = null;
      var jobs = [];
      text.split(/\r?\n/).forEach(function (raw) {
        var line = raw.trim();
        if (!line || line === '---') return;
        var ch = /^##\s*(.+)$/.exec(line);
        if (ch) { current = { title: ch[1].trim(), events: [] }; chapters.push(current); return; }
        if (line.charAt(0) === '#') return;
        if (!current) { current = { title: 'The life of Jesus', events: [] }; chapters.push(current); }
        var list = current.events;
        var slot = list.length;
        list.push(null);
        jobs.push(fetchText(ROOT + 'content/events/' + line + '.txt').then(parseFields).catch(function (e) {
          console.warn('Missing timeline file:', e.message);
          return { title: '(missing file: ' + line + '.txt)' };
        }).then(function (ev) { ev._name = line; list[slot] = ev; }));
      });
      return Promise.all(jobs).then(function () { return chapters; });
    }).then(function (chapters) {
      chapters.forEach(function (c) { c.id = 'chapter-' + slug(c.title); });
      box.innerHTML = chapters.map(function (c) {
        var talks = c.events.filter(function (ev) { return ev.talk; }).length;
        return '<section class="chapter" id="' + c.id + '" aria-labelledby="' + c.id + '-h">' +
          '<div class="chapter-head"><h2 id="' + c.id + '-h">' + esc(c.title) + '</h2>' +
          '<span class="meta">' + c.events.length + ' events' + (talks ? ' &middot; ' + talks + (talks === 1 ? ' talk' : ' talks') : '') + '</span></div>' +
          '<ol class="tl">' + c.events.map(eventItem).join('') + '</ol></section>';
      }).join('') + '<p class="empty-state" id="tl-none" hidden>No events match. Try another word, or show all events.</p>';

      document.getElementById('tl-chapters').innerHTML = chapters.map(function (c) {
        return '<li><a href="#' + c.id + '" data-chapter="' + c.id + '">' + esc(c.title) +
          ' <span class="n">' + c.events.length + '</span></a></li>';
      }).join('');

      buildNotesList(chapters);
      setUpFilters(chapters);
      followChapters();

      // Opened with a link to one event (e.g. timeline.html#jesus-walks-on-water)? Go there.
      if (location.hash) {
        var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) target.scrollIntoView();
      }
    }).catch(function (e) {
      box.innerHTML = '<p class="empty-state">Sorry, the timeline could not be loaded (' + esc(e.message) + ').</p>';
    });
  }

  function buildNotesList(chapters) {
    var section = document.getElementById('notes-list');
    if (!section) return;
    var ready = [];
    chapters.forEach(function (c) {
      c.events.forEach(function (ev) { if (ev.notes && !isSoon(ev.notes)) ready.push(ev); });
    });
    if (!ready.length) return; // nothing to list until some notes are added
    section.querySelector('ul').innerHTML = ready.map(function (ev) {
      return '<li>' + extLink(fromRoot(ev.notes), esc(ev.title)) + '</li>';
    }).join('');
    section.hidden = false;
  }

  function setUpFilters(chapters) {
    var search = document.getElementById('tl-search');
    var chips = document.querySelectorAll('#tl-filters .chip');
    var talksOnly = document.getElementById('tl-talks');
    var count = document.getElementById('tl-count');
    var total = 0;
    var state = { type: '', words: [], talks: false };

    // Remember each event's searchable text once
    chapters.forEach(function (c) {
      c.events.forEach(function (ev) {
        total++;
        ev._text = [ev.title, ev['talk title'], ev.matthew, ev.mark, ev.luke, ev.john].join(' ').toLowerCase();
      });
    });

    function apply() {
      var shown = 0;
      chapters.forEach(function (c) {
        var inChapter = 0;
        c.events.forEach(function (ev) {
          var el = document.getElementById(ev._name);
          var ok = (!state.type || (ev.type || 'event').toLowerCase() === state.type) &&
            (!state.talks || !!ev.talk) &&
            state.words.every(function (w) { return ev._text.indexOf(w) >= 0; });
          if (el) el.hidden = !ok;
          if (ok) inChapter++;
        });
        document.getElementById(c.id).hidden = !inChapter;
        var link = document.querySelector('[data-chapter="' + c.id + '"]');
        if (link) {
          link.classList.toggle('empty', !inChapter);
          link.querySelector('.n').textContent = inChapter;
        }
        shown += inChapter;
      });
      var filtered = shown !== total;
      count.textContent = filtered ? 'Showing ' + shown + ' of ' + total + ' events' : total + ' events in ' + chapters.length + ' chapters';
      document.getElementById('tl-none').hidden = shown > 0;
    }

    search.addEventListener('input', function () {
      state.words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      apply();
    });
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener('click', function () {
        state.type = chip.getAttribute('data-type');
        Array.prototype.forEach.call(chips, function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        apply();
      });
    });
    talksOnly.addEventListener('change', function () { state.talks = talksOnly.checked; apply(); });
    apply();
  }

  // Highlight the chapter being read in the chapter list
  function followChapters() {
    if (!('IntersectionObserver' in window)) return;
    var links = document.querySelectorAll('#tl-chapters a');
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Array.prototype.forEach.call(links, function (a) {
          a.classList.toggle('current', a.getAttribute('data-chapter') === en.target.id);
        });
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    Array.prototype.forEach.call(document.querySelectorAll('.chapter'), function (s) { obs.observe(s); });
  }

  // ---------- "My pick from recent talks" ----------
  function buildPicks() {
    var list = document.getElementById('picks');
    if (!list) return;
    var labels = {};
    list.getAttribute('data-labels').split('|').forEach(function (pair) {
      var p = pair.split('=');
      labels[p[0]] = p[1];
    });
    fetchText(ROOT + 'content/home-picks.txt').then(function (text) {
      var f = parseFields(text);
      list.innerHTML = Object.keys(labels).filter(function (k) { return f[k]; }).map(function (k) {
        var id = youTubeId(f[k]);
        var title = f[k + ' title'] || 'Listen to the talk';
        var thumb = id ? '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">' : '';
        return '<li>' + extLink(f[k],
          '<span class="pick-thumb">' + thumb + '<span class="pick-play">' + ICONS.play + '</span></span>' +
          '<span class="pick-body"><span class="pick-label">' + esc(labels[k]) + '</span>' +
          '<span class="pick-title">' + esc(title) + '</span>' +
          '<span class="pick-cta">Listen on YouTube</span></span>',
          ' class="pick"') + '</li>';
      }).join('');
    }).catch(function () { /* leave the list empty */ });
  }

  // ---------- Easter egg: a secret door to the classic site ----------
  // Two ways in: click the year "2013" at the very bottom of any page,
  // or type the word "classic" anywhere on the site.
  function openPortal(href) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { location.href = href; return; }
    var portal = document.createElement('div');
    portal.className = 'portal';
    portal.setAttribute('role', 'status');
    portal.innerHTML = '<p>Stepping back to 2013&hellip;<small>the original allaboutjesus.info</small></p>';
    document.body.appendChild(portal);
    setTimeout(function () { location.href = href; }, 1500);
  }

  function setUpEasterEgg() {
    var door = document.querySelector('[data-portal]');
    if (!door) return;
    var href = door.getAttribute('href');
    door.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // let "open in new tab" work normally
      e.preventDefault();
      openPortal(href);
    });
    var typed = '';
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (!e.key || e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-7);
      if (typed === 'classic') openPortal(href);
    });
  }

  setUpMenu();
  buildTimeline();
  buildPicks();
  setUpEasterEgg();
})();
