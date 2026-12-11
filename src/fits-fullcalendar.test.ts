import type { CalendarOptions, EventInput } from 'fullcalendar';
import dayGridPlugin from 'fullcalendar/daygrid';
import interactionPlugin from 'fullcalendar/interaction';
import classicTheme from 'fullcalendar/themes/classic';
import timeGridPlugin from 'fullcalendar/timegrid';
import { holidayEvent, itemEvent } from './events.js';
import { calendarOptions } from './options.js';

/**
 * The client imports no FullCalendar renderer; its options and events must still be what one takes. The type checker
 * holds them to the Preact renderer's (`fullcalendar`) CalendarOptions and EventInput here: a shape that no longer fits
 * fails the typecheck, not only this test. FullCalendar is a development dependency for this file alone.
 */
describe('the client fits FullCalendar’s own types', () => {
    it('its options and events are a renderer’s CalendarOptions and EventInput', () => {
        const events: EventInput[] = [
            itemEvent({ id: 'i', title: 'T', start: '2026-12-14T09:00:00Z', allDay: false, type: 'event' }, { words: { busy: 'Busy', untitled: 'Untitled' }, calendarZone: 'UTC' }),
            holidayEvent({ ruleId: 'r', ruleLabel: 'H', date: '2026-12-25', isWorking: false }),
        ];
        const options: CalendarOptions = {
            ...calendarOptions({
                prefs: { timeFormat: '24h', dateFormat: 'dd.MM.yyyy', firstDay: 1, tz: null },
                calendar: {},
                view: 'dayGridMonth',
                date: new Date('2026-12-14T00:00:00Z'),
                canEdit: true,
                plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin, classicTheme],
            }),
            events,
        };
        expect(options.plugins).toHaveLength(4);
        expect(events).toHaveLength(2);
    });
});
