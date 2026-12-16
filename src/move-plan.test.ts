import { dropPlan, openTarget, stretchPlan, type DraggedItem } from './move-plan.js';

/** A drag or a stretch, and what it asks to be written: the item, a series question, or nothing. */
describe('move plans', () => {
    const at = (iso: string): Date => new Date(iso);
    const item = (over: Partial<DraggedItem> = {}): DraggedItem => ({
        id: 'i1',
        props: { kind: 'item', itemId: 'i1', version: 4, seriesId: null },
        start: at('2026-11-10T10:00:00Z'),
        end: at('2026-11-10T11:00:00Z'),
        startStr: '2026-11-10T13:00:00+03:00',
        endStr: '2026-11-10T14:00:00+03:00',
        allDay: false,
        oldProps: { kind: 'item' },
        oldStart: at('2026-11-09T10:00:00Z'),
        oldAllDay: false,
        ...over,
    });
    const occurrence = (props: Record<string, unknown> = {}, oldProps: Record<string, unknown> = {}): DraggedItem => item({
        id: 'i1:2026-11-09',
        props: { kind: 'item', itemId: 'i1', originalItemId: 'i1', seriesId: 'i1', version: 4, seriesVersion: 9, ...props },
        oldProps: { kind: 'item', recurrenceInstant: '2026-11-09T10:00:00.000Z', ...oldProps },
    });

    it('puts the event back when the person may not edit, it is not an item, or a time is missing', () => {
        expect(dropPlan(item(), false)).toEqual({ kind: 'revert' });
        expect(dropPlan(item({ props: { kind: 'holiday' } }), true)).toEqual({ kind: 'revert' });
        expect(dropPlan(item({ start: null }), true)).toEqual({ kind: 'revert' });
        expect(stretchPlan(item({ end: null }), true)).toEqual({ kind: 'revert' });
    });

    it('a dragged item is written itself, with its version, its new times and the row it lies in', () => {
        expect(dropPlan(item(), true)).toEqual({
            kind: 'item', itemId: 'i1', version: 4,
            start: '2026-11-10T10:00:00.000Z', end: '2026-11-10T11:00:00.000Z', allDay: false,
        });
        expect(dropPlan(item({ end: null }), true)).toMatchObject({ kind: 'item', end: null });
    });

    // Drawn in Moscow: the midnight of 10 November there is the evening of the 9th in UTC.
    const allDay = (over: Partial<DraggedItem> = {}): DraggedItem => item({
        start: at('2026-11-09T21:00:00Z'), end: at('2026-11-11T21:00:00Z'), startStr: '2026-11-10', endStr: '2026-11-12',
        allDay: true, oldAllDay: true, ...over,
    });

    it('an all-day item is written with its dates, the end exclusive, whatever the zone it is drawn in', () => {
        expect(dropPlan(allDay(), true)).toEqual({ kind: 'item', itemId: 'i1', version: 4, start: '2026-11-10', end: '2026-11-12', allDay: true });
        expect(dropPlan(allDay({ end: null, endStr: '' }), true)).toMatchObject({ start: '2026-11-10', end: null });
        expect(stretchPlan(allDay(), true)).toEqual({ kind: 'item', itemId: 'i1', version: 4, end: '2026-11-12', allDay: true });
        const { props, oldProps } = occurrence();
        expect(dropPlan(allDay({ props, oldProps }), true)).toMatchObject({ kind: 'series', start: '2026-11-10', end: '2026-11-12', allDay: true });
        expect(stretchPlan(allDay({ props, oldProps }), true)).toMatchObject({ kind: 'series', start: '2026-11-10', end: '2026-11-12', allDay: true });
    });

    it('an item dragged between the all-day row and the hours, which has no end then, is written a day or an hour long', () => {
        expect(dropPlan(allDay({ end: null, endStr: '', oldAllDay: false, startStr: '2026-12-31' }), true)).toMatchObject({ start: '2026-12-31', end: '2027-01-01', allDay: true });
        expect(dropPlan(item({ end: null, endStr: '', oldAllDay: true }), true))
            .toMatchObject({ start: '2026-11-10T10:00:00.000Z', end: '2026-11-10T11:00:00.000Z', allDay: false });
    });

    it('a stretched item keeps its start: only its end and its row are written', () => {
        const plan = stretchPlan(item(), true);
        expect(plan).toEqual({ kind: 'item', itemId: 'i1', version: 4, end: '2026-11-10T11:00:00.000Z', allDay: false });
        expect('start' in plan).toBe(false);
    });

    it('the item is the series row an occurrence came from, else the item the event carries, else its drawn id', () => {
        expect(dropPlan(item({ id: 'cal/i1', props: { kind: 'item', itemId: 'i1' } }), true)).toMatchObject({ itemId: 'i1' });
        expect(dropPlan(item({ id: 'x', props: { kind: 'item' } }), true)).toMatchObject({ itemId: 'x' });
    });

    it('a dragged occurrence of a series asks which, at the slot it had before the drag, with the series version', () => {
        expect(dropPlan(occurrence(), true)).toEqual({
            kind: 'series', how: 'move', targetId: 'i1', instant: '2026-11-09T10:00:00.000Z',
            start: '2026-11-10T10:00:00.000Z', end: '2026-11-10T11:00:00.000Z', allDay: false, seriesVersion: 9,
        });
    });

    it('an occurrence edited on its own writes to the series it belongs to, not to its own row', () => {
        expect(dropPlan(occurrence({ parentItemId: 'series-1' }), true)).toMatchObject({ kind: 'series', targetId: 'series-1' });
    });

    it('without a recorded slot the slot is its start before the drag; with neither, the event goes back', () => {
        expect(dropPlan(occurrence({}, { recurrenceInstant: null }), true))
            .toMatchObject({ kind: 'series', instant: '2026-11-09T10:00:00.000Z' });
        expect(dropPlan({ ...occurrence({}, { recurrenceInstant: null }), oldStart: null }, true)).toEqual({ kind: 'revert' });
    });

    it('an occurrence edited on its own with no recorded slot has none: its start is no slot of the series', () => {
        expect(dropPlan(occurrence({ parentItemId: 'series-1' }, { recurrenceInstant: null, parentItemId: 'series-1' }), true))
            .toEqual({ kind: 'revert' });
    });

    it('a stretched occurrence asks which too, as a stretch of the series', () => {
        expect(stretchPlan(occurrence(), true)).toMatchObject({ kind: 'series', how: 'stretch', end: '2026-11-10T11:00:00.000Z' });
    });

    it('a click opens the item, and for an occurrence its slot; a holiday opens nothing', () => {
        expect(openTarget({ id: 'h', props: { kind: 'holiday' }, start: null })).toBeNull();
        expect(openTarget({ id: 'i1', props: { kind: 'item', itemId: 'i1', seriesId: null }, start: null })).toEqual({ itemId: 'i1' });
        expect(openTarget({ id: 'x', props: { kind: 'item', originalItemId: 'i1', seriesId: 'i1', recurrenceInstant: '2026-11-09T10:00:00.000Z' }, start: null }))
            .toEqual({ itemId: 'i1', occurrenceInstant: '2026-11-09T10:00:00.000Z' });
        expect(openTarget({ id: 'x', props: { kind: 'item', originalItemId: 'i1', seriesId: 'i1', parentItemId: 'p1' }, start: at('2026-11-09T11:00:00Z') }))
            .toEqual({ itemId: 'i1' });
    });
});
