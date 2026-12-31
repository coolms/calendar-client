# Changelog

All notable changes to `@coolms/calendar-client` are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

## 0.1.0-alpha.22 - 2026-12-31

### Fixed

- A long name in a list view goes on in the next line instead of being cut, and on a phone (narrower than 600 px) the time
  takes the width it needs instead of half of the row. `calendarOptions` names the two in every view of the type `list`
  (`cms-calendar-list-time`, `cms-calendar-list-title`), and `calendar.css` lays them out. A host that builds the options'
  `views` anew keeps `list` among them.

## 0.1.0-alpha.21 - 2026-12-31

### Fixed

- The buttons of FullCalendar's own toolbar have their upper and lower line again, and one line between two buttons of a
  group instead of two: the classic theme draws the lines at the sides only. `calendarOptions` gives those buttons
  `cms-calendar-button` (`buttonClass`), and `calendar.css` draws the lines within the button's height.

## 0.1.0-alpha.20 - 2026-12-29

### Added

- `writtenDate(key, dateFormat, language)` and `writtenDayMonth(...)`: a day in the person's date format, whole and without its year.
- `rangeTitle` and `viewTitle` take the person's `dateFormat` as their last argument: "29.12.2026 to 27.01.2027",
  "Tuesday 29.12.2026". Without it they answer as before.

### Changed

- `calendarOptions` writes every date the calendar draws in the person's format, not only in its order: the heads of Week
  and Day ("Tue 29.12"), a list's day, the heading of the items a month's day does not show, the first of the next month.
- `calendarFormats` has `dateFormat` and `monthStartFormat`, and its `timeGridHeaderFormat` is a function
  (`CalendarDayFormatter`), no longer an object of `Intl` fields.

### Fixed

- A format that begins with a day without its zero (`d MMM yyyy`) orders days and months day first.

## 0.1.0-alpha.19 - 2026-12-26

### Added

- `rangeTitle(first, last, language, to)`: the title of a run of days by its two ends, "October 27 to November 25, 2026".

### Changed

- `viewTitle` joins a week's two ends by a word, not by a dash: "May 25 to 31, 2026". A week that crosses a month names
  its months in full and its year once: "September 28 to October 4, 2026". The word is its new last argument, `to`; an
  English title says "to" without it, and one in another language is joined as that language joins a range.

## 0.1.0-alpha.18 - 2026-12-17

### Changed

- `DraggedItem` takes FullCalendar's `startStr` and `endStr`, and `oldAllDay`: a host passes them to `dropPlan` and `stretchPlan`.
- A `series` plan says whether the occurrence now lies in the all-day row (`allDay`).

### Fixed

- An all-day item dragged or stretched is written with its dates, not with a midnight as an instant, which named the day
  before where the calendar's own zone lies west of the one it is drawn in.
- An item dragged between the all-day row and the hours is written with the length it is drawn with, a day or an hour;
  its end was left as it had been.

## 0.1.0-alpha.17 - 2026-12-16

### Fixed

- The chosen view's button in FullCalendar's own toolbar reads in the dark theme: its text, light there, stood on the accent.

## 0.1.0-alpha.16 - 2026-12-16

### Added

- An item is drawn in its own colour, else in its calendar's: `itemEvent` takes `calendarColour`, and gives the text that
  reads on the colour as `contrastColor`. `calendarColours` gives each calendar its colour, `INVITATIONS_COLOUR` is for
  events one is invited to, and `itemColour`, `textOn` and `hexColour` are the rule's parts, for a host that draws its own.
- The package answers to the `default` export condition too, for a bundler or test runner that asks for no `import`.

### Changed

- An item with a colour of its own in hex is drawn with dark or white text, whichever reads better, where it took the
  stylesheet's before.

## 0.1.0-alpha.15 - 2026-12-13

### Changed

- The Day view has no today tint: its one column is always the day shown. `calendarOptions` sets FullCalendar's
  `viewClass` to `cms-view-<type>`, and `calendar.css` clears `--fc-classic-today` under `.cms-view-timeGridDay`. Week
  and Month keep the tint.

## 0.1.0-alpha.14 - 2026-12-13

### Fixed

- A repeating item's stripes are drawn on filled blocks only (an item in the hours, an all-day bar). `calendarOptions`
  sets FullCalendar's `blockEventClass` to `fc-ev-block`, and `calendar.css` stripes `.fc-ev-recurring.fc-ev-block`. A
  list row and a month's dot keep the repeat mark alone: the stripes across a whole list row read as a highlight on a
  dark background.

## 0.1.0-alpha.13 - 2026-12-12

### Changed

- `seriesZone` takes the zone the server names for a timed item's clock, `effectiveTimeZone`, before the item's own
  `timeZone` and its calendar's: the server's answer, by its canonical name, so a host that has not loaded the calendar
  still reads the series on the right clock.

## 0.1.0-alpha.12 - 2026-12-12

### Added

- The repeat rule: `readRecurrence(spec, dtstart, zone)` and `writeRecurrence(state, zone)` between the RFC 5545 text
  a server stores and the rule a form edits (each frequency, an interval, an end date or a count, the left-out
  occurrences); `defaultRecurrence`, `presetRecurrence` and `detectPreset` for the one-click shapes on the start's
  day. Reading text back is narrow on purpose: text that says more than a form holds reads as null, for the host to
  keep as it is.
- `seriesZone(item, calendarZone)`: the zone a series repeats in, as the server expands it: UTC for an all-day series,
  else the item's own zone, else its calendar's. Every reading of the start and every end date takes it, so a weekly
  rule falls on the start's weekday there, and an end date is that whole day there, whichever zone the browser is in.

## 0.1.0-alpha.11 - 2026-12-12

### Added

- `agendaDays(items, from, days, zone, calendarZoneOf)` and `entryDates(entry, zone, calendarZone)`: the days an
  agenda lists and what falls on each. An all-day item shows on each date it covers, read in its own calendar's zone
  (one agenda may hold several calendars); a timed one on the date of its start in the zone the calendar is shown in.
  A day lists all-day items first, then by start, then by title, as the web calendar's agenda does.

## 0.1.0-alpha.10 - 2026-12-12

### Added

- `dropPlan(drag, canEdit)` and `stretchPlan(drag, canEdit)`: what a drag or a stretch asks to be written. Nothing
  when the person may not edit, it is not an item or a time is missing; the item with its version; or a series
  occurrence at the slot it had, with the series to write (its parent for an occurrence edited on its own) and the
  series version, for the host to ask this one, this and the following (a drag), or all. An occurrence edited on its
  own with no recorded slot has none, and goes back.
- `openTarget(drawn)`: what a click opens, the item and, for an occurrence of a series, its slot; nothing for a holiday.

## 0.1.0-alpha.9 - 2026-12-12

### Added

- `viewTitle(view, currentStart, currentEnd, zone, language)`: the header's title for the view shown, its days read
  in the zone given to FullCalendar, so a browser west of that zone no longer titles September "August".
- `seriesChangeLeaves(status, body)`, `dateOnClock(zone, pattern)` and `formatDayKey(key, pattern)`: what a refused
  change of a series would leave behind, read from the 409, and each date in the person's pattern as they see it. The
  question to the person stays in the host's words.

### Changed

- `dateIn` takes `'local'`, the browser's own zone, as `calendarZone` answers it.

## 0.1.0-alpha.8 - 2026-12-12

### Changed

- `CalendarPrefs.firstDay` takes any day of the week, 0 Sunday to 6 Saturday (`WeekDay`), so a host whose locale starts
  the week on Saturday passes it through instead of overriding the option after the spread.

## 0.1.0-alpha.7 - 2026-12-12

### Fixed

- A holiday's name in `calendar.css` stays on one line, cut with an ellipsis, and clear of a month cell's day number;
  before, a long name wrapped over the number. In the week and the day it is said once, in the all-day row; the copy
  behind the hours is colour only, where the name was drawn a second time.

## 0.1.0-alpha.6 - 2026-12-12

### Fixed

- An item with no end or no colour has no `end` or `color` key in its event, never one present as undefined:
  FullCalendar React 7.0.2 takes a present `color` for a value and draws the event unfilled.
- The repeat mark in `calendar.css` is a circular arrow drawn by a mask in the text's colour, so it needs no icon font;
  before, it was a glyph of an icon font the host had to load, and an empty box without it.

## 0.1.0-alpha.5 - 2026-12-12

### Changed

- `itemEvent(item, setup)` takes the host's words (`words: { busy, untitled }`) and the calendar's zone
  (`calendarZone`), and an optional `calendarId` for a view of several calendars (the event id is then
  `<calendarId>/<itemId>`; `extendedProps.itemId` holds the item's id either way). `CalendarItem.title` may be null and
  `CalendarItem.detailsHidden` is new.

### Fixed

- An item whose details are kept from the reader is titled with the host's Busy word, and an empty title with its
  untitled word (`itemTitle`); before, it was drawn with no title.
- An all-day item is given to FullCalendar as bare dates read in the calendar's own zone, its end exclusive
  (`allDayDates`, `dateIn`). Before, its instants were read in the person's zone, so for a person west of the
  calendar's zone it was drawn a day early.

## 0.1.0-alpha.4 - 2026-12-12

### Fixed

- `itemEvent` sets no `editable`, `startEditable` or `durationEditable` of its own. FullCalendar takes an event's over
  the calendar's, so a person who may only read could drag an item; the calendar's `editable` (from `canEdit`) now
  decides alone. `CalendarEventInput.editable` is optional.

## 0.1.0-alpha.3 - 2026-12-12

### Changed

- No FullCalendar import and no peer dependency: `calendarOptions` takes the host's plugins (`plugins`), so a host
  drawing with `@fullcalendar/react` uses the package as well as one drawing with `fullcalendar`. The options and
  events are the package's own types (`CalendarBaseOptions`, `CalendarEventInput`, `CalendarFormatter`), which a test
  holds to FullCalendar's CalendarOptions and EventInput.

## 0.1.0-alpha.2 - 2026-12-12

The first version on the registry.

### Fixed

- The modules import each other with their `.js` extension, so Node itself resolves the package, not only a bundler.

## 0.1.0-alpha.1 - 2026-12-12

Tagged, never published: its modules imported each other without an extension, which Node does not resolve.

### Added

- `calendarOptions`: the FullCalendar 7 options from a person's calendar settings, the calendar, the view and day to
  open on, and whether the person may edit.
- `itemEvent` and `holidayEvent`, with the item classes (kind, tentative, cancelled, repeating).
- `calendarZone` and `calendarZoneName`: the zone a calendar is shown in.
- `calendarFormats` and `clockTime`.
- The date helpers for moving and stretching items and series: day keys, item ranges, series and recurrence shifts,
  write versions.
- `calendar.css`: the look on the design tokens, light and dark.
