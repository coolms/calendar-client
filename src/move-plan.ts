import { occurrenceSlotOf, rowVersionOf, seriesTargetOf, seriesVersionOf } from './write-versions.js';

/** An item dragged or stretched, as FullCalendar reports it: the fields the plan reads. */
export interface DraggedItem {
    /** The event's id as drawn. */
    readonly id: string;
    /** Its `extendedProps` after the change, as `itemEvent` wrote them. */
    readonly props: Readonly<Record<string, unknown>>;
    readonly start: Date | null;
    readonly end: Date | null;
    /** Whether it now lies in the all-day row: a drag between the row and the hours changes it. */
    readonly allDay: boolean;
    /** Its `extendedProps` and start before the change: the occurrence's slot is read from them. */
    readonly oldProps: Readonly<Record<string, unknown>>;
    readonly oldStart: Date | null;
}

/**
 * What a drag or a stretch asks to be written.
 *
 * - `revert`: nothing; the host puts the event back (the person may not edit, it is not an item, or a time is missing).
 * - `item`: the item itself, by its id and version.
 * - `series`: an occurrence of a series. The host asks the person which: this occurrence alone (an exception at
 *   `instant`), this and the following (a drag only: the series split at `instant`), or the whole series, moved or
 *   stretched (`how`). A stretch has no "this and the following": it changes every occurrence's length.
 */
export type MovePlan =
    | { readonly kind: 'revert' }
    | {
        readonly kind: 'item';
        readonly itemId: string;
        readonly version: number | null;
        /** Absent for a stretch, which keeps the start. */
        readonly start?: string;
        readonly end: string | null;
        readonly allDay: boolean;
    }
    | {
        readonly kind: 'series';
        readonly how: 'move' | 'stretch';
        /** The series to write: its parent when the occurrence is an exception of one. */
        readonly targetId: string;
        /** The occurrence's slot before the change. */
        readonly instant: string;
        readonly start: string;
        readonly end: string | null;
        readonly seriesVersion: number | null;
    };

/** A drawn event: its id and the `extendedProps` `itemEvent` wrote. */
interface Drawn {
    readonly id: string;
    readonly props: Readonly<Record<string, unknown>>;
}

/** The item the drawn event is: the series row an occurrence came from, else the item the event carries. */
function itemIdOf(drawn: Drawn): string {
    const original = drawn.props['originalItemId'];
    const own = drawn.props['itemId'];
    if (typeof original === 'string' && original !== '') return original;
    if (typeof own === 'string' && own !== '') return own;
    return drawn.id;
}

function seriesOf(drawn: Drawn): boolean {
    const series = drawn.props['seriesId'];
    return typeof series === 'string' && series !== '';
}

/**
 * What a click on a drawn event opens: the item to read, and the occurrence's slot when it is one of a series, so the
 * host routes a save or a delete of it through the occurrence (and asks which); null for a holiday, which opens nothing.
 */
export function openTarget(drawn: Drawn & { readonly start: Date | null }): { itemId: string; occurrenceInstant?: string } | null {
    if (drawn.props['kind'] === 'holiday') return null;
    const itemId = itemIdOf(drawn);
    if (!seriesOf(drawn)) return { itemId };
    const instant = occurrenceSlotOf(drawn.props, drawn.start?.toISOString() ?? null);
    return instant === null ? { itemId } : { itemId, occurrenceInstant: instant };
}

/** What a drag asks to be written: a new start and end, and the all-day row it now lies in or not. */
export function dropPlan(drag: DraggedItem, canEdit: boolean): MovePlan {
    if (!canEdit || drag.props['kind'] !== 'item') return { kind: 'revert' };
    const start = drag.start?.toISOString();
    if (start === undefined) return { kind: 'revert' };
    const end = drag.end?.toISOString() ?? null;
    const itemId = itemIdOf(drag);
    if (seriesOf(drag)) {
        const instant = occurrenceSlotOf(drag.oldProps, drag.oldStart?.toISOString() ?? null);
        if (instant === null) return { kind: 'revert' };
        return {
            kind: 'series', how: 'move', targetId: seriesTargetOf(drag.props, itemId), instant, start, end,
            seriesVersion: seriesVersionOf(drag.props),
        };
    }
    return { kind: 'item', itemId, version: rowVersionOf(drag.props), start, end, allDay: drag.allDay };
}

/** What a stretch asks to be written: a new end, the start kept. */
export function stretchPlan(drag: DraggedItem, canEdit: boolean): MovePlan {
    if (!canEdit || drag.props['kind'] !== 'item') return { kind: 'revert' };
    const end = drag.end?.toISOString();
    if (end === undefined) return { kind: 'revert' };
    const itemId = itemIdOf(drag);
    if (seriesOf(drag)) {
        const instant = occurrenceSlotOf(drag.oldProps, drag.oldStart?.toISOString() ?? null);
        const start = drag.start?.toISOString();
        if (instant === null || start === undefined) return { kind: 'revert' };
        return {
            kind: 'series', how: 'stretch', targetId: seriesTargetOf(drag.props, itemId), instant, start, end,
            seriesVersion: seriesVersionOf(drag.props),
        };
    }
    return { kind: 'item', itemId, version: rowVersionOf(drag.props), end, allDay: drag.allDay };
}
