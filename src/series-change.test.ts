import { dateOnClock, formatDayKey, seriesChangeLeaves } from './series-change.js';

/**
 * A change of a series the server refuses (409) because it would leave occurrences edited one by one, or skipped
 * dates, on no slot: read off the answer's status and body; the host puts it to the person in its own words.
 */
describe('what a refused series change would leave behind', () => {
    it('reads the 409 of this type: its edited occurrences and its skip dates', () => {
        const left = seriesChangeLeaves(409, {
            type: '/errors/series-change-leaves-occurrences',
            exceptions: [{ id: 'e1', recurrenceInstant: '2026-11-09T10:00:00+00:00', start: '2026-11-09T11:00:00+00:00', end: null, title: 'Review' }],
            skipDates: ['2026-11-16T10:00:00+00:00'],
        });

        expect(left).toEqual({
            exceptions: [{ id: 'e1', start: '2026-11-09T11:00:00+00:00', title: 'Review' }],
            skipDates: ['2026-11-16T10:00:00+00:00'],
        });
    });

    it('anything else is not this: another 409, a 412, an answer with no body', () => {
        expect(seriesChangeLeaves(409, { type: '/errors/conflict' })).toBeNull();
        expect(seriesChangeLeaves(412, { type: '/errors/series-change-leaves-occurrences' })).toBeNull();
        expect(seriesChangeLeaves(0, null)).toBeNull();
        expect(seriesChangeLeaves(409, 'not json')).toBeNull();
    });

    it('a title that is not text reads as none, so the host can call it untitled', () => {
        const left = seriesChangeLeaves(409, {
            type: '/errors/series-change-leaves-occurrences',
            exceptions: [{ id: 'e2', start: '2026-11-23T11:00:00+00:00', title: null }],
        });
        expect(left?.exceptions[0].title).toBe('');
        expect(left?.skipDates).toEqual([]);
    });

    it('dates an event by the day it falls on where the calendar is shown, in the person’s date pattern', () => {
        // 22:30 UTC on the 20th is 01:30 on the 21st in Moscow (UTC+3), and still the 20th in UTC.
        expect(dateOnClock('Europe/Moscow', 'dd.MM.yyyy')('2026-10-20T22:30:00+00:00')).toBe('21.10.2026');
        expect(dateOnClock('UTC', 'dd.MM.yyyy')('2026-10-20T22:30:00+00:00')).toBe('20.10.2026');
        expect(dateOnClock('America/New_York', 'MM/dd/yyyy')('2026-10-21T02:00:00+00:00')).toBe('10/20/2026');
        expect(dateOnClock('UTC', 'yyyy-MM-dd')('not a date at all')).toBe('not a date');
    });

    it('writes a day in the patterns a person may choose', () => {
        expect(formatDayKey('2026-03-05', 'yyyy-MM-dd')).toBe('2026-03-05');
        expect(formatDayKey('2026-03-05', 'dd.MM.yyyy')).toBe('05.03.2026');
        expect(formatDayKey('2026-03-05', 'MM/dd/yyyy')).toBe('03/05/2026');
        expect(formatDayKey('2026-03-05', 'd.M.yyyy')).toBe('5.3.2026');
    });
});
