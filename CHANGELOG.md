# Changelog

All notable changes to `@coolms/calendar-client` are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

## 0.1.0-alpha.1 - 2026-12-12

### Added

- `calendarOptions`: the FullCalendar 7 options from a person's calendar settings, the calendar, the view and day to
  open on, and whether the person may edit.
- `itemEvent` and `holidayEvent`, with the item classes (kind, tentative, cancelled, repeating).
- `calendarZone` and `calendarZoneName`: the zone a calendar is shown in.
- `calendarFormats` and `clockTime`.
- The date helpers for moving and stretching items and series: day keys, item ranges, series and recurrence shifts,
  write versions.
- `calendar.css`: the look on the design tokens, light and dark.
