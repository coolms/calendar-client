import type { CalendarOptions } from 'fullcalendar';
import dayGridPlugin from 'fullcalendar/daygrid';
import interactionPlugin from 'fullcalendar/interaction';
import classicTheme from 'fullcalendar/themes/classic';
import timeGridPlugin from 'fullcalendar/timegrid';
import { calendarFormats } from './format.js';
import type { CalendarPrefs, CalendarRef, CalendarView } from './types.js';
import { calendarZone } from './zone.js';

/** What the calendar is opened on, and what the person may do in it. */
export interface CalendarSetup {
    readonly prefs: CalendarPrefs;
    readonly calendar: CalendarRef;
    readonly view: CalendarView;
    readonly date: Date;
    /** Whether the person may add, move and stretch items: selecting and dragging follow it. */
    readonly canEdit: boolean;
}

/**
 * The calendar's options, the same for every host: the plugins and the classic theme (FullCalendar 7 ships no look of
 * its own: a theme is a plugin and a stylesheet), the zone, week start, locale and formats from the person's
 * preferences, the three views, and what editing allows. The host adds its own: the events source and the handlers
 * (select, eventClick, eventDrop, eventResize, datesSet, eventDidMount).
 *
 * The header is the host's own toolbar, so FullCalendar's is off. A click on a day name opens the day with its hours
 * (`timeGridDay`), not FullCalendar's single empty cell (`dayGridDay`).
 */
export function calendarOptions(setup: CalendarSetup): CalendarOptions {
    const formats = calendarFormats(setup.prefs);
    return {
        plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin, classicTheme],
        initialView: setup.view,
        initialDate: setup.date,
        headerToolbar: false,
        timeZone: calendarZone(setup.prefs, setup.calendar),
        firstDay: formats.firstDay,
        locale: formats.locale,
        slotHeaderFormat: formats.slotHeaderFormat,
        eventTimeFormat: formats.eventTimeFormat,
        views: {
            dayGridMonth: { dayHeaderFormat: formats.monthHeaderFormat },
            timeGridWeek: { dayHeaderFormat: formats.timeGridHeaderFormat },
            timeGridDay: { dayHeaderFormat: formats.timeGridHeaderFormat },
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
    };
}
