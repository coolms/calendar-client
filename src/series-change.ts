import { dateIn } from './all-day.js';

/** The problem type of a series change the server refused because it would leave occurrences on no slot. */
export const SERIES_CHANGE_LEAVES_OCCURRENCES = '/errors/series-change-leaves-occurrences';

/** One occurrence edited on its own that a change of its series would leave on no slot, as the 409 names it. */
export interface LeftException {
    readonly id: string;
    readonly start: string;
    readonly title: string;
}

/** What a refused series change would leave behind: edited occurrences, and skipped dates that would skip nothing. */
export interface SeriesChangeLeaves {
    readonly exceptions: readonly LeftException[];
    readonly skipDates: readonly string[];
}

/**
 * The occurrences and skip dates a refused series change would leave behind, read from the answer's status and body,
 * or null for any other answer. Nothing was changed by that answer: the same change sent again with
 * `discardExceptions: true` makes it and removes them (the server audits each one). The host asks the person in its
 * own words.
 */
export function seriesChangeLeaves(status: number, body: unknown): SeriesChangeLeaves | null {
    if (status !== 409 || body === null || typeof body !== 'object') {
        return null;
    }
    const answer = body as { type?: unknown; exceptions?: unknown; skipDates?: unknown };
    if (typeof answer.type !== 'string' || !answer.type.endsWith(SERIES_CHANGE_LEAVES_OCCURRENCES)) {
        return null;
    }
    const exceptions = Array.isArray(answer.exceptions)
        ? (answer.exceptions as Array<Record<string, unknown>>).map(e => ({
            id: String(e['id'] ?? ''),
            start: String(e['start'] ?? ''),
            title: typeof e['title'] === 'string' ? e['title'] : '',
        }))
        : [];
    const skipDates = Array.isArray(answer.skipDates) ? answer.skipDates.map(d => String(d)) : [];
    return { exceptions, skipDates };
}

/**
 * A day (YYYY-MM-DD) written in a person's date pattern: `yyyy`, `MM` and `dd`, or `M` and `d` without the leading
 * zero (`dd.MM.yyyy`, `MM/dd/yyyy`, `yyyy-MM-dd`).
 */
export function formatDayKey(key: string, pattern: string): string {
    const [year, month, day] = key.split('-');
    const parts: Record<string, string> = { yyyy: year, MM: month, dd: day, M: String(Number(month)), d: String(Number(day)) };
    return pattern.replace(/yyyy|MM|dd|M|d/g, token => parts[token]);
}

/**
 * The date an instant is shown on, for the host's question about a refused series change: the day it falls on in
 * `zone` (the zone the calendar is shown in), in the person's date pattern. The 409 writes its instants in UTC, whose
 * date can be a day off the one the person sees.
 */
export function dateOnClock(zone: string, pattern: string): (iso: string) => string {
    return iso => {
        const at = new Date(iso);
        return Number.isNaN(at.getTime()) ? iso.slice(0, 10) : formatDayKey(dateIn(zone, at), pattern);
    };
}
