/** How the person reads times: on a 12-hour clock with AM and PM, or on a 24-hour one. */
export type TimeFormat = '12h' | '24h';

/** The person's calendar settings, as the server's declared settings give them. */
/** A day of the week as FullCalendar numbers it: 0 Sunday, 1 Monday, up to 6 Saturday. */
export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CalendarPrefs {
    readonly timeFormat: TimeFormat;
    /** A date pattern such as `yyyy-MM-dd`, `dd.MM.yyyy` or `MM/dd/yyyy`: it decides the order days and months are shown in. */
    readonly dateFormat: string;
    /** The first day of the week, 0 Sunday to 6 Saturday: a locale whose week starts on Saturday takes 6. */
    readonly firstDay: WeekDay;
    /** The person's own time zone, or null to take the calendar's. */
    readonly tz: string | null;
}

/** The calendar shown: its own time zone, for a calendar that binds one. */
export interface CalendarRef {
    readonly tz?: string | null;
}

/** The three views a calendar is shown in. */
export type CalendarView = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay';

/** One item of a calendar as the server lists it: an event, a task, an absence... */
export interface CalendarItem {
    readonly id: string;
    /** Null when the server keeps the item's details from the reader (`detailsHidden`). */
    readonly title: string | null;
    /**
     * Whether the item's details are kept from the reader: another person's private item. Its title, description and
     * place come as null, and it is shown as busy.
     */
    readonly detailsHidden?: boolean;
    readonly start: string;
    readonly end?: string | null;
    readonly allDay: boolean;
    readonly color?: string | null;
    /** The item's kind; it becomes the class `fc-ev-type-<type>`. */
    readonly type: string;
    /** `tentative` and `cancelled` are drawn apart; anything else as confirmed. */
    readonly status?: string | null;
    /** The item's repeat rule, when it repeats. */
    readonly recurrence?: unknown;
    readonly description?: string | null;
    readonly location?: string | null;
    readonly visibility?: string | null;
    readonly organizerId?: string | null;
    readonly originalItemId?: string | null;
    readonly seriesId?: string | null;
    readonly parentItemId?: string | null;
    readonly version?: string | number | null;
    readonly seriesVersion?: string | number | null;
    readonly recurrenceInstant?: string | null;
}

/** One holiday of a calendar's holiday rules, on one day. */
export interface Holiday {
    readonly ruleId: string;
    readonly ruleLabel: string;
    /** The day, as `YYYY-MM-DD`. */
    readonly date: string;
    /** A working day that compensates for a holiday, rather than a day off. */
    readonly isWorking: boolean;
}
