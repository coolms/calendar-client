import { shiftDayKey } from './day-key.js';

/** A bare date (YYYY-MM-DD), as a server may write an all-day item's start and end; an instant is not one. */
const BARE_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The locale numbers are read through: never one a date is shown in. */
const NUMBERS_ONLY = 'en-US-u-ca-gregory-nu-latn';

/**
 * The date (YYYY-MM-DD) the clock in `zone` shows at the instant `at`. `'local'` is the browser's own zone, as
 * `calendarZone` names it when neither the person nor the calendar has one.
 */
export function dateIn(zone: string, at: string | Date): string {
    const parts = new Intl.DateTimeFormat(NUMBERS_ONLY, {
        timeZone: zone === 'local' ? undefined : zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date(at));
    const part = (type: string): string => parts.find(each => each.type === type)?.value ?? '';
    return `${part('year')}-${part('month')}-${part('day')}`;
}

/** An all-day item's start or end as a date: a bare date is that date, an instant its date in the calendar's zone. */
function allDayDate(value: string, calendarZone: string): string {
    return BARE_DATE.test(value) ? value : dateIn(calendarZone, value);
}

/**
 * The dates an all-day item covers, its end exclusive: an item from the 8th to the 10th covers the 8th and the 9th; with
 * no end, its start date alone. A bare date ("2026-10-08") is that date in any zone. An instant is read as a date in the
 * calendar's own zone, never the person's, the device's or UTC: midnight of 2026-10-06 in a calendar in Europe/Moscow is
 * 2026-10-05T21:00Z, which is the 6th there and the 5th in UTC.
 */
export function allDayDates(item: { readonly start: string; readonly end?: string | null }, calendarZone: string): string[] {
    const first = allDayDate(item.start, calendarZone);
    const end = item.end === undefined || item.end === null ? null : allDayDate(item.end, calendarZone);
    const dates = [first];
    // The end is the midnight after the last day: the last date covered is the one before it.
    for (let date = shiftDayKey(first, 1); end !== null && date < end && dates.length < 366; date = shiftDayKey(date, 1)) {
        dates.push(date);
    }
    return dates;
}
