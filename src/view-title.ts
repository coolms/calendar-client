import { dateIn } from './all-day.js';
import { shiftDayKey, utcDayOf } from './day-key.js';
import { writtenDate } from './written-date.js';
import type { CalendarView } from './types.js';

/**
 * The title of the days from `first` to `last` (YYYY-MM-DD, both shown), the month in full: "May 25 to 31, 2026",
 * "September 28 to October 4, 2026", "December 26, 2026 to January 24, 2027". What the two ends share is said once, in
 * the order `language` (a BCP 47 tag) says a day, a month and a year.
 *
 * `to` is the word between the ends, in the same language. Without it an English title says "to", and one in another
 * language is joined as that language joins a range.
 *
 * With the person's `dateFormat` each end is written whole in it, joined by `to` ("to" when it is left out):
 * "29.12.2026 to 27.01.2027".
 */
export function rangeTitle(first: string, last: string, language: string, to?: string, dateFormat?: string): string {
    if (dateFormat) return first === last ? writtenDate(first, dateFormat, language) : `${writtenDate(first, dateFormat, language)} ${to ?? 'to'} ${writtenDate(last, dateFormat, language)}`;
    const format = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const whole = format.formatRange(utcDayOf(first), utcDayOf(last));
    const word = to ?? (/^en\b/i.test(language) ? 'to' : null);
    // The language puts what belongs to each end on its own side of an en dash, with or without spaces.
    const ends = whole.split(/\s*\u2013\s*/u);
    return word === null || ends.length !== 2 ? whole : `${ends[0]} ${word} ${ends[1]}`;
}

/**
 * The toolbar title for a displayed view ("May 2026", "May 25 to 31, 2026", "Saturday, May 30, 2026") from
 * FullCalendar's `currentStart` and `currentEnd`.
 *
 * FullCalendar 7 resolves a named `timeZone` itself, so those two are true instants: the moment the period begins in
 * the zone the calendar is shown in. Read with the browser's own getters, such an instant lands on the previous day for
 * every browser west of that zone (September's month titled "August 2026"). So each bound is read as a date in
 * `zone`, the same zone given to FullCalendar (`calendarZone`'s answer, `'local'` included), and the title is
 * composed from calendar days named with `timeZone: 'UTC'`, so the browser cannot move them again.
 *
 * `currentEnd` is FullCalendar's exclusive end (for the week Mon May 25 to Sun May 31 it names Mon Jun 1), so the last
 * day shown is one day back. `language` is the interface language (a BCP 47 tag): the names are written in it. A week
 * is titled by its two ends, joined by `to` as `rangeTitle` says. With the person's `dateFormat` a day and a week's ends
 * are written in it ("Tuesday 29.12.2026"); a month, which has no day, keeps its name and year.
 */
export function viewTitle(view: CalendarView, currentStart: Date, currentEnd: Date, zone: string, language: string, to?: string, dateFormat?: string): string {
    const startKey = dateIn(zone, currentStart);
    const start = utcDayOf(startKey);

    if (view === 'timeGridDay') {
        if (dateFormat) return `${start.toLocaleString(language, { weekday: 'long', timeZone: 'UTC' })} ${writtenDate(startKey, dateFormat, language)}`;
        return start.toLocaleString(language, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    }
    if (view === 'timeGridWeek') {
        return rangeTitle(startKey, shiftDayKey(dateIn(zone, currentEnd), -1), language, to, dateFormat);
    }
    return start.toLocaleString(language, { month: 'long', year: 'numeric', timeZone: 'UTC' });
}
