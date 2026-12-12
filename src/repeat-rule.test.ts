import {
    defaultRecurrence,
    detectPreset,
    presetRecurrence,
    readRecurrence,
    recurrenceAnchor,
    type RecurrenceState,
    seriesZone,
    writeRecurrence,
} from './repeat-rule.js';

/** A repeat rule is read and written on the clock of the series' own zone, as the server repeats it. */
describe('repeat rule', () => {
    /** 16:00 UTC on Monday 9 November 2026 is 01:00 on Tuesday the 10th in Tokyo. */
    const START = '2026-11-09T16:00:00.000Z';

    const weekly = (over: Partial<RecurrenceState> = {}): RecurrenceState => ({
        ...defaultRecurrence(START, 'UTC'),
        mode: 'WEEKLY',
        ...over,
    });

    it('repeats an all-day series in UTC, a timed one in its own zone, else its calendar’s', () => {
        expect(seriesZone({ allDay: true, timeZone: 'Asia/Tokyo' }, 'Europe/Berlin')).toBe('UTC');
        expect(seriesZone({ allDay: false, timeZone: 'Asia/Tokyo' }, 'Europe/Berlin')).toBe('Asia/Tokyo');
        expect(seriesZone({ allDay: false, timeZone: null }, 'Europe/Berlin')).toBe('Europe/Berlin');
        expect(seriesZone({ allDay: false }, 'Europe/Berlin')).toBe('Europe/Berlin');
        // The server names the clock itself, by its canonical name: it comes first.
        expect(seriesZone({ allDay: false, effectiveTimeZone: 'Europe/Kyiv', timeZone: 'Europe/Kiev' }, 'UTC')).toBe('Europe/Kyiv');
        expect(seriesZone({ allDay: false, effectiveTimeZone: 'Asia/Tokyo' }, 'Europe/Berlin')).toBe('Asia/Tokyo');
        expect(seriesZone({ allDay: true, effectiveTimeZone: null }, 'Europe/Berlin')).toBe('UTC');
    });

    it('opens on the start’s weekday, day and month in the series’ zone', () => {
        expect(recurrenceAnchor(START, 'UTC')).toEqual({ weekday: 'MO', day: 9, month: 11 });
        expect(recurrenceAnchor(START, 'Asia/Tokyo')).toEqual({ weekday: 'TU', day: 10, month: 11 });
        const tokyo = defaultRecurrence(START, 'Asia/Tokyo');
        expect(tokyo.mode).toBe('NONE');
        expect(tokyo.byWeekdays).toEqual(['TU']);
        expect(tokyo.monthlyAnchor).toEqual({ kind: 'dayOfMonth', day: 10 });
        expect([tokyo.yearMonth, tokyo.yearDay]).toEqual([11, 10]);
    });

    it('writes each frequency, an interval, a count and the left-out occurrences', () => {
        expect(writeRecurrence(defaultRecurrence(START, 'UTC'), 'UTC')).toBeNull();
        expect(writeRecurrence(weekly({ byWeekdays: ['MO', 'WE'], interval: 2 }), 'UTC')).toBe('RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE');
        expect(writeRecurrence(weekly({ mode: 'MONTHLY', monthlyAnchor: { kind: 'weekdayOfMonth', ordinal: -1, weekday: 'FR' } }), 'UTC'))
            .toBe('RRULE:FREQ=MONTHLY;BYDAY=-1FR');
        expect(writeRecurrence(weekly({ mode: 'YEARLY', yearMonth: 3, yearDay: 1, end: { kind: 'afterCount', count: 5 } }), 'UTC'))
            .toBe('RRULE:FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=1;COUNT=5');
        expect(writeRecurrence(weekly({ excludeDates: ['2026-11-16T16:00:00.000Z'] }), 'UTC'))
            .toBe('RRULE:FREQ=WEEKLY;BYDAY=MO\nEXDATE:20261116T160000Z');
        expect(writeRecurrence(weekly({ mode: 'RAW', rawSpec: '  RRULE:FREQ=DAILY;BYSETPOS=1 ' }), 'UTC')).toBe('RRULE:FREQ=DAILY;BYSETPOS=1');
        expect(writeRecurrence(weekly({ mode: 'RAW', rawSpec: '  ' }), 'UTC')).toBeNull();
    });

    it('ends a series at the last second of its end date in the series’ zone, not in UTC', () => {
        const until = (zone: string): string | null => writeRecurrence(weekly({ end: { kind: 'untilDate', date: '2026-12-20' } }), zone);
        expect(until('UTC')).toBe('RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20261220T235959Z');
        // Tokyo is nine hours ahead: an occurrence at 08:00 on the 21st there must not be kept.
        expect(until('Asia/Tokyo')).toBe('RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20261220T145959Z');
        // New York is five hours behind: an occurrence at 19:00 on the 20th there must be kept.
        expect(until('America/New_York')).toBe('RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20261221T045959Z');
        // Santiago's clock skips from midnight to 01:00 on 6 September 2026: the 5th ends at 23:59:59 there, UTC-4.
        expect(writeRecurrence(weekly({ end: { kind: 'untilDate', date: '2026-09-05' } }), 'America/Santiago'))
            .toBe('RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20260906T035959Z');
    });

    it('reads back what it writes, the end date in the series’ zone', () => {
        const zones = ['UTC', 'Asia/Tokyo', 'America/New_York'];
        const states: RecurrenceState[] = [
            weekly({ byWeekdays: ['TU', 'TH'], interval: 3, end: { kind: 'untilDate', date: '2026-12-20' } }),
            weekly({ mode: 'MONTHLY', monthlyAnchor: { kind: 'weekdayOfMonth', ordinal: 2, weekday: 'WE' }, end: { kind: 'afterCount', count: 4 } }),
            weekly({ mode: 'YEARLY', yearMonth: 2, yearDay: 29, excludeDates: ['2028-02-29T16:00:00Z'] }),
        ];
        for (const zone of zones) {
            for (const state of states) {
                const text = writeRecurrence(state, zone) ?? '';
                const back = readRecurrence(text, START, zone);
                expect(back === null ? null : writeRecurrence(back, zone), `${zone}: ${text}`).toBe(text);
            }
        }
        expect(readRecurrence('RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20261221T045959Z', START, 'America/New_York')?.end)
            .toEqual({ kind: 'untilDate', date: '2026-12-20' });
        expect(readRecurrence('FREQ=DAILY', START, 'UTC')?.mode).toBe('DAILY');
    });

    it('reads as nothing the text the form cannot hold', () => {
        for (const text of [
            '',
            'RRULE:FREQ=MONTHLY;BYDAY=MO;BYSETPOS=1',
            'RRULE:FREQ=MONTHLY;BYDAY=1MO,3MO',
            'RRULE:FREQ=WEEKLY;BYDAY=1MO',
            'RRULE:FREQ=DAILY;BYDAY=MO',
            'RRULE:FREQ=DAILY;BYMONTH=3',
            'RRULE:FREQ=WEEKLY;WKST=SU',
            'RRULE:FREQ=HOURLY',
            'RRULE:FREQ=DAILY;INTERVAL=0',
            'RRULE:FREQ=DAILY\nRRULE:FREQ=WEEKLY',
            'RRULE:FREQ=DAILY\nRDATE:20261110T100000Z',
            'RRULE:FREQ=DAILY\nEXDATE;TZID=Europe/Berlin:20261110T100000',
            'RRULE:FREQ=DAILY;UNTIL=20261220',
        ]) {
            expect(readRecurrence(text, START, 'UTC'), JSON.stringify(text)).toBeNull();
        }
    });

    it('offers and recognises the one-click shapes on the start’s day in the series’ zone', () => {
        expect(presetRecurrence('weekly', START, 'Asia/Tokyo')).toBe('RRULE:FREQ=WEEKLY;BYDAY=TU');
        expect(presetRecurrence('weekly', START, 'UTC')).toBe('RRULE:FREQ=WEEKLY;BYDAY=MO');
        expect(presetRecurrence('monthly', START, 'Asia/Tokyo')).toBe('RRULE:FREQ=MONTHLY;BYMONTHDAY=10');
        expect(presetRecurrence('yearly', START, 'Asia/Tokyo')).toBe('RRULE:FREQ=YEARLY;BYMONTH=11;BYMONTHDAY=10');
        expect(presetRecurrence('none', START, 'UTC')).toBeNull();
        expect(presetRecurrence('custom', START, 'UTC')).toBeNull();

        expect(detectPreset('RRULE:FREQ=WEEKLY;BYDAY=TU', START, 'Asia/Tokyo')).toBe('weekly');
        expect(detectPreset('RRULE:FREQ=WEEKLY;BYDAY=TU', START, 'UTC')).toBe('custom');
        expect(detectPreset('RRULE:FREQ=MONTHLY;BYMONTHDAY=10', START, 'Asia/Tokyo')).toBe('monthly');
        expect(detectPreset('RRULE:FREQ=YEARLY;BYMONTH=11;BYMONTHDAY=10', START, 'Asia/Tokyo')).toBe('yearly');
        expect(detectPreset('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', START, 'UTC')).toBe('weekdays');
        expect(detectPreset('RRULE:FREQ=DAILY', START, 'UTC')).toBe('daily');
        expect(detectPreset(null, START, 'UTC')).toBe('none');
        expect(detectPreset('RRULE:FREQ=DAILY;INTERVAL=2', START, 'UTC')).toBe('custom');
        expect(detectPreset('RRULE:FREQ=DAILY;COUNT=3', START, 'UTC')).toBe('custom');
        expect(detectPreset('RRULE:FREQ=DAILY\nEXDATE:20261110T160000Z', START, 'UTC')).toBe('custom');
        for (const key of ['daily', 'weekly', 'monthly', 'yearly', 'weekdays'] as const) {
            expect(detectPreset(presetRecurrence(key, START, 'Asia/Tokyo'), START, 'Asia/Tokyo')).toBe(key);
        }
    });
});
