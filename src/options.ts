import { calendarFormats, type CalendarDayFormatter, type CalendarEventFormatter, type CalendarFormatter } from './format.js';
import type { CalendarPrefs, CalendarRef, CalendarView, WeekDay } from './types.js';
import { calendarZone } from './zone.js';

/**
 * What the calendar is opened on, what the person may do in it, and the host's own FullCalendar plugins: the day-grid,
 * time-grid and interaction plugins and a theme, from the renderer the host draws with (`fullcalendar/daygrid` and the
 * rest for the Preact renderer, `@fullcalendar/react/daygrid` and the rest for React). This client imports none.
 */
export interface CalendarSetup<Plugin> {
    readonly prefs: CalendarPrefs;
    readonly calendar: CalendarRef;
    readonly view: CalendarView;
    readonly date: Date;
    /** Whether the person may add, move and stretch items: selecting and dragging follow it. */
    readonly canEdit: boolean;
    readonly plugins: readonly Plugin[];
}

/** The options this client sets; they fit a FullCalendar renderer's own options by shape. */
export interface CalendarBaseOptions<Plugin> {
    plugins: Plugin[];
    initialView: CalendarView;
    initialDate: Date;
    headerToolbar: false;
    timeZone: string;
    firstDay: WeekDay;
    locale: string;
    slotHeaderFormat: CalendarFormatter;
    eventTimeFormat: CalendarEventFormatter;
    listDayAltFormat: CalendarDayFormatter;
    popoverFormat: CalendarDayFormatter;
    monthStartFormat: CalendarDayFormatter;
    views: {
        dayGridMonth: { dayHeaderFormat: CalendarFormatter };
        timeGridWeek: { dayHeaderFormat: CalendarDayFormatter };
        timeGridDay: { dayHeaderFormat: CalendarDayFormatter };
        list: { listItemEventTimeClass: string; listItemEventTitleClass: string };
    };
    expandRows: boolean;
    height: string;
    selectable: boolean;
    selectMirror: boolean;
    nowIndicator: boolean;
    navLinks: boolean;
    navLinkDayClick: CalendarView;
    weekNumbers: boolean;
    dayMaxEvents: boolean;
    editable: boolean;
    eventResizableFromStart: boolean;
    blockEventClass: string;
    viewClass: (info: { readonly view: { readonly type: string } }) => string;
    buttonClass: (info: { readonly buttonGroup: object | null }) => string;
}

/**
 * The calendar's options, the same for every host: the host's plugins, the zone, week start, locale and formats from the
 * person's preferences, the three views, and what editing allows. The host adds its own: the events source and the
 * handlers (select, eventClick, eventDrop, eventResize, datesSet, eventDidMount).
 *
 * Every date drawn is written in the person's date format: a column's head, a list's day beside its weekday, the heading
 * of the items a month's day does not show, the first of the next month.
 *
 * The header is the host's own toolbar, so FullCalendar's is off. A click on a day name opens the day with its hours
 * (`timeGridDay`), not FullCalendar's single empty cell (`dayGridDay`).
 *
 * A filled block (an item in the hours, an all-day bar) carries `fc-ev-block`, FullCalendar's block class: a repeating
 * item's stripes are drawn on blocks only, not across a list row or beside a month's dot, where nothing is filled and
 * the stripes would read as a highlight on a dark background.
 *
 * The view carries `cms-view-<type>` (FullCalendar's `viewClass`), so the stylesheet can tell one view from another:
 * the Day view has no today tint, since its one column is always the day shown, while Week and Month keep it.
 *
 * A button of FullCalendar's own toolbar, for a host that shows it, carries `cms-calendar-button`, and
 * `cms-calendar-button--grouped` where it stands in a group: the classic theme draws its lines at the sides only, and the
 * stylesheet adds the upper and the lower one.
 *
 * In a list view (every view of the type `list`, a host's own too) an item's time carries `cms-calendar-list-time` and its
 * name `cms-calendar-list-title`: the classic theme cuts a long name and gives the time a fixed width, and the stylesheet
 * lets the name go on in the next line and keeps the time narrow on a phone.
 */
export function calendarOptions<Plugin>(setup: CalendarSetup<Plugin>): CalendarBaseOptions<Plugin> {
    const formats = calendarFormats(setup.prefs);
    return {
        plugins: [...setup.plugins],
        initialView: setup.view,
        initialDate: setup.date,
        headerToolbar: false,
        timeZone: calendarZone(setup.prefs, setup.calendar),
        firstDay: formats.firstDay,
        locale: formats.locale,
        slotHeaderFormat: formats.slotHeaderFormat,
        eventTimeFormat: formats.eventTimeFormat,
        listDayAltFormat: formats.dateFormat,
        popoverFormat: formats.dateFormat,
        monthStartFormat: formats.monthStartFormat,
        views: {
            dayGridMonth: { dayHeaderFormat: formats.monthHeaderFormat },
            timeGridWeek: { dayHeaderFormat: formats.timeGridHeaderFormat },
            timeGridDay: { dayHeaderFormat: formats.timeGridHeaderFormat },
            list: { listItemEventTimeClass: 'cms-calendar-list-time', listItemEventTitleClass: 'cms-calendar-list-title' },
        },
        expandRows: true,
        height: '100%',
        selectable: setup.canEdit,
        selectMirror: true,
        nowIndicator: true,
        navLinks: true,
        navLinkDayClick: 'timeGridDay',
        weekNumbers: false,
        dayMaxEvents: true,
        editable: setup.canEdit,
        eventResizableFromStart: true,
        blockEventClass: 'fc-ev-block',
        viewClass: ({ view }) => `cms-view-${view.type}`,
        buttonClass: ({ buttonGroup }) => (buttonGroup === null ? 'cms-calendar-button' : 'cms-calendar-button cms-calendar-button--grouped'),
    };
}
