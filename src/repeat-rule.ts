import { dateIn } from './all-day.js';
import { shiftDayKey } from './day-key.js';

/**
 * A repeat rule as a form edits it, and the RFC 5545 text a server stores (an RRULE line and an optional EXDATE line).
 *
 * A series repeats on the clock of its own zone ({@link seriesZone}): a weekly rule on the start's weekday is the
 * weekday there, and an end date is that whole day there. So every reading of the start, and every end date, takes
 * that zone; a browser's own clock answers for a person who sits elsewhere.
 *
 * Reading text back is deliberately narrow: only the shapes the form writes come back as a rule; anything richer
 * (BYSETPOS, several ordinals, RDATE, an EXDATE with a TZID) reads as null, and a host keeps the text as it is.
 */

export type RecurrenceFreq = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'RAW';

export type WeekdayCode = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU';

export type MonthlyAnchor =
    | { readonly kind: 'dayOfMonth'; readonly day: number }
    | { readonly kind: 'weekdayOfMonth'; readonly ordinal: number; readonly weekday: WeekdayCode };

/** How a series ends: never, after a date (that whole day in the series' zone, YYYY-MM-DD), or after a count. */
export type RecurrenceEnd =
    | { readonly kind: 'never' }
    | { readonly kind: 'untilDate'; readonly date: string }
    | { readonly kind: 'afterCount'; readonly count: number };

/**
 * A repeat rule as a form holds it. `NONE` writes no rule; `RAW` writes `rawSpec` as it stands. Otherwise the fields of
 * the chosen frequency shape the rule.
 */
export interface RecurrenceState {
    readonly mode: RecurrenceFreq;
    readonly interval: number;
    /** WEEKLY: the weekdays. */
    readonly byWeekdays: readonly WeekdayCode[];
    /** MONTHLY: a day of the month, or the Nth weekday. */
    readonly monthlyAnchor: MonthlyAnchor;
    /** YEARLY: the month, 1 to 12. */
    readonly yearMonth: number;
    /** YEARLY: the day of the month. */
    readonly yearDay: number;
    readonly end: RecurrenceEnd;
    /** The occurrences left out, each an ISO 8601 instant. */
    readonly excludeDates: readonly string[];
    /** RAW: the RFC 5545 text, as typed. */
    readonly rawSpec: string;
}

/** The one-click shapes an editor offers; `custom` is anything else. */
export type RecurrencePresetKey = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'weekdays' | 'custom';

const CODES: readonly WeekdayCode[] = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** The locale numbers are read through: never one a date is shown in. */
const NUMBERS_ONLY = 'en-US-u-ca-gregory-nu-latn';

/**
 * The zone a series repeats in, as the server expands it: an all-day series in UTC, where its dates are stored; a timed
 * one in the zone the server names for its clock (`effectiveTimeZone`), else its own zone, else its calendar's.
 */
export function seriesZone(
    item: { readonly allDay: boolean; readonly effectiveTimeZone?: string | null; readonly timeZone?: string | null },
    calendarZone: string,
): string {
    if (item.allDay) return 'UTC';
    for (const zone of [item.effectiveTimeZone, item.timeZone]) {
        if (zone !== undefined && zone !== null && zone !== '') return zone;
    }
    return calendarZone;
}

/** The weekday, day of the month and month (1 to 12) the clock in `zone` shows at `at`. */
export function recurrenceAnchor(at: Date | string, zone: string): { weekday: WeekdayCode; day: number; month: number } {
    const date = dateIn(zone, at);
    const [year, month, day] = date.split('-').map(Number);
    return { weekday: CODES[new Date(Date.UTC(year, month - 1, day)).getUTCDay()], day, month };
}

/** The rule a form opens with for a series starting at `dtstart`: no repeat, and each frequency on the start's day. */
export function defaultRecurrence(dtstart: Date | string, zone: string): RecurrenceState {
    const { weekday, day, month } = recurrenceAnchor(dtstart, zone);
    return {
        mode: 'NONE',
        interval: 1,
        byWeekdays: [weekday],
        monthlyAnchor: { kind: 'dayOfMonth', day },
        yearMonth: month,
        yearDay: day,
        end: { kind: 'never' },
        excludeDates: [],
        rawSpec: '',
    };
}

/**
 * The RFC 5545 text for a rule; null for `NONE` (no rule) and for an empty `RAW`. An end date becomes UNTIL at the last
 * second of that day in `zone`, written in UTC as the server reads UNTIL, so an occurrence late on that day is kept and
 * none on the next day is.
 */
export function writeRecurrence(state: RecurrenceState, zone: string): string | null {
    if (state.mode === 'NONE') return null;
    if (state.mode === 'RAW') return state.rawSpec.trim() || null;

    const parts: string[] = [`FREQ=${state.mode}`];
    if (state.interval > 1) parts.push(`INTERVAL=${state.interval}`);
    if (state.mode === 'WEEKLY' && state.byWeekdays.length > 0) parts.push(`BYDAY=${state.byWeekdays.join(',')}`);
    if (state.mode === 'MONTHLY') {
        const anchor = state.monthlyAnchor;
        parts.push(anchor.kind === 'dayOfMonth' ? `BYMONTHDAY=${anchor.day}` : `BYDAY=${anchor.ordinal}${anchor.weekday}`);
    }
    if (state.mode === 'YEARLY') parts.push(`BYMONTH=${state.yearMonth}`, `BYMONTHDAY=${state.yearDay}`);
    if (state.end.kind === 'untilDate') {
        parts.push(`UNTIL=${utcStamp(endOfDateIn(zone, state.end.date))}`);
    } else if (state.end.kind === 'afterCount' && state.end.count > 0) {
        parts.push(`COUNT=${state.end.count}`);
    }

    const lines = [`RRULE:${parts.join(';')}`];
    if (state.excludeDates.length > 0) lines.push(`EXDATE:${state.excludeDates.map(iso => utcStamp(new Date(iso).getTime())).join(',')}`);
    return lines.join('\n');
}

/**
 * The rule RFC 5545 text says, for a form to edit; null when the text says more than the form can hold (a host then
 * keeps the text as it is). UNTIL reads back as the day it ends in `zone`.
 */
export function readRecurrence(spec: string, dtstart: Date | string, zone: string): RecurrenceState | null {
    const lines = spec.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let ruleLine: string | null = null;
    const excludes: string[] = [];
    for (const line of lines) {
        const upper = line.toUpperCase();
        if (upper.startsWith('EXDATE;') || upper.startsWith('RDATE')) return null;
        if (upper.startsWith('EXDATE:')) {
            for (const token of line.substring(7).split(',')) {
                const iso = isoOfStamp(token.trim());
                if (iso === null) return null;
                excludes.push(iso);
            }
            continue;
        }
        if (ruleLine !== null) return null;
        ruleLine = upper.startsWith('RRULE:') ? line.substring(6) : line;
    }
    if (ruleLine === null) return null;

    const parts: Record<string, string> = {};
    for (const segment of ruleLine.split(';')) {
        const [key, ...rest] = segment.split('=');
        if (!key || rest.length === 0) return null;
        parts[key.toUpperCase()] = rest.join('=');
    }
    const freq = parts['FREQ']?.toUpperCase();
    if (freq !== 'DAILY' && freq !== 'WEEKLY' && freq !== 'MONTHLY' && freq !== 'YEARLY') return null;
    const known = ['FREQ', 'INTERVAL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'UNTIL', 'COUNT', 'WKST'];
    if (Object.keys(parts).some(key => !known.includes(key))) return null;
    if (parts['WKST'] !== undefined && parts['WKST'].toUpperCase() !== 'MO') return null;

    const interval = parts['INTERVAL'] !== undefined ? Number.parseInt(parts['INTERVAL'], 10) : 1;
    if (!Number.isFinite(interval) || interval < 1) return null;

    const base = defaultRecurrence(dtstart, zone);
    let { byWeekdays, monthlyAnchor, yearMonth, yearDay } = base;
    let end: RecurrenceEnd = base.end;

    if (parts['BYDAY'] !== undefined) {
        const tokens = parts['BYDAY'].split(',').map(token => token.trim().toUpperCase());
        if (freq === 'WEEKLY') {
            if (!tokens.every(token => /^(MO|TU|WE|TH|FR|SA|SU)$/.test(token))) return null;
            byWeekdays = tokens as WeekdayCode[];
        } else if (freq === 'MONTHLY') {
            const match = tokens.length === 1 ? /^(-?\d+)(MO|TU|WE|TH|FR|SA|SU)$/.exec(tokens[0]) : null;
            if (match === null) return null;
            monthlyAnchor = { kind: 'weekdayOfMonth', ordinal: Number.parseInt(match[1], 10), weekday: match[2] as WeekdayCode };
        } else {
            return null;
        }
    } else if (parts['BYMONTHDAY'] !== undefined) {
        const day = Number.parseInt(parts['BYMONTHDAY'], 10);
        if (!Number.isFinite(day)) return null;
        if (freq === 'MONTHLY') monthlyAnchor = { kind: 'dayOfMonth', day };
        else if (freq === 'YEARLY') yearDay = day;
        else return null;
    }
    if (parts['BYMONTH'] !== undefined) {
        const month = Number.parseInt(parts['BYMONTH'], 10);
        if (freq !== 'YEARLY' || !Number.isFinite(month) || month < 1 || month > 12) return null;
        yearMonth = month;
    }
    if (parts['UNTIL'] !== undefined) {
        const iso = isoOfStamp(parts['UNTIL']);
        if (iso === null) return null;
        end = { kind: 'untilDate', date: dateIn(zone, iso) };
    } else if (parts['COUNT'] !== undefined) {
        const count = Number.parseInt(parts['COUNT'], 10);
        if (!Number.isFinite(count) || count < 1) return null;
        end = { kind: 'afterCount', count };
    }

    return { ...base, mode: freq, interval, byWeekdays, monthlyAnchor, yearMonth, yearDay, end, excludeDates: excludes };
}

/** The RFC 5545 text of a one-click shape for a series starting at `dtstart`; null for `none` and `custom`. */
export function presetRecurrence(key: RecurrencePresetKey, dtstart: Date | string, zone: string): string | null {
    const { weekday, day, month } = recurrenceAnchor(dtstart, zone);
    switch (key) {
        case 'daily': return 'RRULE:FREQ=DAILY';
        case 'weekly': return `RRULE:FREQ=WEEKLY;BYDAY=${weekday}`;
        case 'monthly': return `RRULE:FREQ=MONTHLY;BYMONTHDAY=${day}`;
        case 'yearly': return `RRULE:FREQ=YEARLY;BYMONTH=${month};BYMONTHDAY=${day}`;
        case 'weekdays': return 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
        case 'none':
        case 'custom':
            return null;
    }
}

/**
 * The one-click shape RFC 5545 text is, for a series starting at `dtstart`; `custom` for anything more (an interval,
 * an end, a left-out occurrence, another day than the start's).
 */
export function detectPreset(spec: string | null, dtstart: Date | string, zone: string): RecurrencePresetKey {
    if (spec === null || spec.trim() === '') return 'none';
    const lines = spec.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (lines.length !== 1) return 'custom';
    const body = lines[0].toUpperCase().startsWith('RRULE:') ? lines[0].substring(6) : lines[0];

    const parts: Record<string, string> = {};
    for (const segment of body.split(';')) {
        const eq = segment.indexOf('=');
        if (eq < 0) return 'custom';
        parts[segment.substring(0, eq).toUpperCase()] = segment.substring(eq + 1);
    }
    if (parts['INTERVAL'] !== undefined && parts['INTERVAL'] !== '1') return 'custom';
    if (parts['UNTIL'] !== undefined || parts['COUNT'] !== undefined || parts['BYSETPOS'] !== undefined) return 'custom';
    if (parts['WKST'] !== undefined && parts['WKST'].toUpperCase() !== 'MO') return 'custom';

    const only = (allowed: readonly string[]): boolean => Object.keys(parts).every(key => allowed.includes(key));
    const { weekday, day, month } = recurrenceAnchor(dtstart, zone);
    const number = (key: string): number => Number.parseInt(parts[key] ?? '', 10);
    switch (parts['FREQ']?.toUpperCase()) {
        case 'DAILY':
            return only(['FREQ', 'INTERVAL']) ? 'daily' : 'custom';
        case 'WEEKLY': {
            if (!only(['FREQ', 'INTERVAL', 'BYDAY'])) return 'custom';
            const byDay = parts['BYDAY']?.toUpperCase() ?? '';
            if (byDay === 'MO,TU,WE,TH,FR') return 'weekdays';
            return byDay === weekday ? 'weekly' : 'custom';
        }
        case 'MONTHLY':
            return only(['FREQ', 'INTERVAL', 'BYMONTHDAY']) && number('BYMONTHDAY') === day ? 'monthly' : 'custom';
        case 'YEARLY':
            return only(['FREQ', 'INTERVAL', 'BYMONTH', 'BYMONTHDAY']) && number('BYMONTH') === month && number('BYMONTHDAY') === day
                ? 'yearly'
                : 'custom';
        default:
            return 'custom';
    }
}

/** How far the clock in `zone` is ahead of UTC at the instant `t`, in milliseconds. */
function offsetAt(zone: string, t: number): number {
    const parts = new Intl.DateTimeFormat(NUMBERS_ONLY, {
        timeZone: zone === 'local' ? undefined : zone,
        hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(new Date(t));
    const part = (type: string): number => Number(parts.find(each => each.type === type)?.value ?? 0);
    const onClock = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second'));
    return onClock - Math.floor(t / 1000) * 1000;
}

/** The first instant of `date` (YYYY-MM-DD) in `zone`; a zone whose clock skips midnight that day starts it an hour on. */
function startOfDateIn(zone: string, date: string): number {
    const [year, month, day] = date.split('-').map(Number);
    const midnight = Date.UTC(year, month - 1, day);
    let t = midnight - offsetAt(zone, midnight);
    t = midnight - offsetAt(zone, t);
    if (dateIn(zone, new Date(t)) !== date) t += 3_600_000;
    return t;
}

/** The last second of `date` (YYYY-MM-DD) in `zone`, as an instant. */
function endOfDateIn(zone: string, date: string): number {
    return startOfDateIn(zone, shiftDayKey(date, 1)) - 1000;
}

function pad(n: number): string {
    return n < 10 ? `0${n}` : String(n);
}

/** An instant as RFC 5545 writes it in UTC: YYYYMMDDTHHMMSSZ. */
function utcStamp(t: number): string {
    const d = new Date(t);
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** RFC 5545's UTC form as ISO 8601; null for anything else. */
function isoOfStamp(token: string): string | null {
    const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(token);
    return m === null ? null : `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`;
}
