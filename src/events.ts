import type { CalendarItem, Holiday } from './types.js';

/** An event as FullCalendar takes it, the fields this client sets; it fits a renderer's own event input by shape. */
export interface CalendarEventInput {
    readonly id: string;
    readonly title: string;
    readonly start: string;
    readonly end?: string;
    readonly allDay: boolean;
    readonly color?: string;
    readonly className: string;
    readonly display?: 'background';
    /** Set on a holiday only (never moved); an item leaves it to the calendar's `editable`. */
    readonly editable?: boolean;
    readonly extendedProps: Readonly<Record<string, unknown>>;
}

/** The classes an item is drawn with: its kind, and whether it is tentative, cancelled or repeating. */
export function itemClassNames(item: Pick<CalendarItem, 'type' | 'status' | 'recurrence'>): string {
    const classes = [`fc-ev-type-${item.type}`];
    if (item.status === 'tentative') classes.push('fc-ev-tentative');
    if (item.status === 'cancelled') classes.push('fc-ev-cancelled');
    if (item.recurrence) classes.push('fc-ev-recurring');
    return classes.join(' ');
}

/**
 * A calendar item as FullCalendar draws it. Whether it may be moved is the calendar's (its `editable` option, from
 * `canEdit`): the event sets no `editable` of its own, since FullCalendar takes an event's over the calendar's and a
 * person who may only read could then drag it. The item's own fields travel in `extendedProps`, with `kind: 'item'`,
 * for the host's handlers to read.
 */
export function itemEvent(item: CalendarItem): CalendarEventInput {
    return {
        id: item.id,
        title: item.title,
        start: item.start,
        end: item.end ?? undefined,
        allDay: item.allDay,
        color: item.color ?? undefined,
        className: itemClassNames(item),
        extendedProps: {
            kind: 'item',
            description: item.description,
            location: item.location,
            visibility: item.visibility,
            status: item.status,
            organizerId: item.organizerId,
            originalItemId: item.originalItemId,
            type: item.type,
            recurrence: item.recurrence,
            seriesId: item.seriesId ?? null,
            parentItemId: item.parentItemId ?? null,
            version: item.version ?? null,
            seriesVersion: item.seriesVersion ?? null,
            recurrenceInstant: item.recurrenceInstant ?? null,
        },
    };
}

/**
 * A holiday as a background over its day, never moved. Its colour is the stylesheet's (`fc-ev-holiday-off` or
 * `fc-ev-holiday-working`, on the design tokens), so both themes draw it from one definition.
 */
export function holidayEvent(holiday: Holiday): CalendarEventInput {
    return {
        id: `holiday:${holiday.ruleId}:${holiday.date}`,
        title: holiday.ruleLabel,
        start: holiday.date,
        allDay: true,
        display: 'background',
        className: 'fc-ev-holiday-bg ' + (holiday.isWorking ? 'fc-ev-holiday-working' : 'fc-ev-holiday-off'),
        editable: false,
        extendedProps: { kind: 'holiday', ruleId: holiday.ruleId, isWorking: holiday.isWorking },
    };
}
