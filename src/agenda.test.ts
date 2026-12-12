import { agendaDays, entryDates } from './agenda.js';

/** The agenda's days: which date an item falls on, in which zone, and in which order a day lists them. */
describe('agendaDays', () => {
    type Item = { id: string; start: string; end?: string | null; allDay: boolean; title?: string; tz?: string };
    const zoneOf = (item: Item): string => item.tz ?? 'UTC';
    const ids = (days: ReturnType<typeof agendaDays<Item>>) => days.map(d => [d.date, d.items.map(i => i.id)]);

    it('places a timed item on the date of its start in the zone the calendar is shown in', () => {
        // 16:00 UTC on the 9th is 01:00 on the 10th in Tokyo.
        const item: Item = { id: 't', start: '2026-11-09T16:00:00Z', allDay: false };
        expect(ids(agendaDays([item], '2026-11-09', 3, 'Asia/Tokyo', zoneOf))).toEqual([['2026-11-10', ['t']]]);
        expect(ids(agendaDays([item], '2026-11-09', 3, 'UTC', zoneOf))).toEqual([['2026-11-09', ['t']]]);
    });

    it('shows an all-day item on each date it covers, its end exclusive', () => {
        const item: Item = { id: 'a', start: '2026-11-09', end: '2026-11-12', allDay: true };
        expect(ids(agendaDays([item], '2026-11-08', 6, 'UTC', zoneOf)))
            .toEqual([['2026-11-09', ['a']], ['2026-11-10', ['a']], ['2026-11-11', ['a']]]);
    });

    it('reads an all-day instant in its own calendar’s zone, so a person west of it does not see it a day early', () => {
        // Midnight of the 10th in Moscow is 21:00 UTC on the 9th; a list shown in New York still puts it on the 10th.
        const item: Item = { id: 'm', start: '2026-11-10T00:00:00+03:00', end: '2026-11-11T00:00:00+03:00', allDay: true, tz: 'Europe/Moscow' };
        expect(ids(agendaDays([item], '2026-11-08', 5, 'America/New_York', zoneOf))).toEqual([['2026-11-10', ['m']]]);
        expect(entryDates(item, 'America/New_York', 'UTC')).toEqual(['2026-11-09']);
    });

    it('takes each item’s own calendar zone, as an agenda of several calendars must', () => {
        const moscow: Item = { id: 'm', start: '2026-11-10T00:00:00+03:00', allDay: true, tz: 'Europe/Moscow' };
        const london: Item = { id: 'l', start: '2026-11-10T00:00:00+00:00', allDay: true, tz: 'Europe/London' };
        // Both on the 10th, each in its own zone; ordered by their start instants, Moscow's midnight being the earlier.
        expect(ids(agendaDays([london, moscow], '2026-11-09', 3, 'UTC', zoneOf))).toEqual([['2026-11-10', ['m', 'l']]]);
    });

    it('lists a day all-day items first, then by start, then by title', () => {
        const items: Item[] = [
            { id: 'late', start: '2026-11-09T15:00:00Z', allDay: false, title: 'A' },
            { id: 'early-b', start: '2026-11-09T09:00:00Z', allDay: false, title: 'B' },
            { id: 'early-a', start: '2026-11-09T09:00:00Z', allDay: false, title: 'A' },
            { id: 'all-day', start: '2026-11-09', allDay: true, title: 'Z' },
        ];
        expect(ids(agendaDays(items, '2026-11-09', 1, 'UTC', zoneOf))).toEqual([['2026-11-09', ['all-day', 'early-a', 'early-b', 'late']]]);
    });

    it('keeps to its window and leaves out the days with nothing', () => {
        const items: Item[] = [
            { id: 'before', start: '2026-11-08T10:00:00Z', allDay: false },
            { id: 'in', start: '2026-11-10T10:00:00Z', allDay: false },
            { id: 'after', start: '2026-11-12T10:00:00Z', allDay: false },
        ];
        expect(ids(agendaDays(items, '2026-11-09', 3, 'UTC', zoneOf))).toEqual([['2026-11-10', ['in']]]);
        expect(agendaDays([], '2026-11-09', 14, 'UTC', zoneOf)).toEqual([]);
    });
});
