import { allDayDates, dateIn } from './all-day.js';
import { shiftDayKey } from './day-key.js';

/** The fields an item is placed on the agenda's days by. */
export interface AgendaEntry {
    readonly start: string;
    readonly end?: string | null;
    readonly allDay: boolean;
    readonly title?: string | null;
}

/** One day of the agenda: its date (YYYY-MM-DD) and what falls on it, in the order to show. */
export interface AgendaDay<T> {
    readonly date: string;
    readonly items: readonly T[];
}

/**
 * The dates an item falls on: an all-day item each date it covers, read in its calendar's own zone ({@link allDayDates});
 * a timed item the date of its start in `zone`, the zone the calendar is shown in.
 */
export function entryDates(entry: AgendaEntry, zone: string, calendarZone: string): string[] {
    return entry.allDay ? allDayDates(entry, calendarZone) : [dateIn(zone, entry.start)];
}

/** All-day items first, then by start, then by title, as every agenda lists a day. */
function byAgendaOrder(a: AgendaEntry, b: AgendaEntry): number {
    if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
    const at = new Date(a.start).getTime() - new Date(b.start).getTime();
    if (at !== 0 && !Number.isNaN(at)) return at;
    return (a.title ?? '').localeCompare(b.title ?? '');
}

/**
 * The agenda from `from` (YYYY-MM-DD) for `days` days: each day something falls on, with what falls on it. An all-day
 * item shows on each of its dates, read in its own calendar's zone (`calendarZoneOf`, since one agenda may hold several
 * calendars); a timed one on the date of its start in `zone`. A day lists all-day items first, then by start, then by
 * title. Days with nothing are left out.
 */
export function agendaDays<T extends AgendaEntry>(
    items: readonly T[],
    from: string,
    days: number,
    zone: string,
    calendarZoneOf: (item: T) => string,
): AgendaDay<T>[] {
    const window: string[] = [];
    for (let i = 0, date = from; i < days; i++, date = shiftDayKey(date, 1)) window.push(date);
    const byDate = new Map<string, T[]>(window.map(date => [date, []]));
    for (const item of items) {
        for (const date of entryDates(item, zone, calendarZoneOf(item))) byDate.get(date)?.push(item);
    }
    return window
        .map(date => ({ date, items: (byDate.get(date) ?? []).sort(byAgendaOrder) }))
        .filter(day => day.items.length > 0);
}
