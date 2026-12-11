/*
  allaboutjesus.info - builds the timeline and the "My Pick" buttons
  from the small text files in the content folder. No build step:
  the browser reads the files directly.
*/
(function () {
  'use strict';

  // The classic copy lives in the classic/ folder but reads the same talk
  // files as the new website, so new talks show up in both.
  var ROOT = '../';
  function fromRoot(href) {
    return /^(https?:)?\/\//i.test(href) ? href : ROOT + href;
  }

  var IMG = 'assets/images/';
  var GOSPELS = [
    { key: 'matthew', book: 'Matthew' },
    { key: 'mark', book: 'Mark' },
    { key: 'luke', book: 'Luke' },
    { key: 'john', book: 'John' }
  ];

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
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function extLink(href, inner, title) {
    return '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"' +
      (title ? ' title="' + esc(title) + '"' : '') + '>' + inner + '</a>';
  }

  // "13:1-9 13:18-23", "Acts 1:16-20" or "1st Cor 15:5" -> links to Bible Gateway (NIV)
  function scriptureLinks(value, defaultBook) {
    if (!value) return '&nbsp;';
    var out = [];
    var re = /((?:[1-3](?:st|nd|rd)?\s+)?[A-Za-z]+\s+)?(\d+:\d+(?:-\d+(?::\d+)?)?|\d+:\d+)/g;
    var m;
    while ((m = re.exec(value))) {
      var shown = m[0].trim();
      var book = defaultBook;
      if (m[1]) {
        book = m[1].trim()
          .replace(/^([1-3])(st|nd|rd)\s+/, '$1 ')
          .replace(/\bCor$/, 'Corinthians');
      }
      var url = 'https://www.biblegateway.com/passage/?search=' +
        encodeURIComponent(book + ' ' + m[2]) + '&version=NIV';
      out.push(extLink(url, esc(shown), book + ' ' + m[2]));
    }
    return out.length ? out.join(' ') : esc(value);
  }

  function button(href, image, alt, title) {
    return extLink(href, '<img src="' + IMG + image + '" alt="' + esc(alt) + '" width="75" height="40">', title);
  }

  function headingsRow() {
    var imgs = ['event', 'vertsep', 'matthew', 'vertsep', 'mark', 'vertsep', 'luke', 'vertsep',
      'john', 'vertsep', 'talk', 'vertsep', 'notes', 'vertsep', 'links'];
    return '<tr class="headings">' + imgs.map(function (n) {
      return '<td><img src="' + IMG + 'timeline/' + n + '.jpg" alt="' + (n === 'vertsep' ? '' : n) + '"></td>';
    }).join('') + '</tr>';
  }

  function eventRow(ev) {
    var type = (ev.type || 'event').toLowerCase();
    var cells = [];
    cells.push('<td class="coloured">' + esc(ev.title || '') + '</td>');
    GOSPELS.forEach(function (g) {
      cells.push('<td class="coloured"></td>');
      cells.push('<td class="coloured refs">' + scriptureLinks(ev[g.key], g.book) + '</td>');
    });
    cells.push('<td class="coloured"></td>');

    // Listen (the YouTube talk)
    cells.push('<td class="button">' + (ev.talk ?
      button(ev.talk, 'timeline/listen_timeline.jpg', 'Listen', ev['talk title'] || 'Listen to the talk') : '&nbsp;') + '</td>');
    cells.push('<td></td>');

    // Read (the sermon notes)
    var notes = ev.notes || '';
    var notesCell = '&nbsp;';
    if (/^coming soon$/i.test(notes)) {
      notesCell = '<span title="Sermon notes coming soon"><img src="' + IMG +
        'timeline/read_timeline.jpg" alt="Read (coming soon)" width="75" height="40"><em>coming soon</em></span>';
    } else if (notes) {
      notesCell = button(fromRoot(notes), 'timeline/read_timeline.jpg', 'Read', 'Sermon notes (PDF)');
    }
    cells.push('<td class="button' + (/^coming soon$/i.test(notes) ? ' pending' : '') + '">' + notesCell + '</td>');
    cells.push('<td></td>');

    // Links (extra video or page)
    cells.push('<td class="button">' + (ev.link ?
      button(ev.link, 'timeline/links_timeline.jpg', 'Links', ev['link title'] || 'Related link') : '&nbsp;') + '</td>');

    return '<tr class="type-' + esc(type) + '">' + cells.join('') + '</tr>';
  }

  function notesList(events) {
    var withNotes = events.filter(function (ev) { return ev && ev.notes; });
    if (!withNotes.length) return '';
    var rows = withNotes.map(function (ev) {
      var name = ev['old notes file'] || ev.title;
      var ready = !/^coming soon$/i.test(ev.notes);
      return '<tr><td><img src="' + IMG + 'pdf.gif" alt="">' +
        (ready ? extLink(fromRoot(ev.notes), esc(name)) : esc(name)) + '</td><td>' +
        (ready ? '' : '<span class="pending">coming soon</span>') + '</td></tr>';
    });
    return '<table>' + rows.join('') + '</table>';
  }

  function buildTimeline() {
    var table = document.getElementById('timeline');
    if (!table) return;
    var body = table.querySelector('tbody');
    fetchText(ROOT + 'content/timeline.txt').then(function (text) {
      var names = text.split(/\r?\n/).map(function (l) { return l.trim(); })
        .filter(function (l) { return l && l.charAt(0) !== '#'; });
      return Promise.all(names.map(function (name) {
        if (name === '---') return Promise.resolve('---');
        return fetchText(ROOT + 'content/events/' + name + '.txt').then(parseFields).catch(function (e) {
          console.warn('Missing timeline file:', e.message);
          return { title: '(missing file: ' + name + '.txt)' };
        });
      }));
    }).then(function (events) {
      var html = headingsRow();
      events.forEach(function (ev) { html += ev === '---' ? headingsRow() : eventRow(ev); });
      body.innerHTML = html;
      var list = document.getElementById('notes-list');
      if (list) list.innerHTML = notesList(events.filter(function (ev) { return ev !== '---'; }));
    }).catch(function (e) {
      body.innerHTML = '<tr><td colspan="15">Sorry, the timeline could not be loaded (' + esc(e.message) + ').</td></tr>';
    });
  }

  function buildPicks() {
    var row = document.getElementById('picks-buttons');
    if (!row) return;
    fetchText(ROOT + 'content/home-picks.txt').then(function (text) {
      var f = parseFields(text);
      var order = ['life event', 'miracle', 'parable', 'latest talk'];
      var html = order.map(function (k, i) {
        var cell = f[k] ? extLink(f[k], '<img src="' + IMG + 'welcome/listen.jpg" alt="Listen" width="220" height="48">') : '&nbsp;';
        return (i ? '<td class="gap"></td>' : '') + '<td class="cell">' + cell + '</td>';
      }).join('');
      row.innerHTML = html;
    }).catch(function () { /* leave the row empty */ });
  }

  buildTimeline();
  buildPicks();
})();
