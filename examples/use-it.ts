// The README's "Use it" example, compiled by the typecheck: below the marker line it is the README's code, byte for
// byte (src/readme-example.test.ts holds the two together), so a change to the package's API that the example no
// longer fits fails the build instead of the reader. Above it, the host's own values the example uses.
import { Calendar } from 'fullcalendar';
import dayGridPlugin from 'fullcalendar/daygrid';
import interactionPlugin from 'fullcalendar/interaction';
import classicTheme from 'fullcalendar/themes/classic';
import timeGridPlugin from 'fullcalendar/timegrid';
import { calendarOptions, holidayEvent, itemEvent } from '@coolms/calendar-client';
import '@coolms/calendar-client/calendar.css';
import 'fullcalendar/themes/classic/theme.css';
import type { EventApi } from 'fullcalendar';
import type { CalendarItem, CalendarPrefs, Holiday } from '@coolms/calendar-client';

declare const element: HTMLElement;
declare const prefs: CalendarPrefs;
declare const tz: string;
declare const canEdit: boolean;
declare function load(start: Date, end: Date): Promise<{ items: CalendarItem[]; holidays: Holiday[] }>;
declare function open(event: EventApi): void;
declare function t(words: string): string;

// --- the README from here ---
element.classList.add('cms-calendar');
const calendar = new Calendar(element, {
    ...calendarOptions({
        prefs, calendar: { tz }, view: 'timeGridWeek', date: new Date(), canEdit,
        plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin, classicTheme],
    }),
    events: (info, success) => load(info.start, info.end).then(({ items, holidays }) =>
        success([
            ...items.map((item) => itemEvent(item, { words: { busy: t('Busy'), untitled: t('Untitled') }, calendarZone: tz })),
            ...holidays.map(holidayEvent),
        ])),
    eventClick: (arg) => open(arg.event),
});
calendar.render();
