import type { CalendarPrefs, CalendarRef } from './types.js';

/**
 * The time zone a calendar is drawn in: the person's own, else the calendar's (a shared or team calendar may bind its
 * own region), else `local`, the browser's.
 */
export function calendarZone(prefs: Pick<CalendarPrefs, 'tz'>, calendar: CalendarRef): string {
    return nonEmpty(prefs.tz) ?? nonEmpty(calendar.tz) ?? 'local';
}

/**
 * The same zone by its name, for words a person reads ("Times are shown in Europe/Berlin"): `local` becomes the
 * browser's own zone.
 */
export function calendarZoneName(
    prefs: Pick<CalendarPrefs, 'tz'>,
    calendar: CalendarRef,
    browserZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): string {
    const zone = calendarZone(prefs, calendar);
    return zone === 'local' ? browserZone : zone;
}

function nonEmpty(value: string | null | undefined): string | null {
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}
