# @coolms/calendar-client

The CoolMS calendar module's client, without a framework. Every interface that shows a CoolMS calendar (the Angular
admin, the web workspace, a mobile client) builds its FullCalendar 7 calendar from this one package, so a calendar
reads the same in each: the same time zone, week start, time and date formats, item classes, holidays and look.

FullCalendar 7 is a peer dependency. The package draws nothing itself and imports no framework.

## What it gives

- `calendarOptions(setup)`: the FullCalendar options from the person's calendar settings (`timeFormat`, `dateFormat`,
  `firstDay`, `tz`), the calendar, the view and day to open on, and whether the person may edit. The host adds its own
  events source and handlers.
- `itemEvent(item)` and `holidayEvent(holiday)`: an item, and a holiday as a background over its day. An item carries
  its kind, status and repeat as classes (`fc-ev-type-<type>`, `fc-ev-tentative`, `fc-ev-cancelled`,
  `fc-ev-recurring`).
- `calendarZone(prefs, calendar)`: the zone a calendar is shown in: the person's, else the calendar's, else the
  browser's. `calendarZoneName` gives it by name, for words a person reads.
- `calendarFormats(prefs)` and `clockTime(hour, minute, timeFormat)`: the formats on their own.
- The date helpers for moving and stretching items and series: day keys, item ranges, series and recurrence shifts,
  write versions.
- `calendar.css`: the look on the design tokens (`--cms-*`), light and dark from one definition.

## Use it

```ts
import { Calendar } from 'fullcalendar';
import { calendarOptions, holidayEvent, itemEvent } from '@coolms/calendar-client';
import '@coolms/calendar-client/calendar.css';
import 'fullcalendar/themes/classic/theme.css';

element.classList.add('cms-calendar');
const calendar = new Calendar(element, {
    ...calendarOptions({ prefs, calendar: { tz }, view: 'timeGridWeek', date: new Date(), canEdit }),
    events: (info, success) => load(info.start, info.end).then(({ items, holidays }) =>
        success([...items.map(itemEvent), ...holidays.map(holidayEvent)])),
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
