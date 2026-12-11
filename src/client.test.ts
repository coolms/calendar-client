import { calendarFormats, clockTime } from './format.js';
import { holidayEvent, itemClassNames, itemEvent } from './events.js';
import { calendarOptions } from './options.js';
import { calendarZone, calendarZoneName } from './zone.js';
import type { CalendarItem, CalendarPrefs } from './types.js';

const PREFS: CalendarPrefs = { timeFormat: '24h', dateFormat: 'yyyy-MM-dd', firstDay: 1, tz: null };

describe('calendarZone', () => {
    it('takes the person’s zone, else the calendar’s, else the browser’s', () => {
        expect(calendarZone({ tz: 'Europe/Berlin' }, { tz: 'Asia/Tokyo' })).toBe('Europe/Berlin');
        expect(calendarZone({ tz: null }, { tz: 'Asia/Tokyo' })).toBe('Asia/Tokyo');
        expect(calendarZone({ tz: '  ' }, { tz: '' })).toBe('local');
        expect(calendarZone({ tz: null }, {})).toBe('local');
    });

    it('names the browser’s zone for words a person reads', () => {
        expect(calendarZoneName({ tz: null }, {}, 'Europe/Warsaw')).toBe('Europe/Warsaw');
        expect(calendarZoneName({ tz: 'UTC' }, {}, 'Europe/Warsaw')).toBe('UTC');
    });
});

describe('calendarFormats', () => {
    it('writes times exactly on a 24-hour and on a 12-hour clock', () => {
        expect(clockTime(0, 5, '24h')).toBe('00:05');
        expect(clockTime(13, 30, '24h')).toBe('13:30');
        expect(clockTime(0, 0, '12h')).toBe('12:00 AM');
        expect(clockTime(12, 0, '12h')).toBe('12:00 PM');
        expect(clockTime(23, 59, '12h')).toBe('11:59 PM');
    });

    it('orders days and months as the date format does, and starts the week where the person does', () => {
        expect(calendarFormats({ ...PREFS, dateFormat: 'yyyy-MM-dd' }).locale).toBe('en-GB');
        expect(calendarFormats({ ...PREFS, dateFormat: 'dd.MM.yyyy' }).locale).toBe('en-GB');
        expect(calendarFormats({ ...PREFS, dateFormat: 'MM/dd/yyyy' }).locale).toBe('en-US');
        expect(calendarFormats({ ...PREFS, dateFormat: 'dd.MM.yyyy' }).timeGridHeaderFormat)
            .toEqual({ weekday: 'short', day: 'numeric', month: 'numeric' });
        expect(calendarFormats({ ...PREFS, firstDay: 0 }).firstDay).toBe(0);
    });
});

describe('events', () => {
    const item: CalendarItem = {
        id: 'i1', title: 'Review', start: '2026-12-14T09:00:00Z', end: null, allDay: false, type: 'event',
        status: 'tentative', recurrence: { freq: 'weekly' }, seriesId: 's1',
    };

    it('an item carries its kind, status and repeat as classes, and its fields for the host', () => {
        expect(itemClassNames(item)).toBe('fc-ev-type-event fc-ev-tentative fc-ev-recurring');
        expect(itemClassNames({ type: 'task', status: 'cancelled', recurrence: null })).toBe('fc-ev-type-task fc-ev-cancelled');
        const event = itemEvent(item);
        expect(event.end).toBeUndefined();
        expect(event.extendedProps).toMatchObject({ kind: 'item', seriesId: 's1', parentItemId: null, version: null });
    });

    it('an item sets no editable of its own, so the calendar decides whether it may be moved', () => {
        const event = itemEvent(item);
        expect(Object.keys(event).filter(k => /editable/i.test(k))).toEqual([]);
    });

    it('a holiday is a background over its day, never moved, coloured by the stylesheet', () => {
        const off = holidayEvent({ ruleId: 'r1', ruleLabel: 'New Year', date: '2027-01-01', isWorking: false });
        expect(off).toMatchObject({ id: 'holiday:r1:2027-01-01', display: 'background', allDay: true, editable: false });
        expect(off.className).toBe('fc-ev-holiday-bg fc-ev-holiday-off');
        expect(off).not.toHaveProperty('color');
        const working = holidayEvent({ ruleId: 'r2', ruleLabel: 'Make-up day', date: '2027-01-09', isWorking: true });
        expect(working.className).toBe('fc-ev-holiday-bg fc-ev-holiday-working');
    });
});

describe('calendarOptions', () => {
    const at = new Date('2026-12-14T00:00:00Z');

    it('opens on the view and day asked, in the person’s zone, with FullCalendar’s header off', () => {
        const plugins = [{ name: 'a' }, { name: 'b' }];
        const options = calendarOptions({ prefs: { ...PREFS, tz: 'Europe/Berlin' }, calendar: {}, view: 'timeGridWeek', date: at, canEdit: true, plugins });
        expect(options).toMatchObject({
            initialView: 'timeGridWeek', initialDate: at, headerToolbar: false, timeZone: 'Europe/Berlin', firstDay: 1,
            navLinkDayClick: 'timeGridDay',
        });
        expect(options.plugins).toEqual(plugins);
        expect(options.plugins).not.toBe(plugins);
    });

    it('selecting and moving follow whether the person may edit', () => {
        const reader = calendarOptions({ prefs: PREFS, calendar: {}, view: 'dayGridMonth', date: at, canEdit: false, plugins: [] });
        expect(reader).toMatchObject({ selectable: false, editable: false });
        const editor = calendarOptions({ prefs: PREFS, calendar: {}, view: 'dayGridMonth', date: at, canEdit: true, plugins: [] });
        expect(editor).toMatchObject({ selectable: true, editable: true });
    });
});
