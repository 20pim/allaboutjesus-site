/*
  allaboutjesus.info — the website's script.

  - the header and the menu on phones
  - builds the timeline from the small text files in the content folder
    (content/timeline.txt gives the order and chapters, content/events has
    one file per event)
  - the Welcome page's talks, chapters and numbers
  - the talk player, so talks play without leaving the site
  - the time machine (the hidden way to visit earlier versions of the site)

  No build step: the browser reads the text files directly.
*/
(function () {
  'use strict';

  var GOSPELS = [
    { key: 'matthew', book: 'Matthew', short: 'Matt' },
    { key: 'mark', book: 'Mark', short: 'Mark' },
    { key: 'luke', book: 'Luke', short: 'Luke' },
    { key: 'john', book: 'John', short: 'John' }
  ];
  var TYPE_NAMES = { parable: 'Parable', healing: 'Healing', miracle: 'Miracle', saying: 'Saying' };
  var TYPE_COLOURS = { parable: 'var(--parable)', healing: 'var(--healing)', miracle: 'var(--miracle)', saying: 'var(--saying)' };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 3H6v18h12V7zM14 3v4h4"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };

  // ---------- Small helpers ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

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

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function extLink(href, inner, attrs) {
    return '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"' + (attrs || '') + '>' + inner + '</a>';
  }

  function youTubeId(url) {
    var m = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(url || '');
    return m ? m[1] : '';
  }
  function thumb(id) {
    return id ? '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">' : '';
  }

  // "13:1-9 13:18-23", "Acts 1:16-20" or "1st Cor 15:5" -> links to Bible Gateway (NIV)
  function passages(value, gospel) {
    var links = [];
    var re = /((?:[1-3](?:st|nd|rd)?\s+)?[A-Za-z]+\s+)?(\d+:\d+(?:-\d+(?::\d+)?)?)/g;
    var m;
    while ((m = re.exec(value || ''))) {
      var book = gospel.book;
      var shown = m[2];
      if (m[1]) {
        book = m[1].trim().replace(/^([1-3])(st|nd|rd)\s+/, '$1 ').replace(/\bCor$/, 'Corinthians');
        shown = m[0].trim();
      }
      var url = 'https://www.biblegateway.com/passage/?search=' + encodeURIComponent(book + ' ' + m[2]) + '&version=NIV';
      links.push(extLink(url, esc(shown), ' title="' + esc(book + ' ' + m[2]) + '" aria-label="' + esc(book + ' ' + m[2]) + ' (opens Bible Gateway)"'));
    }
    if (!links.length && value) links.push(esc(value));
    return links;
  }

  function isSoon(notes) { return /^coming soon$/i.test(notes || ''); }

  // ---------- Reading the timeline (shared by the Welcome and Timeline pages) ----------
  // Returns [{ title, id, events: [...] }]. With withEvents=false only counts are read.
  function loadTimeline(withEvents) {
    return fetchText('content/timeline.txt').then(function (text) {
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
        list.push({ _name: line });
        if (withEvents) {
          jobs.push(fetchText('content/events/' + line + '.txt').then(parseFields).catch(function (e) {
            console.warn('Missing timeline file:', e.message);
            return { title: '(missing file: ' + line + '.txt)' };
          }).then(function (ev) { ev._name = line; list[slot] = ev; }));
        }
      });
      chapters.forEach(function (c, i) { c.id = 'chapter-' + slug(c.title); c.n = i + 1; });
      return Promise.all(jobs).then(function () { return chapters; });
    });
  }

  // ---------- Header and menu ----------
  function setUpHeader() {
    var header = $('.site-header');
    var btn = $('.menu-button');
    if (!header) return;
    var onScroll = function () { header.classList.toggle('solid', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    if (!btn) return;
    function setOpen(open) {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function () { setOpen(!document.body.classList.contains('menu-open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setOpen(false); btn.focus(); }
    });
    $$('.site-nav a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
  }

  // ---------- Gentle reveal on scroll ----------
  function setUpReveal() {
    var items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); obs.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { obs.observe(el); });
  }

  // ---------- Dialogs (talk player and time machine) ----------
  function openDialog(d) {
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }
  function closeDialog(d) {
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  }
  function setUpDialogs() {
    $$('dialog').forEach(function (d) {
      d.addEventListener('click', function (e) {
        if (e.target === d || e.target.closest('[data-close]')) {
          if (e.target.closest('a[data-close]')) e.preventDefault();
          closeDialog(d);
        }
      });
    });
  }

  // A YouTube video in the page. Uses youtube-nocookie.com, so no tracking until a talk is played.
  function embed(box, id, start) {
    box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0' + (start ? '&start=' + start : '') +
      '" title="Talk on YouTube" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    box.classList.add('playing');
  }
  function startTime(url) {
    var m = /[?&]t=(\d+)s?/.exec(url || '');
    return m ? m[1] : '';
  }

  function playTalk(url, title, meta) {
    var player = $('#player');
    var id = youTubeId(url);
    if (!player || !id) { window.open(url, '_blank', 'noopener'); return; }
    $('#player-title').textContent = title;
    $('#player-meta').textContent = meta || '';
    $('#player-yt').href = url;
    embed($('#player-video'), id, startTime(url));
    openDialog(player);
    if (!player._wired) {
      player._wired = true;
      player.addEventListener('close', function () { $('#player-video').innerHTML = ''; });
    }
  }

  // ---------- Timeline page ----------
  function eventRow(ev) {
    var type = (ev.type || 'event').toLowerCase();
    var title = ev.title || '';
    var refsText = [];
    var cells = GOSPELS.map(function (g) {
      var links = passages(ev[g.key], g);
      if (links.length) refsText.push(g.short + ' ' + ev[g.key]);
      return '<span class="g' + (links.length ? ' has' : '') + '">' +
        '<span class="lbl">' + g.short + '</span>' +
        (links.length ? links.join('<br>') : '<span class="none" aria-hidden="true">&middot;</span>') + '</span>';
    }).join('');

    var acts = '';
    if (ev.talk) {
      acts += '<a class="act act-listen" href="' + esc(ev.talk) + '" target="_blank" rel="noopener" data-play' +
        ' data-title="' + esc(ev['talk title'] || title) + '" data-meta="' + esc(title + (refsText.length ? ' · ' + refsText.join(' · ') : '')) + '"' +
        ' aria-label="Listen to the talk: ' + esc(ev['talk title'] || title) + '">' + ICON.play + 'Listen</a>';
    }
    if (isSoon(ev.notes)) {
      acts += '<span class="act act-soon" title="Notes coming soon" aria-label="Notes coming soon">' + ICON.clock + '<span class="w">Notes soon</span></span>';
    } else if (ev.notes) {
      acts += extLink(ev.notes, ICON.doc + 'Read', ' class="act act-read" aria-label="Read the notes for ' + esc(title) + ' (PDF)"');
    }
    if (ev.link) {
      acts += extLink(ev.link, ICON.link + 'Link', ' class="act act-link" title="' + esc(ev['link title'] || 'A related link') + '"' +
        ' aria-label="' + esc(ev['link title'] || 'Related link for ' + title) + '"');
    }

    return '<li class="h-row type-' + esc(type) + '" id="' + esc(ev._name) + '">' +
      '<h3 class="h-title"><a href="#' + esc(ev._name) + '">' + esc(title) + '</a>' +
      (TYPE_NAMES[type] ? '<span class="kind">' + TYPE_NAMES[type] + '</span>' : '') + '</h3>' +
      '<div class="refs-m">' + cells + '</div>' +
      '<div class="acts">' + acts + '</div></li>';
  }

  function buildTimeline() {
    var box = $('#timeline');
    if (!box) return;
    loadTimeline(true).then(function (chapters) {
      box.innerHTML = chapters.map(function (c) {
        var talks = c.events.filter(function (ev) { return ev.talk; }).length;
        return '<section class="chapter" id="' + c.id + '" aria-labelledby="' + c.id + '-h">' +
          '<div class="chapter-head"><span class="chapter-num" aria-hidden="true">' + pad(c.n) + '</span>' +
          '<h2 id="' + c.id + '-h">' + esc(c.title) + '</h2>' +
          '<span class="meta"><span data-count>' + c.events.length + '</span> events' + (talks ? ' &middot; ' + talks + (talks === 1 ? ' talk' : ' talks') : '') + '</span></div>' +
          '<ol class="harmony">' +
          '<li class="h-row h-head" aria-hidden="true"><span>Event</span><span>Matthew</span><span>Mark</span><span>Luke</span><span>John</span><span>Talk &amp; notes</span></li>' +
          c.events.map(eventRow).join('') + '</ol></section>';
      }).join('') + '<p class="empty-state" id="tl-none" hidden>Nothing matches that. Try another word, or show everything.</p>';

      $('#tl-chapters').innerHTML = chapters.map(function (c) {
        return '<li><a href="#' + c.id + '" data-chapter="' + c.id + '"><span class="n">' + pad(c.n) + '</span><span>' + esc(c.title) + '</span></a></li>';
      }).join('');

      box.addEventListener('click', function (e) {
        var a = e.target.closest('[data-play]');
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        playTalk(a.href, a.getAttribute('data-title'), a.getAttribute('data-meta'));
      });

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
    var section = $('#notes-list');
    if (!section) return;
    var ready = [];
    chapters.forEach(function (c) { c.events.forEach(function (ev) { if (ev.notes && !isSoon(ev.notes)) ready.push(ev); }); });
    if (!ready.length) return; // nothing to list until some notes are added
    $('ul', section).innerHTML = ready.map(function (ev) { return '<li>' + extLink(ev.notes, esc(ev.title)) + '</li>'; }).join('');
    section.hidden = false;
  }

  function setUpFilters(chapters) {
    var search = $('#tl-search');
    var chips = $$('.filters .chip');
    var talksOnly = $('#tl-talks');
    var count = $('#tl-count');
    var total = 0;
    var state = { type: '', words: [], talks: false };

    chapters.forEach(function (c) {
      c.events.forEach(function (ev) {
        total++;
        ev._el = document.getElementById(ev._name);
        ev._text = [ev.title, ev['talk title'], c.title,
          ev.matthew && 'matthew matt ' + ev.matthew, ev.mark && 'mark ' + ev.mark,
          ev.luke && 'luke ' + ev.luke, ev.john && 'john ' + ev.john].join(' ').toLowerCase();
      });
    });

    function apply() {
      var shown = 0;
      chapters.forEach(function (c) {
        var inChapter = 0;
        c.events.forEach(function (ev) {
          var ok = (!state.type || (ev.type || 'event').toLowerCase() === state.type) &&
            (!state.talks || !!ev.talk) &&
            state.words.every(function (w) { return ev._text.indexOf(w) >= 0; });
          if (ev._el) ev._el.hidden = !ok;
          if (ok) inChapter++;
        });
        var sec = document.getElementById(c.id);
        sec.hidden = !inChapter;
        $('[data-count]', sec).textContent = inChapter;
        var link = $('[data-chapter="' + c.id + '"]');
        if (link) link.classList.toggle('empty', !inChapter);
        shown += inChapter;
      });
      count.textContent = shown === total ? total + ' events in ' + chapters.length + ' chapters' : 'Showing ' + shown + ' of ' + total + ' events';
      $('#tl-none').hidden = shown > 0;
    }

    search.addEventListener('input', function () {
      state.words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      apply();
    });
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.type = chip.getAttribute('data-type');
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        apply();
      });
    });
    talksOnly.addEventListener('change', function () { state.talks = talksOnly.checked; apply(); });
    // Press "/" to jump to the search box
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); search.focus(); }
    });
    apply();
  }

  // Highlight the chapter being read in the chapter list
  function followChapters() {
    if (!('IntersectionObserver' in window)) return;
    var links = $$('#tl-chapters a');
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute('data-chapter') === en.target.id;
          a.classList.toggle('current', on);
          if (on && a.parentNode.parentNode.scrollWidth > a.parentNode.parentNode.clientWidth) {
            a.parentNode.parentNode.scrollTo({ left: a.offsetLeft - 20, behavior: reduceMotion ? 'auto' : 'smooth' });
          }
        });
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    $$('.chapter').forEach(function (s) { obs.observe(s); });
  }

  // ---------- Welcome page ----------
  function buildPicks() {
    var box = $('#picks');
    if (!box) return;
    var labels = [];
    box.getAttribute('data-labels').split('|').forEach(function (pair) {
      var p = pair.split('=');
      labels.push({ key: p[0], label: p[1] });
    });
    fetchText('content/home-picks.txt').then(function (text) {
      var f = parseFields(text);
      var picks = labels.filter(function (l) { return f[l.key]; }).map(function (l) {
        return { url: f[l.key], id: youTubeId(f[l.key]), label: l.label, title: f[l.key + ' title'] || 'Listen to the talk' };
      });
      if (!picks.length) return;
      var first = picks[0];
      var video = $('.video', box);
      var featured = document.createElement('button');
      featured.type = 'button';
      featured.className = 'video';
      featured.setAttribute('aria-label', 'Play: ' + first.title);
      featured.innerHTML = thumb(first.id) + '<span class="play">' + ICON.play + '</span>' +
        '<span class="video-caption"><small>' + esc(first.label) + '</small><span>' + esc(first.title) + '</span></span>';
      featured.addEventListener('click', function () {
        if (first.id) { embed(featured, first.id, startTime(first.url)); featured.removeAttribute('aria-label'); }
        else window.open(first.url, '_blank', 'noopener');
      }, { once: true });
      video.replaceWith(featured);

      $('.pick-list', box).innerHTML = picks.slice(1).map(function (p) {
        return '<li>' + extLink(p.url,
          '<span class="pick-thumb">' + thumb(p.id) + ICON.play + '</span>' +
          '<span><small>' + esc(p.label) + '</small><span class="t">' + esc(p.title) + '</span></span>',
          ' class="pick-row" data-play data-title="' + esc(p.title) + '" data-meta="' + esc(p.label) + '"') + '</li>';
      }).join('');
      // The smaller talks play in the big player
      $('.pick-list', box).addEventListener('click', function (e) {
        var a = e.target.closest('[data-play]');
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
        var id = youTubeId(a.href);
        if (!id) return;
        e.preventDefault();
        var big = $('.video', box);
        big.innerHTML = '';
        embed(big, id, startTime(a.href));
        big.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
    }).catch(function () { /* leave it empty */ });
  }

  function buildJourney() {
    var list = $('#journey');
    var stats = $('#stats');
    if (!list && !stats) return;
    // First the chapters (quick), then the events for the colours and talk counts.
    loadTimeline(false).then(function (chapters) {
      if (list) list.innerHTML = chapters.map(journeyItem).join('');
      setStat('events', chapters.reduce(function (n, c) { return n + c.events.length; }, 0));
      setStat('chapters', chapters.length);
      return loadTimeline(true);
    }).then(function (chapters) {
      if (list) list.innerHTML = chapters.map(journeyItem).join('');
      var talks = 0;
      chapters.forEach(function (c) { c.events.forEach(function (ev) { if (ev.talk) talks++; }); });
      setStat('talks', talks);
    }).catch(function () { /* keep the numbers written in the page */ });

    function setStat(name, value) {
      var el = stats && $('[data-stat="' + name + '"]', stats);
      if (el) el.textContent = value;
    }
  }

  function journeyItem(c) {
    var n = c.events.length;
    var talks = 0;
    var mix = {};
    c.events.forEach(function (ev) {
      if (ev.talk) talks++;
      var t = (ev.type || '').toLowerCase();
      if (TYPE_COLOURS[t]) mix[t] = (mix[t] || 0) + 1;
    });
    var bar = Object.keys(TYPE_COLOURS).filter(function (t) { return mix[t]; }).map(function (t) {
      return '<i style="width:' + (100 * mix[t] / n).toFixed(1) + '%;background:' + TYPE_COLOURS[t] + '"></i>';
    }).join('');
    return '<li><a href="timeline.html#' + c.id + '"><span class="num">' + pad(c.n) + '</span>' +
      '<h3>' + esc(c.title) + '</h3><span class="meta">' + n + ' events' + (talks ? ' &middot; ' + talks + ' talks' : '') + '</span>' +
      '<span class="mix" aria-hidden="true">' + bar + '</span></a></li>';
  }

  // ---------- The time machine (easter egg) ----------
  // Three ways in: click the year "2013" at the very bottom of any page,
  // type the word "classic", or visit any page with #time-machine on the end.
  function travel(href, where) {
    if (reduceMotion) { location.href = href; return; }
    var flash = document.createElement('div');
    flash.className = 'portal';
    flash.setAttribute('role', 'status');
    flash.innerHTML = '<span>Travelling to ' + esc(where) + '&hellip;</span>';
    document.body.appendChild(flash);
    setTimeout(function () { location.href = href; }, 1150);
  }

  function setUpTimeMachine() {
    var machine = $('#time-machine');
    if (!machine) return;
    function open() { openDialog(machine); }
    $$('[data-time-machine]').forEach(function (b) { b.addEventListener('click', open); });
    $$('[data-travel]', machine).forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        closeDialog(machine);
        travel(a.getAttribute('href'), a.getAttribute('data-travel'));
      });
    });
    var typed = '';
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return;
      if (!e.key || e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-7);
      if (typed === 'classic' && !machine.open) open();
    });
    if (location.hash === '#time-machine') open();
  }

  setUpHeader();
  setUpReveal();
  setUpDialogs();
  buildTimeline();
  buildPicks();
  buildJourney();
  setUpTimeMachine();
})();
