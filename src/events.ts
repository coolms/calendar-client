import { allDayDates } from './all-day.js';
import { itemColour, textOn } from './colours.js';
import { shiftDayKey } from './day-key.js';
import type { CalendarItem, Holiday } from './types.js';

/** The host's words for an item whose title is not shown: they come from the host's own catalogue, never this client's. */
export interface ItemWords {
    /** For an item whose details are kept from the reader (`detailsHidden`): "Busy". */
    readonly busy: string;
    /** For an item with no title, or one that is only spaces. */
    readonly untitled: string;
}

/** What turning a calendar's items into events needs from the host. */
export interface ItemEventSetup {
    readonly words: ItemWords;
    /** The calendar's own zone (its `tz`): an all-day item's dates are read there, never in the person's zone. */
    readonly calendarZone: string;
    /**
     * Set when one view shows several calendars: the event's id is then `<calendarId>/<itemId>`, so items of two
     * calendars never share one. The item's own id is in `extendedProps.itemId` either way.
     */
    readonly calendarId?: string;
    /** The calendar's colour (`calendarColours`), which an item with none of its own is drawn in; left out, the stylesheet's. */
    readonly calendarColour?: string;
}

/** An event as FullCalendar takes it, the fields this client sets; it fits a renderer's own event input by shape. */
export interface CalendarEventInput {
    readonly id: string;
    readonly title: string;
    readonly start: string;
    readonly end?: string;
    readonly allDay: boolean;
    readonly color?: string;
    /** The text that reads on `color`; left out with it, and where the colour cannot be measured. */
    readonly contrastColor?: string;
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
 * What an item is called on screen: the host's Busy word when its details are kept from the reader, whatever it says;
 * else the host's untitled word when its title is empty or only spaces; else its title.
 */
export function itemTitle(item: Pick<CalendarItem, 'title' | 'detailsHidden'>, words: ItemWords): string {
    if (item.detailsHidden === true) return words.busy;
    const title = item.title ?? '';
    return title.trim() === '' ? words.untitled : title;
}

/**
 * A calendar item as FullCalendar draws it.
 *
 * - Its title is `itemTitle`'s: Busy for another person's private item, the untitled word for an empty one.
 * - An all-day item is given as bare dates, its first date and the day after its last (FullCalendar's exclusive end),
 *   read in the calendar's zone (`allDayDates`), so no display zone can move it to another day. A timed item keeps its
 *   instants, which FullCalendar shows in the calendar's display zone.
 * - Whether it may be moved is the calendar's (its `editable` option, from `canEdit`): the event sets no `editable`
 *   of its own, since FullCalendar takes an event's over the calendar's and a person who may only read could drag it.
 * - The item's own fields travel in `extendedProps`, with `kind: 'item'` and `itemId`, for the host's handlers.
 * - It is drawn in its own colour, else in its calendar's (`calendarColour`), with the text that reads on it.
 * - An item with no end or no colour has no `end` or `color` key at all: a renderer can take a key present as
 *   undefined for a value (FullCalendar React 7.0.2 then draws the event unfilled).
 */
export function itemEvent(item: CalendarItem, setup: ItemEventSetup): CalendarEventInput {
    const dates = item.allDay ? allDayDates(item, setup.calendarZone) : null;
    const end = dates === null ? item.end ?? undefined : shiftDayKey(dates[dates.length - 1], 1);
    const color = itemColour(item.color, setup.calendarColour) ?? undefined;
    const contrastColor = color === undefined ? null : textOn(color);
    return {
        id: setup.calendarId === undefined ? item.id : `${setup.calendarId}/${item.id}`,
        title: itemTitle(item, setup.words),
        start: dates === null ? item.start : dates[0],
        ...(end === undefined ? {} : { end }),
        allDay: item.allDay,
        ...(color === undefined ? {} : { color }),
        ...(contrastColor === null ? {} : { contrastColor }),
        className: itemClassNames(item),
        extendedProps: {
            kind: 'item',
            itemId: item.id,
            detailsHidden: item.detailsHidden === true,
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
