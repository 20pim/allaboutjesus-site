# All About Jesus

This is the home of the **allaboutjesus.info** website.

The site is a timeline of the life of Jesus, in the order the events happened, with the Bible
passages from all four gospels. Many events have a talk on the
[All About Jesus YouTube channel](https://www.youtube.com/@allaboutjesus4433), and most talks
also have sermon notes to download. A few have an extra "Links" video, such as a 3-minute talk.

The website has a fresh, modern design that keeps the look of the original: the same header
picture, the cream, black and brown colours, the green Listen buttons and the timeline colours.
It works on phones and tablets, and the timeline can be searched and filtered.

### The classic (old) website is still here

A faithful copy of the old website, as it last looked in 2024, lives in the `classic/` folder,
so it is easy to compare the two. It reads the same talk files, so new talks appear on both.
It is hidden on purpose. To get there:

- click the year **2013** at the very bottom of any page, or
- type the word **classic** on the keyboard on any page, or
- go straight to `classic/index.html`.

A "Back to the new website" button on the classic pages brings you back.

## You do not need to know any code

To change the website, open Claude and describe what you want in plain words. Claude will
change the files and show you the result before anything goes live. Some example requests:

- "Add my new talk on the Lord's Prayer to the timeline. Here is the YouTube link: ..."
- "Here are the notes for the talk on Jesus turning water into wine." (attach the PDF)
- "Put a Links button on Jesus walks on water, linking to this 3-minute version: ..."
- "Change the Latest Talk on the Welcome page to my talk on the Magi."
- "Fix a typo: 'cronological' on the timeline page should be 'chronological'."
- "Add a new event, 'Jesus and the Lord's Prayer', just after 'Martha and Mary'."
- "Update the About Me page: I have now been teaching for 40 years."

## How the site is put together (in plain words)

| What you see | Where it lives |
|---|---|
| Welcome page | `index.html` |
| The four "My pick from recent talks" cards | `content/home-picks.txt` (a link and a title for each) |
| Timeline & Talks page | `timeline.html` (the words at the top) |
| Each event on the timeline | one small file in `content/events/` |
| The order of the timeline, and its chapters | `content/timeline.txt` |
| Sermon notes (PDFs) | the `notes/` folder (see `notes/README.md`) |
| About Me page | `about.html` |
| Contact Me page | `contact.html` |
| Links to Jesus page | `links.html` |
| Pictures, colours and fonts | the `assets/` folder (colours are listed at the top of `assets/css/site.css`) |
| The old website, kept for comparison | the `classic/` folder |

### One file per timeline event

Every line on the timeline is a small text file. For example
`content/events/jesus-turns-water-into-wine.txt` says:

```
title: Jesus turns water into wine
type: miracle
matthew:
mark:
luke:
john: 2:1-12
talk: http://www.youtube.com/watch?v=3FZ4ElzPKFI
talk title: Jesus turns water into wine
notes: coming soon
old notes file: Notes - Jesus turns water into wine.pdf
link:
```

What each line means:

- **title**: the name of the event.
- **type**: sets the colour of the event's dot and label, as in the key on the timeline page:
  `event` (no colour), `parable` (peach), `healing` (green), `miracle` (blue) or `saying` (yellow).
- **matthew, mark, luke, john**: the Bible passages. Each one becomes a link to the NIV text
  on Bible Gateway. Several passages can be separated by spaces (`13:1-9 13:18-23`), and another
  book can be named in front (`Acts 1:16-20`, `1st Cor 15:5`).
- **talk**: the YouTube link for the green **Listen** button. Leave empty for no button.
- **talk title**: the video's title on YouTube, shown when you hover over the button.
- **notes**: the PDF for the **Read** button, for example `notes/water-into-wine.pdf`.
  `coming soon` shows a faded "Notes soon" label until the notes are added. Leave empty for none.
- **old notes file**: the notes' file name on the old website, to help match them up.
- **link**: an optional extra link for the **Link** button (and **link title**).

### Chapters

In `content/timeline.txt`, a line starting with `##` starts a new chapter, for example
`## Birth and early years`. The chapters appear as headings on the timeline and in the list
of chapters beside it. Rename, add or move them freely. (A line that is just `---` only
matters to the classic site, where it repeats the column headings.)

## Things that are placeholders for now

- **Sermon notes.** None of the PDFs are in the project yet, so every Read button says
  "coming soon". See `notes/README.md` for the list of expected notes.
- **Contact form.** It is shown as it looked, but it cannot send messages yet, because a simple
  website like this one needs a separate service to receive messages. This will be decided later.

## Looking at the site on a computer

The pages read the timeline files when they open, so they must be served rather than opened by
double-clicking. In a terminal, in this folder, run `python3 -m http.server` and then visit
<http://localhost:8000>.

## Publishing

The site is plain HTML, CSS and JavaScript with no build step, so GitHub Pages can serve it as it
is. Publishing has not been switched on yet.
