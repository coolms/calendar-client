import { utcDayOf } from './day-key.js';

/** One English for a month's short name: British and American English differ in September alone ("Sept", "Sep"). */
const monthNames = (language: string): string => (/^en\b/i.test(language) ? 'en-US' : language);

const two = (n: number): string => String(n).padStart(2, '0');

/**
 * A day (YYYY-MM-DD) in a person's date format (`yyyy-MM-dd`, `dd.MM.yyyy`, `MMM d, yyyy`): "2026-12-29", "29.12.2026",
 * "Dec 29, 2026". A month's name is written in `language` (a BCP 47 tag). Without a format it is `yyyy-MM-dd`.
 */
export function writtenDate(key: string, dateFormat: string, language: string): string {
    const day = utcDayOf(key);
    const parts: Record<string, string> = {
        yyyy: key.slice(0, 4),
        MMM: day.toLocaleDateString(monthNames(language), { month: 'short', timeZone: 'UTC' }),
        MM: two(day.getUTCMonth() + 1),
        dd: two(day.getUTCDate()),
        d: String(day.getUTCDate()),
    };
    // In one pass: the name of a month may hold a letter that is a token too.
    return (dateFormat || 'yyyy-MM-dd').replace(/yyyy|MMM|MM|dd|d/g, (token) => parts[token] ?? token);
}

/** The same without the year, for a day beside others of its week: "12-29", "29.12", "Dec 29". */
export function writtenDayMonth(key: string, dateFormat: string, language: string): string {
    return writtenDate(key, (dateFormat || 'yyyy-MM-dd').replace(/^yyyy[^a-zA-Z]*|[^a-zA-Z]*yyyy$/g, ''), language);
}
