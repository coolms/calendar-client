import css from '../calendar.css?raw';
import { calendarFormats, clockTime } from './format.js';
import { allDayDates, dateIn } from './all-day.js';
import { holidayEvent, itemClassNames, itemEvent, itemTitle, type ItemEventSetup } from './events.js';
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
        expect(calendarFormats({ ...PREFS, dateFormat: 'd MMM yyyy' }).locale).toBe('en-GB');
        expect(calendarFormats({ ...PREFS, dateFormat: 'MMM d, yyyy' }).locale).toBe('en-US');
        expect(calendarFormats({ ...PREFS, firstDay: 0 }).firstDay).toBe(0);
        // A locale whose week starts on Saturday: the week starts there, with no override in the host.
        expect(calendarFormats({ ...PREFS, firstDay: 6 }).firstDay).toBe(6);
        expect(calendarOptions({ prefs: { ...PREFS, firstDay: 6 }, calendar: {}, view: 'timeGridWeek', date: new Date(0), canEdit: false, plugins: [] }).firstDay).toBe(6);
    });
});

describe('events', () => {
    const item: CalendarItem = {
        id: 'i1', title: 'Review', start: '2026-12-14T09:00:00Z', end: null, allDay: false, type: 'event',
        status: 'tentative', recurrence: { freq: 'weekly' }, seriesId: 's1',
    };
    const setup: ItemEventSetup = { words: { busy: 'Busy', untitled: 'Untitled' }, calendarZone: 'Europe/Moscow' };

    it('an item carries its kind, status and repeat as classes, and its fields for the host', () => {
        expect(itemClassNames(item)).toBe('fc-ev-type-event fc-ev-tentative fc-ev-recurring');
        expect(itemClassNames({ type: 'task', status: 'cancelled', recurrence: null })).toBe('fc-ev-type-task fc-ev-cancelled');
        const event = itemEvent(item, setup);
        expect(event.id).toBe('i1');
        expect(event.title).toBe('Review');
        expect(event.start).toBe('2026-12-14T09:00:00Z');
        expect(event.end).toBeUndefined();
        expect(event.extendedProps).toMatchObject({ kind: 'item', itemId: 'i1', detailsHidden: false, seriesId: 's1', parentItemId: null, version: null });
    });

    it('an item kept from the reader is Busy whatever it says; an empty title is the untitled word; the words are the host’s', () => {
        const words = { busy: 'Besetzt', untitled: 'Ohne Titel' };
        expect(itemTitle({ title: null, detailsHidden: true }, words)).toBe('Besetzt');
        expect(itemTitle({ title: 'Salary review', detailsHidden: true }, words)).toBe('Besetzt');
        expect(itemTitle({ title: '   ' }, words)).toBe('Ohne Titel');
        expect(itemTitle({ title: null }, words)).toBe('Ohne Titel');
        expect(itemTitle({ title: ' Review ', detailsHidden: false }, words)).toBe(' Review ');
        const hidden = itemEvent({ ...item, title: null, detailsHidden: true }, setup);
        expect(hidden.title).toBe('Busy');
        expect(hidden.extendedProps['detailsHidden']).toBe(true);
    });

    it('an all-day item covers its start date up to, not including, its end date; with no end, its start date alone', () => {
        expect(allDayDates({ start: '2026-10-08', end: '2026-10-10' }, 'UTC')).toEqual(['2026-10-08', '2026-10-09']);
        expect(allDayDates({ start: '2026-10-08', end: null }, 'UTC')).toEqual(['2026-10-08']);
        expect(allDayDates({ start: '2026-10-08', end: '2026-10-08' }, 'UTC')).toEqual(['2026-10-08']);
        expect(allDayDates({ start: '2026-12-31', end: '2027-01-02' }, 'UTC')).toEqual(['2026-12-31', '2027-01-01']);
    });

    it('an all-day instant is read as a date in the calendar’s zone, never UTC: midnight in Moscow is still that day there', () => {
        expect(dateIn('Europe/Moscow', '2026-10-05T21:00:00Z')).toBe('2026-10-06');
        expect(dateIn('UTC', '2026-10-05T21:00:00Z')).toBe('2026-10-05');
        expect(allDayDates({ start: '2026-10-06T00:00:00+03:00', end: '2026-10-07T00:00:00+03:00' }, 'Europe/Moscow')).toEqual(['2026-10-06']);
        expect(allDayDates({ start: '2026-10-08T00:00:00-07:00', end: '2026-10-10T00:00:00-07:00' }, 'America/Los_Angeles'))
            .toEqual(['2026-10-08', '2026-10-09']);
    });

    it('an all-day item reaches FullCalendar as bare dates, its end the day after its last, so no display zone moves it', () => {
        const allDay = itemEvent({ ...item, allDay: true, start: '2026-10-06T00:00:00+03:00', end: '2026-10-08T00:00:00+03:00' }, setup);
        expect(allDay.start).toBe('2026-10-06');
        expect(allDay.end).toBe('2026-10-08');
        const oneDay = itemEvent({ ...item, allDay: true, start: '2026-10-06T00:00:00+03:00', end: null }, setup);
        expect(oneDay.start).toBe('2026-10-06');
        expect(oneDay.end).toBe('2026-10-07');
    });

    it('with a calendarId, the event id names the calendar too, and the item id stays in extendedProps', () => {
        const event = itemEvent(item, { ...setup, calendarId: 'c9' });
        expect(event.id).toBe('c9/i1');
        expect(event.extendedProps['itemId']).toBe('i1');
    });

    it('an item with no end or no colour has no end or color key at all, never one present as undefined', () => {
        const bare = itemEvent({ ...item, end: null, color: null }, setup);
        expect('end' in bare).toBe(false);
        expect('color' in bare).toBe(false);
        expect(Object.values(bare).includes(undefined)).toBe(false);
        const full = itemEvent({ ...item, end: '2026-12-14T10:00:00Z', color: '#0a7' }, setup);
        expect(full).toMatchObject({ end: '2026-12-14T10:00:00Z', color: '#0a7' });
    });

    it('an item sets no editable of its own, so the calendar decides whether it may be moved', () => {
        const event = itemEvent(item, setup);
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

    it('marks a filled block, so a repeating item is striped on blocks only, never across a list row', () => {
        expect(calendarOptions({ prefs: PREFS, calendar: {}, view: 'timeGridWeek', date: at, canEdit: false, plugins: [] }).blockEventClass).toBe('fc-ev-block');
        const striped = [...css.matchAll(/([^{}]+)\{[^}]*repeating-linear-gradient/g)].map((rule) => (rule[1] ?? '').replace(/\/\*[\s\S]*?\*\//g, '').trim());
        expect(striped).toEqual(['.cms-calendar .fc-ev-recurring.fc-ev-block']);
    });

    it('names each view, so the Day view alone has no today tint', () => {
        const options = calendarOptions({ prefs: PREFS, calendar: {}, view: 'timeGridDay', date: at, canEdit: false, plugins: [] });
        expect(options.viewClass({ view: { type: 'timeGridDay' } })).toBe('cms-view-timeGridDay');
        expect(options.viewClass({ view: { type: 'timeGridWeek' } })).toBe('cms-view-timeGridWeek');
        expect(options.buttonClass({ buttonGroup: null })).toBe('cms-calendar-button');
        expect(options.buttonClass({ buttonGroup: {} })).toBe('cms-calendar-button cms-calendar-button--grouped');
        expect(css).toMatch(/\.cms-calendar \.cms-view-timeGridDay \{\s*--fc-classic-today: transparent;\s*\}/);
    });

    it("a list's row names its time and its title, so a long name wraps and the time takes a phone's width no longer", () => {
        const { views } = calendarOptions({ prefs: PREFS, calendar: {}, view: 'dayGridMonth', date: at, canEdit: false, plugins: [] });
        expect(views.list).toEqual({ listItemEventTimeClass: 'cms-calendar-list-time', listItemEventTitleClass: 'cms-calendar-list-title' });
        expect(css).toMatch(/\.cms-calendar \.cms-calendar-list-title \{[^}]*white-space: normal;[^}]*overflow-wrap: anywhere;/);
        expect(css).toMatch(/@media \(max-width: 599px\) \{\s*\.cms-calendar \.cms-calendar-list-time \{[^}]*width: auto;/);
    });

    it("the chosen view's button, filled with the accent, takes the text that reads on it", () => {
        const rule = /\.cms-calendar button:is\(([^{]*)\) \{\s*--fc-classic-button-foreground: var\(--cms-accent-fg, #1a1a1a\);\s*\}/.exec(css);
        expect(rule?.[1]).toContain("[aria-pressed='true']");
        expect(rule?.[1]).toContain(":enabled:hover");
    });

    it('selecting and moving follow whether the person may edit', () => {
        const reader = calendarOptions({ prefs: PREFS, calendar: {}, view: 'dayGridMonth', date: at, canEdit: false, plugins: [] });
        expect(reader).toMatchObject({ selectable: false, editable: false });
        const editor = calendarOptions({ prefs: PREFS, calendar: {}, view: 'dayGridMonth', date: at, canEdit: true, plugins: [] });
        expect(editor).toMatchObject({ selectable: true, editable: true });
    });
});
