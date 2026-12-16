/**
 * The colour an item is drawn in: its own, else its calendar's. One rule for every client, so that the same calendar looks
 * the same wherever it is opened.
 */

/**
 * The colours calendars take where the server gives them none: its palette for people, the violet deeper so that text
 * reads on it.
 */
const CALENDAR_COLOURS = ['#4A90E8', '#E8834A', '#4AC4A0', '#6D5CE0', '#E84A6B', '#4ACA5A', '#E8C44A'] as const;

/** The colour of events one is invited to, which are in no calendar of one's own; no calendar takes it by its place. */
export const INVITATIONS_COLOUR = '#9B59B6';

/** A colour as `#rrggbb`, lower-cased; null for anything else. */
export function hexColour(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())?.[1]?.toLowerCase();
    if (hex === undefined) return null;
    return `#${hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex}`;
}

/**
 * Each calendar's colour, by its id: the server's where it gives one, else one by the calendar's place among those given,
 * in the order they were made (their ids carry their time), so that a calendar made later changes no other's. Give it
 * every calendar the person has, also where one alone is shown: a shorter list gives other places, so other colours.
 */
export function calendarColours(calendars: readonly { readonly id: string; readonly color?: string | null }[]): ReadonlyMap<string, string> {
    const order = calendars.map(({ id }) => id).sort();
    return new Map(calendars.map(({ id, color }) => [id, hexColour(color) ?? CALENDAR_COLOURS[order.indexOf(id) % CALENDAR_COLOURS.length]!.toLowerCase()]));
}

/** What an item is drawn in: its own colour, else its calendar's; null where neither has one, for the host's own. */
export function itemColour(own: string | null | undefined, calendars: string | null | undefined): string | null {
    return own || calendars || null;
}

const channel = (value: number): number => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string): number => {
    const [red, green, blue] = [1, 3, 5].map((at) => channel(parseInt(hex.slice(at, at + 2), 16) / 255)) as [number, number, number];
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** The text that reads better on a colour, dark or white; null for a colour not given in hex, which cannot be measured. */
export function textOn(colour: string): '#1a1a1a' | '#ffffff' | null {
    const hex = hexColour(colour);
    if (hex === null) return null;
    const on = luminance(hex);
    return (on + 0.05) / (luminance('#1a1a1a') + 0.05) >= 1.05 / (on + 0.05) ? '#1a1a1a' : '#ffffff';
}
