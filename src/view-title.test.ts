import { viewTitle } from './view-title.js';

/**
 * FullCalendar 7 hands the host true instants for a named timeZone, the moment a period begins in the zone the calendar
 * is shown in. Every instant here is a Tokyo midnight, which is the previous day for any clock west of Tokyo; each case
 * checks the process would indeed put it there, so a case cannot pass by accident in a process already in that zone.
 */
describe('viewTitle', () => {
    /** Deliberately not the process's zone, so a render in the process's zone cannot pass. */
    const ZONE = 'Asia/Tokyo';

    /** Midnight of a Tokyo calendar day, as the instant FullCalendar would hand over. */
    const tokyoMidnight = (y: number, m: number, d: number): Date => new Date(Date.UTC(y, m - 1, d - 1, 15, 0, 0));

    const utc = (y: number, m: number, d: number, opts: Intl.DateTimeFormatOptions): string =>
        new Date(Date.UTC(y, m - 1, d)).toLocaleString('en', { ...opts, timeZone: 'UTC' });

    it('titles the month view with the month in the calendar’s zone, not the process’s', () => {
        // Tokyo's 1 September begins on 31 August, 15:00 UTC.
        const start = tokyoMidnight(2026, 9, 1);
        expect(start.getMonth(), 'vacuous unless the process puts the instant in the previous month').not.toBe(8);

        const title = viewTitle('dayGridMonth', start, tokyoMidnight(2026, 10, 1), ZONE, 'en');
        expect(title).toBe(utc(2026, 9, 1, { month: 'long', year: 'numeric' }));
        expect(title).not.toBe(utc(2026, 8, 1, { month: 'long', year: 'numeric' }));
    });

    it('titles the day view with the day in the calendar’s zone', () => {
        // Tokyo's Tuesday 15 September begins on Monday the 14th, 15:00 UTC.
        const start = tokyoMidnight(2026, 9, 15);
        expect(start.getDate(), 'vacuous unless the process puts the instant on the previous day').not.toBe(15);

        const opts: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
        const title = viewTitle('timeGridDay', start, tokyoMidnight(2026, 9, 16), ZONE, 'en');
        expect(title).toBe(utc(2026, 9, 15, opts));
        expect(title).not.toBe(utc(2026, 9, 14, opts));
    });

    it('titles a week inside one month with its first and last day, the exclusive end stepped back', () => {
        const title = viewTitle('timeGridWeek', tokyoMidnight(2026, 9, 7), tokyoMidnight(2026, 9, 14), ZONE, 'en');
        expect(title).toBe(`${utc(2026, 9, 7, { month: 'long' })} 7 – 13, 2026`);
    });

    it('titles a week that crosses a month with both ends spelled out', () => {
        const title = viewTitle('timeGridWeek', tokyoMidnight(2026, 9, 28), tokyoMidnight(2026, 10, 5), ZONE, 'en');
        const fmt: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
        expect(title).toBe(`${utc(2026, 9, 28, fmt)} – ${utc(2026, 10, 4, fmt)}`);
    });

    it('writes the names in the interface language, whatever the process’s is', () => {
        const start = tokyoMidnight(2026, 9, 15);
        const day = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' } as const;
        for (const language of ['de', 'fr', 'en']) {
            expect(viewTitle('timeGridDay', start, tokyoMidnight(2026, 9, 16), ZONE, language))
                .toBe(new Date(Date.UTC(2026, 8, 15)).toLocaleString(language, day));
        }
        expect(viewTitle('timeGridDay', start, tokyoMidnight(2026, 9, 16), ZONE, 'de')).toContain('Dienstag');
        expect(viewTitle('timeGridWeek', tokyoMidnight(2026, 9, 7), tokyoMidnight(2026, 9, 14), ZONE, 'fr')).toContain('septembre');
    });

    it('reads the bounds in the process’s own zone when the calendar is shown in it (‘local’)', () => {
        const start = new Date(2026, 8, 15, 0, 0, 0);
        const opts = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' } as const;
        expect(viewTitle('timeGridDay', start, new Date(2026, 8, 16, 0, 0, 0), 'local', 'en'))
            .toBe(new Date(Date.UTC(2026, 8, 15)).toLocaleString('en', opts));
    });
});
