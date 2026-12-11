import type { FormatterInput } from 'fullcalendar';
import type { CalendarPrefs } from './types.js';

/** The format settings a calendar takes from the person's preferences. */
export interface CalendarFormats {
    /** The time grid's hour labels. */
    readonly slotHeaderFormat: FormatterInput;
    /** An event's start time. */
    readonly eventTimeFormat: FormatterInput;
    /** The day headers of the week and day views. */
    readonly timeGridHeaderFormat: FormatterInput;
    /** The day headers of the month view: the weekday alone. */
    readonly monthHeaderFormat: FormatterInput;
    /** The locale that orders day and month the way the person's date format does. */
    readonly locale: 'en-GB' | 'en-US';
    readonly firstDay: 0 | 1;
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
    const timeGridHeaderFormat: FormatterInput = isoStyle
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
