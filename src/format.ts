import type { CalendarPrefs, WeekDay } from './types.js';
import { weekdayName } from './day-key.js';
import { writtenDate, writtenDayMonth } from './written-date.js';

/** A time a FullCalendar formatter is handed: its hour and minute in the calendar's zone. */
interface ClockArg {
    readonly hour: number;
    readonly minute: number;
}

/**
 * A date format as FullCalendar takes one: an object of Intl.DateTimeFormat fields, or a function writing the string
 * itself. Either fits a FullCalendar renderer's own formatter type by shape.
 */
export type CalendarFormatter =
    | Readonly<Record<string, string | boolean>>
    | ((arg: { readonly date: ClockArg }) => string);

/** An event's time, written by a function of its start. */
export type CalendarEventFormatter = (arg: { readonly start: ClockArg }) => string;

/** A day, written by a function of it: FullCalendar hands it over as the clock reads in the calendar's zone, as if in UTC. */
export type CalendarDayFormatter = (arg: { readonly date: { readonly marker: Date } }) => string;

/** The format settings a calendar takes from the person's preferences. */
export interface CalendarFormats {
    /** The time grid's hour labels. */
    readonly slotHeaderFormat: CalendarFormatter;
    /** An event's start time. */
    readonly eventTimeFormat: CalendarEventFormatter;
    /** The day headers of the week and day views: the weekday with the day and month, "Tue 29.12". */
    readonly timeGridHeaderFormat: CalendarDayFormatter;
    /** A whole date: a list's day, the heading of the items a month's day does not show. */
    readonly dateFormat: CalendarDayFormatter;
    /** The first of a month among another month's days. */
    readonly monthStartFormat: CalendarDayFormatter;
    /** The day headers of the month view: the weekday alone. */
    readonly monthHeaderFormat: CalendarFormatter;
    /** The locale that orders day and month the way the person's date format does. */
    readonly locale: 'en-GB' | 'en-US';
    readonly firstDay: WeekDay;
}

/** `h:mm AM` or `HH:mm`, exactly, for an hour and a minute. */
export function clockTime(hour: number, minute: number, timeFormat: CalendarPrefs['timeFormat']): string {
    const mm = String(minute).padStart(2, '0');
    if (timeFormat === '24h') {
        return `${String(hour).padStart(2, '0')}:${mm}`;
    }
    const h12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${h12}:${mm} ${hour < 12 ? 'AM' : 'PM'}`;
}

/**
 * The calendar's formats from the person's preferences. The times are functions, not FullCalendar's format objects:
 * an object is merged with each view's defaults, and that merge drops the hour and AM/PM overrides when the locale's
 * own 12-hour default differs; a function writes exactly the string asked for. The dates are functions too: a locale
 * knows the order of a day and a month, not the person's own format.
 */
export function calendarFormats(prefs: Pick<CalendarPrefs, 'timeFormat' | 'dateFormat' | 'firstDay'>): CalendarFormats {
    const dateFormat = prefs.dateFormat || 'yyyy-MM-dd';
    const locale = dateFormat.startsWith('d') || dateFormat.startsWith('yyyy') ? 'en-GB' : 'en-US';
    const dayOf = (arg: { readonly date: { readonly marker: Date } }): string => arg.date.marker.toISOString().slice(0, 10);
    return {
        slotHeaderFormat: (arg) => clockTime(arg.date.hour, arg.date.minute, prefs.timeFormat),
        eventTimeFormat: (arg) => clockTime(arg.start.hour, arg.start.minute, prefs.timeFormat),
        timeGridHeaderFormat: (arg) => `${weekdayName(dayOf(arg), locale)} ${writtenDayMonth(dayOf(arg), dateFormat, locale)}`,
        dateFormat: (arg) => writtenDate(dayOf(arg), dateFormat, locale),
        monthStartFormat: (arg) => writtenDayMonth(dayOf(arg), dateFormat, locale),
        monthHeaderFormat: { weekday: 'short' },
        locale,
        firstDay: prefs.firstDay,
    };
}
