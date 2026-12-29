import { calendarOptions } from './options.js';
import { rangeTitle, viewTitle } from './view-title.js';
import { writtenDate, writtenDayMonth } from './written-date.js';

/** Every format a person can choose, with 29 December 2026 in it, whole and without the year. */
const FORMATS = [
    ['yyyy-MM-dd', '2026-12-29', '12-29'],
    ['dd.MM.yyyy', '29.12.2026', '29.12'],
    ['dd/MM/yyyy', '29/12/2026', '29/12'],
    ['MM/dd/yyyy', '12/29/2026', '12/29'],
    ['dd MMM yyyy', '29 Dec 2026', '29 Dec'],
    ['MMM d, yyyy', 'Dec 29, 2026', 'Dec 29'],
    ['d MMM yyyy', '29 Dec 2026', '29 Dec'],
] as const;

describe('a date in the person\u2019s format', () => {
    it.each(FORMATS)('%s: whole and without the year', (format, whole, dayMonth) => {
        expect(writtenDate('2026-12-29', format, 'en')).toBe(whole);
        expect(writtenDayMonth('2026-12-29', format, 'en')).toBe(dayMonth);
    });

    it('the month is named in the language, and a letter of its name is no token', () => {
        expect(writtenDate('2026-12-05', 'd MMM yyyy', 'fr')).toBe('5 d\u00e9c. 2026');
        expect(writtenDate('2026-01-02', '', 'en')).toBe('2026-01-02');
    });

    it('September has one short name in English, in the title and under it, whichever English is asked for', () => {
        const day = { date: { marker: new Date('2026-09-29T00:00:00Z') } };
        for (const [format, whole, dayMonth] of [['dd MMM yyyy', '29 Sep 2026', '29 Sep'], ['MMM d, yyyy', 'Sep 29, 2026', 'Sep 29']] as const) {
            const options = calendarOptions({ prefs: { timeFormat: '24h', dateFormat: format, firstDay: 1, tz: 'UTC' }, calendar: {}, view: 'timeGridDay', date: new Date(0), canEdit: false, plugins: [] });
            expect(options.listDayAltFormat(day)).toBe(whole);
            expect(options.monthStartFormat(day)).toBe(dayMonth);
            expect(options.views.timeGridDay.dayHeaderFormat(day)).toBe(`Tue ${dayMonth}`);
            for (const language of ['en', 'en-GB', 'en-US', 'en-u-hc-h23']) {
                expect(viewTitle('timeGridDay', new Date('2026-09-29T00:00:00Z'), new Date('2026-09-30T00:00:00Z'), 'UTC', language, 'to', format)).toBe(`Tuesday ${whole}`);
            }
        }
    });

    it.each(FORMATS)('%s: the calendar writes every date it draws in it, the title included', (format, whole, dayMonth) => {
        const options = calendarOptions({ prefs: { timeFormat: '24h', dateFormat: format, firstDay: 1, tz: 'Asia/Tokyo' }, calendar: {}, view: 'timeGridWeek', date: new Date(0), canEdit: false, plugins: [] });
        // As FullCalendar hands a day over: the clock of the zone shown, as if in UTC.
        const day = { date: { marker: new Date('2026-12-29T00:00:00Z') } };
        expect(options.listDayAltFormat(day)).toBe(whole);
        expect(options.popoverFormat(day)).toBe(whole);
        expect(options.monthStartFormat(day)).toBe(dayMonth);
        expect(options.views.timeGridWeek.dayHeaderFormat(day)).toBe(`Tue ${dayMonth}`);
        expect(options.views.timeGridDay.dayHeaderFormat(day)).toBe(`Tue ${dayMonth}`);

        expect(rangeTitle('2026-12-29', '2027-01-27', 'en', 'to', format)).toBe(`${whole} to ${writtenDate('2027-01-27', format, 'en')}`);
        expect(rangeTitle('2026-12-29', '2026-12-29', 'en', 'to', format)).toBe(whole);
        // 29 December begins in Tokyo on the 28th, 15:00 UTC.
        const start = new Date('2026-12-28T15:00:00Z');
        expect(viewTitle('timeGridDay', start, new Date('2026-12-29T15:00:00Z'), 'Asia/Tokyo', 'en', 'to', format)).toBe(`Tuesday ${whole}`);
        expect(viewTitle('timeGridWeek', start, new Date('2027-01-04T15:00:00Z'), 'Asia/Tokyo', 'en', 'to', format)).toBe(`${whole} to ${writtenDate('2027-01-04', format, 'en')}`);
        expect(viewTitle('dayGridMonth', start, new Date('2027-01-31T15:00:00Z'), 'Asia/Tokyo', 'en', 'to', format)).toBe('December 2026');
    });
});
