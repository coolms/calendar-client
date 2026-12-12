import type { CalendarPrefs, WeekDay } from './types.js';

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

/** The format settings a calendar takes from the person's preferences. */
export interface CalendarFormats {
    /** The time grid's hour labels. */
    readonly slotHeaderFormat: CalendarFormatter;
    /** An event's start time. */
    readonly eventTimeFormat: CalendarEventFormatter;
    /** The day headers of the week and day views. */
    readonly timeGridHeaderFormat: CalendarFormatter;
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
 * own 12-hour default differs; a function writes exactly the string asked for.
 */
export function calendarFormats(prefs: Pick<CalendarPrefs, 'timeFormat' | 'dateFormat' | 'firstDay'>): CalendarFormats {
    const dateFormat = prefs.dateFormat || 'yyyy-MM-dd';
    const dayFirst = dateFormat.startsWith('dd');
    const isoStyle = dateFormat.startsWith('yyyy');
    const timeGridHeaderFormat: CalendarFormatter = isoStyle
        ? { weekday: 'short', month: '2-digit', day: '2-digit' }
        : dayFirst
            ? { weekday: 'short', day: 'numeric', month: 'numeric' }
            : { weekday: 'short', month: 'numeric', day: 'numeric' };
    return {
        slotHeaderFormat: (arg) => clockTime(arg.date.hour, arg.date.minute, prefs.timeFormat),
        eventTimeFormat: (arg) => clockTime(arg.start.hour, arg.start.minute, prefs.timeFormat),
        timeGridHeaderFormat,
        monthHeaderFormat: { weekday: 'short' },
        locale: isoStyle || dayFirst ? 'en-GB' : 'en-US',
        firstDay: prefs.firstDay,
    };
}
