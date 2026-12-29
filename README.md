# @coolms/calendar-client

The CoolMS calendar module's client, without a framework. Every interface that shows a CoolMS calendar (the Angular
admin, the web workspace, a mobile client) builds its FullCalendar 7 calendar from this one package, so a calendar
reads the same in each: the same time zone, week start, time and date formats, item classes, holidays and look.

The package imports no framework and no FullCalendar renderer, and draws nothing itself. The host passes the plugins of
the renderer it draws with (`fullcalendar`, the Preact one, or `@fullcalendar/react`), and the options and events this
package returns fit that renderer's own types by shape.

This is an alpha. Until a stable version comes, npm's `latest` points at the newest alpha, so a plain install takes it.

## What it gives

- `calendarOptions(setup)`: the FullCalendar options from the person's calendar settings (`timeFormat`, `dateFormat`,
  `firstDay`, `tz`), the calendar, the view and day to open on, whether the person may edit, and the host's plugins. The
  host adds its own events source and handlers.
- `itemEvent(item, { words, calendarZone, calendarId?, calendarColour? })` and `holidayEvent(holiday)`: an item, and a holiday as a
  background over its day. An item carries its kind, status and repeat as classes (`fc-ev-type-<type>`,
  `fc-ev-tentative`, `fc-ev-cancelled`, `fc-ev-recurring`). Its title is the host's Busy word when its details are
  kept from the reader (`detailsHidden`), the host's untitled word when it has none, else its own (`itemTitle`). An
  all-day item is given as bare dates read in the calendar's own zone, its end exclusive (`allDayDates`), so it never
  moves to another day. With `calendarId`, for a view of several calendars, the event id is `<calendarId>/<itemId>`;
  the item's id is in `extendedProps.itemId` either way. With `calendarColour`, an item with no colour of its own is drawn
  in that; the text on a colour is dark or white, whichever reads better (`textOn`).
- `calendarColours(calendars)`: each calendar's colour by its id: the server's where it gives one, else one by its place
  among the calendars given, which must be every calendar the person has, also where one alone is shown. By place, a calendar made later changes no
  other's colour; one deleted moves those made after it by a place, and so to another colour.
- `calendarZone(prefs, calendar)`: the zone a calendar is shown in: the person's, else the calendar's, else the
  browser's. `calendarZoneName` gives it by name, for words a person reads.
- `calendarFormats(prefs)` and `clockTime(hour, minute, timeFormat)`: the formats on their own.
- `viewTitle(view, currentStart, currentEnd, zone, language, to, dateFormat)`: the header's title for the view shown
  ("May 2026", "May 25 to 31, 2026"), its days read in the zone the calendar is shown in; with the person's `dateFormat`
  its days are written in it ("25.05.2026 to 31.05.2026").
- `rangeTitle(first, last, language, to, dateFormat)`: the title of any run of days by its first and last day. `to` is the word
  between them in the interface's language; an English title says "to" without it.
- `writtenDate(key, dateFormat, language)` and `writtenDayMonth(...)`: a day in the person's date format, whole and
  without its year. `calendarOptions` writes every date the calendar draws so.
- `readRecurrence`, `writeRecurrence`, `defaultRecurrence`, `presetRecurrence` and `detectPreset`: a repeat rule as a
  form edits it and the RFC 5545 text a server stores, read and written on the clock of the series' zone
  (`seriesZone(item, calendarZone)`: UTC for an all-day series, else the zone the server names for the item's clock,
  `effectiveTimeZone`, else its own zone, else its calendar's).
- `agendaDays(items, from, days, zone, calendarZoneOf)`: the agenda's days, an all-day item on each date it covers in
  its calendar's zone, a timed one on its start's date in the zone the calendar is shown in; all-day first, then by
  start, then by title.
- `dropPlan(drag, canEdit)` and `stretchPlan(drag, canEdit)`: what a drag or a stretch asks to be written: nothing (the
  event goes back), the item with its version, or a series occurrence, whose host asks the person which.
  `openTarget(drawn)` says what a click opens: the item, and an occurrence's slot.
- `seriesChangeLeaves(status, body)` and `dateOnClock(zone, pattern)`: what a refused change of a series would leave
  behind, read from the server's answer, and each date as the person sees it, for the host's own question.
- The date helpers for moving and stretching items and series: day keys, item ranges, series and recurrence shifts,
  write versions.
- `calendar.css`: the look on the design tokens (`--cms-*`), light and dark from one definition.

## Use it

```ts
import { Calendar } from 'fullcalendar';
import dayGridPlugin from 'fullcalendar/daygrid';
import interactionPlugin from 'fullcalendar/interaction';
import classicTheme from 'fullcalendar/themes/classic';
import timeGridPlugin from 'fullcalendar/timegrid';
import { calendarOptions, holidayEvent, itemEvent } from '@coolms/calendar-client';
import '@coolms/calendar-client/calendar.css';
import 'fullcalendar/themes/classic/theme.css';

element.classList.add('cms-calendar');
const calendar = new Calendar(element, {
    ...calendarOptions({
        prefs, calendar: { tz }, view: 'timeGridWeek', date: new Date(), canEdit,
        plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin, classicTheme],
    }),
    events: (info, success) => load(info.start, info.end).then(({ items, holidays }) =>
        success([
            ...items.map((item) => itemEvent(item, { words: { busy: t('Busy'), untitled: t('Untitled') }, calendarZone: tz })),
            ...holidays.map(holidayEvent),
        ])),
    eventClick: (arg) => open(arg.event),
});
calendar.render();
```

## Develop

```bash
npm ci
npm run typecheck
npm test
npm run build
```

## Licence

MIT. See `LICENSE`.
