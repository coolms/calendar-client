# Changelog

All notable changes to `@coolms/calendar-client` are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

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
