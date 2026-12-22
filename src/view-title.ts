import { dateIn } from './all-day.js';
import { shiftDayKey, utcDayOf } from './day-key.js';
import type { CalendarView } from './types.js';

/**
 * The toolbar title for a displayed view ("May 2026", a week's first and last day, "Saturday, May 30, 2026") from
 * FullCalendar's `currentStart` and `currentEnd`.
 *
 * FullCalendar 7 resolves a named `timeZone` itself, so those two are true instants: the moment the period begins in
 * the zone the calendar is shown in. Read with the browser's own getters, such an instant lands on the previous day for
 * every browser west of that zone (September's month titled "August 2026"). So each bound is read as a date in
 * `zone`, the same zone given to FullCalendar (`calendarZone`'s answer, `'local'` included), and the title is
 * composed from calendar days named with `timeZone: 'UTC'`, so the browser cannot move them again.
 *
 * `currentEnd` is FullCalendar's exclusive end (for the week Mon May 25 to Sun May 31 it names Mon Jun 1), so the last
 * day shown is one day back. `language` is the interface language (a BCP 47 tag): the names are written in it.
 */
export function viewTitle(view: CalendarView, currentStart: Date, currentEnd: Date, zone: string, language: string): string {
    const startKey = dateIn(zone, currentStart);
    const lastKey = shiftDayKey(dateIn(zone, currentEnd), -1);
    const start = utcDayOf(startKey);

    if (view === 'timeGridDay') {
        return start.toLocaleString(language, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    }
    if (view === 'timeGridWeek') {
        const last = utcDayOf(lastKey);
        if (startKey.slice(0, 7) === lastKey.slice(0, 7)) {
            const month = start.toLocaleString(language, { month: 'long', timeZone: 'UTC' });
            return `${month} ${start.getUTCDate()} – ${last.getUTCDate()}, ${start.getUTCFullYear()}`;
        }
        // A week that crosses a month or a year: both ends spelled out.
        const ends: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
        return `${start.toLocaleString(language, ends)} – ${last.toLocaleString(language, ends)}`;
    }
    return start.toLocaleString(language, { month: 'long', year: 'numeric', timeZone: 'UTC' });
}
